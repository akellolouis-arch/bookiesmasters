import axios from "axios";
import Fixture from "../models/Fixture.js";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { isQuotaBlocked, noteApiResponse } from "../helpers/apiQuotaGuard.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const API_KEY = process.env.API_KEY;
const BASE_URL = "https://v3.football.api-sports.io";

// Poll every 1 minute
const POLL_INTERVAL = 1 * 60 * 1000;
const LIVE_STATUSES = ["1H", "HT", "2H", "ET", "BT", "P", "LIVE", "INT"];

function buildLiveUpdateFields(match) {
  return {
    "fixture.fixture.date": match.fixture.date,
    "fixture.fixture.status": match.fixture.status,
    "fixture.goals": match.goals,
    "fixture.score": match.score,
    "fixture.events": match.events || [],
    events: match.events || [],
    status: match.fixture.status.short,
    livescore: match.score,
    lastLiveUpdate: new Date(),
  };
}

// Poller interval
export async function pollLiveScores() {
  try {
    if (!API_KEY) return;
    if (isQuotaBlocked()) {
      console.log("   ⏸️ Live Score Poller: Paused due to API quota cooldown.");
      return;
    }

    console.log("⚡ Live Score Poller: Checking for active or impending matches...");

    const now = new Date();
    const fiveMinsFromNow = new Date(now.getTime() + 5 * 60 * 1000);
    const twoMinsAgo = new Date(now.getTime() - 2 * 60 * 1000);
    const threeMinsAgo = new Date(now.getTime() - 3 * 60 * 1000);
    const fiveMinsAgo = new Date(now.getTime() - 5 * 60 * 1000);
    const thirtyMinsAgo = new Date(now.getTime() - 30 * 60 * 1000);
    const twoHoursAgo = new Date(now.getTime() - 120 * 60 * 1000);
    const twoHoursTenAgo = new Date(now.getTime() - 130 * 60 * 1000);
    const threeHoursAgo = new Date(now.getTime() - 180 * 60 * 1000);
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const fortyEightHoursAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);

    // Only treat matches as active/impending if they are live (within 48h) OR NS starting within [-3h, +5m].
    // Crucially prevents old postponed/historical NS matches from forcing live=all polling 24/7.
    const activeOrImpendingMatches = await Fixture.find({
      $or: [
        {
          "fixture.fixture.status.short": { $in: LIVE_STATUSES },
          "fixture.fixture.date": { $gte: fortyEightHoursAgo.toISOString() },
        },
        {
          "fixture.fixture.status.short": "NS",
          "fixture.fixture.date": {
            $gte: threeHoursAgo.toISOString(),
            $lte: fiveMinsFromNow.toISOString(),
          },
        },
      ],
    })
      .select("fixtureId")
      .lean();

    if (activeOrImpendingMatches.length === 0) {
      console.log("   🛌 No local matches live or starting soon. Running throttled reconciliation only...");
    } else {
      console.log(`   🔥 Found ${activeOrImpendingMatches.length} local matches active/starting! Polling API...`);
    }

    let apiFixtures = [];
    let apiLiveIds = [];
    let liveFeedFetched = false;
    if (activeOrImpendingMatches.length > 0) {
      const res = await axios.get(`${BASE_URL}/fixtures`, {
        params: { live: "all" },
        headers: { "x-apisports-key": API_KEY },
      });
      if (noteApiResponse(res.data) && isQuotaBlocked()) {
        return;
      }
      liveFeedFetched = true;
      apiFixtures = res.data?.response || [];
      apiLiveIds = apiFixtures.map((f) => f.fixture.id);
    }

    if (apiFixtures.length === 0) {
      console.log("   ℹ️ API reports no LIVE matches globally. Checking reconciliation...");
    } else {
      console.log(`   🎯 API reports ${apiFixtures.length} active live matches... mapping to database.`);
    }

    // 2. Build the bulk update operations for everything currently live
    const bulkOps = apiFixtures.map((match) => ({
      updateOne: {
        filter: { fixtureId: match.fixture.id },
        update: { $set: buildLiveUpdateFields(match) },
      },
    }));

    const updatedFixtureIds = new Set(apiFixtures.map((m) => m.fixture.id));

    // 2b. Check lower-tier NS matches missing from `live=all` ONLY in [2m .. 120m] after kickoff,
    // throttled every 3 minutes via `lastLiveUpdate` so we never burn 1 req/min per stale match.
    const pastKickoffNs = await Fixture.find({
      "fixture.fixture.status.short": "NS",
      "fixture.fixture.date": {
        $lt: twoMinsAgo.toISOString(),
        $gt: twoHoursAgo.toISOString(),
      },
      $or: [
        { lastLiveUpdate: null },
        { lastLiveUpdate: { $exists: false } },
        { lastLiveUpdate: { $lte: threeMinsAgo } },
      ],
    })
      .select("fixtureId")
      .lean();

    const refetchNsIds = pastKickoffNs
      .map((d) => d.fixtureId)
      .filter((id) => !updatedFixtureIds.has(id));

    if (refetchNsIds.length > 0 && !isQuotaBlocked()) {
      console.log(
        `   🔄 ${refetchNsIds.length} past-kickoff NS (2m-120m) not in live=all — fetching by id...`
      );
      const REFETCH_BATCH = 20;
      for (let i = 0; i < refetchNsIds.length; i += REFETCH_BATCH) {
        if (isQuotaBlocked()) break;
        const batchList = refetchNsIds.slice(i, i + REFETCH_BATCH);
        const batchIds = batchList.join("-");
        const refreshRes = await axios.get(`${BASE_URL}/fixtures`, {
          params: { ids: batchIds },
          headers: { "x-apisports-key": API_KEY },
        });
        if (noteApiResponse(refreshRes.data) && isQuotaBlocked()) {
          break;
        }
        const rows = refreshRes.data?.response || [];
        const returnedIds = new Set();
        rows.forEach((match) => {
          returnedIds.add(match.fixture.id);
          updatedFixtureIds.add(match.fixture.id);
          bulkOps.push({
            updateOne: {
              filter: { fixtureId: match.fixture.id },
              update: { $set: buildLiveUpdateFields(match) },
            },
          });
        });
        // Stamp lastLiveUpdate even on IDs with empty response so cooldown still applies
        const missingIds = batchList.filter((id) => !returnedIds.has(id));
        if (missingIds.length > 0) {
          bulkOps.push({
            updateMany: {
              filter: { fixtureId: { $in: missingIds } },
              update: { $set: { lastLiveUpdate: new Date() } },
            },
          });
        }
        if (i + REFETCH_BATCH < refetchNsIds.length) {
          await new Promise((r) => setTimeout(r, 500));
        }
      }
    }

    // 3. Finished / Stuck match reconciliation (strictly throttled with lastLiveUpdate cooldowns)
    let finishedIds = [];

    if (liveFeedFetched) {
      const localLiveMatches = await Fixture.find({
        "fixture.fixture.status.short": { $in: LIVE_STATUSES },
        "fixture.fixture.date": { $gte: fortyEightHoursAgo.toISOString() },
      })
        .select("fixtureId")
        .lean();

      const localLiveIds = localLiveMatches.map((m) => m.fixtureId);
      finishedIds = localLiveIds.filter((id) => !apiLiveIds.includes(id));
    }

    // 3a) Matches stuck LIVE at 90'+ past 130 mins (check at most once every 5 mins)
    const stuckLiveMatches = await Fixture.find({
      "fixture.fixture.status.short": { $in: LIVE_STATUSES },
      "fixture.fixture.status.elapsed": { $gte: 90 },
      "fixture.fixture.date": {
        $lte: twoHoursTenAgo.toISOString(),
        $gte: fortyEightHoursAgo.toISOString(),
      },
      $or: [
        { lastLiveUpdate: null },
        { lastLiveUpdate: { $exists: false } },
        { lastLiveUpdate: { $lte: fiveMinsAgo } },
      ],
    })
      .select("fixtureId")
      .lean();

    if (stuckLiveMatches.length > 0) {
      console.log(`   🚨 Detected ${stuckLiveMatches.length} matches stuck LIVE at 90'+. Force-fetching final score.`);
      finishedIds = [...new Set([...finishedIds, ...stuckLiveMatches.map((m) => m.fixtureId)])];
    }

    // 3b) Any non-finished match older than 2h (within 24h for NS, 48h for LIVE), checked at most once every 30 mins
    const staleMatches = await Fixture.find({
      $and: [
        {
          $or: [
            {
              "fixture.fixture.status.short": "NS",
              "fixture.fixture.date": {
                $lte: twoHoursAgo.toISOString(),
                $gte: twentyFourHoursAgo.toISOString(),
              },
            },
            {
              "fixture.fixture.status.short": { $in: LIVE_STATUSES },
              "fixture.fixture.date": {
                $lte: threeHoursAgo.toISOString(),
                $gte: fortyEightHoursAgo.toISOString(),
              },
            },
          ],
        },
        {
          $or: [
            { lastLiveUpdate: null },
            { lastLiveUpdate: { $exists: false } },
            { lastLiveUpdate: { $lte: thirtyMinsAgo } },
          ],
        },
      ],
    })
      .select("fixtureId")
      .lean();

    if (staleMatches.length > 0) {
      console.log(`   🚨 Reconciling ${staleMatches.length} overdue non-finished matches (30m cooldown)...`);
      finishedIds = [...new Set([...finishedIds, ...staleMatches.map((m) => m.fixtureId)])];
    }

    // Never refetch an ID already handled in Step 1 or Step 2b
    finishedIds = finishedIds.filter((id) => !updatedFixtureIds.has(id));

    if (finishedIds.length > 0 && !isQuotaBlocked()) {
      console.log(`   🏁 Found ${finishedIds.length} finished/overdue matches. Fetching final scores...`);

      const BATCH_SIZE = 20;
      for (let i = 0; i < finishedIds.length; i += BATCH_SIZE) {
        if (isQuotaBlocked()) break;
        const batchList = finishedIds.slice(i, i + BATCH_SIZE);
        const batchIds = batchList.join("-");

        const finishRes = await axios.get(`${BASE_URL}/fixtures`, {
          params: { ids: batchIds },
          headers: { "x-apisports-key": API_KEY },
        });
        if (noteApiResponse(finishRes.data) && isQuotaBlocked()) {
          break;
        }

        const finalFixtures = finishRes.data?.response || [];
        const returnedIds = new Set();

        finalFixtures.forEach((match) => {
          returnedIds.add(match.fixture.id);
          // If API still reports a LIVE status long after kickoff, force-close it.
          const kickoff = new Date(match?.fixture?.date);
          const isVeryLate = kickoff.toISOString() <= twoHoursTenAgo.toISOString();
          const isExtremelyLate = kickoff.toISOString() <= threeHoursAgo.toISOString();
          const isStillLive = LIVE_STATUSES.includes(match?.fixture?.status?.short);
          if (isVeryLate && isStillLive && ((match?.fixture?.status?.elapsed ?? 0) >= 90 || isExtremelyLate)) {
            match.fixture.status = {
              ...match.fixture.status,
              long: "Match Finished",
              short: "FT",
              elapsed: 90,
              extra: null,
            };
            if (match?.score?.fulltime && (match.score.fulltime.home == null || match.score.fulltime.away == null)) {
              match.score.fulltime = { home: match.goals?.home ?? null, away: match.goals?.away ?? null };
            }
          }

          bulkOps.push({
            updateOne: {
              filter: { fixtureId: match.fixture.id },
              update: {
                $set: {
                  ...buildLiveUpdateFields(match),
                  statistics: match.statistics || [],
                  lineups: match.lineups || [],
                },
              },
            },
          });
        });

        const missingIds = batchList.filter((id) => !returnedIds.has(id));
        if (missingIds.length > 0) {
          bulkOps.push({
            updateMany: {
              filter: { fixtureId: { $in: missingIds } },
              update: { $set: { lastLiveUpdate: new Date() } },
            },
          });
        }

        if (i + BATCH_SIZE < finishedIds.length) {
          await new Promise((r) => setTimeout(r, 1000));
        }
      }
    }

    // 4. Execute the Bulk Update (Upsert is strictly false to prevent garbage fixtures)
    if (bulkOps.length > 0) {
      const result = await Fixture.bulkWrite(bulkOps, { ordered: false });
      console.log(`      ✅ Live/Finished Updates Saved! Modified: ${result.modifiedCount}`);
    }
  } catch (err) {
    console.error("❌ Live Score Poller Error:", err.message);
  }
}

export async function startLiveService() {
  console.log(`🚀 Live Score & Events Poller Started (Every ${POLL_INTERVAL / 60000} mins)`);

  while (true) {
    try {
      await pollLiveScores();
      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL));
    } catch (err) {
      console.error("❌ Poller crashed, restarting in 10s...", err.message);
      await new Promise((resolve) => setTimeout(resolve, 10000));
    }
  }
}

import Fixture from "../models/Fixture.js";
import Standing from "../models/Standing.js";
import { calculateTeamForm } from "../helpers/formCalculator.js";
import { extractApiError, isQuotaBlocked, noteApiResponse } from "../helpers/apiQuotaGuard.js";
import axios from "axios";

console.log("✅ FixtureService Loaded with AllMatches & Live Events/Stats Logic");

export const getFixtureById = async (fixtureId) => {
    try {
        const fixtureIdNum = Number(fixtureId);

        // Find custom Fixture document
        const fixtureDoc = await Fixture.findOne({
            $or: [
                { fixtureId: fixtureIdNum },
                { "fixture.fixture.id": fixtureIdNum },
            ],
        }).lean();

        if (!fixtureDoc) {
            console.log("❌ DB Query returned null");
            return null;
        }

        const matchData = fixtureDoc.fixture;

        // Safety Check: Ensure critical data exists
        if (!matchData || !matchData.teams || !matchData.league) {
            console.log("❌ Fixture missing critical data (teams/league)");
            return null;
        }

        // Use the root 'h2h' field as requested, which stores the H2H data from API
        const h2hData = fixtureDoc.h2h || [];

        // Calculate Form for Home/Away (Safe Mode)
        let homeData = { form: [], last5Matches: [] };
        let awayData = { form: [], last5Matches: [] };

        try {
            [homeData, awayData] = await Promise.all([
                calculateTeamForm(matchData.teams.home.id).catch((e) => { console.error("Home Form Error:", e); return homeData; }),
                calculateTeamForm(matchData.teams.away.id).catch((e) => { console.error("Away Form Error:", e); return awayData; })
            ]);
        } catch (err) {
            console.error("Error fetching ancillary stats:", err);
        }

        // 🔥 LIVE DATA CHECK
        const live = fixtureDoc.livescore;

        // Priority: Use Live data if available
        let currentStatus = live?.status || matchData.fixture?.status || { short: "NS", elapsed: null };
        let currentGoals = live?.goals || matchData.goals || { home: null, away: null };

        // 🛡️ SAFETY FIX: If main status is "NS" (Not Started) or "TBD", IGNORE any stale livescore data
        if (matchData.fixture?.status?.short === "NS" || matchData.fixture?.status?.short === "TBD") {
            currentStatus = matchData.fixture.status;
            currentGoals = { home: null, away: null };
        }

        let isFinished = ["FT", "AET", "PEN"].includes(currentStatus.short);
        let isLive = ["1H", "HT", "2H", "ET", "BT", "P", "LIVE", "INT"].includes(currentStatus.short);

        const formatDisplayDate = (statusObj, liveFlag, finishedFlag) => {
            if (finishedFlag) {
                return "FT";
            }
            if (liveFlag) {
                return statusObj.elapsed ? `${statusObj.elapsed}'` : "Live";
            }
            const fDate = matchData.fixture?.date;
            return fDate ? new Date(fDate).toLocaleString("en-GB", {
                weekday: "short",
                hour: "2-digit",
                minute: "2-digit",
                timeZone: "Africa/Nairobi",
            }) : "TBD";
        };

        const resolveScore = (goalsObj, scoreObj, liveFlag, finishedFlag) => {
            const homeGoals = goalsObj?.home ?? scoreObj?.fulltime?.home ?? null;
            const awayGoals = goalsObj?.away ?? scoreObj?.fulltime?.away ?? null;
            if ((liveFlag || finishedFlag) && homeGoals !== null && awayGoals !== null) {
                return {
                    home: homeGoals,
                    away: awayGoals,
                    halftime: scoreObj?.halftime || live?.score?.halftime || matchData.score?.halftime || null
                };
            }
            return null;
        };

        // Calculate "Display Date" or "Time"
        let displayDate = formatDisplayDate(currentStatus, isLive, isFinished);

        // Format Score
        let score = resolveScore(currentGoals, matchData.score, isLive, isFinished);

        let events = fixtureDoc.events || matchData.events || fixtureDoc.fixture?.events || [];
        let statistics = fixtureDoc.statistics || matchData.statistics || [];
        let lineups = fixtureDoc.lineups || matchData.lineups || [];

        // ⚡ ON-DEMAND LIVE / FINISHED STATS & EVENTS (Strictly throttled per fixture to protect 7,500/day API limit)
        const now = new Date();
        const lastStatsTime = fixtureDoc.lastStatsFetch ? new Date(fixtureDoc.lastStatsFetch).getTime() : 0;
        const elapsedSinceStatsMs = now.getTime() - lastStatsTime;
        const isStatsStale = elapsedSinceStatsMs > 120_000; // 2 minutes cooldown for live/pending
        const isFinishedStatsStale = elapsedSinceStatsMs > 6 * 60 * 60 * 1000; // 6 hours cooldown for finished missing stats/events
        const isMissingScoreStale = elapsedSinceStatsMs > 15 * 60 * 1000; // 15 minutes cooldown if FT score is missing
        const kickoffMs = matchData.fixture?.date ? new Date(matchData.fixture.date).getTime() : 0;
        const elapsedSinceKickoffMs = kickoffMs ? (now.getTime() - kickoffMs) : -1;

        const isPendingPastKickoff =
            ["NS", "TBD"].includes(currentStatus.short) &&
            elapsedSinceKickoffMs >= 2 * 60 * 1000 &&
            elapsedSinceKickoffMs < 4 * 60 * 60 * 1000 &&
            isStatsStale;
        const shouldFetchLiveStats = isLive && isStatsStale;
        const shouldFetchFinishedStats =
            isFinished &&
            elapsedSinceKickoffMs >= 0 &&
            elapsedSinceKickoffMs < 48 * 60 * 60 * 1000 &&
            (events.length === 0 || statistics.length === 0 || !score) &&
            (!score ? isMissingScoreStale : isFinishedStatsStale);

        if ((shouldFetchLiveStats || shouldFetchFinishedStats || isPendingPastKickoff) && process.env.API_KEY && !isQuotaBlocked()) {
            try {
                const apiRes = await axios.get(`https://v3.football.api-sports.io/fixtures?id=${fixtureIdNum}`, {
                    headers: { "x-apisports-key": process.env.API_KEY },
                    timeout: 4000,
                });
                const apiErr = noteApiResponse(apiRes.data);
                if (!apiErr) {
                    const fetchedMatch = apiRes.data?.response?.[0];
                    if (fetchedMatch) {
                        if (fetchedMatch.events && fetchedMatch.events.length > 0) events = fetchedMatch.events;
                        if (fetchedMatch.statistics && fetchedMatch.statistics.length > 0) statistics = fetchedMatch.statistics;
                        if (fetchedMatch.lineups && fetchedMatch.lineups.length > 0) lineups = fetchedMatch.lineups;

                        const fetchedShort = fetchedMatch.fixture?.status?.short;
                        const fetchedFinished = ["FT", "AET", "PEN"].includes(fetchedShort);
                        const fetchedLive = ["1H", "HT", "2H", "ET", "BT", "P", "LIVE", "INT"].includes(fetchedShort);
                        if (fetchedMatch.fixture?.status && (fetchedLive || fetchedFinished)) {
                            currentStatus = fetchedMatch.fixture.status;
                            currentGoals = fetchedMatch.goals || currentGoals;
                            isFinished = fetchedFinished;
                            isLive = fetchedLive;
                            displayDate = formatDisplayDate(currentStatus, isLive, isFinished);
                            score = resolveScore(currentGoals, fetchedMatch.score, isLive, isFinished);
                        }

                        // Asynchronously persist in Mongo (always stamps lastStatsFetch so empty stats obey cooldown)
                        Fixture.updateOne(
                            { fixtureId: fixtureIdNum },
                            {
                                $set: {
                                    "fixture.events": events,
                                    "events": events,
                                    "statistics": statistics,
                                    "lineups": lineups,
                                    "lastStatsFetch": new Date(),
                                    ...((fetchedLive || fetchedFinished) && fetchedMatch.fixture?.status ? {
                                        "fixture.fixture.status": fetchedMatch.fixture.status,
                                        "fixture.goals": fetchedMatch.goals,
                                        "fixture.score": fetchedMatch.score,
                                        "livescore": fetchedMatch.score,
                                        "lastLiveUpdate": new Date(),
                                    } : {})
                                }
                            }
                        ).catch(e => console.error("Async fixture enrichment update error:", e.message));
                    } else {
                        Fixture.updateOne(
                            { fixtureId: fixtureIdNum },
                            { $set: { "lastStatsFetch": new Date() } }
                        ).catch(e => console.error("Async fixture lastStatsFetch update error:", e.message));
                    }
                }
            } catch (err) {
                console.warn(`⚠️ On-demand stats fetch skipped for fixture ${fixtureIdNum}:`, err.message);
            }
        }

        const response = {
            fixtureId: matchData.fixture.id,
            leagueId: matchData.league.id,
            league: matchData.league.name,
            leagueLogo: matchData.league.logo,
            country: matchData.league.country,
            date: matchData.fixture.date,
            displayDate,
            score, // { home: 1, away: 2 } or null
            status: currentStatus.short || "NS",
            venue: matchData.fixture.venue?.name || "Unknown venue",

            tip: (fixtureDoc.predictionTip === "OV1.5" || fixtureDoc.predictionTip === "UN3.5") ? fixtureDoc.predictionTip : null,

            homeTeam: {
                id: matchData.teams.home.id,
                name: matchData.teams.home.name,
                logo: matchData.teams.home.logo,
                form: homeData.form,
                last5Matches: homeData.last5Matches,
                allMatches: homeData.allMatches || [], // Full history (20)
            },

            awayTeam: {
                id: matchData.teams.away.id,
                name: matchData.teams.away.name,
                logo: matchData.teams.away.logo,
                form: awayData.form,
                last5Matches: awayData.last5Matches,
                allMatches: awayData.allMatches || [], // Full history (20)
            },

            h2h: h2hData,

            // Rich Live & Match Data
            events: events,
            lineups: lineups,
            injuries: fixtureDoc.injuries || [],
            statistics: statistics,
        };

        // Fetch Standings (with cache, fallback, and on-demand sync)
        response.standings = await getLeagueStandings(
            matchData.league.id,
            matchData.league.season,
            matchData.league.name
        );

        response.isVip = false;

        return response;

    } catch (error) {
        console.error("Error in getFixtureById:", error);
        throw error;
    }
};

export const getLeagueStandings = async (leagueId, season, leagueName = "") => {
    if (!leagueId) return [];

    try {
        // 1. Check exact league + season in Mongo
        let doc = await Standing.findOne({
            "league.id": leagueId,
            "league.season": season,
        }).lean();

        if (doc && Array.isArray(doc.standings) && doc.standings.length > 0) {
            return doc.standings;
        }

        // 2. If not in DB yet and API_KEY is available, fetch on-demand and cache
        if (!doc && process.env.API_KEY && !isQuotaBlocked()) {
            try {
                const targetSeason = season || new Date().getFullYear();
                const stdRes = await axios.get("https://v3.football.api-sports.io/standings", {
                    params: {
                        league: leagueId,
                        season: targetSeason,
                    },
                    headers: { "x-apisports-key": process.env.API_KEY },
                    timeout: 4000,
                });

                const apiErr = noteApiResponse(stdRes.data);
                if (!apiErr) {
                    const lData = stdRes.data?.response?.[0]?.league;
                    if (lData && Array.isArray(lData.standings) && lData.standings.length > 0) {
                        const newStanding = {
                            league: {
                                id: lData.id,
                                name: lData.name,
                                country: lData.country,
                                logo: lData.logo,
                                flag: lData.flag,
                                season: lData.season,
                            },
                            standings: lData.standings,
                        };

                        await Standing.findOneAndUpdate(
                            { "league.id": leagueId, "league.season": targetSeason },
                            newStanding,
                            { upsert: true }
                        );
                        return lData.standings;
                    } else {
                        // Record empty array in DB so we don't query API repeatedly on every request
                        await Standing.findOneAndUpdate(
                            { "league.id": leagueId, "league.season": targetSeason },
                            {
                                league: { id: leagueId, name: leagueName, season: targetSeason },
                                standings: [],
                            },
                            { upsert: true }
                        );
                    }
                }
            } catch (apiErr) {
                console.warn(`[Standings] On-demand API fetch failed for league ${leagueId} season ${season}:`, apiErr.message);
            }
        }

        // 3. Fallback: Query latest available season with valid standings for this league
        const fallbackDoc = await Standing.findOne({
            "league.id": leagueId,
            "standings.0": { $exists: true },
        }).sort({ "league.season": -1 }).lean();

        if (fallbackDoc && Array.isArray(fallbackDoc.standings) && fallbackDoc.standings.length > 0) {
            return fallbackDoc.standings;
        }

        return [];
    } catch (err) {
        console.error(`[Standings] Error resolving standings for league ${leagueId}:`, err.message);
        return [];
    }
};

export const getTopTrends = async () => {
    try {
        const now = new Date();
        const upcoming = await Fixture.find({
            "fixture.fixture.date": { $gte: now.toISOString() },
            predictionTip: { $in: ["OV1.5", "UN3.5"] }
        }, { fixtureId: 1 }).lean();

        if (!upcoming || upcoming.length === 0) {
            return [];
        }

        const shuffled = upcoming.sort(() => 0.5 - Math.random());
        const selected = shuffled.slice(0, 7);

        const hydrated = await Promise.all(
            selected.map(item => getFixtureById(item.fixtureId).catch(err => {
                console.error(`Error hydrating fixture ${item.fixtureId}:`, err);
                return null;
            }))
        );

        return hydrated.filter(item => item !== null);
    } catch (error) {
        console.error("Error in getTopTrends service:", error);
        throw error;
    }
};

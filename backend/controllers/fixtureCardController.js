import { getFixturesGroupedByLeague, getLiveFixturesGroupedByLeague } from "../services/fixtureCardService.js";

export async function fetchFixtureCardsByDate(req, res) {
  try {
    const { date } = req.query;
    if (!date) {
      return res.status(400).json({ error: "Date parameter is required (YYYY-MM-DD)" });
    }

    const fixtures =
      date === "live"
        ? await getLiveFixturesGroupedByLeague({ allFixtures: true })
        : await getFixturesGroupedByLeague(date);

    // Calculate total leagues for statistics/meta
    const totalLeagues = fixtures.length;

    res.json({
      date,
      totalLeagues,
      fixtures
    });
  } catch (err) {
    console.error("❌ Error fetching fixture cards:", err);
    res.status(500).json({ error: "Server error" });
  }
}

export async function fetchLiveFixtureCards(req, res) {
  try {
    const allFixtures = req.query.all === "1" || req.query.all === "true";
    const fixtures = await getLiveFixturesGroupedByLeague({ allFixtures });
    const totalLeagues = fixtures.length;
    res.json({
      totalLeagues,
      fixtures
    });
  } catch (err) {
    console.error("❌ Error fetching live fixture cards:", err);
    res.status(500).json({ error: "Server error" });
  }
}



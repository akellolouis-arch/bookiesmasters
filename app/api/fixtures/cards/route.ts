import { NextResponse } from 'next/server';
import { getFixturesGroupedByLeague, getLiveFixturesGroupedByLeague } from '@/backend/services/fixtureCardService';
import dbConnect from '@/lib/mongoose';


export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date') || new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });

    await dbConnect();

    let fixtures = [];
    if (date === 'live') {
      fixtures = await getLiveFixturesGroupedByLeague({ allFixtures: true });
    } else {
      fixtures = await getFixturesGroupedByLeague(date);
    }

    const isLive = date === 'live';
    const todayStr = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
    const twoDaysAgoStr = new Date(Date.now() - 2 * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
    const isOldPast = !isLive && date < twoDaysAgoStr;
    const isToday = !isLive && date === todayStr;

    const cacheHeader = (isLive || isToday)
      ? 'public, s-maxage=45, stale-while-revalidate=60'
      : isOldPast
      ? 'public, s-maxage=86400, stale-while-revalidate=86400'
      : 'public, s-maxage=180, stale-while-revalidate=300';

    return NextResponse.json(
      { date, fixtures },
      {
        headers: {
          'Cache-Control': cacheHeader,
        },
      }
    );
  } catch (error) {
    console.error("Error fetching fixture cards:", error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

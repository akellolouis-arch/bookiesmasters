import FixturesList from "@/components/fixtures/FixturesList";
import TopTrends from "@/components/home/TopTrends";
import {
  buildAffiliatePlacementPlan,
  selectUniqueAffiliateBanners,
} from "@/lib/affiliateBannerPlan";
import { getFixturesGroupedByLeague } from "@/backend/services/fixtureCardService";
import dbConnect from "@/lib/mongoose";
import { Suspense } from "react";

export const revalidate = 60; // Cache fixtures for 60 seconds at Edge

export async function generateMetadata({ params }: { params: Promise<{ date?: string }> }) {
  const resolvedParams = await params;
  const date = resolvedParams.date || new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });

  const d = new Date(date);
  const isValidDate = !isNaN(d.getTime());
  const readableDate = isValidDate
    ? d.toLocaleDateString("en-US", { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : date;

  return {
    title: `All Fixtures for ${readableDate} | BookiesMasters`,
    description: `Get all football fixtures and livescores for matches on ${readableDate}.`,
  };
}

export default async function FixturesPage({
  params,
}: {
  params: Promise<{ date?: string }>;
}) {
  const resolvedParams = await params;
  let date = resolvedParams.date;

  if (!date) {
    date = new Date().toLocaleDateString("en-CA", {
      timeZone: "Africa/Nairobi",
    });
  }

  let initialData: any[] = [];
  let rawFixtures: any[] | null = null;

  const base = process.env.NEXT_PUBLIC_API_URL;
  if (base) {
    try {
      const res = await fetch(`${base}/api/fixtures/cards?date=${date}`, {
        signal: AbortSignal.timeout(8000),
        next: { revalidate: 60 },
      });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.fixtures)) {
          rawFixtures = json.fixtures;
        }
      }
    } catch (err) {
      console.warn(`⚠️ Render fixtures fetch failed for ${date}, falling back to DB:`, err);
    }
  }

  if (!rawFixtures) {
    try {
      await dbConnect();
      rawFixtures = await getFixturesGroupedByLeague(date);
    } catch (error) {
      console.error("❌ Error fetching fixtures in Server Component:", error);
    }
  }

  if (rawFixtures && Array.isArray(rawFixtures)) {
    initialData = rawFixtures
      .map((f: any) => ({
        id: f.league.id,
        name: f.league.name,
        logo: f.league.logo,
        country: f.league.country,
        matches: f.matches,
      }))
      .filter((league: any) => league.matches.length > 0);
  }

  const initialMatchCount = initialData.reduce(
    (acc: number, league: any) => acc + (league.matches?.length || 0),
    0
  );
  const initialPlan = buildAffiliatePlacementPlan(
    initialMatchCount,
    selectUniqueAffiliateBanners(date),
    true
  );

  return (
    <Suspense fallback={null}>
      <FixturesList initialData={initialData} initialDate={date}>
        <Suspense fallback={<div className="h-20 w-full" />}>
          <TopTrends
            showTopBanner={false}
            showMiddleBanner={true}
            middleBanner={initialPlan.trendsMiddleBanner}
          />
        </Suspense>
      </FixturesList>
    </Suspense>
  );
}

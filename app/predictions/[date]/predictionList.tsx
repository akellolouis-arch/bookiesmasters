"use client";

import Image from "next/image";
import Link from "next/link";
import FixtureCard from "@/components/FixtureCard";
import Loader from "@/components/Loader";
import Footer from "@/components/Footer";
import DateNavigator from "@/components/DateNavigator";
import OneXBetBanner from "@/components/OneXBetBanner";
import BottomNavTabs from "@/components/BottomNavTabs";
import RandomAffiliateBanner, {
  AffiliateBannerProvider,
  buildAffiliatePlacementPlan,
  useAffiliateDeck,
} from "@/components/RandomAffiliateBanner";
import { Fragment, useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronRight } from "lucide-react";

export interface Team {
  id: number;
  name: string;
  logo: string;
}

export interface Odds {
  home: string | null;
  draw: string | null;
  away: string | null;
  bttsYes?: string | null;
  bttsNo?: string | null;
  over15?: string | null;
  under35?: string | null;
}

export interface FixtureCardProps {
  fixtureId: number;
  status: string;
  kickoffTime?: string;
  score: string | null;
  league: { id: number; name: string; logo: string; country: string };
  homeTeam: Team;
  awayTeam: Team;
  odds: Odds;
  prediction?: string | null;
}

export interface LeagueGroup {
  id: number;
  name: string;
  logo: string;
  country: string;
  matches: FixtureCardProps[];
}

interface PredictionsListProps {
  initialData: LeagueGroup[];
  initialDate: string;
  children?: React.ReactNode;
}

export default function PredictionsList({
  initialData = [],
  initialDate,
  children,
}: PredictionsListProps) {
  const searchParams = useSearchParams();
  const query = (searchParams.get("q") || "").trim().toLowerCase();

  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [fixtures, setFixtures] = useState<LeagueGroup[]>(initialData);
  const [isFetching, setIsFetching] = useState(false);
  const isFirstRender = useRef(true);
  const bannerDeck = useAffiliateDeck(selectedDate);

  useEffect(() => {
    setSelectedDate(initialDate);
    setFixtures(initialData);
  }, [initialDate, initialData]);

  // Sync back/forward browser navigation buttons
  useEffect(() => {
    const handlePopState = () => {
      const parts = window.location.pathname.split("/");
      const dateFromPath = parts[parts.length - 1];
      if (dateFromPath && (dateFromPath === "live" || dateFromPath.match(/^\d{4}-\d{2}-\d{2}$/))) {
        setSelectedDate(dateFromPath);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Fetch prediction cards on date change & keep live/today scores fresh
  useEffect(() => {
    let isCancelled = false;
    let lastFetchTime = Date.now();
    const kenyaToday = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
    const isLiveView = selectedDate === "live";
    const isTodayView = selectedDate === kenyaToday;
    const isVolatileView = isLiveView || isTodayView;
    const apiBase = process.env.NEXT_PUBLIC_API_URL;

    async function fetchPredictions({ silent = false } = {}) {
      if (!silent) setIsFetching(true);
      try {
        if (!apiBase) return;
        const apiUrl = isLiveView
          ? `${apiBase}/api/fixtures/live`
          : `${apiBase}/api/predictions/cards?date=${selectedDate}`;

        const res = await fetch(apiUrl, isVolatileView ? { cache: "no-store" } : undefined);
        const data = await res.json();
        const rawFixtures = data?.fixtures || [];
        lastFetchTime = Date.now();

        if (!isCancelled && Array.isArray(rawFixtures)) {
          const mapped: LeagueGroup[] = rawFixtures
            .map((f: any) => {
              if (f.league) {
                return {
                  id: f.league.id,
                  name: f.league.name,
                  logo: f.league.logo,
                  country: f.league.country,
                  matches: f.matches ?? [],
                };
              }
              return f as LeagueGroup;
            })
            .filter((league: LeagueGroup) => league.matches && league.matches.length > 0);

          setFixtures(mapped);
        }
      } catch (err) {
        console.error("⚠️ Error fetching predictions for date:", selectedDate, err);
      } finally {
        if (!silent && !isCancelled) setIsFetching(false);
      }
    }

    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (initialData.length > 0) {
        if (isVolatileView) {
          fetchPredictions({ silent: true });
        }
      } else {
        fetchPredictions();
      }
    } else {
      fetchPredictions();
    }

    let intervalId: ReturnType<typeof setInterval> | null = null;
    const handleVisibilityChange = () => {
      if (
        isVolatileView &&
        document.visibilityState === "visible" &&
        Date.now() - lastFetchTime >= 45_000
      ) {
        fetchPredictions({ silent: true });
      }
    };

    if (isVolatileView) {
      intervalId = setInterval(() => {
        if (document.visibilityState === "visible") {
          fetchPredictions({ silent: true });
        }
      }, 60_000);
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    return () => {
      isCancelled = true;
      if (intervalId) clearInterval(intervalId);
      if (isVolatileView) {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      }
    };
  }, [selectedDate]);

  // Filter fixtures by searched team name
  let safeData: LeagueGroup[] = fixtures;
  if (query) {
    safeData = safeData
      .map((league) => ({
        ...league,
        matches: league.matches.filter((match: FixtureCardProps) => {
          const home = match.homeTeam?.name?.toLowerCase() || "";
          const away = match.awayTeam?.name?.toLowerCase() || "";
          return home.includes(query) || away.includes(query);
        }),
      }))
      .filter((league) => league.matches.length > 0);
  }

  const totalMatchesCount = safeData.reduce(
    (acc, league) => acc + (league.matches?.length || 0),
    0
  );

  const plan = buildAffiliatePlacementPlan(
    totalMatchesCount,
    bannerDeck,
    Boolean(children)
  );
  const { topBanner, inlineByMatchNumber, preChildrenBanners, footerBanners } = plan;

  return (
    <div className="w-full">
      {/* 1XBET Banner just after Navbar */}
      <OneXBetBanner />

      {/* Date Navigator Bar just after 1XBET Banner */}
      <DateNavigator date={selectedDate} onDateSelect={(newDate) => setSelectedDate(newDate)} />

      {/* Predictions and Fixtures tabs below Date Navigator */}
      <BottomNavTabs />

      {/* Main Predictions Layout Container */}
      <div className="w-full md:max-w-2xl lg:max-w-2xl mx-auto sm:px-1 md:px-4 min-h-[50vh] flex flex-col">
        {topBanner && <RandomAffiliateBanner entry={topBanner} />}

        {/* Smooth Fade & Pop Predictions Container */}
        <div className={`transition-opacity duration-200 ${isFetching ? "opacity-35 pointer-events-none" : "opacity-100"}`}>
          {(!safeData || safeData.length === 0) ? (
            !query ? (
              <div className="bg-white rounded-none py-4 px-4 text-center border border-gray-200 mt-2 flex items-center justify-center">
                <p className="text-gray-400 text-xs font-normal">No predictions found for this date.</p>
              </div>
            ) : (
              <p className="text-center py-4 text-gray-400 text-xs font-normal">
                {selectedDate === "live"
                  ? `No live fixture for "${query}".`
                  : `No fixtures for "${query}" on this date.`}
              </p>
            )
          ) : (
            (() => {
              let globalIdx = 0;
              return safeData.map((league, idx) => (
                <div key={league.id || idx}>
                  {/* League Header */}
                  <Link
                    href={league.id ? `/league/${league.id}` : "#"}
                    className="flex items-center justify-between gap-1 bg-gray-100 hover:bg-gray-200/80 py-1 px-1 shadow-xs border border-gray-200 border-b-0 transition-colors group cursor-pointer"
                    title={`View ${league.name} standings, fixtures & top scorers`}
                  >
                    <div className="flex items-center gap-1.5 w-full min-w-0">
                      {league.logo && (
                        <Image
                          src={league.logo}
                          alt={league.name}
                          width={16}
                          height={16}
                          className="w-4 h-4 flex-shrink-0 drop-shadow-xs"
                          unoptimized
                        />
                      )}
                      <div className="flex flex-col truncate w-full leading-tight">
                        <span className="font-bold text-[11px] text-teal-800 tracking-wide truncate group-hover:text-teal-900 transition-colors">
                          {league.name}
                        </span>
                        <span className="text-[9px] text-gray-500 font-normal capitalize tracking-wider truncate">
                          {league.country?.toLowerCase()}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-teal-700 transition-colors flex-shrink-0 mr-0.5" />
                  </Link>

                  <div className="flex flex-col">
                    {league.matches.map((fixture) => {
                      const currentIdx = globalIdx++;
                      const matchNumber = currentIdx + 1;
                      const inlineBanner = inlineByMatchNumber.get(matchNumber);
                      return (
                        <Fragment key={fixture.fixtureId}>
                          <FixtureCard {...fixture} index={currentIdx} />
                          {inlineBanner && <RandomAffiliateBanner entry={inlineBanner} />}
                        </Fragment>
                      );
                    })}
                  </div>
                </div>
              ));
            })()
          )}
        </div>

        {preChildrenBanners.map((banner, idx) => (
          <RandomAffiliateBanner key={`pre-children-${banner.brand}-${banner.variantId}-${idx}`} entry={banner} />
        ))}

        {/* Top Trends & Footer rendered in exact flow container */}
        {children && (
          <AffiliateBannerProvider plan={plan}>
            {children}
          </AffiliateBannerProvider>
        )}
        <div className="mt-auto">
          {footerBanners.map((banner, idx) => (
            <RandomAffiliateBanner key={`footer-${banner.brand}-${banner.variantId}-${idx}`} entry={banner} />
          ))}
          <Footer />
        </div>
      </div>
    </div>
  );
}

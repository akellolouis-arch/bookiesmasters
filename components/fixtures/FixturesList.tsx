"use client";

import Image from "next/image";
import Link from "next/link";
import Footer from "@/components/Footer";
import DateNavigator from "@/components/DateNavigator";
import OneXBetBanner from "@/components/OneXBetBanner";
import BottomNavTabs from "@/components/BottomNavTabs";
import RandomAffiliateBanner, {
  AffiliateBannerEntry,
  AffiliateBannerProvider,
  buildAffiliatePlacementPlan,
  selectUniqueAffiliateBanners,
} from "@/components/RandomAffiliateBanner";
import { Fragment, useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Calendar, ChevronRight } from "lucide-react";

export interface Team {
  id: number;
  name: string;
  logo: string;
}

export interface MatchItem {
  fixtureId: number;
  status: any;
  kickoffTime?: string;
  score: string | null;
  homeTeam: Team;
  awayTeam: Team;
  fixture?: any;
}

export interface LeagueGroup {
  id: number;
  name: string;
  logo: string;
  country: string;
  matches: MatchItem[];
}

interface FixturesListProps {
  initialData: LeagueGroup[];
  initialDate: string;
  children?: React.ReactNode;
}

export default function FixturesList({
  initialData = [],
  initialDate,
  children,
}: FixturesListProps) {
  const searchParams = useSearchParams();
  const query = (searchParams.get("q") || "").trim().toLowerCase();

  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [fixtures, setFixtures] = useState<LeagueGroup[]>(initialData);
  const [isFetching, setIsFetching] = useState(false);
  const initialMatchCount = initialData.reduce(
    (acc, league) => acc + (league.matches?.length || 0),
    0
  );
  const [bannerDeck, setBannerDeck] = useState<AffiliateBannerEntry[]>(() =>
    selectUniqueAffiliateBanners(initialMatchCount, false)
  );
  const isFirstRender = useRef(true);

  useEffect(() => {
    setSelectedDate(initialDate);
    setFixtures(initialData);
  }, [initialDate, initialData]);

  // Sync browser back/forward buttons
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

  // Fetch all fixtures on date change & keep live/today scores fresh via Render backend first
  useEffect(() => {
    let isCancelled = false;
    let lastFetchTime = Date.now();
    const kenyaToday = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
    const isLiveView = selectedDate === "live";
    const isTodayView = selectedDate === kenyaToday;
    const isVolatileView = isLiveView || isTodayView;
    const renderBase = process.env.NEXT_PUBLIC_API_URL;

    async function fetchFixtures({ silent = false } = {}) {
      if (!silent) setIsFetching(true);
      try {
        const localUrl = isLiveView
          ? `/api/fixtures/live`
          : `/api/fixtures/cards?date=${selectedDate}`;
        const renderUrl = !isLiveView && renderBase
          ? `${renderBase}/api/fixtures/cards?date=${selectedDate}`
          : null;

        let res: Response | null = null;
        if (renderUrl) {
          try {
            res = await fetch(renderUrl);
            if (!res.ok) res = null;
          } catch {
            res = null;
          }
        }
        if (!res) {
          res = await fetch(localUrl);
        }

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
        console.error("⚠️ Error fetching fixtures for date:", selectedDate, err);
      } finally {
        if (!silent && !isCancelled) setIsFetching(false);
      }
    }

    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (initialData.length > 0) {
        if (isVolatileView) {
          fetchFixtures({ silent: true });
        }
      } else {
        fetchFixtures();
      }
    } else {
      fetchFixtures();
    }

    let intervalId: ReturnType<typeof setInterval> | null = null;
    const handleVisibilityChange = () => {
      if (
        isVolatileView &&
        document.visibilityState === "visible" &&
        Date.now() - lastFetchTime >= 45_000
      ) {
        fetchFixtures({ silent: true });
      }
    };

    if (isVolatileView) {
      intervalId = setInterval(() => {
        if (document.visibilityState === "visible") {
          fetchFixtures({ silent: true });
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
        matches: league.matches.filter((match) => {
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

  useEffect(() => {
    setBannerDeck(selectUniqueAffiliateBanners(totalMatchesCount, true));
  }, [selectedDate, totalMatchesCount]);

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

      {/* Main Layout Container */}
      <div className="w-full md:max-w-2xl lg:max-w-2xl mx-auto sm:px-1 md:px-4 min-h-[50vh] flex flex-col">
        {topBanner && <RandomAffiliateBanner entry={topBanner} />}

        <div className={`transition-opacity duration-200 ${isFetching ? "opacity-35 pointer-events-none" : "opacity-100"}`}>
          {(!safeData || safeData.length === 0) ? (
            !query ? (
              <div className="bg-white rounded-none p-8 text-center border border-gray-200 space-y-2 mt-2 min-h-[220px] flex flex-col justify-center items-center">
                <div className="text-gray-400 flex justify-center">
                  <Calendar size={28} />
                </div>
                <p className="text-gray-600 text-sm font-medium">No fixtures found for this date.</p>
                <p className="text-gray-500 text-xs max-w-md">Check another date using the navigator above.</p>
              </div>
            ) : (
              <p className="text-center py-8 text-gray-500">
                No fixtures found for "{query}".
              </p>
            )
          ) : (
            (() => {
              let fixtureCounter = 0;
              return safeData.map((league, idx) => (
                <div key={league.id || idx}>
                  {/* League Header */}
                  <Link
                    href={league.id ? `/league/${league.id}` : "#"}
                    className="flex items-center justify-between gap-1 bg-gray-100 hover:bg-gray-200/80 py-1 px-1 shadow-xs border border-gray-200 border-b-0 mt-2 transition-colors group cursor-pointer"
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

                  {/* Match Cards List (Without Prediction Badges) */}
                  <div className="flex flex-col">
                    {league.matches.map((match) => {
                      fixtureCounter += 1;
                      const slotBanner = inlineByMatchNumber.get(fixtureCounter) || null;

                      const home = match.homeTeam;
                      const away = match.awayTeam;
                      const statusObj = match.fixture?.fixture?.status || match.status;
                      const rawStatus = typeof statusObj === "string" ? statusObj : (statusObj?.short || "NS");
                      const elapsed = typeof statusObj === "object" ? statusObj?.elapsed : null;
                      const isLive = ["1H", "HT", "2H", "ET", "BT", "P", "LIVE", "INT"].includes(rawStatus) || (typeof rawStatus === "string" && rawStatus.includes("'"));

                      const displayStatus = (["1H", "2H", "ET", "LIVE", "INT"].includes(rawStatus) && elapsed !== null && elapsed !== undefined && elapsed > 0)
                        ? `${elapsed}'`
                        : rawStatus;

                      const scoreStr = match.score ? match.score.replace(" - ", "-") : "-";

                      return (
                        <Fragment key={match.fixtureId}>
                          <Link
                            href={`/prediction/${match.fixtureId}`}
                            className="block bg-white border border-gray-200 rounded-none py-1 px-1.5 sm:py-1.5 sm:px-2 hover:border-teal-400 hover:bg-gray-50/70 transition-all duration-300 flex flex-col text-inherit cursor-pointer"
                          >
                            {/* Matchup Header */}
                            <div className="grid grid-cols-[1fr_auto_1fr] items-center w-full mb-1 gap-1">
                              {/* HOME TEAM */}
                              <div className="flex items-center justify-end gap-1.5 min-w-0">
                                <span className="font-medium text-[11px] sm:text-[12px] truncate text-gray-800 capitalize text-right">
                                  {home?.name}
                                </span>
                                {home?.logo && (
                                  <Image
                                    src={home.logo}
                                    alt={home?.name || ""}
                                    width={14}
                                    height={14}
                                    className="w-3.5 h-3.5 object-contain shrink-0"
                                    unoptimized
                                  />
                                )}
                              </div>

                              {/* KICKOFF / VS CENTER BOX */}
                              <span className="text-[9px] sm:text-[10px] font-bold text-gray-500 px-2 shrink-0 text-center min-w-[32px]">
                                {match.kickoffTime || "VS"}
                              </span>

                              {/* AWAY TEAM */}
                              <div className="flex items-center justify-start gap-1.5 min-w-0">
                                {away?.logo && (
                                  <Image
                                    src={away.logo}
                                    alt={away?.name || ""}
                                    width={14}
                                    height={14}
                                    className="w-3.5 h-3.5 object-contain shrink-0"
                                    unoptimized
                                  />
                                )}
                                <span className="font-medium text-[11px] sm:text-[12px] truncate text-gray-800 capitalize text-left">
                                  {away?.name}
                                </span>
                              </div>
                            </div>

                            {/* BOTTOM STRIP (Status & Score Only, No Predictions) */}
                            <div className="w-full flex items-center justify-between mt-1">
                              {/* LEFT: STATUS CONTAINER */}
                              <div className="flex-1 flex justify-start">
                                <div
                                  className={`px-2 py-0.5 bg-gray-100 rounded-lg text-[10px] font-bold uppercase leading-none tracking-widest ${
                                    isLive ? "text-red-500 animate-pulse" : "text-gray-500"
                                  }`}
                                >
                                  {displayStatus}
                                </div>
                              </div>

                              {/* MIDDLE: SCORE CONTAINER */}
                              <div className="flex shrink-0 justify-center px-2">
                                <div
                                  className={`px-2 py-0.5 bg-gray-100 rounded-lg text-[10px] font-bold leading-none tracking-widest ${
                                    isLive ? "text-red-500 animate-pulse" : "text-gray-500"
                                  }`}
                                >
                                  {scoreStr}
                                </div>
                              </div>

                              {/* RIGHT: EMPTY SPACER (No Prediction) */}
                              <div className="flex-1 flex justify-end" />
                            </div>
                          </Link>

                          {slotBanner && (
                            <RandomAffiliateBanner
                              key={`affiliate-${slotBanner.brand}-${slotBanner.variantId}`}
                              entry={slotBanner}
                            />
                          )}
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

        {children && (
          <AffiliateBannerProvider plan={plan}>
            {children}
          </AffiliateBannerProvider>
        )}

        <div className="mt-auto">
          {footerBanners.map((banner, idx) => (
            <RandomAffiliateBanner key={`footer-${banner.brand}-${banner.variantId}-${idx}`} entry={banner} />
          ))}
        </div>
      </div>

      <Footer />
    </div>
  );
}

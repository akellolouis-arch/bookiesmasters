"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import ParipesaBanner from "@/components/ParipesaBanner";
import MegapariBanner from "@/components/MegapariBanner";
import MelbetBanner from "@/components/MelbetBanner";
import {
  AFFILIATE_BANNER_POOL,
  buildAffiliatePlacementPlan,
  buildSectionBannerPlacement,
  selectUniqueAffiliateBanners,
} from "@/lib/affiliateBannerPlan";
import type {
  AffiliateBannerEntry,
  AffiliateBrand,
  AffiliatePlacementPlan,
  SectionPlacement,
} from "@/lib/affiliateBannerPlan";

export {
  AFFILIATE_BANNER_POOL,
  buildAffiliatePlacementPlan,
  buildSectionBannerPlacement,
  selectUniqueAffiliateBanners,
};
export type {
  AffiliateBannerEntry,
  AffiliateBrand,
  AffiliatePlacementPlan,
  SectionPlacement,
};

/**
 * Deterministic SSR-safe hook returning a unique 3-brand deck rotated by `seedKey`.
 */
export function useAffiliateDeck(seedKey: string | number = "default"): AffiliateBannerEntry[] {
  return useMemo(() => selectUniqueAffiliateBanners(seedKey), [seedKey]);
}

// External pub/sub store so streamed <Suspense> Server Component slots (e.g. TopTrends)
// stay synchronized even when parent client state changes after date navigation or search.
let liveSyncedPlan: AffiliatePlacementPlan | null = null;
const planListeners = new Set<() => void>();

function subscribeLivePlan(listener: () => void) {
  planListeners.add(listener);
  return () => {
    planListeners.delete(listener);
  };
}

function getLivePlanSnapshot(): AffiliatePlacementPlan | null {
  return liveSyncedPlan;
}

const AffiliateBannerContext = createContext<AffiliatePlacementPlan | null>(null);

export function AffiliateBannerProvider({
  plan,
  children,
}: {
  plan: AffiliatePlacementPlan;
  children: React.ReactNode;
}) {
  useEffect(() => {
    liveSyncedPlan = plan;
    planListeners.forEach((l) => l());
    return () => {
      liveSyncedPlan = null;
      planListeners.forEach((l) => l());
    };
  }, [plan]);

  return (
    <AffiliateBannerContext.Provider value={plan}>
      {children}
    </AffiliateBannerContext.Provider>
  );
}

/**
 * Renders an affiliate banner for a named slot (such as inside Server Component
 * children like <TopTrends />), coordinating with any surrounding provider.
 */
export function AffiliateSlotBanner({
  slot,
  fallback = null,
  className,
}: {
  slot: "trends-top" | "trends-middle";
  fallback?: AffiliateBannerEntry | null;
  className?: string;
}) {
  const contextPlan = useContext(AffiliateBannerContext);
  const syncedPlan = useSyncExternalStore(
    subscribeLivePlan,
    getLivePlanSnapshot,
    () => null
  );
  const activePlan = syncedPlan ?? contextPlan;
  const entry = activePlan
    ? slot === "trends-top"
      ? activePlan.trendsTopBanner
      : activePlan.trendsMiddleBanner
    : fallback;

  if (!entry) return null;

  return (
    <div className={className}>
      <RandomAffiliateBanner entry={entry} />
    </div>
  );
}

/**
 * Wraps an ordered list of non-empty content sections, evenly interleaving
 * Paripesa, Melbet, and Megapari across the whole page and placing one
 * banner strictly right before the provided footer element.
 */
export function AffiliateDistributedSections({
  sections,
  seedKey = "default",
  className = "",
  sectionsClassName = "",
  bannerContainerClassName = "w-full",
  preFooterClassName = "w-full mt-4",
  footer,
}: {
  sections: React.ReactNode[];
  seedKey?: string | number;
  className?: string;
  sectionsClassName?: string;
  bannerContainerClassName?: string;
  preFooterClassName?: string;
  footer?: React.ReactNode;
}) {
  const deck = useAffiliateDeck(seedKey);
  const validSections = sections.filter(
    (s) => s !== null && s !== undefined && s !== false
  );
  const { topBanner, afterSection, footerBanner } = buildSectionBannerPlacement(
    validSections.length,
    deck
  );

  return (
    <div className={className}>
      <div className={sectionsClassName}>
        {topBanner && (
          <div className={bannerContainerClassName}>
            <RandomAffiliateBanner entry={topBanner} />
          </div>
        )}
        {validSections.map((section, idx) => {
          const bannerAfter = afterSection.get(idx);
          return (
            <React.Fragment key={idx}>
              {section}
              {bannerAfter && (
                <div className={bannerContainerClassName}>
                  <RandomAffiliateBanner entry={bannerAfter} />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
      {footerBanner && (
        <div className={preFooterClassName}>
          <RandomAffiliateBanner entry={footerBanner} />
        </div>
      )}
      {footer}
    </div>
  );
}

export default function RandomAffiliateBanner({ entry }: { entry: AffiliateBannerEntry }) {
  if (entry.brand === "paripesa") {
    return <ParipesaBanner variantId={entry.variantId} />;
  }
  if (entry.brand === "megapari") {
    return <MegapariBanner variantId={entry.variantId} />;
  }
  return <MelbetBanner />;
}

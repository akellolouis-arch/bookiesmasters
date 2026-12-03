"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import ParipesaBanner from "@/components/ParipesaBanner";
import MegapariBanner from "@/components/MegapariBanner";
import MelbetBanner from "@/components/MelbetBanner";

export type AffiliateBrand = "paripesa" | "megapari" | "melbet";

export type AffiliateBannerEntry =
  | { brand: "paripesa"; variantId: string }
  | { brand: "megapari"; variantId: string }
  | { brand: "melbet"; variantId: "melbet_bonus_100" };

const MELBET_BANNERS: AffiliateBannerEntry[] = [
  { brand: "melbet", variantId: "melbet_bonus_100" },
];

const MEGAPARI_BANNERS: AffiliateBannerEntry[] = [
  { brand: "megapari", variantId: "megapari_yamal" },
];

const PARIPESA_BANNERS: AffiliateBannerEntry[] = [
  { brand: "paripesa", variantId: "paripesa_bonus" },
];

export const AFFILIATE_BANNER_POOL: AffiliateBannerEntry[] = [
  ...PARIPESA_BANNERS,
  ...MEGAPARI_BANNERS,
  ...MELBET_BANNERS,
];

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Selects a deduplicated set of affiliate banners guaranteeing all three brands
 * (Paripesa, Megapari, Melbet). Deterministic when `randomize` is false (SSR-safe).
 */
export function selectUniqueAffiliateBanners(
  _totalMatches = 0,
  randomize = true
): AffiliateBannerEntry[] {
  const melbet = randomize ? shuffleArray(MELBET_BANNERS) : [...MELBET_BANNERS];
  const megapari = randomize ? shuffleArray(MEGAPARI_BANNERS) : [...MEGAPARI_BANNERS];
  const paripesa = randomize ? shuffleArray(PARIPESA_BANNERS) : [...PARIPESA_BANNERS];

  const guaranteed: AffiliateBannerEntry[] = [paripesa[0], melbet[0], megapari[0]];
  return randomize ? shuffleArray(guaranteed) : guaranteed;
}

/**
 * Hydration-safe hook that yields an array containing Paripesa, Melbet, and Megapari,
 * rendered deterministically on SSR and shuffled on mount / key changes.
 */
export function useAffiliateDeck(resetKey?: string | number): AffiliateBannerEntry[] {
  const [deck, setDeck] = useState<AffiliateBannerEntry[]>(() =>
    selectUniqueAffiliateBanners(0, false)
  );

  useEffect(() => {
    setDeck(selectUniqueAffiliateBanners(0, true));
  }, [resetKey]);

  return deck;
}

export interface AffiliatePlacementPlan {
  topBanner: AffiliateBannerEntry | null;
  inlineByMatchNumber: Map<number, AffiliateBannerEntry>;
  preChildrenBanners: AffiliateBannerEntry[];
  trendsTopBanner: AffiliateBannerEntry | null;
  trendsMiddleBanner: AffiliateBannerEntry | null;
  footerBanners: AffiliateBannerEntry[];
}

/**
 * Distributes Paripesa, Melbet, and Megapari evenly across the entire page
 * (matches, empty states, and TopTrends children) while guaranteeing:
 * 1) No two adjacent banners share the same spot or brand.
 * 2) All 3 brands appear on every page.
 * 3) Exactly 1 banner always renders directly before <Footer />.
 */
export function buildAffiliatePlacementPlan(
  totalMatches: number,
  deck: AffiliateBannerEntry[],
  hasChildren: boolean
): AffiliatePlacementPlan {
  const inlineByMatchNumber = new Map<number, AffiliateBannerEntry>();
  const preChildrenBanners: AffiliateBannerEntry[] = [];
  let topBanner: AffiliateBannerEntry | null = null;
  let trendsMiddleBanner: AffiliateBannerEntry | null = null;
  let footerBanners: AffiliateBannerEntry[] = [];

  if (!deck || deck.length === 0) {
    return {
      topBanner,
      inlineByMatchNumber,
      preChildrenBanners,
      trendsTopBanner: null,
      trendsMiddleBanner,
      footerBanners,
    };
  }

  if (hasChildren) {
    if (totalMatches === 0) {
      preChildrenBanners.push(deck[0]);
      trendsMiddleBanner = deck[1 % deck.length];
      footerBanners = [deck[2 % deck.length]];
    } else if (totalMatches <= 10) {
      inlineByMatchNumber.set(Math.ceil(totalMatches / 2), deck[0]);
      trendsMiddleBanner = deck[1 % deck.length];
      footerBanners = [deck[2 % deck.length]];
    } else {
      const inlineCount = Math.min(
        totalMatches - 1,
        Math.max(2, Math.floor(totalMatches / 9))
      );
      for (let k = 1; k <= inlineCount; k++) {
        const targetMatchNum = Math.round((k * totalMatches) / (inlineCount + 1));
        inlineByMatchNumber.set(targetMatchNum, deck[(k - 1) % deck.length]);
      }
      trendsMiddleBanner = deck[inlineCount % deck.length];
      footerBanners = [deck[(inlineCount + 1) % deck.length]];
    }

    return {
      topBanner,
      inlineByMatchNumber,
      preChildrenBanners,
      trendsTopBanner: null,
      trendsMiddleBanner,
      footerBanners,
    };
  }

  // Without children (e.g., /live or /fixtures/live)
  if (totalMatches === 0) {
    topBanner = deck[0];
    preChildrenBanners.push(deck[1 % deck.length]);
    footerBanners = [deck[2 % deck.length]];
  } else if (totalMatches === 1 || totalMatches === 2) {
    topBanner = deck[0];
    inlineByMatchNumber.set(1, deck[1 % deck.length]);
    footerBanners = [deck[2 % deck.length]];
  } else {
    const inlineCount = Math.min(
      totalMatches - 1,
      Math.max(2, Math.floor(totalMatches / 9))
    );
    for (let k = 1; k <= inlineCount; k++) {
      const targetMatchNum = Math.round((k * totalMatches) / (inlineCount + 1));
      inlineByMatchNumber.set(targetMatchNum, deck[(k - 1) % deck.length]);
    }
    footerBanners = [deck[inlineCount % deck.length]];
  }

  return {
    topBanner,
    inlineByMatchNumber,
    preChildrenBanners,
    trendsTopBanner: null,
    trendsMiddleBanner,
    footerBanners,
  };
}

const AffiliateBannerContext = createContext<AffiliatePlacementPlan | null>(null);

export function AffiliateBannerProvider({
  plan,
  children,
}: {
  plan: AffiliatePlacementPlan;
  children: React.ReactNode;
}) {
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
  fallback,
  className,
}: {
  slot: "trends-top" | "trends-middle";
  fallback: AffiliateBannerEntry;
  className?: string;
}) {
  const plan = useContext(AffiliateBannerContext);
  const entry =
    slot === "trends-top"
      ? plan?.trendsTopBanner ?? fallback
      : plan?.trendsMiddleBanner ?? fallback;

  if (!entry) return null;

  return (
    <div className={className}>
      <RandomAffiliateBanner entry={entry} />
    </div>
  );
}

export interface SectionPlacement {
  topBanner: AffiliateBannerEntry | null;
  afterSection: Map<number, AffiliateBannerEntry>;
  footerBanner: AffiliateBannerEntry | null;
}

/**
 * Computes evenly spaced banner positions for a list of N content sections
 * plus a guaranteed banner immediately before <Footer />.
 */
export function buildSectionBannerPlacement(
  sectionCount: number,
  deck: AffiliateBannerEntry[]
): SectionPlacement {
  const afterSection = new Map<number, AffiliateBannerEntry>();
  if (!deck || deck.length === 0) {
    return { topBanner: null, afterSection, footerBanner: null };
  }

  const footerBanner = deck[deck.length - 1];

  if (sectionCount >= 3) {
    const idx0 = Math.floor((sectionCount - 1) / 3);
    const idx1 = Math.floor((2 * (sectionCount - 1)) / 3);
    afterSection.set(idx0, deck[0]);
    if (deck.length > 1 && idx1 !== idx0 && idx1 < sectionCount - 1) {
      afterSection.set(idx1, deck[1]);
    }
    return { topBanner: null, afterSection, footerBanner };
  }

  if (sectionCount === 2) {
    afterSection.set(0, deck[1 % deck.length]);
    return { topBanner: deck[0], afterSection, footerBanner };
  }

  if (sectionCount === 1) {
    return { topBanner: deck[0], afterSection, footerBanner };
  }

  return { topBanner: null, afterSection, footerBanner };
}

/**
 * Wraps an ordered list of non-empty content sections, evenly interleaving
 * Paripesa, Melbet, and Megapari across the whole page and placing one
 * banner strictly right before the provided footer element.
 */
export function AffiliateDistributedSections({
  sections,
  className = "",
  sectionsClassName = "",
  bannerContainerClassName = "w-full",
  preFooterClassName = "w-full mt-4",
  footer,
}: {
  sections: React.ReactNode[];
  className?: string;
  sectionsClassName?: string;
  bannerContainerClassName?: string;
  preFooterClassName?: string;
  footer?: React.ReactNode;
}) {
  const deck = useAffiliateDeck();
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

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

function hashSeed(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

/**
 * Returns a deduplicated 3-banner array containing Paripesa, Melbet, and Megapari,
 * deterministically rotated by `seed` so SSR, streamed <Suspense> boundaries,
 * and client hydration always agree without duplicating any brand.
 */
export function selectUniqueAffiliateBanners(
  seed: string | number = "default",
  _randomize = false
): AffiliateBannerEntry[] {
  const base: AffiliateBannerEntry[] = [
    PARIPESA_BANNERS[0],
    MELBET_BANNERS[0],
    MEGAPARI_BANNERS[0],
  ];
  const offset = hashSeed(String(seed)) % base.length;
  return [
    base[offset],
    base[(offset + 1) % base.length],
    base[(offset + 2) % base.length],
  ];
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
 * 1) Each banner appears at most once on the page.
 * 2) No two adjacent banners share the same spot or brand.
 * 3) One banner always renders directly before <Footer />.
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
      if (deck[1]) trendsMiddleBanner = deck[1];
      if (deck[2]) footerBanners = [deck[2]];
    } else if (totalMatches <= 24) {
      inlineByMatchNumber.set(Math.ceil(totalMatches / 2), deck[0]);
      if (deck[1]) trendsMiddleBanner = deck[1];
      if (deck[2]) footerBanners = [deck[2]];
    } else {
      inlineByMatchNumber.set(Math.ceil(totalMatches / 2), deck[0]);
      if (deck[1]) preChildrenBanners.push(deck[1]);
      if (deck[2]) footerBanners = [deck[2]];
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

  // Without children (e.g., /live or /fixtures/live): show each banner at most once
  if (totalMatches === 0) {
    topBanner = deck[0];
    if (deck[1]) preChildrenBanners.push(deck[1]);
    if (deck[2]) footerBanners = [deck[2]];
  } else if (totalMatches === 1 || totalMatches === 2) {
    topBanner = deck[0];
    if (deck[1]) inlineByMatchNumber.set(1, deck[1]);
    if (deck[2]) footerBanners = [deck[2]];
  } else {
    const inlineCount = Math.min(totalMatches - 1, Math.max(0, deck.length - 1));
    for (let k = 1; k <= inlineCount; k++) {
      const targetMatchNum = Math.round((k * totalMatches) / (inlineCount + 1));
      inlineByMatchNumber.set(targetMatchNum, deck[k - 1]);
    }
    if (deck[inlineCount]) {
      footerBanners = [deck[inlineCount]];
    }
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

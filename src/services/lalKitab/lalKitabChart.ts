/**
 * Lal Kitab chart frame — FIXED ARIES.
 * Aries is house 1 for every chart; the lagna is ignored. See
 * docs/accuracy/LAL_KITAB.md §2 and §8 (mistake 1: reading a Vedic
 * kundali and applying Lal Kitab remedies to it).
 *
 * No numeric strength is emitted. The previous service invented
 * percentages; this frame emits a categorical condition only.
 */

export const RASHIS = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
] as const;

export type Rashi = (typeof RASHIS)[number];
export type LalKitabHouse = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export type Graha =
  | 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter'
  | 'Venus' | 'Saturn' | 'Rahu' | 'Ketu';

export const GRAHAS: readonly Graha[] = [
  'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu',
];

export type Condition = 'pakka' | 'good' | 'neutral' | 'care' | 'debilitated';

/** Pakka Ghar (1952 text). Mars, Jupiter and Saturn hold more than one. */
export const PAKKA_GHAR: Readonly<Record<Graha, readonly LalKitabHouse[]>> = {
  Sun: [1], Moon: [4], Mars: [3, 8], Mercury: [7], Jupiter: [2, 5, 9, 11, 12],
  Venus: [7], Saturn: [8, 10], Rahu: [12], Ketu: [6],
};

/** Andha (blind) houses — the planet cannot see out of these. */
export const ANDHA_HOUSES: Readonly<Record<Graha, readonly LalKitabHouse[]>> = {
  Sun: [7], Moon: [8], Mars: [8], Mercury: [2], Jupiter: [6],
  Venus: [6, 8], Saturn: [3], Rahu: [9], Ketu: [3],
};

/** Debilitation houses (1952 text). Separate axis from Andha — do not merge. */
export const DEBILITATED_HOUSES: Readonly<Record<Graha, readonly LalKitabHouse[]>> = {
  Sun: [7], Moon: [8], Mars: [4], Mercury: [12], Jupiter: [10],
  Venus: [6], Saturn: [1], Rahu: [9, 12], Ketu: [3, 6],
};

/** Exaltation houses (1952 text). A positive flag, orthogonal to condition. */
export const EXALTED_HOUSES: Readonly<Record<Graha, readonly LalKitabHouse[]>> = {
  Sun: [1], Moon: [2], Mars: [10], Mercury: [6], Jupiter: [4],
  Venus: [12], Saturn: [7], Rahu: [3, 6], Ketu: [9, 12],
};

/** Houses the text calls good, per planet. */
export const GOOD_HOUSES: Readonly<Record<Graha, readonly LalKitabHouse[]>> = {
  Sun: [1, 5, 9, 11, 12], Moon: [1, 2, 4, 7, 9], Mars: [1, 3, 5, 9, 10],
  Mercury: [1, 2, 4, 6, 7], Jupiter: [1, 2, 4, 5, 9, 12], Venus: [2, 3, 4, 7, 12],
  Saturn: [2, 3, 7, 8, 10, 11], Rahu: [1, 3, 4, 6], Ketu: [1, 6, 9, 12],
};

/** Houses needing care, per planet. */
export const CARE_HOUSES: Readonly<Record<Graha, readonly LalKitabHouse[]>> = {
  Sun: [6, 7, 8, 10], Moon: [6, 8, 10, 11, 12], Mars: [4, 8],
  Mercury: [3, 8, 9, 10, 12], Jupiter: [6, 7, 10], Venus: [1, 6, 9, 10],
  Saturn: [1, 4, 5, 6], Rahu: [5, 7, 8, 9, 11, 12], Ketu: [3, 4, 5, 8],
};

/** What each graha stands for as a person. Serve the person. */
export const SIGNIFICATORS: Readonly<Record<Graha, { en: string; hi: string }>> = {
  Sun: { en: 'father', hi: 'पिता' },
  Moon: { en: 'mother', hi: 'माता' },
  Mars: { en: 'brothers', hi: 'भाई' },
  Mercury: { en: 'sister, daughter, bua', hi: 'बहन, बेटी, बुआ' },
  Jupiter: { en: 'father, grandfather, guru', hi: 'पिता, दादा, गुरु' },
  Venus: { en: 'wife', hi: 'पत्नी' },
  Saturn: { en: 'uncles, workers', hi: 'चाचा, कर्मचारी' },
  Rahu: { en: 'in-laws', hi: 'ससुराल' },
  Ketu: { en: 'son, maternal uncle, dog', hi: 'पुत्र, मामा, कुत्ता' },
};

/** Scapegoat pairs: a troubled graha makes its companion pay. */
export const SCAPEGOAT: Readonly<Partial<Record<Graha, Graha>>> = {
  Sun: 'Jupiter', Jupiter: 'Ketu', Venus: 'Saturn',
};

export interface LalKitabPlacement {
  readonly graha: Graha;
  readonly house: LalKitabHouse;
  readonly rashi: Rashi;
  readonly longitude: number;
  readonly condition: Condition;
  readonly isPakka: boolean;
  readonly isAndha: boolean;
  readonly isDebilitated: boolean;
  readonly isExalted: boolean;
  readonly significator: { en: string; hi: string };
  /** Companion to remedy first, when this placement needs repair. */
  readonly companion: Graha | null;
}

export interface LalKitabChart {
  readonly placements: readonly LalKitabPlacement[];
  /** Sun in 1, 5 or 11 ripens the whole chart. */
  readonly isBaalig: boolean;
  readonly scapegoatHits: readonly { victim: Graha; payer: Graha }[];
}

const clampHouse = (n: number): LalKitabHouse =>
  ((((Math.round(n) - 1) % 12) + 12) % 12 + 1) as LalKitabHouse;

/** Fixed Aries: house = floor(longitude / 30) + 1. Lagna never enters. */
export function houseOfLongitude(longitude: number): LalKitabHouse {
  const lon = ((longitude % 360) + 360) % 360;
  return clampHouse(Math.floor(lon / 30) + 1);
}

export function rashiOfLongitude(longitude: number): Rashi {
  return RASHIS[houseOfLongitude(longitude) - 1]!;
}

function conditionOf(graha: Graha, house: LalKitabHouse): Condition {
  if (DEBILITATED_HOUSES[graha].includes(house)) return 'debilitated';
  if (PAKKA_GHAR[graha].includes(house)) return 'pakka';
  if (CARE_HOUSES[graha].includes(house)) return 'care';
  if (GOOD_HOUSES[graha].includes(house)) return 'good';
  return 'neutral';
}

/** Nearest same-sign companion by longitude, used by the ilaaj-graha-saathi rule. */
function companionOf(
  graha: Graha,
  house: LalKitabHouse,
  all: readonly { graha: Graha; house: LalKitabHouse; longitude: number }[],
  longitude: number,
): Graha | null {
  const beside = all.filter((p) => p.house === house && p.graha !== graha);
  if (beside.length === 0) return null;
  // Same house means the same 30-degree span, so plain distance is circular-safe.
  let best: { graha: Graha; distance: number } | null = null;
  for (const p of beside) {
    const distance = Math.abs(p.longitude - longitude);
    if (!best || distance < best.distance) best = { graha: p.graha, distance };
  }
  return best?.graha ?? null;
}

export function buildLalKitabChart(
  input: readonly { graha: Graha; longitude: number }[],
): LalKitabChart {
  const seen = new Set<Graha>();
  for (const p of input) {
    if (seen.has(p.graha)) throw new Error(`duplicate graha: ${p.graha}`);
    seen.add(p.graha);
  }

  const placed = input.map((p) => ({
    graha: p.graha,
    house: houseOfLongitude(p.longitude),
    longitude: p.longitude,
  }));

  const placements: LalKitabPlacement[] = input.map((p) => {
    const house = houseOfLongitude(p.longitude);
    const condition = conditionOf(p.graha, house);
    return {
      graha: p.graha,
      house,
      rashi: rashiOfLongitude(p.longitude),
      longitude: p.longitude,
      condition,
      isPakka: PAKKA_GHAR[p.graha].includes(house),
      isAndha: ANDHA_HOUSES[p.graha].includes(house),
      isDebilitated: DEBILITATED_HOUSES[p.graha].includes(house),
      isExalted: EXALTED_HOUSES[p.graha].includes(house),
      significator: SIGNIFICATORS[p.graha],
      companion:
        condition === 'debilitated' || condition === 'care'
          ? companionOf(p.graha, house, placed, p.longitude)
          : null,
    };
  });

  const scapegoatHits = placements
    .filter((p) => p.condition === 'debilitated' || p.condition === 'care')
    .flatMap((p) => {
      const payer = SCAPEGOAT[p.graha];
      return payer ? [{ victim: p.graha, payer }] : [];
    });

  return {
    placements,
    isBaalig: placements.some((p) => p.graha === 'Sun' && [1, 5, 11].includes(p.house)),
    scapegoatHits,
  };
}

/**
 * Test/fixture helper: build a chart from graha -> house numbers.
 * Houses are fixed; the second argument is accepted for call-site symmetry
 * with lagna-based builders and intentionally unused — the lagna never enters.
 */
export function buildChart(
  houses: Partial<Record<Graha, number>>,
  _lagna?: string,
): LalKitabChart {
  const input = GRAHAS.flatMap((graha) => {
    const house = houses[graha];
    if (house === undefined) return [];
    const h = (((Math.round(house) - 1) % 12) + 12) % 12 + 1;
    // mid-sign longitude: any value inside the house's 30-degree span works
    return [{ graha, longitude: (h - 1) * 30 + 15 }];
  });
  return buildLalKitabChart(input);
}

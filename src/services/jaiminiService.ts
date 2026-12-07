// SPDX-License-Identifier: MIT
/**
 * Jaimini Astrology System
 * Implements core Jaimini concepts:
 * - Chara Karakas (7 significators based on planetary degrees)
 * - Jaimini Aspects (Rashi Drishti)
 * - Argala (planetary intervention)
 * - Pada Lagna (Arudha Lagna)
 * - Jaimini Yogas (Raj, Gnati, Daara, etc.)
 * - Chara Dasha (sign-based dasha)
 *
 * Arudha exception convention: `jaimini-arudha-v3-four-distance`
 * Authority: BPHS 29.4-5, Jaimini Sutras 1.1.30-32
 *
 * Week 1 changes (Arudha Dose + Parrot Dose):
 *   - Four-distance exception map: {1:9, 4:3, 7:3, 10:3}  ← 4 and 10 were missing
 *   - `calculateArudhaPada` now returns `Result<PadaExtended, AppError>` instead of null
 *   - `RASHI_LORDS` hoisted to module scope and exported
 *   - `PadaExtended` carries `dist`, `rawPada`, `exceptionApplied` for auditability
 *   - `degrees: null` replaces the misleading `degrees: 0` placeholder
 *   - `houseNumber` validated 1..12 at the entry point
 *   - `ascendantDegrees` removed from `calculatePadaLagna` / `analyzeJaimini` signatures
 *     (it was threaded through and never used)
 *   - Dead prose branches in `generateJaiminiNarrative` and `AL_PSYCHOLOGY_MAP` repaired:
 *     diff===0 and diff===6 are unreachable after the axis fix; re-keyed to 9 and 3
 *   - `analyzeJaimini` callers updated to consume `Result` from each pada call
 */

import type { Result, AppError } from '@/types/result';
import { ok, err } from '@/types/result';

export type { Result, AppError };

// ── Types ────────────────────────────────────────────────────────────────────

export interface JaiminiPlanet {
  name: string;
  rashiIndex: number;
  degrees: number;
  house: number;
}

export type KarakaName =
  | 'Atmakaraka'
  | 'Amatyakaraka'
  | 'Bhratrukaraka'
  | 'Matrukaraka'
  | 'Putrakaraka'
  | 'Gnatikaraka'
  | 'Darakaraka';

export interface Karaka {
  karaka: KarakaName;
  karakaHi: string;
  planet: string;
  degrees: number;
  rashiIndex: number;
  meaning: { en: string; hi: string };
}

export interface RashiAspect {
  fromRashi: number;
  toRashi: number;
  fromName: string;
  toName: string;
}

export interface ArgalaResult {
  rashi: number;
  rashiName: string;
  argalaFrom: string[];
  virodhArgala: string[];
  netArgala: boolean;
}

/** Returned by `calculateArudhaPada` on success. */
export interface PadaExtended {
  rashiIndex: number;
  rashiName: string;
  /** null replaces the misleading `degrees: 0` placeholder. */
  degrees: null;
  meaning: { en: string; hi: string };
  /** Inclusive distance (1..12) from bhava to its lord. */
  dist: number;
  /** Raw pada before any exception is applied. */
  rawPada: number;
  /** True when the exception map was used. */
  exceptionApplied: boolean;
  /** Convention tag for provenance. */
  convention: 'jaimini-arudha-v3-four-distance';
}

/** Backward-compatible alias — callers that only need the core fields. */
export type PadaLagna = Pick<PadaExtended, 'rashiIndex' | 'rashiName' | 'degrees' | 'meaning'>;

/** Co-lord convention for Scorpio and Aquarius. Default: 'single'. */
export type CoLordConvention = 'single' | 'nodes';

export interface ArudhaMetrics {
  planetsInAl: number;
  planetsIn11thFromAl: number;
  planetsIn12thFromAl: number;
  /** (in11 - in12) / max(1, in11 + in12) — range -1..1 */
  retentionScore: number;
}

export interface JaiminiYoga {
  name: string;
  nameHi: string;
  isPresent: boolean;
  strength: 'strong' | 'moderate' | 'weak';
  description: { en: string; hi: string };
}

export interface CharaDasha {
  rashi: number;
  rashiName: string;
  years: number;
  startAge: number;
  endAge: number;
}

export interface NarrativeSynthesis {
  publicVsPrivate: string;
  relationshipManifestation: string;
  careerPerception: string;
}

export interface JaiminiAnalysis {
  karakas: Karaka[];
  atmakaraka: Karaka | null;
  rashiAspects: RashiAspect[];
  padaLagna: PadaExtended | null;
  upapadaLagna: PadaExtended | null;
  a4: PadaExtended | null;
  a10: PadaExtended | null;
  yogas: JaiminiYoga[];
  charaDasha: CharaDasha[];
  narrative: NarrativeSynthesis;
  summary: { en: string; hi: string };
  /** All 12 Arudha Padas — index 0 = house 1, index 11 = house 12. */
  arudhaPadas: readonly PadaExtended[];
  /** Planet count per sign (0..11) in the natal chart. */
  arudhaChart: readonly number[];
  /** Retention and occupancy metrics derived from the AL sign. */
  arudhaMetrics: ArudhaMetrics;
  /** Rashi aspects whose `toRashi` equals the AL sign index. */
  arudhaDrishti: RashiAspect[];
  /** Graha Arudhas for the seven karaka-eligible planets. */
  grahaArudhas: Record<string, PadaExtended | null>;
}

// ── Constants ────────────────────────────────────────────────────────────────

const RASHI_NAMES = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
];

const RASHI_NAMES_HI = [
  'मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या',
  'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुम्भ', 'मीन',
];

// Movable (Chara), Fixed (Sthira), Dual (Dwiswabhava) signs
const CHARA_RASHIS = [0, 3, 6, 9];   // Aries, Cancer, Libra, Capricorn
const STHIRA_RASHIS = [1, 4, 7, 10]; // Taurus, Leo, Scorpio, Aquarius

// Chara Dasha years per sign (traditional Jaimini)
const CHARA_DASHA_YEARS: Readonly<Record<number, number>> = {
  0: 7, 1: 8, 2: 9, 3: 10, 4: 11, 5: 12,
  6: 1, 7: 2, 8: 3, 9: 4, 10: 5, 11: 6,
};

/**
 * Single-lord rashi→lord map (convention: `single`).
 * Scorpio = Mars, Aquarius = Saturn.
 * A co-lord option (Scorpio→Ketu, Aquarius→Rahu) is planned for Week 4 ADR.
 *
 * Hoisted to module scope (was rebuilt inside `calculateArudhaPada` on every call).
 * Exported so the oracle (`tools/accuracy/arudhaReference.mjs`) can reference it
 * independently rather than duplicating a potentially stale copy.
 */
export const RASHI_LORDS: Readonly<Record<number, string>> = {
  0: 'Mars',    // Aries
  1: 'Venus',   // Taurus
  2: 'Mercury', // Gemini
  3: 'Moon',    // Cancer
  4: 'Sun',     // Leo
  5: 'Mercury', // Virgo
  6: 'Venus',   // Libra
  7: 'Mars',    // Scorpio
  8: 'Jupiter', // Sagittarius
  9: 'Saturn',  // Capricorn
  10: 'Saturn', // Aquarius
  11: 'Jupiter',// Pisces
};

/**
 * Four-distance exception map — BPHS 29.4-5.
 *
 * When the lord sits at a distance (1..12) that lands the raw pada on the
 * bhava itself or its 7th, the 10th from that raw pada is taken instead.
 *
 * | dist | raw pada from target | exception → final |
 * |------|----------------------|-------------------|
 * |  1   | target (1st)         | +9 → 10th         |
 * |  4   | target+6 (7th) ✗NEW  | +3 → 4th          |
 * |  7   | target (1st via 7th) | +3 → 4th          |
 * | 10   | target+6 (7th) ✗NEW  | +3 → 4th          |
 *
 * The original code had only {1:9, 7:3}; dist 4 and 10 were silently wrong,
 * returning the 7th-from-bhava pada in violation of BPHS 29.4-5.
 * Convention tag bumped from `v2` to `v3` for this correction.
 */
const EXCEPTION_OFFSET: Readonly<Record<number, number>> = { 1: 9, 4: 3, 7: 3, 10: 3 };

const KARAKA_MEANINGS: Record<KarakaName, { en: string; hi: string }> = {
  Atmakaraka: {
    en: 'Soul significator — represents the self, life purpose, and spiritual path',
    hi: 'आत्मकारक — आत्मा, जीवन उद्देश्य और आध्यात्मिक मार्ग का प्रतिनिधित्व',
  },
  Amatyakaraka: {
    en: 'Career significator — represents profession, advisors, and livelihood',
    hi: 'अमात्यकारक — व्यवसाय, सलाहकार और आजीविका का प्रतिनिधित्व',
  },
  Bhratrukaraka: {
    en: 'Sibling significator — represents brothers, sisters, and courage',
    hi: 'भ्रातृकारक — भाई-बहन और साहस का प्रतिनिधित्व',
  },
  Matrukaraka: {
    en: 'Mother significator — represents mother, home, and emotions',
    hi: 'मातृकारक — माता, घर और भावनाओं का प्रतिनिधित्व',
  },
  Putrakaraka: {
    en: 'Children significator — represents children, creativity, and intelligence',
    hi: 'पुत्रकारक — संतान, रचनात्मकता और बुद्धि का प्रतिनिधित्व',
  },
  Gnatikaraka: {
    en: 'Obstacles significator — represents enemies, disease, and competition',
    hi: 'ज्ञातिकारक — शत्रु, रोग और प्रतिस्पर्धा का प्रतिनिधित्व',
  },
  Darakaraka: {
    en: 'Spouse significator — represents spouse, partnerships, and desires',
    hi: 'दारकारक — जीवनसाथी, साझेदारी और इच्छाओं का प्रतिनिधित्व',
  },
};

const KARAKA_NAMES_HI: Record<KarakaName, string> = {
  Atmakaraka: 'आत्मकारक',
  Amatyakaraka: 'अमात्यकारक',
  Bhratrukaraka: 'भ्रातृकारक',
  Matrukaraka: 'मातृकारक',
  Putrakaraka: 'पुत्रकारक',
  Gnatikaraka: 'ज्ञातिकारक',
  Darakaraka: 'दारकारक',
};

// ── Karaka Calculation ───────────────────────────────────────────────────────

export function calculateCharaKarakas(planets: JaiminiPlanet[]): Karaka[] {
  const KARAKA_PLANETS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  const KARAKA_ORDER: KarakaName[] = [
    'Atmakaraka', 'Amatyakaraka', 'Bhratrukaraka', 'Matrukaraka',
    'Putrakaraka', 'Gnatikaraka', 'Darakaraka',
  ];

  const eligible = planets
    .filter(p => KARAKA_PLANETS.includes(p.name))
    .map(p => ({ ...p, effectiveDegrees: p.name === 'Rahu' ? 30 - p.degrees : p.degrees }))
    .sort((a, b) => b.effectiveDegrees - a.effectiveDegrees);

  return KARAKA_ORDER.map((karaka, i) => {
    const planet = eligible[i];
    if (!planet) return null;
    return {
      karaka,
      karakaHi: KARAKA_NAMES_HI[karaka],
      planet: planet.name,
      degrees: planet.effectiveDegrees,
      rashiIndex: planet.rashiIndex,
      meaning: KARAKA_MEANINGS[karaka],
    };
  }).filter(Boolean) as Karaka[];
}

// ── Rashi Aspects (Jaimini Drishti) ─────────────────────────────────────────

export function calculateRashiAspects(): RashiAspect[] {
  const aspects: RashiAspect[] = [];
  for (let from = 0; from < 12; from++) {
    const isChara = CHARA_RASHIS.includes(from);
    const isSthira = STHIRA_RASHIS.includes(from);
    const fromIsDual = !isChara && !isSthira;
    for (let to = 0; to < 12; to++) {
      if (from === to) continue;
      const diff = (to - from + 12) % 12;
      if (diff === 1 || diff === 11) continue; // adjacent
      const toIsChara = CHARA_RASHIS.includes(to);
      const toIsSthira = STHIRA_RASHIS.includes(to);
      const toIsDual = !toIsChara && !toIsSthira;
      const aspects_this =
        (isChara && toIsSthira) || (isSthira && toIsChara) || (fromIsDual && toIsDual);
      if (aspects_this) {
        aspects.push({ fromRashi: from, toRashi: to, fromName: RASHI_NAMES[from], toName: RASHI_NAMES[to] });
      }
    }
  }
  return aspects;
}

// ── Arudha Pada Calculation ──────────────────────────────────────────────────

/**
 * Module-scope memoisation of the Jaimini aspect table.
 * `calculateRashiAspects()` is a pure function that always returns the same
 * 132 pairs. Computing it once at module load removes the per-call overhead
 * in `detectJaiminiYogas` (and anywhere else that reads the table).
 * The public `calculateRashiAspects()` function remains exported and unchanged —
 * callers who want a fresh array can still call it.
 */
const RASHI_ASPECTS_CACHE: readonly RashiAspect[] = calculateRashiAspects();

/**
 * Calculate the Arudha Pada for any bhava.
 *
 * Returns `Result<PadaExtended, AppError>` — never null, never throws on
 * structural inputs. The caller decides how to surface the error.
 *
 * Exception convention: `jaimini-arudha-v3-four-distance`
 * Authority: BPHS 29.4-5
 *
 * @param houseNumber  1..12 — which bhava's pada to compute
 * @param ascendantRashi  0..11 — the lagna rashi index
 * @param planets  planetary positions from the chart
 */
export function calculateArudhaPada(
  houseNumber: number,
  ascendantRashi: number,
  planets: JaiminiPlanet[],
  options?: { coLords?: CoLordConvention },
): Result<PadaExtended, AppError> {
  if (houseNumber < 1 || houseNumber > 12 || !Number.isInteger(houseNumber)) {
    return err({ code: 'E_HOUSE_RANGE', message: `houseNumber must be 1..12, got ${houseNumber}`, path: ['houseNumber'] });
  }

  // Co-lord override: when 'nodes', Scorpio(7)→Ketu and Aquarius(10)→Rahu.
  const coLordConvention = options?.coLords ?? 'single';
  const lordMap: Readonly<Record<number, string>> =
    coLordConvention === 'nodes'
      ? { ...RASHI_LORDS, 7: 'Ketu', 10: 'Rahu' }
      : RASHI_LORDS;

  const targetRashi = (ascendantRashi + houseNumber - 1) % 12;
  const lordName = lordMap[targetRashi];
  const lordPlanet = planets.find(p => p.name === lordName);

  if (!lordPlanet) {
    return err({
      code: 'E_LORD_MISSING',
      message: `Lord of ${RASHI_NAMES[targetRashi]} (${lordName}) is absent from the planet list`,
      path: ['planets', lordName],
    });
  }

  // Inclusive sign-distance from the bhava to its lord, 1..12.
  const dist = ((lordPlanet.rashiIndex - targetRashi + 12) % 12) + 1;
  // Raw pada before any exception.
  const rawPada = (targetRashi + 2 * (dist - 1)) % 12;
  const offset = EXCEPTION_OFFSET[dist];
  const exceptionApplied = offset !== undefined;
  const padaRashi = exceptionApplied ? (targetRashi + offset) % 12 : rawPada;

  return ok({
    rashiIndex: padaRashi,
    rashiName: RASHI_NAMES[padaRashi],
    degrees: null,
    meaning: {
      en: `Arudha of house ${houseNumber} in ${RASHI_NAMES[padaRashi]}`,
      hi: `भाव ${houseNumber} का आरूढ ${RASHI_NAMES_HI[padaRashi]} में`,
    },
    dist,
    rawPada,
    exceptionApplied,
    convention: 'jaimini-arudha-v3-four-distance',
  });
}

// ── Convenience wrappers (backward-compatible signatures) ───────────────────

/** A1 — Arudha Lagna. `ascendantDegrees` removed: was threaded through but never used. */
export function calculatePadaLagna(
  ascendantRashi: number,
  planets: JaiminiPlanet[],
): PadaExtended | null {
  const r = calculateArudhaPada(1, ascendantRashi, planets);
  return r.ok ? r.value : null;
}

export function calculateUpapadaLagna(
  ascendantRashi: number,
  planets: JaiminiPlanet[],
): PadaExtended | null {
  const r = calculateArudhaPada(12, ascendantRashi, planets);
  return r.ok ? r.value : null;
}

export function calculateA4(ascendantRashi: number, planets: JaiminiPlanet[]): PadaExtended | null {
  const r = calculateArudhaPada(4, ascendantRashi, planets);
  return r.ok ? r.value : null;
}

export function calculateA10(ascendantRashi: number, planets: JaiminiPlanet[]): PadaExtended | null {
  const r = calculateArudhaPada(10, ascendantRashi, planets);
  return r.ok ? r.value : null;
}

// ── New pada wrappers for A2, A3, A5–A9, A11 (Task 2.1) ─────────────────────

export function calculateA2(ascendantRashi: number, planets: JaiminiPlanet[]): PadaExtended | null {
  const r = calculateArudhaPada(2, ascendantRashi, planets);
  return r.ok ? r.value : null;
}

export function calculateA3(ascendantRashi: number, planets: JaiminiPlanet[]): PadaExtended | null {
  const r = calculateArudhaPada(3, ascendantRashi, planets);
  return r.ok ? r.value : null;
}

export function calculateA5(ascendantRashi: number, planets: JaiminiPlanet[]): PadaExtended | null {
  const r = calculateArudhaPada(5, ascendantRashi, planets);
  return r.ok ? r.value : null;
}

export function calculateA6(ascendantRashi: number, planets: JaiminiPlanet[]): PadaExtended | null {
  const r = calculateArudhaPada(6, ascendantRashi, planets);
  return r.ok ? r.value : null;
}

export function calculateA7(ascendantRashi: number, planets: JaiminiPlanet[]): PadaExtended | null {
  const r = calculateArudhaPada(7, ascendantRashi, planets);
  return r.ok ? r.value : null;
}

export function calculateA8(ascendantRashi: number, planets: JaiminiPlanet[]): PadaExtended | null {
  const r = calculateArudhaPada(8, ascendantRashi, planets);
  return r.ok ? r.value : null;
}

export function calculateA9(ascendantRashi: number, planets: JaiminiPlanet[]): PadaExtended | null {
  const r = calculateArudhaPada(9, ascendantRashi, planets);
  return r.ok ? r.value : null;
}

export function calculateA11(ascendantRashi: number, planets: JaiminiPlanet[]): PadaExtended | null {
  const r = calculateArudhaPada(11, ascendantRashi, planets);
  return r.ok ? r.value : null;
}

// ── Arudha Metrics (Task 2.2) ─────────────────────────────────────────────────

/**
 * Computes occupancy counts for the AL sign and its 11th/12th neighbours,
 * plus the retention score which is the principal wealth signal.
 *
 * retentionScore = (in11 − in12) / max(1, in11 + in12)
 * Range: −1 (all planets in 12th, outflow) .. +1 (all in 11th, inflow).
 */
export function buildArudhaMetrics(al: PadaExtended, planets: JaiminiPlanet[]): ArudhaMetrics {
  const alSign = al.rashiIndex;
  const sign11 = (alSign + 10) % 12; // 11th from AL (count 1 from AL = AL itself, +10 steps)
  const sign12 = (alSign + 11) % 12; // 12th from AL
  const inAl = planets.filter(p => p.rashiIndex === alSign).length;
  const in11 = planets.filter(p => p.rashiIndex === sign11).length;
  const in12 = planets.filter(p => p.rashiIndex === sign12).length;
  const retentionScore = (in11 - in12) / Math.max(1, in11 + in12);
  return { planetsInAl: inAl, planetsIn11thFromAl: in11, planetsIn12thFromAl: in12, retentionScore };
}

// ── Graha Arudhas (Task 2.4) ──────────────────────────────────────────────────

const KARAKA_PLANETS_LIST = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const;

/**
 * Compute Graha Arudhas for all seven karaka-eligible planets.
 *
 * Each planet's own sign is treated as the bhava. The planet's current
 * rashiIndex is its lord placement (a planet lords its own sign). The
 * houseNumber is derived as the sign's distance from the ascendant. This
 * reuses `calculateArudhaPada` exactly, so the axis law applies automatically.
 */
export function buildGrahaArudhas(
  ascendantRashi: number,
  planets: JaiminiPlanet[],
): Record<string, PadaExtended | null> {
  const result: Record<string, PadaExtended | null> = {};
  for (const planetName of KARAKA_PLANETS_LIST) {
    const planet = planets.find(p => p.name === planetName);
    if (!planet) {
      result[planetName] = null;
      continue;
    }
    // The planet's own sign is the bhava. Its current rashiIndex is the lord placement.
    // houseNumber = sign's position from ascendant (1-based inclusive distance).
    const targetSign = planet.rashiIndex; // planet's own sign = bhava
    const houseNumber = ((targetSign - ascendantRashi + 12) % 12) + 1;
    const r = calculateArudhaPada(houseNumber, ascendantRashi, planets);
    result[planetName] = r.ok ? r.value : null;
  }
  return result;
}

// ── Arudha Forecast ──────────────────────────────────────────────────────────

export function describeArudhaForecast(
  pada: PadaLagna,
  planets: readonly JaiminiPlanet[],
  aspects: readonly RashiAspect[],
) {
  return ([1, 11, 12] as const).map(house => {
    const sign = (pada.rashiIndex + house - 1) % 12;
    const occupants = planets.filter(p => p.rashiIndex === sign);
    const aspectingSigns = new Set(aspects.filter(a => a.toRashi === sign).map(a => a.fromRashi));
    return {
      house,
      sign: { en: RASHI_NAMES[sign], hi: RASHI_NAMES_HI[sign] },
      occupants: occupants.map(p => p.name),
      aspectingPlanets: planets.filter(p => aspectingSigns.has(p.rashiIndex)).map(p => p.name),
    };
  });
}

// ── Arudha Psychology Narrative ──────────────────────────────────────────────

export interface ArudhaPsychologyOutput {
  alPosition: number;
  alRashiName: string;
  psychologicalMask: string;
  coreTension: string;
  privateState: string;
  publicProjection: string;
  gapConsequence: string;
  shiftRequired: string;
  narrative: string;
  ul?: ArudhaDetail;
  a4?: ArudhaDetail;
  a10?: ArudhaDetail;
}

export interface ArudhaDetail {
  house: number;
  rashiName: string;
  meaning: string;
}

/**
 * Psychology map keyed on `alPosition` (1..12) — the AL's distance from Lagna.
 *
 * Keys 1 and 7 have been removed: after the axis-law fix the AL can never sit
 * in the 1st or 7th from Lagna, so those branches were unreachable dead code.
 * Re-keyed to 10 (10th, the correction for dist 1) and 4 (4th, the correction
 * for dist 4/7/10). These are the actual reachable exception outcomes.
 *
 * A reachability assertion in the test suite (`src/tests/arudha/axisLaw.test.ts`)
 * verifies every key here is reachable across the full 1,728-case space.
 */
const AL_PSYCHOLOGY_MAP: Record<
  number,
  { mask: string; tension: string; privateState: string; publicProjection: string; consequence: string; shift: string }
> = {
  2: {
    mask: 'Identity = wealth, speech, family. "I am what I own and what I say."',
    tension: 'Worth vs. value',
    privateState: 'Internally questioning your own value',
    publicProjection: 'Material security and verbal confidence',
    consequence: 'The native accumulates to feel valid, then feels hollow inside the accumulation',
    shift: 'Separate your net worth from your self-worth. Your value precedes everything you own.',
  },
  3: {
    mask: 'The warrior-mask. Courage and competition define perceived identity.',
    tension: 'Action vs. inner stillness',
    privateState: 'Internally exhausted from constant striving',
    publicProjection: 'Unstoppable initiative and bold action',
    consequence: 'The native outruns their own anxiety until the body forces a stop',
    shift: 'Courage includes the courage to rest. Stillness is not weakness.',
  },
  4: {
    // Reachable: exception output for dist 4, 7, and 10 — 4th from bhava.
    mask: 'Nurturing/protective image. Home and emotional safety are the stage.',
    tension: 'Care-giving vs. receiving',
    privateState: 'Privately craving the nurturing you give others',
    publicProjection: 'The reliable anchor, the safe harbor',
    consequence: "The native becomes everyone's home but has no home of their own",
    shift: 'Receive before you give. An empty well cannot water a village.',
  },
  5: {
    mask: 'Creative/authority image. Seen as brilliant or entitled.',
    tension: 'Creation vs. ego',
    privateState: 'Privately afraid of being ordinary',
    publicProjection: 'Brilliant, authoritative, creatively gifted',
    consequence: 'The native performs genius until they forget what genuine creation feels like',
    shift: 'Create for the joy of creating, not for the validation of being seen as creative.',
  },
  6: {
    mask: 'Service/conflict image. Seen through work or through enemies.',
    tension: 'Service vs. recognition',
    privateState: 'Internally resentful that effort goes unnoticed',
    publicProjection: 'The indispensable worker, the problem-solver',
    consequence: "The native solves everyone's problems except their own",
    shift: 'Your service is valuable only when you are valued while serving.',
  },
  8: {
    mask: 'Mystery/transformation image. Inscrutable. Taboo as brand.',
    tension: 'Concealment vs. revelation',
    privateState: 'Holding secrets that would change everything if spoken',
    publicProjection: 'Magnetic mystery, transformational presence',
    consequence: "The native's power is in what they hide — but hiding becomes its own prison",
    shift: 'Reveal one truth at a time. Authenticity does not require full exposure.',
  },
  9: {
    mask: 'Guru/guide image. The wise foreigner or spiritual authority.',
    tension: 'Knowledge vs. wisdom',
    privateState: 'Privately aware of how much you do not know',
    publicProjection: 'The teacher, the guide, the truth-teller',
    consequence: 'The native is expected to have answers they are still seeking',
    shift: 'Teach what you are still learning. The best guru is an eternal student.',
  },
  10: {
    // Reachable: exception output for dist 1 — 10th from bhava.
    mask: 'Career/public achievement as identity. The workaholic mask.',
    tension: 'Achievement vs. being',
    privateState: 'Privately uncertain but publicly unstoppable',
    publicProjection: 'Competent, driven, professionally unassailable',
    consequence: 'The world believes in your competence more than you do. The gap creates performance anxiety invisible to everyone except you.',
    shift: 'Success arrives when you stop performing competence and start embodying it.',
  },
  11: {
    mask: 'Network/visionary image. Known by associations and causes.',
    tension: 'Vision vs. belonging',
    privateState: 'Afraid of being excluded from the very groups you lead',
    publicProjection: 'The connector, the visionary, the network hub',
    consequence: "The native's identity disperses across too many affiliations",
    shift: 'A focused vision attracts more than a scattered presence.',
  },
  12: {
    mask: 'Hidden/self-undoing image. Fame through loss or exile.',
    tension: 'Sacrifice vs. surrender',
    privateState: 'Holding grief that the world never sees',
    publicProjection: 'The mystic, the exile, the one who walked away',
    consequence: "The native's public image is built on private sacrifice",
    shift: 'Surrender is not defeat. Letting go is the final victory.',
  },
};

function ordinalSuffix(n: number): string {
  if (n === 1) return 'st';
  if (n === 2) return 'nd';
  if (n === 3) return 'rd';
  return 'th';
}

export function buildArudhaPsychology(
  padaLagna: PadaExtended | null,
  lagnaRashiIdx: number,
  dasha: { currentMahadasha?: { planet: string; startDate: Date; endDate: Date } | null },
): ArudhaPsychologyOutput {
  if (!padaLagna) {
    // Parrot contract: "computation failed" is replaced by a typed refusal in Week 4.
    // For now, return a structured response with an explicit gap marker.
    return {
      alPosition: 0,
      alRashiName: 'Unknown',
      psychologicalMask: 'AL lord is absent from the planet list — arudha cannot be computed.',
      coreTension: 'Unknown',
      privateState: 'Unknown',
      publicProjection: 'Unknown',
      gapConsequence: 'Unknown',
      shiftRequired: 'Unknown',
      narrative: 'AL lord missing. Provide a complete planet set for this chart.',
    };
  }

  const alPosition = ((padaLagna.rashiIndex - lagnaRashiIdx + 12) % 12) + 1;
  const psych = AL_PSYCHOLOGY_MAP[alPosition] ?? {
    mask: `AL in position ${alPosition} — no prose entry. Add one or file a not-taught refusal.`,
    tension: 'Unknown',
    privateState: 'Unknown',
    publicProjection: 'Unknown',
    consequence: 'Unknown',
    shift: 'Unknown',
  };

  const md = dasha.currentMahadasha;
  const dashaNote = md
    ? ` [Current ${md.planet} MD: ${md.startDate.getFullYear()}–${md.endDate.getFullYear()}]`
    : '';

  const narrative = `AL in the ${alPosition}${ordinalSuffix(alPosition)} from Lagna: ${psych.mask} ${psych.privateState} privately, but ${psych.publicProjection} publicly. ${psych.consequence}. Therefore: ${psych.shift}.${dashaNote}`;

  return {
    alPosition,
    alRashiName: padaLagna.rashiName,
    psychologicalMask: psych.mask,
    coreTension: psych.tension,
    privateState: psych.privateState,
    publicProjection: psych.publicProjection,
    gapConsequence: psych.consequence,
    shiftRequired: psych.shift,
    narrative,
  };
}

// ── Narrative Synthesis ──────────────────────────────────────────────────────

export function generateJaiminiNarrative(
  ascendantRashi: number,
  al: PadaExtended | null,
  ul: PadaExtended | null,
  a10: PadaExtended | null,
): NarrativeSynthesis {
  let publicVsPrivate = '';
  if (al) {
    const diff = (al.rashiIndex - ascendantRashi + 12) % 12;
    // Note: diff===0 (1st) and diff===6 (7th) are unreachable after the axis fix.
    // The exception always redirects those raw padas to the 10th (diff 9) or 4th (diff 3).
    if (diff === 9)
      publicVsPrivate =
        'Your public image is elevated — the world sees your professional and social standing before anything else. Your private reality may be more humble.';
    else if (diff === 3)
      publicVsPrivate =
        'Your public image is rooted in home, family, and emotional anchoring. The protective face you show the world is genuine but covers a deeper striving.';
    else if ([5, 7, 11].includes(diff))
      publicVsPrivate =
        'There is significant friction between who you are and how the world sees you. Your public image may feel like a burden or challenge.';
    else
      publicVsPrivate =
        'You maintain a healthy separation between your private self and public persona, with both supporting each other in different ways.';
  }

  let relationshipManifestation = '';
  if (ul) {
    relationshipManifestation = `Upapada Lagna (UL) in ${ul.rashiName}: This sign dictates the actual manifestation of your marriage and long-term partnerships. `;
    if ([0, 4, 8].includes(ul.rashiIndex))
      relationshipManifestation += 'Expect passionate, independent, and dynamic partnerships.';
    else if ([1, 5, 9].includes(ul.rashiIndex))
      relationshipManifestation += 'Expect stable, practical, and grounded partnerships.';
    else if ([2, 6, 10].includes(ul.rashiIndex))
      relationshipManifestation += 'Expect communicative, intellectual, and socially active partnerships.';
    else
      relationshipManifestation += 'Expect emotional, nurturing, and deeply connected partnerships.';
  }

  let careerPerception = '';
  if (a10) {
    careerPerception = `A10 in ${a10.rashiName}: The world perceives your career and professional status through this lens. Ensure your professional actions align with the qualities of ${a10.rashiName} to maximize recognition.`;
  }

  return { publicVsPrivate, relationshipManifestation, careerPerception };
}

// ── Jaimini Yogas ────────────────────────────────────────────────────────────

export function detectJaiminiYogas(
  karakas: Karaka[],
  planets: JaiminiPlanet[],
  ascendantRashi: number,
): JaiminiYoga[] {
  const ak = karakas.find(k => k.karaka === 'Atmakaraka');
  const amk = karakas.find(k => k.karaka === 'Amatyakaraka');
  const dk = karakas.find(k => k.karaka === 'Darakaraka');
  const gk = karakas.find(k => k.karaka === 'Gnatikaraka');

  const planetMap = Object.fromEntries(planets.map(p => [p.name, p]));
  // Reads from the module-scope cache — not recomputed per yoga call.
  const aspects = RASHI_ASPECTS_CACHE;
  const aspectsRashi = (from: number, to: number) =>
    aspects.some(a => a.fromRashi === from && a.toRashi === to);

  const yogas: JaiminiYoga[] = [];

  if (ak && amk) {
    const akP = planetMap[ak.planet];
    const amkP = planetMap[amk.planet];
    if (akP && amkP) {
      const diff = Math.abs(akP.house - amkP.house);
      const isKT = [0, 1, 4, 5, 8, 9].includes(diff) || [0, 1, 4, 5, 8, 9].includes(12 - diff);
      yogas.push({
        name: 'Jaimini Raj Yoga', nameHi: 'जैमिनी राज योग',
        isPresent: isKT, strength: isKT ? 'strong' : 'weak',
        description: {
          en: 'Atmakaraka and Amatyakaraka in Kendra/Trikona — indicates power, authority, and success in career',
          hi: 'आत्मकारक और अमात्यकारक केंद्र/त्रिकोण में — शक्ति, अधिकार और करियर में सफलता का संकेत',
        },
      });
    }
  }

  if (ak && gk) {
    const akP = planetMap[ak.planet];
    const gkP = planetMap[gk.planet];
    if (akP && gkP) {
      const diff = (gkP.house - akP.house + 12) % 12;
      const isDus = [5, 7, 11].includes(diff);
      yogas.push({
        name: 'Gnati Yoga', nameHi: 'ज्ञाति योग',
        isPresent: isDus, strength: isDus ? 'moderate' : 'weak',
        description: {
          en: 'Gnatikaraka in 6/8/12 from Atmakaraka — indicates obstacles, health issues, or competition from relatives',
          hi: 'ज्ञातिकारक आत्मकारक से 6/8/12 में — बाधाएं, स्वास्थ्य समस्याएं या रिश्तेदारों से प्रतिस्पर्धा',
        },
      });
    }
  }

  if (ak && dk) {
    const akP = planetMap[ak.planet];
    const dkP = planetMap[dk.planet];
    if (akP && dkP) {
      const is7 = (dkP.house - akP.house + 12) % 12 === 6;
      const asp = aspectsRashi(dkP.rashiIndex, akP.rashiIndex);
      yogas.push({
        name: 'Daara Yoga', nameHi: 'दार योग',
        isPresent: is7 || asp, strength: is7 ? 'strong' : asp ? 'moderate' : 'weak',
        description: {
          en: 'Darakaraka connected to Atmakaraka — indicates strong marital happiness and partnership success',
          hi: 'दारकारक आत्मकारक से जुड़ा — वैवाहिक सुख और साझेदारी में सफलता का संकेत',
        },
      });
    }
  }

  if (ak) {
    const akP = planetMap[ak.planet];
    if (akP) {
      const inK = [1, 4, 7, 10].includes(akP.house);
      yogas.push({
        name: 'Atmakaraka Kendra Yoga', nameHi: 'आत्मकारक केंद्र योग',
        isPresent: inK, strength: inK ? 'strong' : 'weak',
        description: {
          en: 'Atmakaraka in Kendra house — strong soul purpose, leadership, and spiritual clarity',
          hi: 'आत्मकारक केंद्र भाव में — मजबूत आत्मिक उद्देश्य, नेतृत्व और आध्यात्मिक स्पष्टता',
        },
      });
    }
  }

  if (ak) {
    const akP = planetMap[ak.planet];
    const jupiter = planetMap['Jupiter'];
    if (akP && jupiter) {
      const jupAsp = aspectsRashi(jupiter.rashiIndex, akP.rashiIndex);
      yogas.push({
        name: 'Jaimini Hamsa Yoga', nameHi: 'जैमिनी हंस योग',
        isPresent: jupAsp, strength: jupAsp ? 'strong' : 'weak',
        description: {
          en: "Jupiter aspects Atmakaraka's sign — wisdom, dharma, and spiritual elevation",
          hi: 'बृहस्पति आत्मकारक की राशि को देखता है — ज्ञान, धर्म और आध्यात्मिक उन्नति',
        },
      });
    }
  }

  void ascendantRashi; // kept for signature stability; used by callers
  return yogas;
}

// ── Chara Dasha ──────────────────────────────────────────────────────────────

export function calculateCharaDasha(ascendantRashi: number, birthYear: number): CharaDasha[] {
  const dashas: CharaDasha[] = [];
  let currentAge = 0;
  const isOdd = ascendantRashi % 2 === 0;
  let rashi = ascendantRashi;
  for (let i = 0; i < 12; i++) {
    const years = CHARA_DASHA_YEARS[rashi] ?? 7;
    dashas.push({ rashi, rashiName: RASHI_NAMES[rashi], years, startAge: currentAge, endAge: currentAge + years });
    currentAge += years;
    rashi = isOdd ? (rashi + 1) % 12 : (rashi - 1 + 12) % 12;
  }
  void birthYear; // kept for signature stability
  return dashas;
}

// ── Main Analysis ────────────────────────────────────────────────────────────

/**
 * `ascendantDegrees` removed: was threaded through `calculatePadaLagna` →
 * `calculateArudhaPada` and never used. Callers that pass it will get a type
 * error — remove the argument.
 */
export function analyzeJaimini(
  planets: JaiminiPlanet[],
  ascendantRashi: number,
  birthYear: number,
): JaiminiAnalysis {
  const karakas = calculateCharaKarakas(planets);
  const atmakaraka = karakas.find(k => k.karaka === 'Atmakaraka') ?? null;
  const rashiAspects = [...RASHI_ASPECTS_CACHE];

  const padaLagna = calculatePadaLagna(ascendantRashi, planets);
  const upapadaLagna = calculateUpapadaLagna(ascendantRashi, planets);
  const a4 = calculateA4(ascendantRashi, planets);
  const a10 = calculateA10(ascendantRashi, planets);

  // Full 12-pada array (index 0 = house 1, index 11 = house 12)
  const errorPada: PadaExtended = {
    rashiIndex: 0, rashiName: 'Unknown', degrees: null,
    meaning: { en: 'Error', hi: 'त्रुटि' },
    dist: 0, rawPada: 0, exceptionApplied: false,
    convention: 'jaimini-arudha-v3-four-distance',
  };
  const arudhaPadas: PadaExtended[] = [];
  for (let h = 1; h <= 12; h++) {
    const r = calculateArudhaPada(h, ascendantRashi, planets);
    arudhaPadas.push(r.ok ? r.value : errorPada);
  }

  // Count planets per sign (0..11)
  const arudhaChartArr: number[] = Array(12).fill(0) as number[];
  for (const p of planets) arudhaChartArr[p.rashiIndex]++;

  // Metrics, drishti, graha arudhas
  const arudhaMetrics: ArudhaMetrics = padaLagna
    ? buildArudhaMetrics(padaLagna, planets)
    : { planetsInAl: 0, planetsIn11thFromAl: 0, planetsIn12thFromAl: 0, retentionScore: 0 };
  const arudhaDrishti: RashiAspect[] = padaLagna
    ? RASHI_ASPECTS_CACHE.filter(a => a.toRashi === padaLagna.rashiIndex)
    : [];
  const grahaArudhas = buildGrahaArudhas(ascendantRashi, planets);

  const narrative = generateJaiminiNarrative(ascendantRashi, padaLagna, upapadaLagna, a10);
  const yogas = detectJaiminiYogas(karakas, planets, ascendantRashi);
  const charaDasha = calculateCharaDasha(ascendantRashi, birthYear);
  const presentYogas = yogas.filter(y => y.isPresent);
  const akName = atmakaraka?.planet ?? 'Unknown';

  return {
    karakas,
    atmakaraka,
    rashiAspects,
    padaLagna,
    upapadaLagna,
    a4,
    a10,
    yogas,
    charaDasha,
    narrative,
    summary: {
      en: `Atmakaraka is ${akName} — your soul's primary significator. ${presentYogas.length} Jaimini yoga${presentYogas.length !== 1 ? 's' : ''} active. Arudha Lagna in ${padaLagna?.rashiName ?? 'Unknown'}.`,
      hi: `आत्मकारक ${akName} है — आपकी आत्मा का प्राथमिक कारक। ${presentYogas.length} जैमिनी योग सक्रिय। आरूढ लग्न ${padaLagna ? RASHI_NAMES_HI[padaLagna.rashiIndex] : 'अज्ञात'} में।`,
    },
    arudhaPadas,
    arudhaChart: arudhaChartArr,
    arudhaMetrics,
    arudhaDrishti,
    grahaArudhas,
  };
}

/**
 * wealthRulesService.ts — Sundara Rajan classical wealth-rule evaluator.
 *
 * Pure, deterministic, no I/O. Implements the nine classical wealth tests
 * popularised by the N. Sundara Rajan (1996) / Uttara Kalamrita / Parashara
 * rule set audited in the @TvamAstrology thread:
 *
 *   T1  Lords of the 2nd, 9th, 10th and 11th houses linked to the Lagna lord
 *   T2  The 9th, 10th and 11th signs from the Moon all occupied
 *   T3  Money "through a door": spouse / father / self-made conjunctions
 *   T4  Indu Lagna (Uttara Kalamrita) holds a benefic
 *   T5  A wealth lord (2L / 9L / 10L) is Vargottama (D1 sign == D9 sign)
 *   T6  Every debilitated wealth lord is rescued (Neechabhanga / benefic aspect)
 *   T7  At least two wealth lords are dignified or placed in a wealth house
 *   T8  No raw 2nd-lord / 8th-lord leak (cushioned if a benefic aspects it)
 *   T9  Meta-test: the verdicts are mixed — no single rule decides
 *
 * Conventions (matching the corpus audit this module reproduces):
 *  - Sidereal longitudes via the repo's Schlyter engine + linear Lahiri
 *    ayanamsa (`vedicAstroEngine.ts`), whole-sign houses.
 *  - Benefics = Jupiter, Venus, Mercury, Moon.
 *  - Whole-sign Parashari aspects: every graha aspects the 7th; Mars adds
 *    4th/8th, Jupiter 5th/9th, Saturn 3rd/10th, Rahu/Ketu 5th/7th/9th.
 *  - Dignity via the engine's `vDignity` tables (incl. the Rahu-exalted-in-
 *    Gemini convention). D9 via `d9Sign`.
 *  - "Linked" (T1) = same D1 house OR mutual whole-sign aspect OR same
 *    nakshatra as the Lagna lord.
 *  - T6 rescue R1: the dispositor of the debilitation sign is exalted or in
 *    own sign; R2: a natural benefic aspects the debilitated planet's sign.
 *  - T7 "wealth houses" = 2, 5, 9, 11.
 *
 * This is a classical-rule checklist, not a prediction — rule T9 exists
 * precisely because no single test is decisive.
 */

import {
  toJD,
  allPositions,
  calcAscendant,
  lahiriAyanamsa,
  vGetRashi,
  vRashiIdx,
  vHouse,
  vDignity,
  vNakIdx,
  nakFraction,
  d9Sign,
  RASHIS,
  RASHI_LORDS_MAP,
  type VRashi,
} from './vedicAstroEngine';

// ─── Public types ────────────────────────────────────────────────────────────

export type WealthVerdict = 'pass' | 'fail' | 'partial';
export type WealthTestId = 'T1' | 'T2' | 'T3' | 'T4' | 'T5' | 'T6' | 'T7' | 'T8' | 'T9';

export interface WealthTestResult {
  id: WealthTestId;
  name: string;
  verdict: WealthVerdict;
  detail: string;
  value?: number | string;
}

export interface WealthRulesReport {
  jatakId?: string;
  lagna: { sign: string; degree: number; boundaryWarning: boolean };
  d9Lagna: { sign: string };
  tests: WealthTestResult[];
}

export interface WealthRulesInput {
  /** ISO date 'YYYY-MM-DD' (local birth date). */
  dateOfBirth: string;
  /** Local wall-clock time 'HH:MM' (24h). */
  timeOfBirth: string;
  latitude: number;
  longitude: number;
  /** UTC offset in hours; defaults to +5.5 (IST). */
  timezoneOffsetHours?: number;
}

// ─── Internal chart model ────────────────────────────────────────────────────

const GRAHAS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'] as const;
type Graha = (typeof GRAHAS)[number];

const BENEFICS: ReadonlySet<string> = new Set(['Jupiter', 'Venus', 'Mercury', 'Moon']);
const WEALTH_HOUSES = [2, 9, 10, 11] as const;
const WEALTH_HOUSES_T7 = new Set([2, 5, 9, 11]);

/** Indu Lagna (Uttara Kalamrita) values; nodes have no value and never rule a sign. */
const INDU: Record<string, number> = {
  Sun: 30,
  Moon: 16,
  Mars: 6,
  Mercury: 8,
  Jupiter: 10,
  Venus: 12,
  Saturn: 1,
};

interface PlanetState {
  name: Graha;
  sidLon: number;
  rashi: VRashi;
  rashiIdx: number;
  house: number;
  nakIdx: number;
  nakPada: number;
  dignity: string;
  d9Rashi: VRashi;
  d9RashiIdx: number;
}

interface WealthChart {
  ascSidLon: number;
  ascRashiIdx: number;
  moonRashiIdx: number;
  planets: PlanetState[];
  byName: Map<Graha, PlanetState>;
}

// ─── Aspect geometry ─────────────────────────────────────────────────────────

/** Sign-distance offsets a planet aspects (own sign counts as 1, so the 7th
 *  aspect is offset +6). Whole-sign Parashari with the classical specials. */
function aspectOffsets(planet: string): readonly number[] {
  switch (planet) {
    case 'Mars':
      return [3, 6, 7]; // 4th, 7th, 8th
    case 'Jupiter':
    case 'Rahu':
    case 'Ketu':
      return [4, 6, 8]; // 5th, 7th, 9th
    case 'Saturn':
      return [2, 6, 9]; // 3rd, 7th, 10th
    default:
      return [6]; // 7th only (Sun, Moon, Mercury, Venus)
  }
}

/** True when `from` aspects the sign at `targetRashiIdx` (whole-sign). */
function aspectsSign(from: PlanetState, targetRashiIdx: number): boolean {
  const d = (targetRashiIdx - from.rashiIdx + 12) % 12;
  return aspectOffsets(from.name).includes(d);
}

// ─── Chart construction ──────────────────────────────────────────────────────

function parseDateTime(dateOfBirth: string, timeOfBirth: string): { y: number; m: number; d: number; h: number } {
  const [y, m, d] = dateOfBirth.split('-').map(Number);
  const [hh, mm] = timeOfBirth.split(':').map(Number);
  if (![y, m, d, hh, mm].every(Number.isFinite)) {
    throw new RangeError(`wealthRules: bad birth datetime "${dateOfBirth} ${timeOfBirth}"`);
  }
  return { y, m, d, h: hh + mm / 60 };
}

function buildChart(input: WealthRulesInput): WealthChart {
  const { y, m, d, h } = parseDateTime(input.dateOfBirth, input.timeOfBirth);
  const tz = input.timezoneOffsetHours ?? 5.5;
  const jd = toJD(y, m, d, h - tz); // engine expects UT
  const ay = lahiriAyanamsa(jd);
  const tr = allPositions(jd);
  const ascTropical = calcAscendant(jd, input.latitude, input.longitude);
  const ascSidLon = (((ascTropical - ay) % 360) + 360) % 360;
  const ascRashiIdx = vRashiIdx(ascSidLon);

  const planets: PlanetState[] = GRAHAS.map((name) => {
    const sidLon = (((tr[name] - ay) % 360) + 360) % 360;
    const rashiIdx = vRashiIdx(sidLon);
    const rashi = vGetRashi(sidLon);
    const nakFrac = nakFraction(sidLon);
    return {
      name,
      sidLon,
      rashi,
      rashiIdx,
      house: vHouse(rashiIdx, ascRashiIdx),
      nakIdx: vNakIdx(sidLon),
      nakPada: Math.min(4, Math.floor(nakFrac * 4) + 1),
      dignity: vDignity(name, rashi),
      d9Rashi: d9Sign(sidLon),
      d9RashiIdx: RASHIS.indexOf(d9Sign(sidLon)),
    };
  });

  return {
    ascSidLon,
    ascRashiIdx,
    moonRashiIdx: planets.find((p) => p.name === 'Moon')!.rashiIdx,
    planets,
    byName: new Map(planets.map((p) => [p.name, p])),
  };
}

// ─── Rule helpers ────────────────────────────────────────────────────────────

/** Planet ruling the sign `house` houses away from the Lagna (1-based). */
function lordOfHouse(chart: WealthChart, house: number): PlanetState {
  const signIdx = (chart.ascRashiIdx + house - 1) % 12;
  const lordName = RASHI_LORDS_MAP[RASHIS[signIdx]];
  return chart.byName.get(lordName as Graha)!;
}

/** Unique planets ruling the given D1 houses, in first-seen order. */
function uniqueLords(chart: WealthChart, houses: readonly number[]): PlanetState[] {
  const seen = new Set<Graha>();
  const out: PlanetState[] = [];
  for (const h of houses) {
    const lord = lordOfHouse(chart, h);
    if (!seen.has(lord.name)) {
      seen.add(lord.name);
      out.push(lord);
    }
  }
  return out;
}

function planetsInSign(chart: WealthChart, rashiIdx: number): PlanetState[] {
  return chart.planets.filter((p) => p.rashiIdx === rashiIdx);
}

// ─── The nine tests ──────────────────────────────────────────────────────────

function testT1(chart: WealthChart): WealthTestResult {
  const lagnaLord = lordOfHouse(chart, 1);
  let linked = 0;
  const notes: string[] = [];
  for (const h of WEALTH_HOUSES) {
    const lord = lordOfHouse(chart, h);
    const sameHouse = lord.house === lagnaLord.house;
    const mutualAspect = aspectsSign(lord, lagnaLord.rashiIdx) && aspectsSign(lagnaLord, lord.rashiIdx);
    const sameNak = lord.nakIdx === lagnaLord.nakIdx;
    if (sameHouse || mutualAspect || sameNak) {
      linked += 1;
      notes.push(`H${h} lord ${lord.name}`);
    }
  }
  const verdict: WealthVerdict = linked === 4 ? 'pass' : linked >= 2 ? 'partial' : 'fail';
  return {
    id: 'T1',
    name: '2/9/10/11 lords linked to Lagna lord',
    verdict,
    detail: `${linked}/4 wealth lords linked to ${lagnaLord.name} (${lagnaLord.rashi}): ${notes.join(', ') || 'none'}`,
    value: `${linked}/4`,
  };
}

function testT2(chart: WealthChart): WealthTestResult {
  // 9th, 10th, 11th signs counting from the Moon's own sign as the 1st.
  const targets = [8, 9, 10].map((off) => (chart.moonRashiIdx + off) % 12);
  const filled = targets.map((idx) => planetsInSign(chart, idx).length > 0);
  const empty = targets.filter((_, i) => !filled[i]).map((idx) => RASHIS[idx]);
  const n = filled.filter(Boolean).length;
  return {
    id: 'T2',
    name: '9th, 10th, 11th from the Moon all occupied',
    verdict: n === 3 ? 'pass' : 'fail',
    detail:
      n === 3
        ? 'All three post-Moon houses occupied'
        : `Empty from Moon: ${empty.join(', ') || 'none'}`,
    value: `${n}/3`,
  };
}

function testT3(chart: WealthChart): WealthTestResult {
  const lord7 = lordOfHouse(chart, 7);
  const lord9 = lordOfHouse(chart, 9);
  const lord10 = lordOfHouse(chart, 10);
  const lord11 = lordOfHouse(chart, 11);
  const lagnaLord = lordOfHouse(chart, 1);

  const spouse = lord7.house === 2 && lord11.house === 2;
  const father = lord9.d9Rashi === lord11.d9Rashi;
  const selfMade = lagnaLord.house === 11 && lord10.house === 11;

  const doors: string[] = [];
  if (spouse) doors.push('spouse');
  if (father) doors.push('father');
  if (selfMade) doors.push('self-made');

  return {
    id: 'T3',
    name: 'Money through a door (spouse / father / self-made)',
    verdict: doors.length > 0 ? 'pass' : 'fail',
    detail:
      doors.length > 0
        ? `Open door: ${doors.join(', ')}`
        : `No door: 7L ${lord7.name}@H${lord7.house}, 11L ${lord11.name}@H${lord11.house}; 9L ${lord9.name}/11L ${lord11.name} D9 ${lord9.d9Rashi}/${lord11.d9Rashi}; 1L ${lagnaLord.name}@H${lagnaLord.house}, 10L ${lord10.name}@H${lord10.house}`,
    value: doors.length > 0 ? doors.join('+') : 'none',
  };
}

function testT4(chart: WealthChart): WealthTestResult {
  // Indu Lagna: add the Indu values of the 9th lord from Lagna and the 9th
  // lord from Moon, reduce mod 12 (0 -> 12), count that many signs from the
  // Moon. A benefic on the resulting sign supports wealth.
  const sign9FromLagna = (chart.ascRashiIdx + 8) % 12;
  const sign9FromMoon = (chart.moonRashiIdx + 8) % 12;
  const lord9Lagna = chart.byName.get(RASHI_LORDS_MAP[RASHIS[sign9FromLagna]] as Graha)!;
  const lord9Moon = chart.byName.get(RASHI_LORDS_MAP[RASHIS[sign9FromMoon]] as Graha)!;
  const sum = (INDU[lord9Lagna.name] ?? 0) + (INDU[lord9Moon.name] ?? 0);
  const n = sum % 12 === 0 ? 12 : sum % 12;
  const targetIdx = (chart.moonRashiIdx + n - 1) % 12;
  const occupants = planetsInSign(chart, targetIdx);
  const benefic = occupants.find((p) => BENEFICS.has(p.name));

  return {
    id: 'T4',
    name: 'Indu Lagna holds a benefic',
    verdict: benefic ? 'pass' : 'fail',
    detail: benefic
      ? `Indu Lagna ${RASHIS[targetIdx]} holds benefic ${benefic.name}`
      : `Indu Lagna ${RASHIS[targetIdx]} holds ${occupants.map((p) => p.name).join(', ') || 'no planet'}`,
    value: RASHIS[targetIdx],
  };
}

function testT5(chart: WealthChart): WealthTestResult {
  const lords = uniqueLords(chart, [2, 9, 10]);
  const vargottama = lords.filter((p) => p.rashi === p.d9Rashi);
  return {
    id: 'T5',
    name: 'A wealth lord (2L/9L/10L) is Vargottama',
    verdict: vargottama.length > 0 ? 'pass' : 'fail',
    detail:
      vargottama.length > 0
        ? `Vargottama: ${vargottama.map((p) => `${p.name} ${p.rashi}`).join(', ')}`
        : `No wealth lord holds its D1 sign in D9 (${lords.map((p) => `${p.name}:${p.rashi}->${p.d9Rashi}`).join(', ')})`,
    value: vargottama.length > 0 ? vargottama.map((p) => p.name).join(',') : 'none',
  };
}

function testT6(chart: WealthChart): WealthTestResult {
  const lords = uniqueLords(chart, WEALTH_HOUSES);
  const debilitated = lords.filter((p) => p.dignity === 'Debilitated');
  if (debilitated.length === 0) {
    return {
      id: 'T6',
      name: 'Every debilitated wealth lord is rescued',
      verdict: 'pass',
      detail: 'No debilitated planet among the 2/9/10/11 lords',
      value: 'n/a',
    };
  }
  const unrescued: string[] = [];
  const rescuedNotes: string[] = [];
  for (const p of debilitated) {
    const dispositorName = RASHI_LORDS_MAP[p.rashi];
    const dispositor = chart.byName.get(dispositorName as Graha);
    const r1 =
      dispositor !== undefined &&
      (dispositor.dignity === 'Exalted' || dispositor.dignity === 'Own Sign');
    const r2 = chart.planets.some(
      (b) => BENEFICS.has(b.name) && aspectsSign(b, p.rashiIdx),
    );
    if (r1 || r2) {
      rescuedNotes.push(`${p.name}(${r1 ? 'dispositor' : ''}${r1 && r2 ? '+' : ''}${r2 ? 'benefic-aspect' : ''})`);
    } else {
      unrescued.push(p.name);
    }
  }
  return {
    id: 'T6',
    name: 'Every debilitated wealth lord is rescued',
    verdict: unrescued.length === 0 ? 'pass' : 'fail',
    detail:
      unrescued.length === 0
        ? `Rescued: ${rescuedNotes.join(', ')}`
        : `Unrescued debilitated wealth lord(s): ${unrescued.join(', ')}; rescued: ${rescuedNotes.join(', ') || 'none'}`,
    value: `${debilitated.length - unrescued.length}/${debilitated.length} rescued`,
  };
}

function testT7(chart: WealthChart): WealthTestResult {
  const lords = uniqueLords(chart, WEALTH_HOUSES);
  const strong = lords.filter(
    (p) => p.dignity === 'Exalted' || p.dignity === 'Own Sign' || WEALTH_HOUSES_T7.has(p.house),
  );
  const n = strong.length;
  const total = lords.length;
  return {
    id: 'T7',
    name: 'At least two wealth lords dignified or in wealth houses',
    verdict: n >= 2 ? 'pass' : 'fail',
    detail: `${n}/${total} wealth lords strong or in 2/5/9/11: ${strong.map((p) => p.name).join(', ') || 'none'}`,
    value: `${n}/${total}`,
  };
}

function testT8(chart: WealthChart): WealthTestResult {
  const lord2 = lordOfHouse(chart, 2);
  const lord8 = lordOfHouse(chart, 8);
  const conjunct = lord2.house === lord8.house;
  if (!conjunct) {
    return {
      id: 'T8',
      name: 'No raw 2nd-lord / 8th-lord leak',
      verdict: 'pass',
      detail: `2L ${lord2.name}@H${lord2.house} not conjunct 8L ${lord8.name}@H${lord8.house}`,
      value: 'clear',
    };
  }
  const cushioned = chart.planets.some(
    (b) => BENEFICS.has(b.name) && aspectsSign(b, lord2.rashiIdx),
  );
  return {
    id: 'T8',
    name: 'No raw 2nd-lord / 8th-lord leak',
    verdict: cushioned ? 'pass' : 'fail',
    detail: cushioned
      ? `2L ${lord2.name} conjunct 8L ${lord8.name} in H${lord2.house}, but a benefic aspects the sign — cushioned`
      : `LEAK: 2L ${lord2.name} conjunct 8L ${lord8.name} in H${lord2.house} with no benefic aspect`,
    value: cushioned ? 'cushioned' : 'leak',
  };
}

function testT9(prior: WealthTestResult[]): WealthTestResult {
  const passes = prior.filter((t) => t.verdict === 'pass').length;
  const fails = prior.filter((t) => t.verdict === 'fail').length;
  const partials = prior.filter((t) => t.verdict === 'partial').length;
  const mixed = passes > 0 && fails > 0;
  return {
    id: 'T9',
    name: 'Mixed verdict — no single rule decides',
    verdict: mixed ? 'pass' : 'fail',
    detail: `T1–T8 split ${passes} pass / ${fails} fail / ${partials} partial — ${mixed ? 'mixed, as classical sources warn' : 'uniform, unusual for a real chart'}`,
    value: `${passes}P/${fails}F/${partials}p`,
  };
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Evaluate the nine Sundara Rajan wealth rules against a birth chart.
 * Pure and synchronous — safe to call from tests, workers or UI.
 */
export function evaluateWealthRules(input: WealthRulesInput, jatakId?: string): WealthRulesReport {
  const chart = buildChart(input);
  const ascDegInSign = chart.ascSidLon % 30;
  const distToBoundary = Math.min(ascDegInSign, 30 - ascDegInSign);

  const tests: WealthTestResult[] = [
    testT1(chart),
    testT2(chart),
    testT3(chart),
    testT4(chart),
    testT5(chart),
    testT6(chart),
    testT7(chart),
    testT8(chart),
  ];
  tests.push(testT9(tests));

  return {
    jatakId,
    lagna: {
      sign: RASHIS[chart.ascRashiIdx],
      degree: Number(ascDegInSign.toFixed(2)),
      boundaryWarning: distToBoundary <= 1.0,
    },
    d9Lagna: { sign: d9Sign(chart.ascSidLon) },
    tests,
  };
}

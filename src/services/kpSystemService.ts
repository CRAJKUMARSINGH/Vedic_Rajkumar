// SPDX-License-Identifier: MIT
/**
 * KP System Service — Krishnamurti Paddhati (promoted)
 *
 * Previously DEFERRED because KP sub-lord accuracy depends on a ±1-minute
 * birth time. Now that `birthTimeRectificationService` exists, this service is
 * promoted: `calculateKPChart` accepts an optional `RectificationResult` and
 * refuses to produce a chart unless its top candidate is `'high'` confidence.
 *
 * Pure — no I/O, no Supabase imports.
 */

import {
  calculateCompletePlanetaryPositions,
  calculateAyanamsa,
  type NormalizedPlanet,
} from './ephemerisService';
import type { RectificationResult } from './birthTimeRectificationService';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface KPChart {
  cusps: KPCusp[];
  planets: KPPlanet[];
  subLords: SubLord[];
  significators: Significator[];
  predictions: KPPrediction[];
  timing: KPTiming[];
}

export interface KPCusp {
  houseNumber: number;
  degrees: number;
  sign: number;
  signName: string;
  signNameHi: string;
  starLord: string;
  starLordHi: string;
  subLord: string;
  subLordHi: string;
  subSubLord: string;
  subSubLordHi: string;
}

export interface KPPlanet {
  name: string;
  nameHi: string;
  degrees: number;
  sign: number;
  signName: string;
  signNameHi: string;
  starLord: string;
  starLordHi: string;
  subLord: string;
  subLordHi: string;
  house: number;
  isRetrograde: boolean;
  strength: number;
}

export interface SubLord {
  planet: string;
  planetHi: string;
  /** Houses for which this planet acts as sub-lord (empty when looked up from a bare longitude). */
  houses: number[];
  significance: string[];
  significanceHi: string[];
  strength: number;
  favorable: boolean;
}

export interface Significator {
  house: number;
  matter: string;
  matterHi: string;
  strongSignificators: string[];
  strongSignificatorsHi: string[];
  moderateSignificators: string[];
  moderateSignificatorsHi: string[];
  weakSignificators: string[];
  weakSignificatorsHi: string[];
}

export interface KPPrediction {
  category: 'marriage' | 'career' | 'health' | 'finance' | 'children' | 'travel';
  categoryHi: string;
  prediction: string;
  predictionHi: string;
  timing: string;
  timingHi: string;
  probability: number;
  significators: string[];
  significatorsHi: string[];
}

export interface KPTiming {
  event: string;
  eventHi: string;
  dasha: string;
  dashaHi: string;
  bhukti: string;
  bhuktiHi: string;
  antara: string;
  antaraHi: string;
  period: string;
  periodHi: string;
  probability: number;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;

/** Vimshottari order — the cycle used for nakshatra lords and sub-divisions. */
const VIMSHOTTARI_ORDER = [
  'Ketu',
  'Venus',
  'Sun',
  'Moon',
  'Mars',
  'Rahu',
  'Jupiter',
  'Saturn',
  'Mercury',
] as const;

/** Vimshottari dasha years per planet (total 120). */
const VIMSHOTTARI_YEARS: Record<string, number> = {
  Ketu: 7,
  Venus: 20,
  Sun: 6,
  Moon: 10,
  Mars: 7,
  Rahu: 18,
  Jupiter: 16,
  Saturn: 19,
  Mercury: 17,
};

/** Each nakshatra spans 13°20′ = 360 / 27. */
const NAKSHATRA_SPAN = 360 / 27;

/** House significations in the KP system. */
const HOUSE_SIGNIFICATORS: Record<number, { matter: string; matterHi: string }> = {
  1: { matter: 'Self, Health, Personality', matterHi: 'स्वयं, स्वास्थ्य, व्यक्तित्व' },
  2: { matter: 'Wealth, Family, Speech', matterHi: 'धन, परिवार, वाणी' },
  3: { matter: 'Siblings, Courage, Communication', matterHi: 'भाई-बहन, साहस, संचार' },
  4: { matter: 'Mother, Home, Education', matterHi: 'माता, घर, शिक्षा' },
  5: { matter: 'Children, Intelligence, Romance', matterHi: 'संतान, बुद्धि, प्रेम' },
  6: { matter: 'Enemies, Disease, Service', matterHi: 'शत्रु, रोग, सेवा' },
  7: { matter: 'Marriage, Partnership, Business', matterHi: 'विवाह, साझेदारी, व्यापार' },
  8: { matter: 'Longevity, Occult, Transformation', matterHi: 'आयु, गुप्त विद्या, परिवर्तन' },
  9: { matter: 'Fortune, Religion, Father', matterHi: 'भाग्य, धर्म, पिता' },
  10: { matter: 'Career, Fame, Authority', matterHi: 'करियर, प्रसिद्धि, अधिकार' },
  11: { matter: 'Gains, Friends, Aspirations', matterHi: 'लाभ, मित्र, आकांक्षाएं' },
  12: { matter: 'Loss, Expenses, Spirituality', matterHi: 'हानि, व्यय, आध्यात्म' },
};

const SIGN_NAMES_EN = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
];

const SIGN_NAMES_HI = [
  'मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या',
  'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन',
];

const PLANET_NAMES_HI: Record<string, string> = {
  Sun: 'सूर्य', Moon: 'चंद्र', Mars: 'मंगल', Mercury: 'बुध',
  Jupiter: 'गुरु', Venus: 'शुक्र', Saturn: 'शनि', Rahu: 'राहु', Ketu: 'केतु',
};

// ---------------------------------------------------------------------------
// Geometric helpers
// ---------------------------------------------------------------------------

function normalizeDeg(degrees: number): number {
  return ((degrees % 360) + 360) % 360;
}

/** Julian Day (UT) from a JS Date instant. */
function julianDay(date: Date): number {
  return date.getTime() / 86_400_000 + 2_440_587.5;
}

/** Greenwich Mean Sidereal Time in degrees (Meeus 12.4). */
function gmstDegrees(jd: number): number {
  const T = (jd - 2_451_545.0) / 36_525;
  const g =
    280.46061837 +
    360.98564736629 * (jd - 2_451_545.0) +
    0.000387933 * T * T -
    (T * T * T) / 38_710_000;
  return normalizeDeg(g);
}

/** Mean obliquity of the ecliptic in degrees (Meeus 22.2). */
function meanObliquity(jd: number): number {
  const T = (jd - 2_451_545.0) / 36_525;
  return 23.4392911 - (46.815 * T + 0.00059 * T * T - 0.001813 * T * T * T) / 3600;
}

/** Ecliptic longitude → right ascension (degrees). */
function lonToRA(lonDeg: number, epsDeg: number): number {
  const lon = lonDeg * DEG;
  const eps = epsDeg * DEG;
  return normalizeDeg(Math.atan2(Math.sin(lon) * Math.cos(eps), Math.cos(lon)) * RAD);
}

/** Right ascension → ecliptic longitude (degrees). */
function raToLon(raDeg: number, epsDeg: number): number {
  const ra = raDeg * DEG;
  const eps = epsDeg * DEG;
  return normalizeDeg(Math.atan2(Math.sin(ra), Math.cos(ra) * Math.cos(eps)) * RAD);
}

/** Declination of an ecliptic point. */
function declination(lonDeg: number, epsDeg: number): number {
  return Math.asin(Math.sin(epsDeg * DEG) * Math.sin(lonDeg * DEG)) * RAD;
}

/** Semi-diurnal arc (degrees) of a point with the given declination. */
function semiDiurnalArc(decDeg: number, latDeg: number): number {
  const x = -Math.tan(latDeg * DEG) * Math.tan(decDeg * DEG);
  return Math.acos(Math.max(-1, Math.min(1, x))) * RAD;
}

/** Ascendant ecliptic longitude from RAMC, obliquity and geographic latitude. */
function ascendantLon(ramcDeg: number, epsDeg: number, latDeg: number): number {
  const ramc = ramcDeg * DEG;
  const eps = epsDeg * DEG;
  const lat = latDeg * DEG;
  const y = Math.cos(ramc);
  const x = -Math.sin(eps) * Math.tan(lat) - Math.cos(eps) * Math.sin(ramc);
  return normalizeDeg(Math.atan2(y, x) * RAD);
}

/**
 * Placidus intermediate cusp in the upper (diurnal) quadrant.
 * `fraction` is 1/3 (cusp 11) or 2/3 (cusp 12).
 * Iteratively solves `RA = RAMC + SA_D(λ) · fraction`.
 */
function placidusDiurnalCusp(
  ramc: number,
  eps: number,
  lat: number,
  fraction: number,
): number {
  let ra = ramc + 90 * fraction;
  for (let i = 0; i < 25; i++) {
    const lon = raToLon(ra, eps);
    const sa = semiDiurnalArc(declination(lon, eps), lat);
    const next = ramc + sa * fraction;
    if (Math.abs(next - ra) < 1e-7) {
      ra = next;
      break;
    }
    ra = next;
  }
  return raToLon(ra, eps);
}

/**
 * Placidus intermediate cusp in the lower (nocturnal) quadrant.
 * Iteratively solves `RA = RAMC + 180 − SA_N(λ) · fraction` with the nocturnal
 * semi-arc `SA_N = 180 − SA_D`.
 * VERIFY: sign convention for the nocturnal cusps follows the standard
 * "back off the IC" form; some texts express it relative to the Ascendant RA.
 */
function placidusNocturnalCusp(
  ramc: number,
  eps: number,
  lat: number,
  fraction: number,
): number {
  let ra = ramc + 180 - 90 * fraction;
  for (let i = 0; i < 25; i++) {
    const lon = raToLon(ra, eps);
    const saN = 180 - semiDiurnalArc(declination(lon, eps), lat);
    const next = ramc + 180 - saN * fraction;
    if (Math.abs(next - ra) < 1e-7) {
      ra = next;
      break;
    }
    ra = next;
  }
  return raToLon(ra, eps);
}

/**
 * Calculate the 12 Placidus house cusps as sidereal longitudes.
 *
 * Uses the standard Placidus semi-arc method: the intermediate cusps trisect
 * the semi-arcs of the cusps themselves. The `ayanamsa` is subtracted to
 * convert the tropical cusps to sidereal (Lahiri) longitudes.
 */
export function calculatePlacidusHouseCusps(
  birthDate: Date,
  lat: number,
  lon: number,
  ayanamsa: number,
): number[] {
  const jd = julianDay(birthDate);
  const eps = meanObliquity(jd);
  const ramc = normalizeDeg(gmstDegrees(jd) + lon);
  const safeLat = Math.max(-89.9, Math.min(89.9, lat));

  const mc = raToLon(ramc, eps);
  const asc = ascendantLon(ramc, eps, safeLat);
  const c11 = placidusDiurnalCusp(ramc, eps, safeLat, 1 / 3);
  const c12 = placidusDiurnalCusp(ramc, eps, safeLat, 2 / 3);
  const c2 = placidusNocturnalCusp(ramc, eps, safeLat, 2 / 3);
  const c3 = placidusNocturnalCusp(ramc, eps, safeLat, 1 / 3);

  const tropical: number[] = [
    asc,                       // 1
    c2,                        // 2
    c3,                        // 3
    normalizeDeg(mc + 180),    // 4
    normalizeDeg(c11 + 180),   // 5
    normalizeDeg(c12 + 180),   // 6
    normalizeDeg(asc + 180),   // 7
    normalizeDeg(c2 + 180),    // 8
    normalizeDeg(c3 + 180),    // 9
    mc,                        // 10
    c11,                       // 11
    c12,                       // 12
  ];

  return tropical.map((cusp) => normalizeDeg(cusp - ayanamsa));
}

// ---------------------------------------------------------------------------
// Sub-lord table (KP nakshatra sub-divisions)
// ---------------------------------------------------------------------------

interface Division {
  /** Index into VIMSHOTTARI_ORDER of the ruling planet. */
  lordIndex: number;
  /** Offset (degrees) within the parent span where this division starts. */
  start: number;
  /** Width of this division in degrees. */
  width: number;
}

/**
 * Locate the sub-division that contains `offset` within a span of width
 * `spanWidth`, where the span is split into 9 parts proportional to the
 * Vimshottari years and starting from `startLordIndex`.
 */
function findDivision(offset: number, spanWidth: number, startLordIndex: number): Division {
  let acc = 0;
  for (let j = 0; j < 9; j++) {
    const lordIndex = (startLordIndex + j) % 9;
    const width = spanWidth * (VIMSHOTTARI_YEARS[VIMSHOTTARI_ORDER[lordIndex]] / 120);
    if (offset < acc + width || j === 8) {
      return { lordIndex, start: acc, width };
    }
    acc += width;
  }
  return { lordIndex: startLordIndex, start: 0, width: spanWidth };
}

/**
 * Resolve the nakshatra (star) lord and the sub-lord (and sub-sub-lord) for an
 * absolute ecliptic longitude.
 *
 * Each nakshatra (13°20′) is divided into 9 sub-lords proportional to their
 * Vimshottari dasha years, beginning with the nakshatra's own star lord and
 * cycling onward. Over the 27 nakshatras this yields 243 contiguous segments
 * covering all 360° (the classical "KP 249" table lists 6 of these again
 * because they straddle sign boundaries).
 */
function calculateLords(absoluteDegrees: number): {
  starLord: string;
  subLord: string;
  subSubLord: string;
} {
  const norm = normalizeDeg(absoluteDegrees);
  const nakshatraIndex = Math.floor(norm / NAKSHATRA_SPAN);
  const starLordIndex = nakshatraIndex % 9;
  const starLord = VIMSHOTTARI_ORDER[starLordIndex];
  const offsetInNakshatra = norm - nakshatraIndex * NAKSHATRA_SPAN;

  const sub = findDivision(offsetInNakshatra, NAKSHATRA_SPAN, starLordIndex);
  const subLord = VIMSHOTTARI_ORDER[sub.lordIndex];

  const subSub = findDivision(offsetInNakshatra - sub.start, sub.width, sub.lordIndex);
  const subSubLord = VIMSHOTTARI_ORDER[subSub.lordIndex];

  return { starLord, subLord, subSubLord };
}

/**
 * Return the KP sub-lord for an absolute ecliptic longitude.
 *
 * The returned `SubLord` carries the ruling planet; `houses`/`significance`
 * are empty because a bare longitude has no cusp context.
 */
export function getSubLord(longitude: number): SubLord {
  const { subLord } = calculateLords(longitude);
  return {
    planet: subLord,
    planetHi: getPlanetNameHi(subLord),
    houses: [],
    significance: [],
    significanceHi: [],
    strength: 50,
    favorable: false,
  };
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

/**
 * Calculate a complete KP chart.
 *
 * @param birthDate            Date object carrying the (rectified) birth instant.
 * @param latitude             Geographic latitude in degrees.
 * @param longitude            Geographic longitude in degrees.
 * @param rectificationResult  Optional rectification result. When supplied, the
 *                             chart is only produced if the top candidate has
 *                             `confidenceLevel === 'high'`; otherwise `null`.
 * @returns The KP chart, or `null` when the rectification confidence is too low.
 */
export function calculateKPChart(
  birthDate: Date,
  latitude: number,
  longitude: number,
  rectificationResult?: RectificationResult,
): KPChart | null {
  // Gate: KP sub-lords are only trustworthy with a high-confidence birth time.
  if (rectificationResult && rectificationResult.topCandidates[0]?.confidenceLevel !== 'high') {
    return null;
  }

  const dateStr = formatDate(birthDate);
  const timeStr = formatTime(birthDate);

  const planetaryData = calculateCompletePlanetaryPositions(dateStr, timeStr);
  const ayanamsa = calculateAyanamsa(birthDate);
  const cuspsSidereal = calculatePlacidusHouseCusps(birthDate, latitude, longitude, ayanamsa);

  const cusps = calculateKPCusps(cuspsSidereal);
  const planets = calculateKPPlanets(planetaryData.planets);
  const subLords = calculateSubLords(planets, cusps);
  const significators = calculateSignificators(planets, cusps);
  const predictions = generateKPPredictions(planets, cusps, significators);
  const timing = calculateKPTiming(planets, predictions);

  return { cusps, planets, subLords, significators, predictions, timing };
}

// ---------------------------------------------------------------------------
// Internal builders
// ---------------------------------------------------------------------------

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatTime(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function calculateKPCusps(cuspsSidereal: number[]): KPCusp[] {
  return cuspsSidereal.map((degrees, i) => {
    const sign = Math.floor(normalizeDeg(degrees) / 30);
    const { starLord, subLord, subSubLord } = calculateLords(degrees);
    return {
      houseNumber: i + 1,
      degrees: normalizeDeg(degrees),
      sign,
      signName: getSignName(sign),
      signNameHi: getSignNameHi(sign),
      starLord,
      starLordHi: getPlanetNameHi(starLord),
      subLord,
      subLordHi: getPlanetNameHi(subLord),
      subSubLord,
      subSubLordHi: getPlanetNameHi(subSubLord),
    };
  });
}

function calculateKPPlanets(planets: NormalizedPlanet[]): KPPlanet[] {
  return planets.map((planet) => {
    const absoluteDegrees = planet.rashiIndex * 30 + planet.degrees;
    const { starLord, subLord } = calculateLords(absoluteDegrees);
    return {
      name: planet.name,
      nameHi: getPlanetNameHi(planet.name),
      degrees: planet.degrees,
      sign: planet.rashiIndex,
      signName: planet.rashiName,
      signNameHi: getSignNameHi(planet.rashiIndex),
      starLord,
      starLordHi: getPlanetNameHi(starLord),
      subLord,
      subLordHi: getPlanetNameHi(subLord),
      house: planet.house,
      isRetrograde: planet.retrograde ?? false,
      strength: calculatePlanetStrength(planet, starLord, subLord),
    };
  });
}

function calculateSubLords(planets: KPPlanet[], cusps: KPCusp[]): SubLord[] {
  const uniqueSubLords = [
    ...new Set([...cusps.map((c) => c.subLord), ...planets.map((p) => p.subLord)]),
  ];

  return uniqueSubLords.map((subLord) => {
    const houses = cusps.filter((c) => c.subLord === subLord).map((c) => c.houseNumber);
    return {
      planet: subLord,
      planetHi: getPlanetNameHi(subLord),
      houses,
      significance: houses.map((h) => HOUSE_SIGNIFICATORS[h]?.matter ?? ''),
      significanceHi: houses.map((h) => HOUSE_SIGNIFICATORS[h]?.matterHi ?? ''),
      strength: calculateSubLordStrength(houses),
      favorable: houses.some((h) => [1, 4, 5, 7, 9, 10, 11].includes(h)),
    };
  });
}

function calculateSignificators(planets: KPPlanet[], cusps: KPCusp[]): Significator[] {
  const result: Significator[] = [];

  for (let house = 1; house <= 12; house++) {
    const houseInfo = HOUSE_SIGNIFICATORS[house];
    const connectedPlanets = planets.filter(
      (planet) => planet.house === house || planet.subLord === cusps[house - 1].subLord,
    );

    const strong = connectedPlanets.filter((p) => p.strength > 70).map((p) => p.name);
    const moderate = connectedPlanets
      .filter((p) => p.strength >= 40 && p.strength <= 70)
      .map((p) => p.name);
    const weak = connectedPlanets.filter((p) => p.strength < 40).map((p) => p.name);

    result.push({
      house,
      matter: houseInfo.matter,
      matterHi: houseInfo.matterHi,
      strongSignificators: strong,
      strongSignificatorsHi: strong.map(getPlanetNameHi),
      moderateSignificators: moderate,
      moderateSignificatorsHi: moderate.map(getPlanetNameHi),
      weakSignificators: weak,
      weakSignificatorsHi: weak.map(getPlanetNameHi),
    });
  }

  return result;
}

function generateKPPredictions(
  planets: KPPlanet[],
  cusps: KPCusp[],
  significators: Significator[],
): KPPrediction[] {
  void planets;
  void cusps;
  const predictions: KPPrediction[] = [];

  const marriageSignificators = significators.find((s) => s.house === 7);
  if (marriageSignificators) {
    predictions.push({
      category: 'marriage',
      categoryHi: 'विवाह',
      prediction: generateMarriagePrediction(marriageSignificators),
      predictionHi: generateMarriagePredictionHi(marriageSignificators),
      timing: 'Between 25-30 years',
      timingHi: '25-30 वर्ष के बीच',
      probability: calculateProbability(marriageSignificators),
      significators: marriageSignificators.strongSignificators,
      significatorsHi: marriageSignificators.strongSignificatorsHi,
    });
  }

  const careerSignificators = significators.find((s) => s.house === 10);
  if (careerSignificators) {
    predictions.push({
      category: 'career',
      categoryHi: 'करियर',
      prediction: generateCareerPrediction(careerSignificators),
      predictionHi: generateCareerPredictionHi(careerSignificators),
      timing: 'Major changes after 28 years',
      timingHi: '28 वर्ष के बाद बड़े बदलाव',
      probability: calculateProbability(careerSignificators),
      significators: careerSignificators.strongSignificators,
      significatorsHi: careerSignificators.strongSignificatorsHi,
    });
  }

  return predictions;
}

function calculateKPTiming(planets: KPPlanet[], predictions: KPPrediction[]): KPTiming[] {
  void planets;
  void predictions;
  // Simplified timing placeholder — real KP timing needs the Vimshottari chain.
  return [
    {
      event: 'Marriage',
      eventHi: 'विवाह',
      dasha: 'Venus',
      dashaHi: 'शुक्र',
      bhukti: 'Jupiter',
      bhuktiHi: 'गुरु',
      antara: 'Moon',
      antaraHi: 'चंद्र',
      period: '2026-2027',
      periodHi: '2026-2027',
      probability: 75,
    },
  ];
}

// ---------------------------------------------------------------------------
// Strength / probability helpers
// ---------------------------------------------------------------------------

function calculatePlanetStrength(
  planet: NormalizedPlanet,
  starLord: string,
  subLord: string,
): number {
  let strength = 50;
  if (planet.rashiIndex === getExaltationSign(planet.name)) strength += 30;
  if (planet.rashiIndex === getOwnSign(planet.name)) strength += 20;
  if (starLord === planet.name) strength += 15;
  if (subLord === planet.name) strength += 5;
  return Math.min(100, strength);
}

function calculateSubLordStrength(houses: number[]): number {
  let strength = 50;
  houses.forEach((house) => {
    if ([1, 4, 5, 7, 9, 10, 11].includes(house)) strength += 10;
    if ([6, 8, 12].includes(house)) strength -= 5;
  });
  return Math.max(0, Math.min(100, strength));
}

function calculateProbability(significator: Significator): number {
  const strongCount = significator.strongSignificators.length;
  const moderateCount = significator.moderateSignificators.length;
  return Math.min(95, 30 + strongCount * 20 + moderateCount * 10);
}

function generateMarriagePrediction(significator: Significator): string {
  if (significator.strongSignificators.length > 0) {
    return 'Strong possibility of marriage. Partner will be supportive and compatible.';
  }
  return 'Marriage may face some delays but will eventually happen.';
}

function generateMarriagePredictionHi(significator: Significator): string {
  if (significator.strongSignificators.length > 0) {
    return 'विवाह की प्रबल संभावना। जीवनसाथी सहयोगी और अनुकूल होगा।';
  }
  return 'विवाह में कुछ देरी हो सकती है लेकिन अंततः होगा।';
}

function generateCareerPrediction(significator: Significator): string {
  void significator;
  return 'Career will see significant growth. Leadership opportunities await.';
}

function generateCareerPredictionHi(significator: Significator): string {
  void significator;
  return 'करियर में महत्वपूर्ण वृद्धि होगी। नेतृत्व के अवसर मिलेंगे।';
}

// ---------------------------------------------------------------------------
// Name / dignity lookups
// ---------------------------------------------------------------------------

function getSignName(signIndex: number): string {
  return SIGN_NAMES_EN[signIndex] ?? 'Unknown';
}

function getSignNameHi(signIndex: number): string {
  return SIGN_NAMES_HI[signIndex] ?? 'अज्ञात';
}

function getPlanetNameHi(planet: string): string {
  return PLANET_NAMES_HI[planet] ?? planet;
}

function getExaltationSign(planet: string): number {
  const exaltations: Record<string, number> = {
    Sun: 0, Moon: 1, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 11, Saturn: 6,
  };
  return exaltations[planet] ?? -1;
}

function getOwnSign(planet: string): number {
  const ownSigns: Record<string, number[]> = {
    Sun: [4], Moon: [3], Mars: [0, 7], Mercury: [2, 5],
    Jupiter: [8, 11], Venus: [1, 6], Saturn: [9, 10],
  };
  return ownSigns[planet]?.[0] ?? -1;
}

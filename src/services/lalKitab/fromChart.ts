import {
  RASHIS,
  type Graha,
  type LalKitabChart,
  buildLalKitabChart,
} from './lalKitabChart';

const GRAHA_ALIASES: Readonly<Record<string, Graha>> = {
  sun: 'Sun', surya: 'Sun', ravi: 'Sun', 'सूर्य': 'Sun',
  moon: 'Moon', chandra: 'Moon', 'चंद्र': 'Moon',
  mars: 'Mars', mangal: 'Mars', 'मंगल': 'Mars',
  mercury: 'Mercury', budh: 'Mercury', budha: 'Mercury', 'बुध': 'Mercury',
  jupiter: 'Jupiter', guru: 'Jupiter', brihaspati: 'Jupiter', 'गुरु': 'Jupiter',
  venus: 'Venus', shukra: 'Venus', 'शुक्र': 'Venus',
  saturn: 'Saturn', shani: 'Saturn', 'शनि': 'Saturn',
  rahu: 'Rahu', 'राहु': 'Rahu',
  ketu: 'Ketu', 'केतु': 'Ketu',
};

const RASHI_ALIASES: Readonly<Record<string, number>> = RASHIS.reduce(
  (acc, rashi, i) => ({ ...acc, [rashi.toLowerCase()]: i }),
  {} as Record<string, number>,
);

export interface EnginePlanet {
  readonly name?: unknown;
  readonly planet?: unknown;
  readonly longitude?: unknown;
  readonly absoluteLongitude?: unknown;
  readonly siderealLongitude?: unknown;
  readonly rashi?: unknown;
  readonly rashiIndex?: unknown;
  readonly rashiName?: unknown;
  readonly sign?: unknown;
  readonly degrees?: unknown;
}

const num = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? v : null;

const wrap = (n: number): number => ((n % 360) + 360) % 360;

export function toGraha(raw: unknown): Graha | null {
  if (typeof raw !== 'string') return null;
  return GRAHA_ALIASES[raw.trim().toLowerCase()] ?? null;
}

/**
 * Resolve an absolute sidereal longitude. Returns null when the shape is
 * not understood, so the caller can report it instead of charting a guess.
 */
export function toLongitude(planet: EnginePlanet): number | null {
  // Sidereal-anchored fields win: this frame is Lahiri sidereal, and a generic
  // `longitude` may be tropical in some engine shapes.
  const sidereal = num(planet.siderealLongitude);
  if (sidereal !== null) return wrap(sidereal);

  const degrees = num(planet.degrees);
  if (degrees !== null) {
    // Engine shape: numeric rashiIndex + degrees within the sign.
    const rashiIndex = num(planet.rashiIndex);
    if (rashiIndex !== null && rashiIndex >= 0 && rashiIndex < 12) {
      return wrap(rashiIndex * 30 + degrees);
    }

    const rashiName =
      typeof planet.rashiName === 'string' ? planet.rashiName
      : typeof planet.rashi === 'string' ? planet.rashi
      : planet.sign;
    if (typeof rashiName === 'string') {
      const index = RASHI_ALIASES[rashiName.trim().toLowerCase()];
      if (index !== undefined) return wrap(index * 30 + degrees);
    }
  }

  const direct = num(planet.longitude) ?? num(planet.absoluteLongitude);
  if (direct !== null) return wrap(direct);

  return null;
}

export interface BuildResult {
  readonly chart: LalKitabChart | null;
  readonly unresolved: readonly string[];
}

const asPlanet = (v: unknown): EnginePlanet =>
  typeof v === 'object' && v !== null ? (v as EnginePlanet) : {};

export function buildFromEngine(planets: readonly unknown[]): BuildResult {
  const unresolved: string[] = [];
  const seen = new Set<Graha>();
  const input: { graha: Graha; longitude: number }[] = [];

  for (const raw of planets) {
    const planet = asPlanet(raw);
    const graha = toGraha(planet.name ?? planet.planet);
    if (!graha) {
      unresolved.push(String(planet.name ?? planet.planet ?? 'unknown'));
      continue;
    }
    if (seen.has(graha)) continue;

    const longitude = toLongitude(planet);
    if (longitude === null) {
      unresolved.push(graha);
      continue;
    }

    seen.add(graha);
    input.push({ graha, longitude });
  }

  if (input.length === 0) return { chart: null, unresolved };

  return { chart: buildLalKitabChart(input), unresolved };
}

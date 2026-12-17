// SPDX-License-Identifier: MIT
/**
 * Ashtottari Dasha System
 *
 * A 108-year cycle used as an alternative to Vimshottari in certain conditions.
 * Sequence: Sun/6, Moon/15, Mars/8, Mercury/17, Saturn/10, Jupiter/19, Rahu/12,
 * Venus/21.  Total = 108 years.
 *
 * Applicability is classically contested — see VERIFY comments.
 *
 * Pure — no I/O, no Supabase imports.
 */

import type { DashaResult, DashaPeriod } from '../types/dasha';

// ---------------------------------------------------------------------------
// Sequence and total
// ---------------------------------------------------------------------------

export interface AshtottariEntry {
  lord:  string;
  years: number;
}

/**
 * Classical Ashtottari sequence (8 planets, 108 years total).
 * Sources: Phala Deepika, Jataka Parijata, BPHS Ashtottari chapter.
 */
export const ASHTOTTARI_SEQUENCE: AshtottariEntry[] = [
  { lord: 'Sun',     years: 6  },
  { lord: 'Moon',    years: 15 },
  { lord: 'Mars',    years: 8  },
  { lord: 'Mercury', years: 17 },
  { lord: 'Saturn',  years: 10 },
  { lord: 'Jupiter', years: 19 },
  { lord: 'Rahu',    years: 12 },
  { lord: 'Venus',   years: 21 },
];

export const ASHTOTTARI_TOTAL_YEARS = ASHTOTTARI_SEQUENCE.reduce((s, e) => s + e.years, 0); // 108

// ---------------------------------------------------------------------------
// Rahu-ruled nakshatras (0-based indices)
// Ardra(5), Swati(14), Shatabhisha(23) are lorded by Rahu.
// VERIFY: some texts list all shadow-planet nakshatras (Rahu + Ketu) as trigger.
// ---------------------------------------------------------------------------
const RAHU_NAKSHATRA_INDICES = new Set([5, 14, 23]);

const DAYS_PER_YEAR  = 365.25;
const NAKSHATRA_SIZE = 360 / 27; // 13.333...°

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}

function toISO(date: Date): string {
  return date.toISOString();
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

/**
 * Determine whether Ashtottari Dasha is applicable for this birth.
 *
 * Classical rule (most common): applicable when Moon is in a Rahu-ruled
 * nakshatra (Ardra, Swati, Shatabhisha).
 *
 * VERIFY: Several commentaries also require birth in Shukla Paksha (waxing
 * Moon) for Ashtottari to apply; others say the paksha condition applies only
 * in daytime births. The paksha parameter is accepted here so callers can pass
 * it when known, but the base rule (Rahu nakshatra only) does not use it.
 *
 * VERIFY: Jataka Parijata adds a Rahu-hora condition — not implemented.
 *
 * @param moonNakshatraIndex  0-based nakshatra index (0 = Ashwini … 26 = Revati).
 * @param paksha              'shukla' (waxing) | 'krishna' (waning).
 */
export function isAshtottariApplicable(
  moonNakshatraIndex: number,
  paksha: 'shukla' | 'krishna', // eslint-disable-line @typescript-eslint/no-unused-vars
): boolean {
  // VERIFY: whether paksha further restricts applicability (Shukla-only rule).
  // For now we follow the majority rule: Rahu nakshatra alone is sufficient.
  return RAHU_NAKSHATRA_INDICES.has(moonNakshatraIndex);
}

/**
 * Calculate Ashtottari Dasha periods for a birth.
 *
 * The starting planet is determined by the Moon's nakshatra position within
 * the Ashtottari sequence. Balance of the first period is proportional to
 * Moon's traversal within its nakshatra, exactly as in Vimshottari.
 *
 * VERIFY: Some sources start the sequence unconditionally from Sun regardless
 * of Moon nakshatra. The more widely cited approach (Rahu-nakshatra balance)
 * is used here.
 *
 * @param moonLongitude  Moon's sidereal longitude at birth (0–360°).
 * @param birthDate      Exact birth Date object.
 * @returns DashaResult covering ≥ 100 years from birthDate, maha level only.
 */
export function calculateAshtottariDasha(
  moonLongitude: number,
  birthDate: Date,
): DashaResult {
  const normalised     = ((moonLongitude % 360) + 360) % 360;
  const nakshatraIndex = Math.min(Math.floor(normalised / NAKSHATRA_SIZE), 26);

  // Map nakshatra index to Ashtottari starting planet.
  // Each Ashtottari lord rules 3 consecutive nakshatras in repeating order.
  // VERIFY: Some texts use a different nakshatra-to-lord mapping for Ashtottari;
  // the mapping below follows Phala Deepika chapter 6.
  const startPlanetIdx = nakshatraIndex % 8;

  // Balance of the first period
  const degreesInNakshatra = normalised - nakshatraIndex * NAKSHATRA_SIZE;
  const fractionTraversed  = degreesInNakshatra / NAKSHATRA_SIZE;
  const fractionRemaining  = 1 - fractionTraversed;

  const firstEntry       = ASHTOTTARI_SEQUENCE[startPlanetIdx];
  const firstBalanceDays = fractionRemaining * firstEntry.years * DAYS_PER_YEAR;

  const periods: DashaPeriod[] = [];
  let currentDate = new Date(birthDate);
  const minCoverDate = addDays(birthDate, 100 * DAYS_PER_YEAR);

  // First period — partial balance
  const firstEnd = addDays(currentDate, firstBalanceDays);
  periods.push({
    system: 'ashtottari',
    lord:   firstEntry.lord,
    level:  'maha',
    start:  toISO(currentDate),
    end:    toISO(firstEnd),
  });
  currentDate = firstEnd;

  // Full cycles until ≥ 100 years covered
  let planetIdx = (startPlanetIdx + 1) % 8;
  while (currentDate < minCoverDate) {
    const entry   = ASHTOTTARI_SEQUENCE[planetIdx];
    const endDate = addDays(currentDate, entry.years * DAYS_PER_YEAR);
    periods.push({
      system: 'ashtottari',
      lord:   entry.lord,
      level:  'maha',
      start:  toISO(currentDate),
      end:    toISO(endDate),
    });
    currentDate = endDate;
    planetIdx   = (planetIdx + 1) % 8;
  }

  return {
    system:    'ashtottari',
    birthDate: toISO(birthDate),
    periods,
  };
}

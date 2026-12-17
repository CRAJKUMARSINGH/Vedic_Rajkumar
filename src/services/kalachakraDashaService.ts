// SPDX-License-Identifier: MIT
/**
 * Kalachakra Dasha System
 *
 * A nakshatra-group-based system where the base lifetime (paramayus) differs
 * by which of the three nakshatra groups contains the Moon at birth.
 *
 * Group A nakshatras 1–9  → paramayus 100 years
 * Group B nakshatras 10–18 → paramayus 85 years
 * Group C nakshatras 19–27 → paramayus 83 years
 *   VERIFY: some texts give 86 years for Group C.
 *
 * Direction (Savya / Apasavya) is determined by Moon nakshatra + pada.
 * VERIFY: exact pada boundary rules differ between BPHS and Jaimini schools.
 *
 * Pure — no I/O, no Supabase imports.
 */

import type { DashaResult, DashaPeriod } from '../types/dasha';

// ---------------------------------------------------------------------------
// Nakshatra groups and paramayus
// ---------------------------------------------------------------------------

export type KalachakraGroup = 'A' | 'B' | 'C';

/**
 * Paramayus (maximum lifetime) in years for each nakshatra group.
 * VERIFY: Group C — most printed editions give 83; some give 86.
 */
export const PARAMAYUS: Record<KalachakraGroup, number> = {
  A: 100,
  B: 85,
  C: 83, // VERIFY: 83 vs 86 in different recensions of BPHS
};

/**
 * Returns the nakshatra group for a 1-based nakshatra number (1–27).
 */
export function getNakshatraGroup(nakshatraNumber: number): KalachakraGroup {
  if (nakshatraNumber >= 1 && nakshatraNumber <= 9)  return 'A';
  if (nakshatraNumber >= 10 && nakshatraNumber <= 18) return 'B';
  return 'C'; // 19–27
}

// ---------------------------------------------------------------------------
// Savya / Apasavya (direction)
//
// VERIFY: The exact rule for Savya vs Apasavya is contested.
// Most commentaries (Krishnamurti, Suresh Chandra Mishra) state:
//   Savya   = even-numbered padas (2, 4) within the nakshatra
//   Apasavya = odd-numbered padas (1, 3) within the nakshatra
// Some texts reverse this or use nakshatra number parity instead of pada.
// VERIFY: Vaidyanatha Dikshita gives yet another rule based on nakshatra group.
// ---------------------------------------------------------------------------

export type KalachakraDirection = 'savya' | 'apasavya';

/**
 * Determine dasha direction from Moon pada (1-based).
 * VERIFY: pada-parity definition may be reversed in some recensions.
 */
export function getDirection(pada: number): KalachakraDirection {
  // VERIFY: even-pada = Savya is the majority reading; some reverse this.
  return pada % 2 === 0 ? 'savya' : 'apasavya';
}

// ---------------------------------------------------------------------------
// Kalachakra dasha lords and periods
//
// In Savya direction the navagrahas are listed in one order; in Apasavya
// they run in reverse. Each lord rules (paramayus / 9) years.
// VERIFY: exact planet ordering within each direction group differs between
// BPHS chapter 46 and Krishnamurti Padhdhati exposition.
// ---------------------------------------------------------------------------

/** Savya direction planet order (most common reading of BPHS ch. 46). */
const SAVYA_LORDS: string[] = [
  'Sun', 'Moon', 'Jupiter', 'Mars', 'Mercury', 'Saturn', 'Ketu', 'Venus', 'Rahu',
];

/** Apasavya direction = reverse of Savya per majority commentaries.
 *  VERIFY: some texts use a different reverse sequence, not simple reversal. */
const APASAVYA_LORDS: string[] = [...SAVYA_LORDS].reverse();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const DAYS_PER_YEAR  = 365.25;
const NAKSHATRA_SIZE = 360 / 27; // 13.333...°

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}

function toISO(date: Date): string {
  return date.toISOString();
}

/**
 * Calculate pada (1-based, 1–4) from Moon longitude within its nakshatra.
 */
function calculatePada(moonLongitude: number): number {
  const normalised         = ((moonLongitude % 360) + 360) % 360;
  const nakshatraIndex     = Math.min(Math.floor(normalised / NAKSHATRA_SIZE), 26);
  const degreesInNakshatra = normalised - nakshatraIndex * NAKSHATRA_SIZE;
  const pada               = Math.min(Math.floor(degreesInNakshatra / (NAKSHATRA_SIZE / 4)) + 1, 4);
  return pada;
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

/**
 * Calculate Kalachakra Dasha periods for a birth.
 *
 * Returns maha-level periods covering ≥ 100 years from birthDate.
 * The starting lord is derived from Moon's nakshatra and pada.
 *
 * VERIFY: Starting-lord derivation — BPHS uses the nakshatra's position
 * within its group to identify the starting lord (not simply index % 9).
 * The simpler `nakshatraIndex % 9` mapping is used here as the most cited
 * approximation; a full table lookup should replace this in a production build.
 *
 * @param moonLongitude  Moon's sidereal longitude at birth (0–360°).
 * @param birthDate      Exact birth Date object.
 */
export function calculateKalachakraDasha(
  moonLongitude: number,
  birthDate: Date,
): DashaResult {
  const normalised     = ((moonLongitude % 360) + 360) % 360;
  const nakshatraIndex = Math.min(Math.floor(normalised / NAKSHATRA_SIZE), 26);
  const nakshatraNum   = nakshatraIndex + 1; // 1-based

  const group      = getNakshatraGroup(nakshatraNum);
  const paramayus  = PARAMAYUS[group];
  const periodYears = paramayus / 9; // each of 9 lords gets equal share

  const pada       = calculatePada(normalised);
  const direction  = getDirection(pada);
  const lords      = direction === 'savya' ? SAVYA_LORDS : APASAVYA_LORDS;

  // Starting lord index within the direction sequence.
  // VERIFY: BPHS ch. 46 specifies a lookup table per nakshatra;
  // `nakshatraIndex % 9` is used here as the most common approximation.
  const startLordIdx = nakshatraIndex % 9;

  // Balance of first period (proportional to fraction remaining in nakshatra)
  const degreesInNakshatra = normalised - nakshatraIndex * NAKSHATRA_SIZE;
  const fractionTraversed  = degreesInNakshatra / NAKSHATRA_SIZE;
  const fractionRemaining  = 1 - fractionTraversed;
  const firstBalanceDays   = fractionRemaining * periodYears * DAYS_PER_YEAR;

  const periods: DashaPeriod[] = [];
  let currentDate = new Date(birthDate);
  const minCoverDate = addDays(birthDate, 100 * DAYS_PER_YEAR);

  // First period — partial balance
  const firstEnd = addDays(currentDate, firstBalanceDays);
  periods.push({
    system: 'kalachakra',
    lord:   lords[startLordIdx],
    level:  'maha',
    start:  toISO(currentDate),
    end:    toISO(firstEnd),
  });
  currentDate = firstEnd;

  // Full periods until ≥ 100 years covered
  let lordIdx = (startLordIdx + 1) % 9;
  while (currentDate < minCoverDate) {
    const lord    = lords[lordIdx];
    const endDate = addDays(currentDate, periodYears * DAYS_PER_YEAR);
    periods.push({
      system: 'kalachakra',
      lord,
      level:  'maha',
      start:  toISO(currentDate),
      end:    toISO(endDate),
    });
    currentDate = endDate;
    lordIdx     = (lordIdx + 1) % 9;
  }

  return {
    system:    'kalachakra',
    birthDate: toISO(birthDate),
    periods,
  };
}

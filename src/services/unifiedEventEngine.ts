// SPDX-License-Identifier: MIT
/**
 * Unified Event Engine
 *
 * Combines signals from multiple dasha systems, Sade Sati, and Ashtakavarga
 * to produce a scored list of favorable monthly windows within a given year.
 *
 * Scoring weights:
 *   Vimshottari quality  40 %
 *   Yogini quality       20 %
 *   Sade Sati active    −30 (penalty, not a percentage)
 *   SAV score           10 % (Ashtakavarga, normalised 0–56 → 0–10)
 *
 * Score is clamped to [0, 100].
 * Windows are month-granularity, sorted by start date ascending.
 *
 * Pure — no I/O, no Supabase imports.
 */

import type { DashaPeriod } from '../types/dasha';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface FavorableWindow {
  /** ISO-8601 UTC — first moment of the month. */
  start: string;
  /** ISO-8601 UTC — last moment of the month (exclusive). */
  end:   string;
  /** Composite score in [0, 100]. */
  score: number;
  /** Human-readable label. */
  label: { en: string; hi: string };
  /** Which factors contributed to this score. */
  factors: string[];
}

export interface UnifiedEventInput {
  vimshottariPeriods: DashaPeriod[];
  yoginiPeriods:      DashaPeriod[];
  /** True if the native is currently running Sade Sati (Saturn transit). */
  sadeSatiActive:     boolean;
  /**
   * Month-keyed Sarvashtakavarga scores (0–56).
   * Key format: "YYYY-MM" (e.g. "2025-03").
   * Missing months default to 28 (neutral mid-point).
   */
  savTransitScores: Record<string, number>;
}

// ---------------------------------------------------------------------------
// Planet quality lookup
//
// A simple benefic / neutral / malefic classification used to convert a
// dasha lord into a 0–100 quality score for scoring purposes.
// ---------------------------------------------------------------------------

/** Natural benefic lords score higher; natural malefics score lower. */
const LORD_QUALITY: Record<string, number> = {
  Jupiter: 90,
  Venus:   85,
  Moon:    75,
  Mercury: 65,
  Sun:     60,
  Mars:    40,
  Saturn:  35,
  Rahu:    30,
  Ketu:    30,
};

function lordQuality(lord: string): number {
  return LORD_QUALITY[lord] ?? 50;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Find the active dasha lord(s) on a given Date from a list of DashaPeriod.
 * Returns the lord of the first period whose interval contains `date`.
 */
function activeLordOn(periods: DashaPeriod[], date: Date): string | null {
  const ts = date.getTime();
  for (const p of periods) {
    const s = new Date(p.start).getTime();
    const e = new Date(p.end).getTime();
    if (ts >= s && ts < e) return p.lord;
  }
  return null;
}

/** Clamp a number to [min, max]. */
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Zero-pad a number to 2 digits. */
function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** ISO-8601 UTC string for the first millisecond of a month. */
function monthStart(year: number, month: number): string {
  return new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0)).toISOString();
}

/** ISO-8601 UTC string for the first millisecond of the NEXT month (exclusive end). */
function monthEnd(year: number, month: number): string {
  return new Date(Date.UTC(year, month, 1, 0, 0, 0, 0)).toISOString();
}

/** Midpoint of a month as a Date (used to sample active dasha periods). */
function monthMidpoint(year: number, month: number): Date {
  return new Date(Date.UTC(year, month - 1, 15, 12, 0, 0, 0));
}

/** Build "YYYY-MM" key from year + month (1-based). */
function monthKey(year: number, month: number): string {
  return `${year}-${pad2(month)}`;
}

/** Human-readable month name in English. */
const MONTH_NAMES_EN = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

/** Human-readable month name in Hindi. */
const MONTH_NAMES_HI = [
  'जनवरी','फरवरी','मार्च','अप्रैल','मई','जून',
  'जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर',
];

// SAV neutral mid-point (out of max 56) used when a month is missing
const SAV_NEUTRAL = 28;
const SAV_MAX     = 56;

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

/**
 * Compute favorable monthly windows for `year`.
 *
 * @param input  Combined dasha + transit input.
 * @param year   Calendar year (e.g. 2025).
 * @returns 12 FavorableWindow entries, one per calendar month, sorted by
 *          start date ascending.
 */
export function computeFavorableWindows(
  input: UnifiedEventInput,
  year: number,
): FavorableWindow[] {
  const windows: FavorableWindow[] = [];

  for (let month = 1; month <= 12; month++) {
    const mid      = monthMidpoint(year, month);
    const key      = monthKey(year, month);
    const factors: string[] = [];

    // --- Vimshottari (40 %) ---
    const vimLord    = activeLordOn(input.vimshottariPeriods, mid);
    const vimQuality = vimLord !== null ? lordQuality(vimLord) : 50;
    const vimScore   = vimQuality * 0.40;
    if (vimLord) factors.push(`Vimshottari: ${vimLord}`);

    // --- Yogini (20 %) ---
    const yogLord    = activeLordOn(input.yoginiPeriods, mid);
    const yogQuality = yogLord !== null ? lordQuality(yogLord) : 50;
    const yogScore   = yogQuality * 0.20;
    if (yogLord) factors.push(`Yogini: ${yogLord}`);

    // --- Sade Sati penalty (−30 flat) ---
    const sadePenalty = input.sadeSatiActive ? -30 : 0;
    if (input.sadeSatiActive) factors.push('Sade Sati active (−30)');

    // --- SAV normalised to 10 % ---
    const rawSAV    = input.savTransitScores[key] ?? SAV_NEUTRAL;
    const savNorm   = (rawSAV / SAV_MAX) * 10;   // 0–10
    if (rawSAV !== SAV_NEUTRAL) factors.push(`SAV: ${rawSAV}/56`);

    // --- Composite ---
    const rawScore = vimScore + yogScore + sadePenalty + savNorm;
    const score    = clamp(Math.round(rawScore), 0, 100);

    // --- Label ---
    const monthNameEn = MONTH_NAMES_EN[month - 1];
    const monthNameHi = MONTH_NAMES_HI[month - 1];
    const label = {
      en: score >= 70
        ? `${monthNameEn} ${year} — Favorable`
        : score >= 40
          ? `${monthNameEn} ${year} — Mixed`
          : `${monthNameEn} ${year} — Challenging`,
      hi: score >= 70
        ? `${monthNameHi} ${year} — शुभ`
        : score >= 40
          ? `${monthNameHi} ${year} — मिश्रित`
          : `${monthNameHi} ${year} — चुनौतीपूर्ण`,
    };

    windows.push({
      start: monthStart(year, month),
      end:   monthEnd(year, month),
      score,
      label,
      factors,
    });
  }

  // Already in month order (1→12), but sort explicitly for correctness
  windows.sort((a, b) => a.start.localeCompare(b.start));

  return windows;
}

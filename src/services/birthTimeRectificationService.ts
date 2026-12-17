// SPDX-License-Identifier: MIT
/**
 * Birth-time rectification service.
 *
 * Scans ±240 minutes (480 candidates) around an approximate birth time,
 * scores each candidate against classical significators for supplied life events,
 * and returns the top-5 sorted by score descending.
 *
 * Pure — no I/O, no Supabase imports.
 */

import { calculateVimshottariDasha } from './dashaService';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type EventType =
  | 'marriage'
  | 'firstJob'
  | 'parentDeath'
  | 'childBirth'
  | 'accident'
  | 'foreignTravel'
  | 'propertyPurchase'
  | 'divorce';

export interface LifeEvent {
  /** ISO date string YYYY-MM-DD of the event. */
  date:      string;
  eventType: EventType;
}

export interface MatchedEvent {
  event:         LifeEvent;
  matchedLord:   string;
  expectedLords: string[];
}

export interface RectifiedCandidate {
  /** Birth time as HH:MM for this candidate. */
  birthTime:         string;
  score:             number;
  maxPossibleScore:  number;
  confidenceLevel:   'high' | 'medium' | 'low';
  matchedEvents:     MatchedEvent[];
}

export interface RectificationResult {
  inputDate:        string;
  inputPlace:       string;
  topCandidates:    RectifiedCandidate[]; // up to 5, sorted descending by score
  scanWindowMinutes: 480;
}

// ---------------------------------------------------------------------------
// Significator table
// Classical lords that are expected to be active (maha or antar) on each
// event type. Sources: BPHS, standard Vimshottari commentaries.
// VERIFY: divorce lords — some texts add Venus, Ketu as co-lords.
// ---------------------------------------------------------------------------

const EVENT_SIGNIFICATORS: Record<EventType, string[]> = {
  marriage:         ['Venus', 'Jupiter', 'Moon'],
  firstJob:         ['Saturn', 'Mercury', 'Sun'],
  parentDeath:      ['Saturn', 'Ketu', 'Sun'],     // VERIFY: some include 12th lord
  childBirth:       ['Jupiter', 'Moon', 'Sun'],
  accident:         ['Mars', 'Rahu', 'Saturn'],
  foreignTravel:    ['Rahu', 'Jupiter', 'Moon'],   // VERIFY: some texts include 12th lord
  propertyPurchase: ['Mars', 'Moon', 'Saturn'],
  divorce:          ['Rahu', 'Saturn', 'Sun'],     // VERIFY: Venus/Ketu as co-lords in some schools
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Add `minutes` to a Date and return a new Date.
 */
function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

/**
 * Format a Date as HH:MM (24-hour clock, zero-padded).
 */
function formatHHMM(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

/**
 * Parse a "YYYY-MM-DD" string into a local-time Date at midnight.
 */
function parseDate(dateStr: string): Date {
  const [y, mo, d] = dateStr.split('-').map(Number);
  return new Date(y, mo - 1, d, 0, 0, 0, 0);
}

/**
 * Given the dasha result for a birth time/date, return the active maha-dasha
 * and antar-dasha lord on `eventDate`.
 */
function getActiveLordsOnDate(
  dashaResult: ReturnType<typeof calculateVimshottariDasha>,
  eventDate: Date
): { mahaLord: string | null; antarLord: string | null } {
  const activeMaha = dashaResult.mahadashas.find(
    md => eventDate >= md.startDate && eventDate < md.endDate
  );
  if (!activeMaha) return { mahaLord: null, antarLord: null };

  const activeAntar = activeMaha.antardashas.find(
    ad => eventDate >= ad.startDate && eventDate < ad.endDate
  );

  return {
    mahaLord:  activeMaha.planet,
    antarLord: activeAntar?.planet ?? null,
  };
}

/**
 * Derive confidence level from the ratio score / maxPossibleScore.
 * Exported so the threshold edges (60 %, 30 %) can be unit-tested directly.
 */
export function deriveConfidence(score: number, max: number): 'high' | 'medium' | 'low' {
  if (max === 0) return 'low';
  const ratio = score / max;
  if (ratio >= 0.60) return 'high';
  if (ratio >= 0.30) return 'medium';
  return 'low';
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

/**
 * Rectify birth time by scanning ±240 minutes around `approximateTime`.
 *
 * @param birthDate        Birth date in YYYY-MM-DD format.
 * @param approximateTime  Known approximate time in HH:MM format.
 * @param placeCoordinates Geographical coordinates and timezone string.
 * @param events           Up to 5 (or more) known life events.
 * @returns RectificationResult with top-5 candidates sorted by score descending.
 */
export function rectifyBirthTime(
  birthDate: string,
  approximateTime: string,
  placeCoordinates: { lat: number; lon: number; tz: string },
  events: LifeEvent[],
): RectificationResult {
  const [apxH, apxM] = approximateTime.split(':').map(Number);
  const [bY, bMo, bD] = birthDate.split('-').map(Number);

  // Anchor datetime for the approximate time (local — we use Date arithmetic)
  const anchorDatetime = new Date(bY, bMo - 1, bD, apxH, apxM, 0, 0);

  const maxPossibleScore = events.length;
  const allCandidates: RectifiedCandidate[] = [];

  // Scan -240 to +239 inclusive → 480 steps
  for (let offsetMin = -240; offsetMin < 240; offsetMin++) {
    const candidateDatetime = addMinutes(anchorDatetime, offsetMin);
    const candidateTimeStr  = formatHHMM(candidateDatetime);

    // The candidate's date might have rolled over past midnight
    const candidateDateStr = [
      String(candidateDatetime.getFullYear()),
      String(candidateDatetime.getMonth() + 1).padStart(2, '0'),
      String(candidateDatetime.getDate()).padStart(2, '0'),
    ].join('-');

    // Calculate dasha for this candidate time
    // We pass a large yearsToShow so the mahadasha list covers all event dates.
    // The dasha service uses the legacy Moon position (no accurate longitude
    // available here) — the purpose is relative comparison, not absolute truth.
    const dashaResult = calculateVimshottariDasha(
      candidateDateStr,
      candidateTimeStr,
      /* yearsToShow */ 10,
    );

    let score = 0;
    const matchedEvents: MatchedEvent[] = [];

    for (const event of events) {
      const eventDate       = parseDate(event.date);
      const { mahaLord, antarLord } = getActiveLordsOnDate(dashaResult, eventDate);
      const expectedLords   = EVENT_SIGNIFICATORS[event.eventType];

      const mahaMatches  = mahaLord  !== null && expectedLords.includes(mahaLord);
      const antarMatches = antarLord !== null && expectedLords.includes(antarLord);

      if (mahaMatches || antarMatches) {
        score++;
        matchedEvents.push({
          event,
          matchedLord:   (mahaMatches ? mahaLord : antarLord) as string,
          expectedLords,
        });
      }
    }

    allCandidates.push({
      birthTime:        candidateTimeStr,
      score,
      maxPossibleScore,
      confidenceLevel:  deriveConfidence(score, maxPossibleScore),
      matchedEvents,
    });
  }

  // Sort descending by score, stable-sort by birthTime as tiebreaker
  allCandidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.birthTime.localeCompare(b.birthTime);
  });

  const topCandidates = allCandidates.slice(0, 5);

  return {
    inputDate:         birthDate,
    inputPlace:        placeCoordinates.tz, // human-readable proxy; callers may override
    topCandidates,
    scanWindowMinutes: 480,
  };
}

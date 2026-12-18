/**
 * Task 2.4 — fixtures and properties for the three alternate dasha systems.
 *
 * Properties (design §"Correctness Properties"):
 *  4. Yogini — the first full cycle (8 yoginis) sums to 36 years, for all 27
 *     starting nakshatras.
 *  5. Ashtottari — the first full cycle sums to 108 years when applicable.
 *  6. Kalachakra — the base paramayus is in the allowed set {100, 85, 83, 86}.
 *  7. Every `DashaPeriod` from a Feature-2 service carries the shared contract
 *     shape `{ system, lord, level, start, end }` with `start < end`.
 *
 * Inputs are synthetic — no real seed-bank birth data (confidentiality order).
 */

import { describe, it, expect } from 'vitest';
import {
  calculateYoginiDasha,
} from '@/services/yoginiDashaService';
import {
  calculateAshtottariDasha,
  isAshtottariApplicable,
  ASHTOTTARI_SEQUENCE,
  ASHTOTTARI_TOTAL_YEARS,
} from '@/services/ashtottariDashaService';
import {
  calculateKalachakraDasha,
  getNakshatraGroup,
  PARAMAYUS,
  type KalachakraGroup,
} from '@/services/kalachakraDashaService';
import type { DashaPeriod } from '@/types/dasha';

const NAKSHATRA_SPAN = 360 / 27;
const DAYS_PER_YEAR = 365.25;

/** Length of a period in years, from its ISO start/end. */
function yearsOf(p: DashaPeriod): number {
  return (Date.parse(p.end) - Date.parse(p.start)) / (DAYS_PER_YEAR * 86_400_000);
}

/** Sum the first full 8-period cycle (skipping the partial first period). */
function firstCycleYears(periods: DashaPeriod[]): number {
  return periods.slice(1, 9).reduce((sum, p) => sum + yearsOf(p), 0);
}

/**
 * Length of a full Ashtottari cycle in years, measured across 8 consecutive
 * lords. The first lord is emitted as a partial balance (midNakshatra →
 * exactly 50 % traversed), so its traversed half is restored before measuring.
 */
function cycleYears(periods: DashaPeriod[], firstLordFullYears: number): number {
  const traversed   = 0.5 * firstLordFullYears; // midNakshatra = 50 % traversed
  const birth       = Date.parse(periods[0].start);
  const nominalStart = birth - traversed * DAYS_PER_YEAR * 86_400_000;
  const end          = Date.parse(periods[7].end);
  return (end - nominalStart) / (DAYS_PER_YEAR * 86_400_000);
}

const BIRTH = new Date('1990-06-15T04:30:00Z');
/** Middle of nakshatra `i` (0-based), which keeps the first period partial. */
const midNakshatra = (i: number) => (i + 0.5) * NAKSHATRA_SPAN;

describe('yoginiDashaService (Task 2.4)', () => {
  it('fixture — Ashwini (index 0) starts on Mangala', () => {
    const r = calculateYoginiDasha(0, BIRTH);
    expect(r.system).toBe('yogini');
    expect(r.periods[0].lord).toBe('Mangala');
  });

  it('Property 4 — the full cycle sums to 36 years for all 27 nakshatras', () => {
    for (let i = 0; i < 27; i++) {
      const r = calculateYoginiDasha(midNakshatra(i), BIRTH);
      expect(firstCycleYears(r.periods)).toBeCloseTo(36, 6);
    }
  });
});

describe('ashtottariDashaService (Task 2.4)', () => {
  it('fixture — the sequence totals 108 years', () => {
    expect(ASHTOTTARI_TOTAL_YEARS).toBe(108);
  });

  it('fixture — applicability only true on Rahu-ruled nakshatras', () => {
    expect(isAshtottariApplicable(5, 'shukla')).toBe(true); // Ardra
    expect(isAshtottariApplicable(14, 'shukla')).toBe(true); // Swati
    expect(isAshtottariApplicable(23, 'shukla')).toBe(true); // Shatabhisha
    expect(isAshtottariApplicable(0, 'shukla')).toBe(false); // Ashwini
    expect(isAshtottariApplicable(9, 'krishna')).toBe(false); // Magha
  });

  it('fixture — Ardra (index 5) starts on Jupiter', () => {
    const r = calculateAshtottariDasha(5 * NAKSHATRA_SPAN + 1, BIRTH);
    expect(r.system).toBe('ashtottari');
    expect(r.periods[0].lord).toBe('Jupiter');
  });

  it('Property 5 — the full cycle sums to 108 years when applicable', () => {
    for (const idx of [5, 14, 23]) {
      expect(isAshtottariApplicable(idx, 'shukla')).toBe(true);
      const r = calculateAshtottariDasha(midNakshatra(idx), BIRTH);
      const firstLordFullYears = ASHTOTTARI_SEQUENCE[idx % 8].years;
      // 8 consecutive lords (first lord's traversed balance restored) = 108.
      expect(cycleYears(r.periods, firstLordFullYears)).toBeCloseTo(108, 6);
    }
  });
});

describe('kalachakraDashaService (Task 2.4)', () => {
  it('fixture — nakshatra groups split 1–9 / 10–18 / 19–27', () => {
    expect(getNakshatraGroup(1)).toBe('A');
    expect(getNakshatraGroup(9)).toBe('A');
    expect(getNakshatraGroup(10)).toBe('B');
    expect(getNakshatraGroup(18)).toBe('B');
    expect(getNakshatraGroup(19)).toBe('C');
    expect(getNakshatraGroup(27)).toBe('C');
  });

  it('Property 6 — every paramayus belongs to the allowed set', () => {
    const allowed = new Set([100, 85, 83, 86]);
    for (const group of ['A', 'B', 'C'] as KalachakraGroup[]) {
      expect(allowed.has(PARAMAYUS[group])).toBe(true);
    }
    for (let n = 1; n <= 27; n++) {
      expect(allowed.has(PARAMAYUS[getNakshatraGroup(n)])).toBe(true);
    }
  });

  it('fixture — returns maha-level periods', () => {
    const r = calculateKalachakraDasha(midNakshatra(0), BIRTH);
    expect(r.system).toBe('kalachakra');
    expect(r.periods.length).toBeGreaterThan(0);
    expect(r.periods.every((p) => p.level === 'maha')).toBe(true);
  });
});

describe('shared DashaPeriod contract (Task 2.4 — Property 7)', () => {
  const builders: Array<{ system: string; make: (lon: number) => DashaPeriod[] }> = [
    { system: 'yogini', make: (lon) => calculateYoginiDasha(lon, BIRTH).periods },
    { system: 'ashtottari', make: (lon) => calculateAshtottariDasha(lon, BIRTH).periods },
    { system: 'kalachakra', make: (lon) => calculateKalachakraDasha(lon, BIRTH).periods },
  ];

  for (const { system, make } of builders) {
    it(`${system} — every period has the contract shape and start < end`, () => {
      for (let i = 0; i < 27; i++) {
        const periods = make(midNakshatra(i));
        expect(periods.length).toBeGreaterThan(0);
        for (const p of periods) {
          expect(p.system).toBe(system);
          expect(typeof p.lord).toBe('string');
          expect(p.lord.length).toBeGreaterThan(0);
          expect(p.level).toBe('maha');
          expect(typeof p.start).toBe('string');
          expect(typeof p.end).toBe('string');
          expect(Number.isNaN(Date.parse(p.start))).toBe(false);
          expect(Number.isNaN(Date.parse(p.end))).toBe(false);
          expect(Date.parse(p.start)).toBeLessThan(Date.parse(p.end));
        }
      }
    });
  }
});

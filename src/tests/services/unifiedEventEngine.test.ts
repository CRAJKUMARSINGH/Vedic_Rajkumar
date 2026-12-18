/**
 * Task 4.2 — property tests for the Unified Event Engine.
 *
 * Properties (design §"Correctness Properties"):
 *  8. Every `FavorableWindow.score` is in [0, 100].
 *  9. `FavorableWindow[]` is sorted by `start` ascending.
 *
 * Plus one integration example with known dasha periods and an expected score.
 * Inputs are synthetic — no real seed-bank birth data (confidentiality order).
 */

import { describe, it, expect } from 'vitest';
import {
  computeFavorableWindows,
  type UnifiedEventInput,
} from '@/services/unifiedEventEngine';
import type { DashaPeriod } from '@/types/dasha';

const LORDS = [
  'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu',
  'Mangala', 'Pingala', 'Dhanya', 'Bhramari', 'Bhadrika', 'Ulka', 'Siddha', 'Sankata',
];

/** Deterministic 32-bit LCG → reproducible "random" inputs. */
function makeRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function randomPeriods(rng: () => number, year: number, system: DashaPeriod['system']): DashaPeriod[] {
  const periods: DashaPeriod[] = [];
  let cursor = Date.UTC(year - 1, 0, 1);
  const end = Date.UTC(year + 1, 0, 1);
  while (cursor < end) {
    const spanDays = 30 + Math.floor(rng() * 400);
    const next = cursor + spanDays * 86_400_000;
    periods.push({
      system,
      lord: LORDS[Math.floor(rng() * LORDS.length)],
      level: 'maha',
      start: new Date(cursor).toISOString(),
      end: new Date(next).toISOString(),
    });
    cursor = next;
  }
  return periods;
}

function randomInput(rng: () => number, year: number): UnifiedEventInput {
  const savTransitScores: Record<string, number> = {};
  const pad = (n: number) => String(n).padStart(2, '0');
  for (let m = 1; m <= 12; m++) {
    if (rng() < 0.5) savTransitScores[`${year}-${pad(m)}`] = Math.floor(rng() * 57); // 0–56
  }
  return {
    vimshottariPeriods: randomPeriods(rng, year, 'vimshottari'),
    yoginiPeriods: randomPeriods(rng, year, 'yogini'),
    sadeSatiActive: rng() < 0.5,
    savTransitScores,
  };
}

describe('unifiedEventEngine — properties (Task 4.2)', () => {
  it('Property 8 — score always in [0, 100] for 100 randomised inputs', () => {
    const rng = makeRng(42);
    for (let i = 0; i < 100; i++) {
      const year = 2020 + Math.floor(rng() * 20);
      const windows = computeFavorableWindows(randomInput(rng, year), year);
      expect(windows).toHaveLength(12);
      for (const w of windows) {
        expect(w.score).toBeGreaterThanOrEqual(0);
        expect(w.score).toBeLessThanOrEqual(100);
        expect(Number.isInteger(w.score)).toBe(true);
      }
    }
  });

  it('Property 9 — windows sorted by start date ascending', () => {
    const rng = makeRng(7);
    for (let i = 0; i < 20; i++) {
      const year = 2020 + Math.floor(rng() * 20);
      const windows = computeFavorableWindows(randomInput(rng, year), year);
      for (let k = 0; k + 1 < windows.length; k++) {
        expect(Date.parse(windows[k].start)).toBeLessThanOrEqual(Date.parse(windows[k + 1].start));
        // Each window ends where the next begins (contiguous months).
        expect(windows[k].end).toBe(windows[k + 1].start);
      }
    }
  });
});

describe('unifiedEventEngine — integration (Task 4.2)', () => {
  const YEAR = 2027;
  const input: UnifiedEventInput = {
    vimshottariPeriods: [
      { system: 'vimshottari', lord: 'Jupiter', level: 'maha', start: '2026-01-01T00:00:00.000Z', end: '2029-01-01T00:00:00.000Z' },
    ],
    yoginiPeriods: [
      { system: 'yogini', lord: 'Mangala', level: 'maha', start: '2026-01-01T00:00:00.000Z', end: '2029-01-01T00:00:00.000Z' },
    ],
    sadeSatiActive: false,
    // Only March is overridden; the other eleven months fall back to the neutral 28.
    savTransitScores: { '2027-03': 56 },
  };

  it('computes the expected composite score per month', () => {
    const windows = computeFavorableWindows(input, YEAR);

    // January: Jupiter(90)*0.40=36 + Mangala(neutral 50)*0.20=10 + SAV 28/56*10=5 → 51
    expect(windows[0].score).toBe(51);
    // March: 36 + 10 + SAV 56/56*10=10 → 56
    expect(windows[2].score).toBe(56);
    expect(windows[2].factors).toContain('Vimshottari: Jupiter');
    expect(windows[2].factors).toContain('Yogini: Mangala');
    expect(windows[2].factors).toContain('SAV: 56/56');
    expect(windows[2].start).toBe('2027-03-01T00:00:00.000Z');
  });

  it('applies the −30 Sade Sati penalty', () => {
    const withSade = computeFavorableWindows({ ...input, sadeSatiActive: true }, YEAR);
    expect(withSade[2].score).toBe(56 - 30);
    expect(withSade[2].factors).toContain('Sade Sati active (−30)');
  });
});

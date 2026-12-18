/**
 * Task 2.6 — KP sub-lord table coverage.
 *
 * Property: for every degree from 0.0 to 359.9 in 0.1° steps (3600 samples),
 * `getSubLord(deg)` returns a non-null `SubLord` carrying a valid Vimshottari
 * lord name. A finer 0.01° sweep confirms the nakshatra sub-divisions are
 * contiguous and cover the full 360° with no gaps.
 *
 * Pure computation — no birth data involved.
 */

import { describe, it, expect } from 'vitest';
import { getSubLord } from '@/services/kpSystemService';

/** The nine Vimshottari lords, in the cycle used by the KP table. */
const VIMSHOTTARI_LORDS = [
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

describe('getSubLord (Task 2.6 — 249-division coverage)', () => {
  it('handles every 0.1° step from 0.0 to 359.9°', () => {
    for (let i = 0; i < 3600; i++) {
      const deg = i / 10;
      const sub = getSubLord(deg);

      expect(sub).not.toBeNull();
      expect(VIMSHOTTARI_LORDS).toContain(sub.planet);
      expect(typeof sub.planetHi).toBe('string');
      expect(sub.planetHi.length).toBeGreaterThan(0);
    }
  });

  it('covers the full 360° with contiguous sub-lord segments (no gaps)', () => {
    // 0.01° resolution — far finer than the smallest sub-division
    // (Sun = 6/120 of 13°20′ ≈ 0.667°), so every boundary is captured.
    const STEP = 0.01;
    const runs: string[] = [];

    for (let deg = 0; deg < 360; deg += STEP) {
      const sub = getSubLord(deg);
      expect(sub).not.toBeNull();
      expect(VIMSHOTTARI_LORDS).toContain(sub.planet);

      if (runs.length === 0 || runs[runs.length - 1] !== sub.planet) {
        runs.push(sub.planet);
      }
    }

    // 27 nakshatras × 9 sub-lords = 243 distinct divisions covering 360°.
    expect(runs.length).toBe(243);
  });

  it('wraps cleanly at the 0°/360° boundary', () => {
    expect(getSubLord(360).planet).toBe(getSubLord(0).planet);
    expect(getSubLord(-0.001).planet).toBe(getSubLord(359.999).planet);
  });
});

/**
 * Task 1.6 — rectification confidence thresholds (edge cases).
 *
 * Boundary behaviour of the exported `deriveConfidence(score, max)`:
 *   ratio ≥ 0.60  → 'high'
 *   ratio ≥ 0.30  → 'medium'
 *   otherwise     → 'low'
 *   max === 0     → 'low'
 *
 * Plus an integration check: with zero life events every candidate is 'low'.
 * Inputs are synthetic — no real seed-bank birth data.
 */

import { describe, it, expect } from 'vitest';
import {
  deriveConfidence,
  rectifyBirthTime,
} from '@/services/birthTimeRectificationService';

describe('deriveConfidence thresholds (Task 1.6)', () => {
  it('exactly 60% → high', () => {
    expect(deriveConfidence(60, 100)).toBe('high');
  });

  it('59% → medium', () => {
    expect(deriveConfidence(59, 100)).toBe('medium');
  });

  it('exactly 30% → medium', () => {
    expect(deriveConfidence(30, 100)).toBe('medium');
  });

  it('29% → low', () => {
    expect(deriveConfidence(29, 100)).toBe('low');
  });

  it('zero maximum (no events) → low regardless of score', () => {
    expect(deriveConfidence(0, 0)).toBe('low');
    expect(deriveConfidence(5, 0)).toBe('low');
  });

  it('full score → high and empty score → low', () => {
    expect(deriveConfidence(10, 10)).toBe('high');
    expect(deriveConfidence(0, 10)).toBe('low');
  });
});

describe('rectifyBirthTime with zero events (Task 1.6)', () => {
  it('yields a full candidate list, all at low confidence', () => {
    const result = rectifyBirthTime(
      '1990-05-20',
      '12:00',
      { lat: 19.076, lon: 72.8777, tz: 'Asia/Kolkata' },
      [],
    );

    expect(result.scanWindowMinutes).toBe(480);
    expect(result.topCandidates.length).toBeGreaterThan(0);
    for (const candidate of result.topCandidates) {
      expect(candidate.score).toBe(0);
      expect(candidate.maxPossibleScore).toBe(0);
      expect(candidate.confidenceLevel).toBe('low');
      expect(candidate.matchedEvents).toEqual([]);
    }
  });
});

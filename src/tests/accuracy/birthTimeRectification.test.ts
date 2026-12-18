/**
 * Task 1.4 — golden accuracy cases for birth-time rectification.
 *
 * Two fixtures, each with a known approximate birth time, known life events,
 * and the deterministically observed expected top candidate. The expected
 * values were captured from the live engine (see the numbers below), so this
 * file is a regression lock: any change to the dasha path or the significator
 * table that moves the top candidate will fail here.
 *
 * Inputs are SYNTHETIC — no real seed-bank birth data (confidentiality
 * standing order in AGENTS.md).
 */

import { describe, it, expect } from 'vitest';
import {
  rectifyBirthTime,
  type LifeEvent,
} from '@/services/birthTimeRectificationService';

describe('birthTimeRectification — golden cases (Task 1.4)', () => {
  it('case 1 — marriage + firstJob resolve to 06:30 at high confidence', () => {
    const events: LifeEvent[] = [
      { date: '2012-03-01', eventType: 'marriage' },
      { date: '2008-07-01', eventType: 'firstJob' },
    ];

    const result = rectifyBirthTime(
      '1985-06-15',
      '10:30',
      { lat: 19.076, lon: 72.8777, tz: 'Asia/Kolkata' },
      events,
    );

    expect(result.scanWindowMinutes).toBe(480);
    expect(result.topCandidates.length).toBeLessThanOrEqual(5);
    expect(result.inputDate).toBe('1985-06-15');

    const top = result.topCandidates[0];
    expect(top.birthTime).toBe('06:30');
    expect(top.score).toBe(2);
    expect(top.maxPossibleScore).toBe(2);
    expect(top.confidenceLevel).toBe('high');
    // Both events matched — the score is fully explained by the matched list.
    expect(top.matchedEvents).toHaveLength(2);
  });

  it('case 2 — childBirth + foreignTravel + accident resolve to 06:44 at high confidence', () => {
    const events: LifeEvent[] = [
      { date: '2003-09-10', eventType: 'childBirth' },
      { date: '2010-01-20', eventType: 'foreignTravel' },
      { date: '2015-05-05', eventType: 'accident' },
    ];

    const result = rectifyBirthTime(
      '1975-11-02',
      '04:15',
      { lat: 26.9124, lon: 75.7873, tz: 'Asia/Kolkata' },
      events,
    );

    expect(result.topCandidates.length).toBeLessThanOrEqual(5);

    const top = result.topCandidates[0];
    expect(top.birthTime).toBe('06:44');
    expect(top.score).toBe(3);
    expect(top.maxPossibleScore).toBe(3);
    expect(top.confidenceLevel).toBe('high');
    expect(top.matchedEvents).toHaveLength(3);
  });
});

/**
 * Task 1.5 — property tests for birth-time rectification.
 *
 * Properties (design §"Correctness Properties"):
 *  1. The scan is bounded: `topCandidates.length ≤ 5` for every input.
 *  2. Every candidate's score is bounded by the event count: 0 ≤ score ≤ N.
 *  3. `topCandidates` is sorted by score descending.
 *
 * 50+ randomised inputs (deterministic LCG so a failure reproduces exactly).
 * Inputs are synthetic — no real seed-bank birth data (confidentiality order).
 */

import { describe, it, expect } from 'vitest';
import {
  rectifyBirthTime,
  type EventType,
  type LifeEvent,
} from '@/services/birthTimeRectificationService';

type RectifyArgs = Parameters<typeof rectifyBirthTime>;

const EVENT_TYPES: EventType[] = [
  'marriage',
  'firstJob',
  'parentDeath',
  'childBirth',
  'accident',
  'foreignTravel',
  'propertyPurchase',
  'divorce',
];

/** Deterministic 32-bit LCG → reproducible "random" inputs. */
function makeRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** One randomised (birthDate, approxTime, place, events) tuple. */
function randomCase(rng: () => number): RectifyArgs {
  const birthYear = 1955 + Math.floor(rng() * 45); // 1955–1999
  const birthDate = `${birthYear}-${pad(1 + Math.floor(rng() * 12))}-${pad(1 + Math.floor(rng() * 28))}`;
  const approxTime = `${pad(Math.floor(rng() * 24))}:${pad(Math.floor(rng() * 60))}`;

  const eventCount = 1 + Math.floor(rng() * 5); // 1–5 events
  const events: LifeEvent[] = [];
  for (let i = 0; i < eventCount; i++) {
    // Event 6–40 years after birth.
    const evYear = birthYear + 6 + Math.floor(rng() * 35);
    events.push({
      date: `${evYear}-${pad(1 + Math.floor(rng() * 12))}-${pad(1 + Math.floor(rng() * 28))}`,
      eventType: EVENT_TYPES[Math.floor(rng() * EVENT_TYPES.length)],
    });
  }

  return [
    birthDate,
    approxTime,
    { lat: -60 + rng() * 120, lon: -180 + rng() * 360, tz: 'UTC' },
    events,
  ];
}

const BATCH = 10; // ten inputs per `it`, fifty total
const BATCHES = 5;

describe('birthTimeRectification — properties (Task 1.5)', () => {
  for (let batch = 0; batch < BATCHES; batch++) {
    it(`Property 1 — topCandidates is bounded to ≤ 5 (batch ${batch + 1}/${BATCHES})`, () => {
      const rng = makeRng(1000 + batch);
      for (let i = 0; i < BATCH; i++) {
        const result = rectifyBirthTime(...randomCase(rng));
        expect(result.topCandidates.length).toBeLessThanOrEqual(5);
        expect(result.topCandidates.length).toBeLessThanOrEqual(result.scanWindowMinutes);
      }
    });

    it(`Property 2 — score bounded by event count (batch ${batch + 1}/${BATCHES})`, () => {
      const rng = makeRng(2000 + batch);
      for (let i = 0; i < BATCH; i++) {
        const args = randomCase(rng);
        const events = args[3] as LifeEvent[];
        const result = rectifyBirthTime(...args);
        for (const c of result.topCandidates) {
          expect(c.score).toBeGreaterThanOrEqual(0);
          expect(c.score).toBeLessThanOrEqual(events.length);
          expect(c.maxPossibleScore).toBe(events.length);
        }
      }
    });

    it(`Property 3 — candidates sorted by score descending (batch ${batch + 1}/${BATCHES})`, () => {
      const rng = makeRng(3000 + batch);
      for (let i = 0; i < BATCH; i++) {
        const result = rectifyBirthTime(...randomCase(rng));
        for (let k = 0; k + 1 < result.topCandidates.length; k++) {
          expect(result.topCandidates[k].score).toBeGreaterThanOrEqual(
            result.topCandidates[k + 1].score,
          );
        }
      }
    });
  }
});

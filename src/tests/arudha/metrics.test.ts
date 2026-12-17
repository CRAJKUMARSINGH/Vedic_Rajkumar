// SPDX-License-Identifier: MIT
/**
 * metrics.test.ts — property tests for ArudhaMetrics and arudhaChart.
 */
import { describe, it, expect } from 'vitest';
import {
  buildArudhaMetrics, analyzeJaimini,
  type JaiminiPlanet, type PadaExtended,
} from '@/services/jaiminiService';

function makePada(rashiIndex: number): PadaExtended {
  return {
    rashiIndex, rashiName: 'Test', degrees: null,
    meaning: { en: '', hi: '' },
    dist: 2, rawPada: 2, exceptionApplied: false,
    convention: 'jaimini-arudha-v3-four-distance',
  };
}

function planetsAt(signs: number[]): JaiminiPlanet[] {
  return signs.map((s, i) => ({ name: `P${i}`, rashiIndex: s, degrees: 10, house: s + 1 }));
}

describe('retentionScore bounds — 169 occupancy combinations', () => {
  for (let in11 = 0; in11 <= 12; in11++) {
    for (let in12 = 0; in12 <= 12; in12++) {
      it(`in11=${in11} in12=${in12} → score in [-1,1]`, () => {
        const al = makePada(0); // AL sign 0; 11th = sign 10, 12th = sign 11
        const planets = planetsAt([
          ...Array(in11).fill(10),
          ...Array(in12).fill(11),
        ]);
        const metrics = buildArudhaMetrics(al, planets);
        expect(metrics.retentionScore).toBeGreaterThanOrEqual(-1);
        expect(metrics.retentionScore).toBeLessThanOrEqual(1);
        expect(metrics.planetsIn11thFromAl).toBe(in11);
        expect(metrics.planetsIn12thFromAl).toBe(in12);
      });
    }
  }
});

describe('arudhaChart sum invariant', () => {
  it('sum equals planet count', () => {
    const planets = planetsAt([0, 1, 2, 3, 4, 5, 6, 7]);
    const analysis = analyzeJaimini(planets, 0, 1990);
    const total = Array.from(analysis.arudhaChart).reduce((a, b) => a + b, 0);
    expect(total).toBe(planets.length);
  });

  it('empty planet list gives all-zero chart', () => {
    const analysis = analyzeJaimini([], 0, 1990);
    expect(Array.from(analysis.arudhaChart).every(n => n === 0)).toBe(true);
  });
});

describe('arudhaDrishti subset property', () => {
  it('every drishti entry has toRashi === AL rashiIndex', () => {
    const planets = planetsAt([0, 1, 3, 4, 5, 6, 8, 9]);
    const analysis = analyzeJaimini(planets, 0, 1990);
    if (analysis.padaLagna) {
      for (const aspect of analysis.arudhaDrishti) {
        expect(aspect.toRashi).toBe(analysis.padaLagna.rashiIndex);
      }
    }
  });
});

// SPDX-License-Identifier: MIT
/**
 * padaSurface.test.ts — full 12-pada API surface tests.
 */
import { describe, it, expect } from 'vitest';
import {
  calculateA2, calculateA3, calculateA4, calculateA5, calculateA6,
  calculateA7, calculateA8, calculateA9, calculateA10, calculateA11,
  calculatePadaLagna, calculateUpapadaLagna,
  buildGrahaArudhas, analyzeJaimini,
  RASHI_LORDS,
  type JaiminiPlanet,
} from '@/services/jaiminiService';

function planetAt(name: string, rashiIndex: number): JaiminiPlanet {
  return { name, rashiIndex, degrees: 10, house: (rashiIndex % 12) + 1 };
}

function planetsWithLordAt(targetSign: number, lordSign: number): JaiminiPlanet[] {
  const lordName = RASHI_LORDS[targetSign];
  return [
    planetAt(lordName, lordSign),
    ...(['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const)
      .filter(n => n !== lordName)
      .map((n, i) => planetAt(n, (lordSign + 3 + i) % 12)),
  ];
}

function expectedPada(asc: number, house: number, lordSign: number): number {
  const target = (asc + house - 1) % 12;
  const dist = ((lordSign - target + 12) % 12) + 1;
  const raw = (target + 2 * (dist - 1)) % 12;
  const corr = ({ 1: 9, 4: 3, 7: 3, 10: 3 } as Record<number, number>)[dist];
  return corr !== undefined ? (target + corr) % 12 : raw;
}

const WRAPPER_FNS: Array<{ fn: (asc: number, p: JaiminiPlanet[]) => unknown; house: number }> = [
  { fn: calculatePadaLagna, house: 1 },
  { fn: calculateA2, house: 2 },
  { fn: calculateA3, house: 3 },
  { fn: calculateA4, house: 4 },
  { fn: calculateA5, house: 5 },
  { fn: calculateA6, house: 6 },
  { fn: calculateA7, house: 7 },
  { fn: calculateA8, house: 8 },
  { fn: calculateA9, house: 9 },
  { fn: calculateA10, house: 10 },
  { fn: calculateA11, house: 11 },
  { fn: calculateUpapadaLagna, house: 12 },
];

describe('Wrapper functions A1–A12 match oracle', () => {
  for (const { fn, house } of WRAPPER_FNS) {
    it(`A${house} matches oracle for asc=0 lordSign=5`, () => {
      const target = (house - 1) % 12;
      const planets = planetsWithLordAt(target, 5);
      const result = fn(0, planets) as { rashiIndex: number } | null;
      expect(result).not.toBeNull();
      expect(result!.rashiIndex).toBe(expectedPada(0, house, 5));
    });
  }
});

describe('arudhaPadas and arudhaChart invariants', () => {
  const planets = [
    planetAt('Mars', 0), planetAt('Venus', 1), planetAt('Mercury', 2),
    planetAt('Moon', 3), planetAt('Sun', 4), planetAt('Jupiter', 8),
    planetAt('Saturn', 9),
  ];

  it('arudhaPadas always has exactly 12 entries', () => {
    const analysis = analyzeJaimini(planets, 0, 1990);
    expect(analysis.arudhaPadas.length).toBe(12);
  });

  it('arudhaChart has exactly 12 slots', () => {
    const analysis = analyzeJaimini(planets, 0, 1990);
    expect(analysis.arudhaChart.length).toBe(12);
  });
});

describe('Graha arudha axis law', () => {
  it('no graha arudha lands in 1st or 7th from the planet own sign', () => {
    const planets = [
      planetAt('Sun', 4), planetAt('Moon', 3), planetAt('Mars', 0),
      planetAt('Mercury', 5), planetAt('Jupiter', 8),
      planetAt('Venus', 6), planetAt('Saturn', 9),
    ];
    const grahaArudhas = buildGrahaArudhas(0, planets);
    for (const [name, pada] of Object.entries(grahaArudhas)) {
      if (!pada) continue;
      const planet = planets.find(p => p.name === name)!;
      const ownSign = planet.rashiIndex;
      expect(pada.rashiIndex, `${name}: pada in 1st`).not.toBe(ownSign);
      expect(pada.rashiIndex, `${name}: pada in 7th`).not.toBe((ownSign + 6) % 12);
    }
  });
});

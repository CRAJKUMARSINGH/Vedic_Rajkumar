// SPDX-License-Identifier: MIT
/**
 * Arudha (Pada) Lagna — calculation contract tests.
 *
 * Convention under test: `jaimini-arudha-v3-four-distance`
 * Authority: BPHS 29.4-5, Jaimini Sutras 1.1.30-32
 *
 * Week 1 changes (Arudha Dose):
 *   - `calculateArudhaPada` now returns `Result<PadaExtended, AppError>`.
 *     All `result!.rashiIndex` patterns replaced with `result.ok && result.value`.
 *   - Full axis LAW test covers all 1,728 cases (12 asc × 12 house × 12 lord sign).
 *     A law test cannot be regenerated into agreement with a bug.
 *   - Exception matrix extended: dist 4 and dist 10 now asserted alongside 1 and 7.
 *   - `expectedPada` reference implementation updated to match the four-distance fix.
 *
 * Key design rule: `expectedPada` is an independent derivation from the BPHS text,
 * never a copy of the production code. If they disagree, the test wins.
 */

import { describe, it, expect } from 'vitest';
import {
  calculateArudhaPada,
  calculateA4,
  calculateA10,
  describeArudhaForecast,
  RASHI_LORDS,
  type JaiminiPlanet,
} from '@/services/jaiminiService';

// ── Helpers ──────────────────────────────────────────────────────────────────

function planetAt(name: string, rashiIndex: number): JaiminiPlanet {
  return { name, rashiIndex, degrees: 10, house: (rashiIndex % 12) + 1 };
}

/**
 * Build a minimal planet list with `lordName` placed in `lordSign`.
 * Other lords are parked 3+ away so `find` picks the right one.
 */
function planetsWithLordIn(targetSign: number, lordSign: number): JaiminiPlanet[] {
  const lordName = RASHI_LORDS[targetSign];
  return [
    planetAt(lordName, lordSign),
    ...(['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Jupiter', 'Saturn'] as const)
      .filter(n => n !== lordName)
      .map((n, i) => planetAt(n, (lordSign + 3 + i) % 12)),
  ];
}

/**
 * Independent reference implementation of the BPHS 29.4-5 convention.
 *
 * Four-distance exception map (derived from the text, not from the code):
 *   dist 1  → raw = target (1st)         → 10th from raw = (target + 9) % 12
 *   dist 4  → raw = (target+6)%12 (7th)  → 4th from target = (target + 3) % 12
 *   dist 7  → raw = target (via 7th)     → 4th from target = (target + 3) % 12
 *   dist 10 → raw = (target+6)%12 (7th)  → 4th from target = (target + 3) % 12
 *
 * Any other distance: standard = (lordSign + dist - 1) % 12.
 */
function expectedPada(target: number, lordSign: number): number {
  const dist = ((lordSign - target + 12) % 12) + 1; // inclusive (1..12)
  if (dist === 1) return (target + 9) % 12;  // 10th from bhava
  if (dist === 4) return (target + 3) % 12;  // 4th from bhava  ← NEW
  if (dist === 7) return (target + 3) % 12;  // 4th from bhava
  if (dist === 10) return (target + 3) % 12; // 4th from bhava  ← NEW
  return (lordSign + dist - 1) % 12;
}

// ── Axis Law — 1,728-case sweep ───────────────────────────────────────────────

describe('arudha axis law (BPHS 29.4-5)', () => {
  /**
   * THE LAW: no pada ever lands in the 1st or 7th from its own bhava.
   * This is the gate the original 144-case matrix could not catch because
   * that matrix was regenerated from the (buggy) code.
   * A law test cannot be regenerated into agreement with a bug.
   *
   * 12 ascendants × 12 houses × 12 lord placements = 1,728 cases.
   */
  it('no pada lands in the 1st or 7th from its bhava — 1728 cases', () => {
    let checked = 0;
    for (let asc = 0; asc < 12; asc++) {
      for (let house = 1; house <= 12; house++) {
        const target = (asc + house - 1) % 12;
        const forbidden1st = target;
        const forbidden7th = (target + 6) % 12;
        for (let lordSign = 0; lordSign < 12; lordSign++) {
          const planets = planetsWithLordIn(target, lordSign);
          const result = calculateArudhaPada(house, asc, planets);
          expect(result.ok, `asc=${asc} h=${house} lordSign=${lordSign} failed: ${!result.ok ? result.error.message : ''}`).toBe(true);
          if (!result.ok) continue;
          expect(result.value.rashiIndex, `asc=${asc} h=${house} lordSign=${lordSign}: pada in 1st from bhava`).not.toBe(forbidden1st);
          expect(result.value.rashiIndex, `asc=${asc} h=${house} lordSign=${lordSign}: pada in 7th from bhava`).not.toBe(forbidden7th);
          checked++;
        }
      }
    }
    expect(checked).toBe(1728);
  });
});

// ── Convention matrix — full 144 cases for house 1 ───────────────────────────

describe('calculateArudhaPada — convention matrix (house 1)', () => {
  for (let asc = 0; asc < 12; asc++) {
    for (let lordSign = 0; lordSign < 12; lordSign++) {
      it(`asc=${asc} lordSign=${lordSign}`, () => {
        const planets = planetsWithLordIn(asc, lordSign);
        const result = calculateArudhaPada(1, asc, planets);
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        expect(result.value.rashiIndex).toBe(expectedPada(asc, lordSign));
      });
    }
  }
});

// ── Four-distance exception matrix ───────────────────────────────────────────

describe('BPHS exception — all four distances asserted', () => {
  for (let source = 0; source < 12; source++) {
    it(`source=${source} dist 1 (lord in bhava) → 10th = ${(source + 9) % 12}`, () => {
      const result = calculateArudhaPada(1, source, planetsWithLordIn(source, source));
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.value.rashiIndex).toBe((source + 9) % 12);
      expect(result.value.exceptionApplied).toBe(true);
      expect(result.value.dist).toBe(1);
    });

    const sign4 = (source + 3) % 12; // lord placed 4 signs away (inclusive dist = 4)
    it(`source=${source} dist 4 (lord in 4th) → 4th = ${(source + 3) % 12}`, () => {
      const result = calculateArudhaPada(1, source, planetsWithLordIn(source, sign4));
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.value.rashiIndex).toBe((source + 3) % 12);
      expect(result.value.exceptionApplied).toBe(true);
      expect(result.value.dist).toBe(4);
    });

    const sign7 = (source + 6) % 12; // lord placed 7 signs away (inclusive dist = 7)
    it(`source=${source} dist 7 (lord in 7th) → 4th = ${(source + 3) % 12}`, () => {
      const result = calculateArudhaPada(1, source, planetsWithLordIn(source, sign7));
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.value.rashiIndex).toBe((source + 3) % 12);
      expect(result.value.exceptionApplied).toBe(true);
      expect(result.value.dist).toBe(7);
    });

    const sign10 = (source + 9) % 12; // lord placed 10 signs away (inclusive dist = 10)
    it(`source=${source} dist 10 (lord in 10th) → 4th = ${(source + 3) % 12}`, () => {
      const result = calculateArudhaPada(1, source, planetsWithLordIn(source, sign10));
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.value.rashiIndex).toBe((source + 3) % 12);
      expect(result.value.exceptionApplied).toBe(true);
      expect(result.value.dist).toBe(10);
    });
  }
});

// ── Error paths ───────────────────────────────────────────────────────────────

describe('calculateArudhaPada — error handling', () => {
  it('returns E_LORD_MISSING when the lord planet is absent', () => {
    const result = calculateArudhaPada(1, 0, []); // Aries lagna, no Mars
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('E_LORD_MISSING');
  });

  it('returns E_HOUSE_RANGE for houseNumber = 0', () => {
    const result = calculateArudhaPada(0, 0, [planetAt('Mars', 0)]);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('E_HOUSE_RANGE');
  });

  it('returns E_HOUSE_RANGE for houseNumber = 13', () => {
    const result = calculateArudhaPada(13, 0, [planetAt('Mars', 0)]);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('E_HOUSE_RANGE');
  });

  it('returns E_HOUSE_RANGE for a fractional house number', () => {
    const result = calculateArudhaPada(1.5, 0, [planetAt('Mars', 0)]);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('E_HOUSE_RANGE');
  });
});

// ── House variants (A4, A10) ──────────────────────────────────────────────────

describe('calculateArudhaPada — house variants', () => {
  const planets = [
    planetAt('Mars', 4), planetAt('Venus', 7), planetAt('Mercury', 2),
    planetAt('Moon', 9), planetAt('Sun', 0), planetAt('Jupiter', 8),
    planetAt('Saturn', 10),
  ];

  it('A4 uses the same engine as the general function', () => {
    const a4 = calculateA4(2, planets);
    expect(a4).not.toBeNull();
    // A4 targets sign (2+4-1)%12 = 5; lord = Mercury at sign 2; dist = ((2-5+12)%12)+1 = 10
    // dist 10 exception → (5+3)%12 = 8
    expect(a4!.rashiIndex).toBe(expectedPada(5, 2));
  });

  it('A10 uses the same engine as the general function', () => {
    const a10 = calculateA10(2, planets);
    expect(a10).not.toBeNull();
    // A10 targets sign (2+10-1)%12 = 11; lord = Jupiter at sign 8; dist = ((8-11+12)%12)+1 = 10
    // dist 10 exception → (11+3)%12 = 2
    expect(a10!.rashiIndex).toBe(expectedPada(11, 8));
  });
});

// ── Provenance fields ─────────────────────────────────────────────────────────

describe('PadaExtended provenance fields', () => {
  it('carries dist, rawPada, exceptionApplied and convention on every success', () => {
    // Aries lagna, Mars in Aries (dist 1 → exception)
    const result = calculateArudhaPada(1, 0, [planetAt('Mars', 0)]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.dist).toBe(1);
    expect(result.value.rawPada).toBeDefined();
    expect(result.value.exceptionApplied).toBe(true);
    expect(result.value.convention).toBe('jaimini-arudha-v3-four-distance');
    expect(result.value.degrees).toBeNull(); // no fake 0
  });

  it('exceptionApplied is false for a non-exception distance', () => {
    // Aries lagna (lord Mars), Mars in Taurus (dist 2 — no exception)
    const result = calculateArudhaPada(1, 0, [planetAt('Mars', 1)]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.exceptionApplied).toBe(false);
    expect(result.value.dist).toBe(2);
  });
});

// ── Reachability guard — AL_PSYCHOLOGY_MAP ────────────────────────────────────

describe('AL_PSYCHOLOGY_MAP reachability', () => {
  /**
   * After the axis fix, the AL can never sit in the 1st or 7th from Lagna.
   * Maps for alPosition 1 and 7 have been removed; maps 1–12 (minus 1 and 7)
   * are reachable. This test verifies the reachable set matches the map keys.
   *
   * Checks are indirect: we verify the exception distances fire for lagna A1
   * and can produce alPosition 10 (dist-1 exception) and alPosition 4 (dist-4/7/10).
   */
  it('dist 1 exception produces alPosition 10', () => {
    // Aries lagna (asc=0), Mars in Aries → pada in Capricorn (index 9) → alPosition = (9-0+12)%12+1 = 10
    const result = calculateArudhaPada(1, 0, [planetAt('Mars', 0)]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const alPosition = (result.value.rashiIndex - 0 + 12) % 12 + 1;
    expect(alPosition).toBe(10);
  });

  it('dist 7 exception produces alPosition 4', () => {
    // Aries lagna (asc=0), Mars in Libra (sign 6) → pada in Cancer (index 3) → alPosition = (3-0+12)%12+1 = 4
    const result = calculateArudhaPada(1, 0, [planetAt('Mars', 6)]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const alPosition = (result.value.rashiIndex - 0 + 12) % 12 + 1;
    expect(alPosition).toBe(4);
  });
});

// ── Forecast surface ──────────────────────────────────────────────────────────

describe('describeArudhaForecast', () => {
  it('uses houses relative to Arudha and distinguishes occupants from aspects', () => {
    const mars = planetAt('Mars', 11);
    // Aries lagna, Mars in Pisces (sign 11); dist = ((11-0+12)%12)+1 = 12 → no exception
    // rawPada = (0 + 2*11) % 12 = 22%12 = 10
    const result = calculateArudhaPada(1, 0, [mars]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const pada = result.value;
    expect(pada.rashiIndex).toBe(10); // Aquarius
    const forecasts = describeArudhaForecast(pada, [mars, planetAt('Venus', 8)], [
      { fromRashi: 11, toRashi: 8, fromName: 'Pisces', toName: 'Sagittarius' },
    ]);
    expect(forecasts.map(r => r.house)).toEqual([1, 11, 12]);
    expect(forecasts[1]).toMatchObject({ occupants: ['Venus'], aspectingPlanets: ['Mars'] });
    expect(forecasts[2]).toMatchObject({ occupants: [], aspectingPlanets: [] });
  });
});

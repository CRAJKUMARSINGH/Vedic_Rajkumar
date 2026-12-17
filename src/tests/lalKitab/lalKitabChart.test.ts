import { describe, it, expect } from 'vitest';
import {
  buildChart, buildLalKitabChart, houseOfLongitude, rashiOfLongitude,
  PAKKA_GHAR, DEBILITATED_HOUSES, ANDHA_HOUSES, EXALTED_HOUSES, SCAPEGOAT, GRAHAS,
} from '@/services/lalKitab/lalKitabChart';

describe('fixed-Aries frame', () => {
  it('maps longitude to house without any lagna input', () => {
    expect(houseOfLongitude(0)).toBe(1);
    expect(houseOfLongitude(29.9)).toBe(1);
    expect(houseOfLongitude(30)).toBe(2);
    expect(houseOfLongitude(359)).toBe(12);
    expect(houseOfLongitude(-30)).toBe(12); // -30° ≡ 330° Pisces
    expect(houseOfLongitude(390)).toBe(2);  // 390° ≡ 30° Taurus
  });

  it('names the rashi from the same fixed frame', () => {
    expect(rashiOfLongitude(0)).toBe('Aries');
    expect(rashiOfLongitude(200)).toBe('Libra');
  });

  it('buildChart places mid-sign longitudes', () => {
    const chart = buildChart({ Sun: 5, Moon: 4 }, 'Leo');
    const sun = chart.placements.find((p) => p.graha === 'Sun')!;
    expect(sun.house).toBe(5);
    expect(sun.rashi).toBe('Leo');
  });
});

describe('reference tables', () => {
  it('carries the full 1952 pakka ghar table', () => {
    expect(PAKKA_GHAR.Jupiter).toEqual([2, 5, 9, 11, 12]);
    expect(PAKKA_GHAR.Saturn).toEqual([8, 10]);
    expect(PAKKA_GHAR.Mars).toEqual([3, 8]);
    for (const g of GRAHAS) expect(PAKKA_GHAR[g].length).toBeGreaterThan(0);
  });

  it('keeps debilitation separate from andha', () => {
    expect(DEBILITATED_HOUSES.Venus).toEqual([6]);
    expect(ANDHA_HOUSES.Venus).toEqual([6, 8]);
    // Venus 6 is both debilitated and andha — two axes, both reported
    const chart = buildChart({ Venus: 6 }, 'Aries');
    const v = chart.placements[0]!;
    expect(v.isDebilitated).toBe(true);
    expect(v.isAndha).toBe(true);
    expect(v.condition).toBe('debilitated');
  });

  it('carries the 1952 exaltation table as a separate axis', () => {
    expect(EXALTED_HOUSES.Jupiter).toEqual([4]);
    expect(EXALTED_HOUSES.Rahu).toEqual([3, 6]);
    expect(EXALTED_HOUSES.Ketu).toEqual([9, 12]);
    for (const g of GRAHAS) {
      expect(EXALTED_HOUSES[g].length).toBeGreaterThan(0);
      // exalted and debilitated never share a house for the same graha
      expect(EXALTED_HOUSES[g].some((h) => DEBILITATED_HOUSES[g].includes(h))).toBe(false);
    }
  });

  it('flags exalted placements without touching condition', () => {
    const chart = buildChart({ Jupiter: 4, Venus: 6 }, 'Aries');
    const jup = chart.placements.find((p) => p.graha === 'Jupiter')!;
    const ven = chart.placements.find((p) => p.graha === 'Venus')!;
    expect(jup.isExalted).toBe(true);
    expect(jup.condition).toBe('good'); // exalted is a flag, not a condition
    expect(ven.isExalted).toBe(false);
    expect(ven.isDebilitated).toBe(true);
  });

  it('keeps debilitated ahead of pakka in condition precedence', () => {
    // Ketu 6 is both debilitated and pakka-listed; debilitated is reported first.
    const chart = buildChart({ Ketu: 6 }, 'Aries');
    expect(chart.placements[0]!.condition).toBe('debilitated');
    expect(chart.placements[0]!.isPakka).toBe(true);
    expect(chart.placements[0]!.isDebilitated).toBe(true);
  });
});

describe('rules', () => {
  it('flags a baalig chart when Sun sits in 1, 5 or 11', () => {
    expect(buildChart({ Sun: 5 }, 'Aries').isBaalig).toBe(true);
    expect(buildChart({ Sun: 1 }, 'Aries').isBaalig).toBe(true);
    expect(buildChart({ Sun: 11 }, 'Aries').isBaalig).toBe(true);
    expect(buildChart({ Sun: 6 }, 'Aries').isBaalig).toBe(false);
  });

  it('emits scapegoat hits only for troubled placements', () => {
    // Venus 6 is debilitated; Venus's scapegoat payer is Saturn
    const chart = buildChart({ Venus: 6, Saturn: 9, Sun: 1 }, 'Aries');
    expect(chart.scapegoatHits).toEqual([{ victim: 'Venus', payer: 'Saturn' }]);
    expect(SCAPEGOAT.Venus).toBe('Saturn');
  });

  it('names the same-house companion for ilaaj graha saathi ka', () => {
    const chart = buildChart({ Venus: 6, Mercury: 6, Saturn: 9 }, 'Aries');
    const venus = chart.placements.find((p) => p.graha === 'Venus')!;
    expect(venus.companion).not.toBeNull();
  });

  it('picks the nearest companion by longitude, not input order', () => {
    // Venus debilitated at ~170°; Mars (~190°) is listed first but Mercury
    // (~175°) is nearer, so Mercury must win.
    const chart = buildLalKitabChart([
      { graha: 'Mars', longitude: 190 },
      { graha: 'Venus', longitude: 170 },
      { graha: 'Mercury', longitude: 175 },
    ]);
    const venus = chart.placements.find((p) => p.graha === 'Venus')!;
    expect(venus.house).toBe(6);
    expect(venus.companion).toBe('Mercury');
  });

  it('throws on duplicate grahas', () => {
    expect(() =>
      buildLalKitabChart([
        { graha: 'Sun', longitude: 10 },
        { graha: 'Sun', longitude: 40 },
      ]),
    ).toThrow(/duplicate graha/);
  });
});

import { describe, it, expect } from 'vitest';
import { buildFromEngine, toGraha, toLongitude } from '@/services/lalKitab/fromChart';

describe('toGraha', () => {
  it('accepts English and alias names case-insensitively', () => {
    expect(toGraha('Sun')).toBe('Sun');
    expect(toGraha('surya')).toBe('Sun');
    expect(toGraha('Budh')).toBe('Mercury');
    expect(toGraha('शुक्र')).toBe('Venus');
    expect(toGraha('Pluto')).toBeNull();
    expect(toGraha(42)).toBeNull();
  });
});

describe('toLongitude', () => {
  it('prefers an explicit longitude', () => {
    expect(toLongitude({ longitude: 370 })).toBe(10);
    expect(toLongitude({ siderealLongitude: -5 })).toBe(355);
  });

  it('reconstructs from rashiIndex + degrees (engine shape)', () => {
    expect(toLongitude({ rashiIndex: 0, degrees: 15 })).toBe(15);
    expect(toLongitude({ rashiIndex: 5, degrees: 10 })).toBe(160);
  });

  it('reconstructs from a rashi name + degrees', () => {
    expect(toLongitude({ rashi: 'Aries', degrees: 0 })).toBe(0);
    expect(toLongitude({ sign: 'pisces', degrees: 29 })).toBe(359);
    expect(toLongitude({ rashiName: 'Cancer', degrees: 12 })).toBe(102);
  });

  it('returns null on an unrecognised shape', () => {
    expect(toLongitude({ degrees: 10 })).toBeNull();
    expect(toLongitude({})).toBeNull();
  });
});

describe('buildFromEngine', () => {
  it('charts the nine grahas from engine rows', () => {
    const planets = [
      { name: 'Sun', rashiIndex: 4, rashiName: 'Leo', degrees: 29 },
      { name: 'Moon', rashiIndex: 3, rashiName: 'Cancer', degrees: 12 },
      { name: 'Venus', rashiIndex: 5, rashiName: 'Virgo', degrees: 5 },
      { name: 'Bogus', rashiIndex: 0, degrees: 0 },
    ];
    const { chart, unresolved } = buildFromEngine(planets);
    expect(chart).not.toBeNull();
    expect(chart!.placements).toHaveLength(3);
    expect(chart!.placements.find((p) => p.graha === 'Venus')!.condition).toBe('debilitated');
    expect(unresolved).toContain('Bogus');
  });

  it('dedupes repeated grahas and reports unplaceable ones', () => {
    const { chart, unresolved } = buildFromEngine([
      { name: 'Sun', rashiIndex: 0, degrees: 10 },
      { name: 'Sun', rashiIndex: 5, degrees: 20 }, // duplicate, ignored
      { name: 'Mars' },                            // no longitude info
    ]);
    expect(chart!.placements.filter((p) => p.graha === 'Sun')).toHaveLength(1);
    expect(unresolved).toContain('Mars');
  });

  it('returns a null chart when nothing resolves', () => {
    expect(buildFromEngine([{ name: 'X' }]).chart).toBeNull();
    expect(buildFromEngine([]).chart).toBeNull();
  });
});

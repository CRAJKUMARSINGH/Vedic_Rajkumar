import { describe, it, expect } from 'vitest';
import {
  aspectedHouses,
  aspectsEachOther,
  beneficAspects,
  d9Of,
  dignityOf,
  houseOf,
  lordOfHouse,
  nakOf,
  rashiOf,
  signInHouse,
  wealthLords,
} from '@/services/ruleAudit/geometry';
import { GRAHAS } from '@/services/ruleAudit/types';
import { mk } from './fixtures';

describe('ruleAudit geometry', () => {
  it('lordOfHouse returns the whole-sign lord', () => {
    const c = mk(0); // Aries lagna
    expect(signInHouse(c, 1)).toBe('Aries');
    expect(lordOfHouse(c, 1)).toBe('Mars');
    expect(lordOfHouse(c, 5)).toBe('Sun'); // Leo
    expect(lordOfHouse(c, 9)).toBe('Jupiter'); // Sagittarius
    expect(lordOfHouse(c, 12)).toBe('Jupiter'); // Pisces
  });

  it('houseOf wraps whole-sign around the ascendant', () => {
    const c = mk(0, { Sun: 10 }); // Aquarius from Aries lagna -> 11th
    expect(houseOf(c, 'Sun')).toBe(11);
    expect(rashiOf(c, 'Sun')).toBe('Aquarius');
  });

  it('aspectedHouses for Mars is exactly [h+3, h+6, h+7] wrapped', () => {
    // Mars in H1 of an Aries-lagna chart aspects 4/7/8.
    const c1 = mk(0, { Mars: 0 });
    expect(aspectedHouses(c1, 'Mars')).toEqual([4, 7, 8]);
    // Mars in H11 wraps: 11+3->2, 11+6->5, 11+7->6 (1-based wrap).
    const c11 = mk(0, { Mars: 10 }); // Aquarius = H11
    expect(houseOf(c11, 'Mars')).toBe(11);
    expect(aspectedHouses(c11, 'Mars')).toEqual([2, 5, 6]);
  });

  it('aspectsEachOther respects whole-sign direction', () => {
    const c = mk(0, { Sun: 0, Moon: 6 }); // Sun H1, Moon H7 — mutual 7th aspects
    expect(aspectsEachOther(c, 'Sun', 'Moon')).toBe(true);
    const c2 = mk(0, { Sun: 0, Moon: 1 }); // Moon H2 — Sun does not aspect H2
    expect(aspectsEachOther(c2, 'Sun', 'Moon')).toBe(false);
  });

  it('beneficAspects is false when no benefic aspects the house', () => {
    // All benefics in H1 aspect only H7 (and Jupiter's specials) — never H2.
    const c = mk(0, { Jupiter: 0, Venus: 0, Mercury: 0, Moon: 0 });
    expect(beneficAspects(c, 2)).toBe(false);
    expect(beneficAspects(c, 7)).toBe(true);
  });

  it('d9Of, nakOf, dignityOf delegate to the engine tables', () => {
    const c = mk(0, { Venus: 5 }); // Venus in Virgo -> debilitated
    expect(dignityOf(c, 'Venus')).toBe('Debilitated');
    expect(d9Of(c, 'Venus')).toBeTruthy();
    expect(nakOf(c, 'Venus')).toBeGreaterThanOrEqual(0);
    expect(nakOf(c, 'Venus')).toBeLessThan(27);
  });

  it('wealthLords returns unique lords of houses 2, 9, 10, 11', () => {
    const c = mk(0); // Aries: 2L Venus, 9L Jupiter, 10L Saturn, 11L Saturn
    expect(wealthLords(c)).toEqual(['Venus', 'Jupiter', 'Saturn']);
    // Every returned lord is a real graha in GRAHAS.
    for (const l of wealthLords(c)) expect(GRAHAS).toContain(l);
  });
});

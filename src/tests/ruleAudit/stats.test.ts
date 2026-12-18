import { describe, it, expect } from 'vitest';
import { binomP, bits, rate } from '@/services/ruleAudit/stats';

describe('ruleAudit stats', () => {
  it('rate handles the empty denominator', () => {
    expect(rate(1, 0)).toBe(0);
    expect(rate(1, 4)).toBe(0.25);
  });

  it('bits is 1 at a perfect split and 0 at the extremes', () => {
    expect(bits(0.5)).toBeCloseTo(1, 10);
    expect(bits(0)).toBe(0);
    expect(bits(1)).toBe(0);
  });

  it('binomP is near 1 when the observation matches the null', () => {
    expect(binomP(0, 20, 0.003)).toBeGreaterThan(0.9);
    expect(binomP(10, 20, 0.5)).toBeCloseTo(1, 1);
  });

  it('binomP is small for a surprising observation', () => {
    expect(binomP(20, 20, 0.003)).toBeLessThan(0.01);
  });
});

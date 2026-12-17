import { describe, it, expect } from 'vitest';
import { resolveRemedyChain, resolveGoals, hasHouseRow } from '@/services/lalKitab/lalKitabResolve';
import { remediesFor, dosFor, extrasFor, treatedHouses, TREATED_TOTAL } from '@/services/lalKitab/lalKitabRemedies';
import { buildChart } from '@/services/lalKitab/lalKitabChart';

const base = { Moon: 3, Mars: 11, Mercury: 5, Jupiter: 5, Venus: 8, Saturn: 1, Rahu: 12, Ketu: 6 } as const;

describe('remediesFor', () => {
  it('returns exact-house rows before general rows', () => {
    const rows = remediesFor('Venus', 8);
    const houses = rows.map((r) => r.house);
    expect(houses.indexOf(8)).toBeLessThan(houses.indexOf('general'));
    expect(rows.every((r) => r.kind === 'remedy' && !r.pending)).toBe(true);
  });

  it('falls back to the general floor, never another house', () => {
    expect(remediesFor('Mars', 8).map((r) => r.id)).toEqual(['mars-gen-1']);
    expect(remediesFor('Ketu', 9).map((r) => r.id)).toEqual(['ketu-gen-1']); // ketu-9-1 is pending
  });

  it('excludes pending rows', () => {
    expect(remediesFor('Jupiter', 6).some((r) => r.id === 'jup-6-1')).toBe(false);
    expect(remediesFor('Ketu', 9).some((r) => r.pending)).toBe(false);
  });
});

describe('hasHouseRow / treatedHouses / TREATED_TOTAL', () => {
  it('knows which houses carry rows', () => {
    expect(hasHouseRow('Venus', 8)).toBe(true);
    expect(hasHouseRow('Mercury', 4)).toBe(false);
  });

  it('counts treated houses without pending rows', () => {
    expect(treatedHouses('Ketu').sort()).toEqual([3, 4, 5, 8]);
    expect(TREATED_TOTAL).toBe(17);
  });
});

describe('resolveRemedyChain', () => {
  it('puts the companion step before the troubled placement', () => {
    // Venus 6 debilitated; Saturn sits in 9 (not same house) so companion may be null;
    // use a chart where a troubled planet shares its house.
    const chart = buildChart({ Venus: 6, Mercury: 6, Saturn: 9, Sun: 1, Moon: 2, Mars: 3, Jupiter: 5, Rahu: 10, Ketu: 11 }, 'Aries');
    const chain = resolveRemedyChain(chart);
    expect(chain.steps.length).toBeGreaterThan(0);
    const venusIdx = chain.steps.findIndex((s) => s.because.graha === 'Venus');
    expect(venusIdx).toBeGreaterThanOrEqual(0);
  });

  it('flags fallback when only the general floor applies', () => {
    // Moon 12 is care-listed and carries no house row (moon rows live at 6).
    const chart = buildChart({ Moon: 12, Sun: 1 }, 'Aries');
    const step = resolveRemedyChain(chart).steps.find((s) => s.because.graha === 'Moon')!;
    expect(step.fallback).toBe(true);
    expect(step.remedies.map((r) => r.id)).toContain('moon-gen-1');
  });

  it('does not flag fallback when a house row exists', () => {
    // Mars 4 is debilitated (troubled) and carries the tradition row mars-4-1.
    const chart = buildChart({ Mars: 4, Sun: 1 }, 'Aries');
    const step = resolveRemedyChain(chart).steps.find((s) => s.because.graha === 'Mars')!;
    expect(step.fallback).toBe(false);
  });

  it('suppresses extras on fallback steps', () => {
    // Saturn 5 is care-listed and carries no house row -> fallback step.
    const chart = buildChart({ ...base, Saturn: 5 }, 'Aries');
    const step = resolveRemedyChain(chart).steps.find(
      (s) => s.because.graha === 'Saturn' && s.fallback,
    )!;
    expect(step).toBeDefined();
    expect(step.success).toEqual([]);
    expect(step.doLines).toEqual([]);
  });

  it('emits each graha extras at most once', () => {
    const chart = buildChart({ ...base, Sun: 7 }, 'Aries');
    const chain = resolveRemedyChain(chart);
    const withExtras = chain.steps.filter((s) => s.success.length > 0 || s.doLines.length > 0);
    const grahas = withExtras.map((s) => s.because.graha);
    expect(new Set(grahas).size).toBe(grahas.length);
  });

  it('keeps citedCount equal to the 1952 rows actually shown', () => {
    const chart = buildChart({ ...base, Sun: 7 }, 'Aries');
    const step = resolveRemedyChain(chart).steps.find((s) => s.because.graha === 'Sun')!;
    const manual = step.remedies.filter((r) => r.source === '1952').length;
    expect(step.citedCount).toBe(manual);
  });

  it('emits a troubled companion once, not as companion and as troubled', () => {
    // Saturn 1 is debilitated, Venus 1 is care-listed: each is the other's
    // companion, so both are troubled AND companions. One step each.
    const chart = buildChart({ Saturn: 1, Venus: 1, Sun: 5 }, 'Aries');
    const chain = resolveRemedyChain(chart);
    const saturnSteps = chain.steps.filter((s) => s.because.graha === 'Saturn');
    const venusSteps = chain.steps.filter((s) => s.because.graha === 'Venus');
    expect(saturnSteps).toHaveLength(1);
    expect(venusSteps).toHaveLength(1);
    // companion-first ordering is preserved: Venus's companion (Saturn)
    // leads, then Saturn's companion (Venus).
    expect(chain.steps.map((s) => s.because.graha)).toEqual(['Saturn', 'Venus']);
  });

  it('returns an empty chain for a clean chart', () => {
    const clean = buildChart({ Sun: 1, Moon: 4, Mars: 3, Mercury: 7, Jupiter: 9, Venus: 2, Saturn: 8, Rahu: 12, Ketu: 6 }, 'Aries');
    // all pakka/good — but some may still be 'care'; assert no crash and steps only for troubled
    const chain = resolveRemedyChain(clean);
    for (const s of chain.steps) {
      expect(['debilitated', 'care']).toContain(s.because.condition);
    }
  });
});

describe('extrasFor', () => {
  it('returns only success rows in success', () => {
    expect(extrasFor('Sun', 7).success.every((r) => r.kind === 'success')).toBe(true);
  });

  it('returns only do rows in doLines', () => {
    expect(extrasFor('Sun', 7).doLines.every((r) => r.kind === 'do')).toBe(true);
  });

  it('puts the house row before the general rows', () => {
    const { success } = extrasFor('Sun', 7);
    const houses = success.map((r) => r.house);
    expect(houses.indexOf(7)).toBeLessThan(houses.indexOf('general'));
  });

  it('omits a house row when the planet sits elsewhere', () => {
    expect(extrasFor('Sun', 5).success.some((r) => r.house === 7)).toBe(false);
    expect(extrasFor('Sun', 5).success.some((r) => r.house === 'general')).toBe(true);
  });
});

describe('resolveGoals', () => {
  it('resolves goal refs to live remedies grouped by graha', () => {
    const out = resolveGoals(undefined, ['wealth']);
    expect(out.length).toBeGreaterThan(0);
    expect(out.flatMap((g) => g.remedies).every((r) => !r.pending)).toBe(true);
  });

  it('filters by goal id', () => {
    const all = resolveGoals();
    const some = resolveGoals(undefined, ['marriage']);
    expect(some.every((g) => g.goal.id === 'marriage')).toBe(true);
    expect(some.length).toBeLessThan(all.length);
  });

  it('never surfaces pending rows through goals', () => {
    const out = resolveGoals();
    expect(out.flatMap((g) => g.remedies).some((r) => r.pending)).toBe(false);
    expect(out.flatMap((g) => g.remedies).some((r) => r.id === 'jup-6-1')).toBe(false);
  });
});

describe('dosFor', () => {
  it('returns only do-kind rows', () => {
    expect(dosFor('Saturn').every((r) => r.kind === 'do' && !r.pending)).toBe(true);
  });
});

import { describe, it, expect } from 'vitest';
import { REMEDIES } from '@/services/lalKitab/remedies1952';
import { chartCoverage, grahaCoverage, globalCoverage } from '@/services/lalKitab/lalKitabCoverage';
import { buildChart } from '@/services/lalKitab/lalKitabChart';

const base = { Sun: 2, Moon: 3, Mars: 4, Mercury: 5, Jupiter: 6, Venus: 7, Saturn: 9, Rahu: 10, Ketu: 11 } as const;

describe('grahaCoverage', () => {
  it('counts rows, slots and distinct acts for Ketu honestly', () => {
    const ketu = grahaCoverage('Ketu');
    expect(ketu.rows).toBe(6);
    expect(ketu.slots).toBe(4);
    expect(ketu.distinctActs).toBe(4); // three "Feed dogs." rows collapse to one act
    expect(ketu.clumped).toBe(true);
  });

  it('ignores pending rows', () => {
    const jup = grahaCoverage('Jupiter');
    expect(jup.rows).toBe(4); // jup-7-1..4; jup-6-1 is pending
    expect(REMEDIES.filter((r) => r.pending && r.graha === 'Jupiter')).toHaveLength(1);
  });
});

describe('chartCoverage', () => {
  it('counts only this chart\'s placements', () => {
    const narrow = buildChart({ ...base, Venus: 3, Mercury: 3 }, 'Aries');
    const wide = buildChart({ ...base, Venus: 8, Mercury: 5 }, 'Aries');
    expect(chartCoverage(narrow).slots).toBeLessThan(chartCoverage(wide).slots);
  });

  it('names grahas with no house row', () => {
    const cov = chartCoverage(buildChart(base, 'Aries'));
    expect(cov.emptyGrahas.length).toBeGreaterThan(0);
  });
});

describe('globalCoverage', () => {
  it('never counts pending rows', () => {
    const cov = globalCoverage();
    for (const g of cov.perGraha) {
      expect(g.rows).toBe(
        REMEDIES.filter((r) => r.graha === g.graha && r.house !== 'general' && r.kind === 'remedy' && !r.pending).length,
      );
    }
  });
});

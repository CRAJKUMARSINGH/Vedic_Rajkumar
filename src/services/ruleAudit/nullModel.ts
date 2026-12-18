import { mulberry32 } from './prng';
import { GRAHAS, type AuditChart, type Graha, type Rule, type RuleId } from './types';

export type NullKind = 'N1' | 'N2';

export const chartOf = (ascendant: number, planets: Record<Graha, number>, label = 'synthetic'): AuditChart =>
  ({ label, ascendant, planets });

const randomChart = (rnd: () => number): AuditChart => {
  const planets = Object.fromEntries(GRAHAS.map((g) => [g, rnd() * 360])) as Record<Graha, number>;
  return chartOf(rnd() * 360, planets);
};

/** N1: uniform ascendant + uniform longitudes. N2: planets from one real chart, ascendant from another. */
export function runNull(rules: readonly Rule[], corpus: readonly AuditChart[], n: number, kind: NullKind, seed: number): Record<RuleId, number> {
  const rnd = mulberry32(seed);
  const counts = Object.fromEntries(rules.map((x) => [x.id, 0])) as Record<RuleId, number>;
  for (let i = 0; i < n; i += 1) {
    let chart: AuditChart;
    if (kind === 'N1' || corpus.length < 2) chart = randomChart(rnd);
    else {
      const a = corpus[Math.floor(rnd() * corpus.length)]!;
      const b = corpus[Math.floor(rnd() * corpus.length)]!;
      chart = chartOf(b.ascendant, { ...a.planets });
    }
    for (const rule of rules) if (rule.evaluate(chart).pass) counts[rule.id] += 1;
  }
  return counts;
}

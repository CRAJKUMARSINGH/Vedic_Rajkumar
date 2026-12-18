import { ALL_RULES } from '../src/services/ruleAudit/wealthRules';
import { loadCorpus } from '../src/services/ruleAudit/corpus';
import { runNull } from '../src/services/ruleAudit/nullModel';
import { binomP, bits, rate } from '../src/services/ruleAudit/stats';

const arg = (name: string, fallback: number): number => {
  const i = process.argv.indexOf(name);
  return i === -1 ? fallback : Number(process.argv[i + 1] ?? fallback);
};

const N = arg('--null', 200000);
const SEED = arg('--seed', 20260815);
const { charts, skipped } = loadCorpus('src/data/jataks/JATAKS_DATABASE.json');

if (charts.length === 0) {
  console.error('no charts parsed');
  process.exit(1);
}

const obs = Object.fromEntries(ALL_RULES.map((r) => [r.id, charts.filter((c) => r.evaluate(c).pass).length]));
const n1 = runNull(ALL_RULES, charts, N, 'N1', SEED);
const n2 = runNull(ALL_RULES, charts, N, 'N2', SEED ^ 0x9e3779b9);

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ n: charts.length, skipped, obs, n1, n2, N }, null, 2));
} else {
  const row = (id: string): string => {
    const o = rate(obs[id] ?? 0, charts.length);
    return `| ${id} | ${(o * 100).toFixed(1)}% | ${(rate(n1[id as never] ?? 0, N) * 100).toFixed(1)}% | ${(rate(n2[id as never] ?? 0, N) * 100).toFixed(1)}% | ${binomP(obs[id] ?? 0, charts.length, rate(n2[id as never] ?? 0, N)).toFixed(3)} | ${bits(o).toFixed(2)} |`;
  };
  console.log(`| rule | OBS (n=${charts.length}) | N1 | N2 | p vs N2 | bits |`);
  console.log('|---|---|---|---|---|---|');
  for (const r of ALL_RULES) console.log(row(r.id));
  if (skipped.length > 0) console.log(`\nskipped (unparsed): ${skipped.join(', ')}`);
}

# Wealth Rules Audit (Sundara Rajan, 9 classical tests)

Offline null-model audit of the nine classical wealth rules implemented in
`src/services/ruleAudit/wealthRules.ts`, evaluated over the seed-bank jatak
corpus (`src/data/jataks/JATAKS_DATABASE.json`, n=19). This document is the
reproducible record; the harness is `npm run audit:rules`.

## Method

- **Geometry** (`ruleAudit/geometry.ts`): whole-sign houses from the
  sidereal Lahiri ascendant; Parashari graha aspects incl. Mars 4/7/8,
  Jupiter 5/7/9, Saturn 3/7/10, nodes 5/7/9; benefics = Jupiter, Venus,
  Mercury, Moon; `vDignity`/`d9Sign`/`vNakIdx` reused from
  `vedicAstroEngine.ts`.
- **Nulls** (`ruleAudit/nullModel.ts`): seeded Mulberry32 PRNG
  (`ruleAudit/prng.ts`), N=2000 draws by default.
  - **N1** — structural: random ascendant, planets placed uniformly.
  - **N2** — permutation: each chart's planet longitudes shuffled across
    the corpus (ascendant fixed per chart).
- **Stats** (`ruleAudit/stats.ts`): pass rates, two-sided binomial p vs N2,
  Shannon bits of the observed rate.

Reproduce: `npm run audit:rules -- --null 2000` (add `--json` for machine
output, `--seed` to change the PRNG seed).

## Results (observed n=19)

| rule | OBS (n=19) | N1    | N2     | p vs N2 | bits |
| ---- | ---------- | ----- | ------ | ------- | ---- |
| T1   | 0.0%       | 1.8%  | 0.3%   | 1.000   | 0.00 |
| T2   | 0.0%       | 9.6%  | 0.0%   | 1.000   | 0.00 |
| T3   | 5.3%       | 11.1% | 4.3%   | 1.000   | 0.30 |
| T4   | 36.8%      | 27.7% | 30.6%  | 0.712   | 0.95 |
| T5   | 31.6%      | 26.9% | 27.5%  | 0.854   | 0.90 |
| T6   | 89.5%      | 86.9% | 90.3%  | 1.000   | 0.49 |
| T7   | 52.6%      | 50.0% | 47.6%  | 0.835   | 1.00 |
| T8   | 94.7%      | 94.5% | 95.5%  | 1.000   | 0.30 |
| T9   | 100.0%     | 99.7% | 100.0% | 1.000   | 0.00 |

No rule reaches significance against the permutation null at n=19 (all
p > 0.7). T4 (Indu Lagna) carries the most information (0.95 bits) but is
not significant. Interpretation: with 19 charts, the classical rules are
indistinguishable from chance under both null models — consistent with the
feature's "Research" badge and `UNVERIFIED_AREAS` registration. A larger,
verified corpus is required before any predictive claim.

## Caveats

- T1's "linked" counting and T7's wealth-house set follow the documented
  conventions in `wealthRulesService.ts` / `ruleAudit/wealthRules.ts`;
  convention sensitivity (e.g., D9 sign vs D9 house for T3) is noted there.
- Corpus has 19 charts (jatak_007 removed, jatak_020 renumbered since the
  original n=20 audit).
- Birth data never leaves the repo: the audit runs entirely offline and
  emits counts only.

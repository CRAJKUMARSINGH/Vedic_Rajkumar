import { REMEDIES, type Remedy } from './remedies1952';
import { GRAHAS, type Graha, type LalKitabChart } from './lalKitabChart';

/**
 * Coverage as three numbers, not one.
 *
 *   rows          house-specific remedy rows
 *   slots         distinct houses carrying a row
 *   distinctActs  distinct instructions after normalisation
 *
 * `slots` is the honesty figure the page quotes. `distinctActs` exists because
 * six rows can be one instruction: Ketu 3/4/5 all read "Feed dogs." Without it
 * a graha can look covered six ways and teach the user one thing.
 *
 * `clumped` marks grahas where rows exceed distinctActs — duplicated acts
 * that either get differentiated or collapsed on review.
 */

const norm = (s: string): string =>
  s.toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim();

const houseRows = (graha: Graha, source: readonly Remedy[]): Remedy[] =>
  source.filter(
    (r) => r.graha === graha && r.house !== 'general' && r.kind === 'remedy' && !r.pending,
  );

export interface ActGroup {
  readonly act: string;
  readonly ids: readonly string[];
}

export interface GrahaCoverage {
  readonly graha: Graha;
  readonly rows: number;
  readonly slots: number;
  readonly distinctActs: number;
  readonly clumped: boolean;
  readonly groups: readonly ActGroup[];
}

export function grahaCoverage(graha: Graha, source: readonly Remedy[] = REMEDIES): GrahaCoverage {
  const rows = houseRows(graha, source);
  const byAct = new Map<string, string[]>();
  for (const r of rows) {
    const key = norm(r.act.en);
    byAct.set(key, [...(byAct.get(key) ?? []), r.id]);
  }
  const slots = new Set(rows.map((r) => r.house)).size;
  const distinctActs = byAct.size;
  return {
    graha,
    rows: rows.length,
    slots,
    distinctActs,
    clumped: rows.length > distinctActs,
    groups: [...byAct].map(([act, ids]) => ({ act, ids })),
  };
}

export interface ChartCoverage {
  readonly perGraha: readonly GrahaCoverage[];
  /** placements sitting in a house that carries a house-specific row */
  readonly slots: number;
  /** distinct instructions across those placements' exact-house rows */
  readonly distinctActs: number;
  readonly emptyGrahas: readonly Graha[];
  readonly clumpedGrahas: readonly Graha[];
}

const placedHouseRows = (p: LalKitabChart['placements'][number]): Remedy[] =>
  REMEDIES.filter(
    (r) => r.graha === p.graha && r.house === p.house && r.kind === 'remedy' && !r.pending,
  );

export function chartCoverage(chart: LalKitabChart): ChartCoverage {
  const perGraha = chart.placements.map((p) => grahaCoverage(p.graha));
  const withRows = chart.placements.map((p) => ({ p, rows: placedHouseRows(p) }));
  const acts = new Set(
    withRows.flatMap(({ rows }) => rows.map((r) => norm(r.act.en))),
  );
  return {
    perGraha,
    slots: withRows.filter(({ rows }) => rows.length > 0).length,
    distinctActs: acts.size,
    emptyGrahas: withRows.filter(({ rows }) => rows.length === 0).map(({ p }) => p.graha),
    clumpedGrahas: perGraha.filter((c) => c.clumped).map((c) => c.graha),
  };
}

export function globalCoverage(): ChartCoverage {
  const perGraha = GRAHAS.map((g) => grahaCoverage(g));
  return {
    perGraha,
    slots: perGraha.reduce((n, c) => n + c.slots, 0),
    distinctActs: perGraha.reduce((n, c) => n + c.distinctActs, 0),
    emptyGrahas: perGraha.filter((c) => c.slots === 0).map((c) => c.graha),
    clumpedGrahas: perGraha.filter((c) => c.clumped).map((c) => c.graha),
  };
}

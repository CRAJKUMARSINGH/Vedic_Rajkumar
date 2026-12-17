import type { Graha, LalKitabChart, LalKitabHouse, LalKitabPlacement } from './lalKitabChart';
import { REMEDIES, type Remedy } from './remedies1952';
import { dosFor, extrasFor, remediesFor } from './lalKitabRemedies';
import { LIFE_GOALS, type LifeGoal } from './lalKitabDoctrine';

/**
 * Remedy-chain resolution: which placements need repair, who carries the
 * cure first (ilaaj graha saathi ka), and which extras each step may show.
 *
 * Pending rows are invisible here — every accessor already filters them.
 */

export interface RemedyStep {
  readonly because: LalKitabPlacement;
  readonly remedies: readonly Remedy[];
  readonly citedCount: number;
  /** true when no house-specific row exists and the general floor stands in */
  readonly fallback: boolean;
  /** outcome lines for this placement; empty on fallback or on a repeat step */
  readonly success: readonly Remedy[];
  /** behavioural lines; empty on fallback or on a repeat step */
  readonly doLines: readonly Remedy[];
}

export interface RemedyChain {
  readonly steps: readonly RemedyStep[];
}

/** A house-specific live remedy row exists for this graha+house. */
export function hasHouseRow(graha: Graha, house: LalKitabHouse): boolean {
  return REMEDIES.some(
    (r) => r.graha === graha && r.house === house && r.kind === 'remedy' && !r.pending,
  );
}

const needsRepair = (p: LalKitabPlacement): boolean =>
  p.condition === 'debilitated' || p.condition === 'care';

export function resolveRemedyChain(chart: LalKitabChart): RemedyChain {
  const byGraha = new Map(chart.placements.map((p) => [p.graha, p]));
  const troubled = chart.placements.filter(needsRepair);

  // Companions first (ilaaj graha saathi ka), each once, in order of need.
  const companions: LalKitabPlacement[] = [];
  const seenCompanion = new Set<Graha>();
  for (const p of troubled) {
    if (p.companion && !seenCompanion.has(p.companion)) {
      seenCompanion.add(p.companion);
      const c = byGraha.get(p.companion);
      if (c) companions.push(c);
    }
  }

  const extrasSeen = new Set<Graha>();
  const extrasForStep = (
    g: Graha,
    h: LalKitabHouse,
    fallback: boolean,
  ): { success: Remedy[]; doLines: Remedy[] } => {
    if (fallback || extrasSeen.has(g)) return { success: [], doLines: [] };
    extrasSeen.add(g);
    return extrasFor(g, h);
  };

  const steps: RemedyStep[] = [];
  const emitted = new Set<Graha>();
  const pushStep = (p: LalKitabPlacement): void => {
    if (emitted.has(p.graha)) return;
    emitted.add(p.graha);
    const rem = remediesFor(p.graha, p.house);
    const fb = !hasHouseRow(p.graha, p.house);
    const { success, doLines } = extrasForStep(p.graha, p.house, fb);
    steps.push({
      because: p,
      remedies: rem.length > 0 ? rem : dosFor(p.graha),
      citedCount: rem.filter((r) => r.source === '1952').length,
      fallback: fb,
      success,
      doLines,
    });
  };

  for (const c of companions) pushStep(c);
  for (const p of troubled) pushStep(p);

  return { steps };
}

export interface ResolvedGoalSlot {
  readonly goal: LifeGoal;
  readonly graha: Graha;
  readonly remedies: readonly Remedy[];
}

/**
 * Goals with their referenced remedies resolved from live rows, grouped by
 * graha. `chart` is accepted for call-site symmetry; goals are life-area
 * advice and are not filtered by which grahas a chart places.
 */
export function resolveGoals(
  chart?: LalKitabChart,
  goalIds?: readonly string[],
): ResolvedGoalSlot[] {
  void chart;
  const byId = new Map(REMEDIES.filter((r) => !r.pending).map((row) => [row.id, row]));
  const goals = goalIds
    ? LIFE_GOALS.filter((g) => goalIds.includes(g.id))
    : LIFE_GOALS;

  return goals.flatMap((goal) => {
    const byGraha = new Map<Graha, Remedy[]>();
    for (const ref of goal.refs) {
      const row = byId.get(ref);
      if (!row) continue;
      byGraha.set(row.graha, [...(byGraha.get(row.graha) ?? []), row]);
    }
    return [...byGraha].map(([graha, remedies]) => ({ goal, graha, remedies }));
  });
}


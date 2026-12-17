// SPDX-License-Identifier: MIT
/**
 * arudhaFacts.ts — builds the ArudhaFacts object from a JaiminiAnalysis.
 *
 * ArudhaFacts is a SIBLING of chartFacts in the answer-card layer. It is
 * never merged into chartFacts — the two frames (Lagna-referenced and
 * AL-referenced) must stay separate. See: docs/adr/ADR-015.
 *
 * All rules carry `verified: false` until `docs/PRASNA_GATE.md` is signed.
 */

import { ARUDHA_RULES, type ArudhaRule } from '@/data/jaimini/arudhaRules';
import type { JaiminiAnalysis } from '@/services/jaiminiService';

export interface ArudhaFacts {
  /** AL sign index (0..11), or null if AL could not be computed. */
  alSign: number | null;
  /** Count of planets in the AL sign. */
  planetsInAl: number;
  /** Count of planets in the 11th from AL. */
  planetsIn11thFromAl: number;
  /** Count of planets in the 12th from AL. */
  planetsIn12thFromAl: number;
  /** (in11 - in12) / max(1, in11 + in12) — range -1..1. */
  retentionScore: number;
  /** Rules from ARUDHA_RULES whose condition is satisfied for this chart. */
  firedRules: ArudhaRule[];
  /** Names of planets currently in the AL sign. */
  planetsInAlNames: string[];
  /** Names of planets in the 11th from AL. */
  planetsIn11thNames: string[];
}

/**
 * Build ArudhaFacts from an already-computed JaiminiAnalysis.
 *
 * Returns a new object — never a reference to or mutation of `analysis`.
 * The caller must not merge this into `chartFacts`.
 */
export function buildArudhaFacts(analysis: JaiminiAnalysis): ArudhaFacts {
  const al = analysis.padaLagna;
  if (!al) {
    return {
      alSign: null,
      planetsInAl: 0,
      planetsIn11thFromAl: 0,
      planetsIn12thFromAl: 0,
      retentionScore: 0,
      firedRules: [],
      planetsInAlNames: [],
      planetsIn11thNames: [],
    };
  }

  const alSign = al.rashiIndex;
  const sign11 = (alSign + 10) % 12;

  // Derive planet names per sign from the grahaArudhas context
  // (we don't have the raw planet list here, so use arudhaChart counts
  //  and derive names from analyzeJaimini's grahaArudhas map)
  const planetsInAlNames: string[] = Object.entries(analysis.grahaArudhas)
    .filter(([, pada]) => pada !== null)
    .map(([name]) => name)
    .filter((name) => {
      // Check if this planet's graha arudha is in the AL sign
      const pada = analysis.grahaArudhas[name];
      return pada !== null && pada.rashiIndex === alSign;
    });

  const planetsIn11thNames: string[] = Object.entries(analysis.grahaArudhas)
    .filter(([, pada]) => pada !== null)
    .map(([name]) => name)
    .filter((name) => {
      const pada = analysis.grahaArudhas[name];
      return pada !== null && pada.rashiIndex === sign11;
    });

  // Fire rules: check each rule against the chart state
  const firedRules: ArudhaRule[] = ARUDHA_RULES.filter((rule) => {
    if (rule.id === 'al.retention.test') {
      // Fire if more planets in 12th than 11th
      return analysis.arudhaMetrics.planetsIn12thFromAl > analysis.arudhaMetrics.planetsIn11thFromAl;
    }
    if (rule.id === 'al.warning.moon-rahu') {
      // Fire if Moon AND Rahu both in AL sign
      const inAl = (name: string) => {
        const pada = analysis.grahaArudhas[name];
        return pada !== null && pada.rashiIndex === alSign;
      };
      return inAl('Moon') && inAl('Rahu');
    }
    if (rule.houseFromAl === 1) {
      return planetsInAlNames.includes(rule.planet);
    }
    if (rule.houseFromAl === 11) {
      return planetsIn11thNames.includes(rule.planet);
    }
    return false;
  });

  return {
    alSign,
    planetsInAl: analysis.arudhaMetrics.planetsInAl,
    planetsIn11thFromAl: analysis.arudhaMetrics.planetsIn11thFromAl,
    planetsIn12thFromAl: analysis.arudhaMetrics.planetsIn12thFromAl,
    retentionScore: analysis.arudhaMetrics.retentionScore,
    firedRules,
    planetsInAlNames,
    planetsIn11thNames,
  };
}

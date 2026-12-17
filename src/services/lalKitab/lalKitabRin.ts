import type { Graha, LalKitabHouse, LalKitabChart, LalKitabPlacement } from './lalKitabChart';

/**
 * Rin classification.
 *
 * DEFINED RULE SET, NOT A 1952 TRANSCRIPTION. The source names rin only as a
 * joint family settlement and offers no table, so each rule is tagged
 * `tradition` and borrows the significator it stands on from the doctrine.
 *
 * ACCUMULATES. No overwrite: a chart with Sun 7 and Jupiter 10 yields both
 * hits. Purely positional — no strength score anywhere.
 */

export interface RinRule {
  readonly id: string;
  readonly graha: Graha;
  readonly houses: readonly LalKitabHouse[];
  readonly rin: { readonly en: string; readonly hi: string };
  readonly basis: 'tradition';
}

export const RIN_RULES: readonly RinRule[] = [
  { id: 'pitru', graha: 'Sun', houses: [7],
    rin: { en: 'Pitru Rin — the father line', hi: 'पितृ ऋण — पिता की पंक्ति' }, basis: 'tradition' },
  { id: 'matru', graha: 'Moon', houses: [8],
    rin: { en: 'Matru Rin — the mother line', hi: 'मातृ ऋण — माता की पंक्ति' }, basis: 'tradition' },
  { id: 'guru', graha: 'Jupiter', houses: [10],
    rin: { en: 'Guru Rin — teachers and elders', hi: 'गुरु ऋण — गुरुजन' }, basis: 'tradition' },
  { id: 'karam', graha: 'Saturn', houses: [1],
    rin: { en: 'Karam Rin — one\'s own doing', hi: 'कर्म ऋण — अपना किया' }, basis: 'tradition' },
  { id: 'putra', graha: 'Ketu', houses: [3, 6],
    rin: { en: 'Putra Rin — the son line', hi: 'पुत्र ऋण — संतान की पंक्ति' }, basis: 'tradition' },
];

export interface RinHit {
  readonly rule: RinRule;
  readonly placement: LalKitabPlacement;
  /** who carries it: scapegoat payer first, else the companion, else null */
  readonly payer: Graha | null;
}

export function classifyRin(chart: LalKitabChart): RinHit[] {
  const byGraha = new Map(chart.placements.map((p) => [p.graha, p]));
  return chart.placements.flatMap((p) =>
    RIN_RULES
      .filter((rule) => rule.graha === p.graha && rule.houses.includes(p.house))
      .map((rule) => ({
        rule,
        placement: p,
        payer:
          chart.scapegoatHits.find((h) => h.victim === p.graha)?.payer
          ?? byGraha.get(p.graha)?.companion
          ?? null,
      })),
  );
}

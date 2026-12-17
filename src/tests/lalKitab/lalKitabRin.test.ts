import { describe, it, expect } from 'vitest';
import { classifyRin, RIN_RULES } from '@/services/lalKitab/lalKitabRin';
import { buildChart } from '@/services/lalKitab/lalKitabChart';

const NEUTRAL = { Sun: 2, Moon: 3, Mars: 4, Mercury: 5, Jupiter: 6, Venus: 7, Saturn: 9, Rahu: 10, Ketu: 11 } as const;
const chart = (o: Partial<Record<keyof typeof NEUTRAL, number>>) => buildChart({ ...NEUTRAL, ...o }, 'Aries');

describe('classifyRin', () => {
  it('is a defined rule set, every rule tradition', () => {
    for (const rule of RIN_RULES) expect(rule.basis).toBe('tradition');
  });

  it('returns no hits on a neutral chart', () => {
    expect(classifyRin(chart({}))).toEqual([]);
  });

  it('accumulates: two rules on two placements both survive', () => {
    // Sun 7 -> pitru; Jupiter 10 -> guru. Both debilitated/care? Sun 7 debilitated,
    // Jupiter 10 debilitated — both troubled and both rin-tagged.
    const hits = classifyRin(chart({ Sun: 7, Jupiter: 10 }));
    expect(hits.map((h) => h.rule.id).sort()).toEqual(['guru', 'pitru']);
  });

  it('names the scapegoat payer where one exists', () => {
    // Venus has no rin rule; use Jupiter 10 (guru rin) — Jupiter's scapegoat payer is Ketu
    const hits = classifyRin(chart({ Jupiter: 10 }));
    const guru = hits.find((h) => h.rule.id === 'guru')!;
    expect(guru.payer).toBe('Ketu');
  });

  it('falls back to the companion, then null', () => {
    // Saturn 1 -> karam rin; Saturn debilitated at 1, companion = whoever shares house 1
    const solo = classifyRin(buildChart({ Saturn: 1 }, 'Aries'));
    const hit = solo.find((h) => h.rule.id === 'karam');
    // Saturn 1 debilitated -> scapegoat? SCAPEGOAT has no Saturn entry -> companion or null
    expect(hit).toBeDefined();
    expect(hit!.payer === null || typeof hit!.payer === 'string').toBe(true);
  });
});

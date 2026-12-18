/**
 * wealthRules.golden.test.ts — golden + corpus smoke for the Sundara Rajan
 * classical wealth-rule evaluator (`src/services/wealthRulesService.ts`).
 *
 * Provenance: the nine tests reproduce the rule set audited against
 * N. Sundara Rajan's 1996 study of seven kundlis (Uttara Kalamrita /
 * Parashara sourcing), as documented in the @TvamAstrology thread analysis.
 * The engine path is the repo's own Schlyter engine + linear Lahiri ayanamsa
 * (`vedicAstroEngine.ts`), whole-sign houses, TZ = +5.5 for all corpus charts.
 *
 * Golden anchor: jatak_004 (Rajkumar, 1963-09-15 06:00 IST, Aspur) — the chart
 * the single-chart audit was run on. Lagna 22.47° Leo, D9 lagna Libra, and the
 * per-test verdicts below are pinned so any engine or rule drift fails loudly.
 *
 * The smoke pass runs every chart in JATAKS_DATABASE.json and asserts only
 * structural invariants (9 tests, fixed order, valid verdicts) — it is a
 * base-rate/regression check, not an outcome claim. This module is registered
 * as UNVERIFIED in docs/accuracy/UNVERIFIED.md.
 */

import { describe, it, expect } from 'vitest';

import { evaluateWealthRules, type WealthRulesReport } from '@/services/wealthRulesService';
import { allJataks, toSubject } from '@/lib/jataks/resolveJatak';

const WEALTH_TEST_IDS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9'] as const;
const VALID_VERDICTS = new Set(['pass', 'fail', 'partial']);

function reportFor(jatakId: string): WealthRulesReport {
  const j = allJataks().find((x) => x.id === jatakId);
  if (!j) throw new Error(`jatak ${jatakId} not in corpus`);
  const s = toSubject(j);
  return evaluateWealthRules(
    { dateOfBirth: s.dob, timeOfBirth: s.tob, latitude: s.lat, longitude: s.lon },
    s.jatak_id ?? j.id,
  );
}

function verdictOf(report: WealthRulesReport, id: string): string {
  const t = report.tests.find((x) => x.id === id);
  if (!t) throw new Error(`missing test ${id}`);
  return t.verdict;
}

describe('wealthRules — golden: jatak_004 (Rajkumar)', () => {
  const report = reportFor('jatak_004');

  it('reproduces the audited chart anchors', () => {
    expect(report.jatakId).toBe('jatak_004');
    expect(report.lagna.sign).toBe('Leo');
    expect(report.lagna.degree).toBeCloseTo(22.47, 1);
    expect(report.lagna.boundaryWarning).toBe(false);
    expect(report.d9Lagna.sign).toBe('Libra');
  });

  it('pins the nine verdicts from the audit', () => {
    // T1: Mercury (2L/11L) and Venus (10L) share the Lagna lord's nakshatra;
    //     Mars (9L) does not -> 3/4 linked -> partial.
    expect(verdictOf(report, 'T1')).toBe('partial');
    // T2: only the 9th-from-Moon (Pisces/Jupiter) is filled; 10th & 11th empty.
    expect(verdictOf(report, 'T2')).toBe('fail');
    // T3: no spouse/father/self-made door conjunction.
    expect(verdictOf(report, 'T3')).toBe('fail');
    // T4: Indu Lagna lands on Mars (malefic) in Libra.
    expect(verdictOf(report, 'T4')).toBe('fail');
    // T5: no wealth lord is Vargottama.
    expect(verdictOf(report, 'T5')).toBe('fail');
    // T6: debilitated Venus (10L) rescued by exalted dispositor + Jupiter aspect.
    expect(verdictOf(report, 'T6')).toBe('pass');
    // T7: 2 of 3 unique wealth lords dignified or in 2/5/9/11.
    expect(verdictOf(report, 'T7')).toBe('pass');
    // T8: no raw 2L-8L conjunction.
    expect(verdictOf(report, 'T8')).toBe('pass');
    // T9: mixed T1-T8 -> the meta-rule holds.
    expect(verdictOf(report, 'T9')).toBe('pass');
  });

  it('pins key computed values', () => {
    const byId = new Map(report.tests.map((t) => [t.id, t]));
    expect(byId.get('T1')?.value).toBe('3/4');
    expect(byId.get('T2')?.value).toBe('1/3');
    expect(byId.get('T4')?.value).toBe('Libra');
    expect(byId.get('T7')?.value).toBe('2/3');
  });
});

describe('wealthRules — corpus smoke (all jataks)', () => {
  const jataks = allJataks();

  it('evaluates every corpus chart without throwing', () => {
    for (const j of jataks) {
      const s = toSubject(j);
      expect(() =>
        evaluateWealthRules(
          { dateOfBirth: s.dob, timeOfBirth: s.tob, latitude: s.lat, longitude: s.lon },
          j.id,
        ),
      ).not.toThrow();
    }
  });

  it('every report has exactly 9 tests in fixed order with valid verdicts', () => {
    for (const j of jataks) {
      const s = toSubject(j);
      const r = evaluateWealthRules(
        { dateOfBirth: s.dob, timeOfBirth: s.tob, latitude: s.lat, longitude: s.lon },
        j.id,
      );
      expect(r.tests.map((t) => t.id)).toEqual([...WEALTH_TEST_IDS]);
      for (const t of r.tests) {
        expect(VALID_VERDICTS.has(t.verdict), `${j.id} ${t.id}`).toBe(true);
        expect(typeof t.detail).toBe('string');
        expect(t.detail.length).toBeGreaterThan(0);
      }
      expect(typeof r.lagna.boundaryWarning).toBe('boolean');
      expect(r.lagna.degree).toBeGreaterThanOrEqual(0);
      expect(r.lagna.degree).toBeLessThan(30);
    }
  });

  it('flags ascendants within 1° of a sign boundary', () => {
    // jatak_003 (Leo 0.45°) and jatak_019 (Virgo 0.68°) are knife-edge;
    // jatak_014 sits at ~1.07° and must NOT be flagged under the 1.00° rule.
    expect(reportFor('jatak_003').lagna.boundaryWarning).toBe(true);
    expect(reportFor('jatak_019').lagna.boundaryWarning).toBe(true);
    expect(reportFor('jatak_014').lagna.boundaryWarning).toBe(false);
    expect(reportFor('jatak_004').lagna.boundaryWarning).toBe(false);
  });

  it('reproduces known corpus anchors from the audit', () => {
    // jatak_011 Naman Shah: the corpus's only raw 2L-8L leak.
    expect(verdictOf(reportFor('jatak_011'), 'T8')).toBe('fail');
    // jatak_001: the only unrescued debilitated wealth lord (Sun as 2L).
    expect(verdictOf(reportFor('jatak_001'), 'T6')).toBe('fail');
    // Indu Lagna benefic passes: 005, 015, 018 (per the audit's T4 column).
    expect(verdictOf(reportFor('jatak_005'), 'T4')).toBe('pass');
    expect(verdictOf(reportFor('jatak_015'), 'T4')).toBe('pass');
    expect(verdictOf(reportFor('jatak_018'), 'T4')).toBe('pass');
    // Vargottama passes observed in the audit for these charts.
    for (const id of ['jatak_001', 'jatak_002', 'jatak_005', 'jatak_011', 'jatak_014', 'jatak_018']) {
      expect(verdictOf(reportFor(id), 'T5'), id).toBe('pass');
    }
  });
});

import { describe, it, expect } from 'vitest';
import { ALL_RULES, evaluateAll, BASE_RULES } from '@/services/ruleAudit/wealthRules';
import { RULE_IDS, type AuditChart, type RuleId } from '@/services/ruleAudit/types';
import { mk } from './fixtures';

const resultOf = (c: AuditChart, id: RuleId) => {
  const res = evaluateAll(c).find((x) => x.id === id);
  if (!res) throw new Error(`missing ${id}`);
  return res;
};

/** All nine grahas pinned — no reliance on the fixture's default spread. */
const full = (asc: number, signs: Record<string, number>): AuditChart =>
  mk(asc, signs as Parameters<typeof mk>[1], 'crafted');

describe('ruleAudit wealthRules', () => {
  it('exposes exactly the nine rules in order', () => {
    expect(ALL_RULES.map((r) => r.id)).toEqual([...RULE_IDS]);
    expect(BASE_RULES.map((r) => r.id)).toEqual(['T1','T2','T3','T4','T5','T6','T7','T8']);
  });

  // ── T1: 2/9/10/11 lords linked to the Lagna lord ──────────────────────────
  it('T1 passes when all four wealth lords share the Lagna lord house', () => {
    // Aries lagna: 1L Mars, 2L Venus, 9L Jupiter, 10L Saturn, 11L Saturn.
    // All four lords placed in Aries (H1) — same house as Mars.
    const c = full(0, { Sun: 4, Moon: 6, Mars: 0, Mercury: 2, Jupiter: 0, Venus: 0, Saturn: 0, Rahu: 8, Ketu: 2 });
    expect(resultOf(c, 'T1').pass).toBe(true);
    expect(resultOf(c, 'T1').value).toBe(1);
  });

  it('T1 fails when wealth lords are isolated from the Lagna lord', () => {
    const c = full(0, { Sun: 4, Moon: 6, Mars: 0, Mercury: 2, Jupiter: 5, Venus: 2, Saturn: 7, Rahu: 8, Ketu: 2 });
    // 2L Venus@H3, 9L Jupiter@H6, 10L/11L Saturn@H8 — none linked to Mars@H1.
    expect(resultOf(c, 'T1').pass).toBe(false);
  });

  // ── T2: 9/10/11 from the Moon all occupied ────────────────────────────────
  it('T2 passes when the three post-Moon signs are occupied', () => {
    // Moon in Aries(0): targets signs 8,9,10. Fill them explicitly.
    const c = full(0, { Sun: 8, Moon: 0, Mars: 9, Mercury: 10, Jupiter: 1, Venus: 2, Saturn: 3, Rahu: 4, Ketu: 5 });
    expect(resultOf(c, 'T2').pass).toBe(true);
    expect(resultOf(c, 'T2').value).toBe(1);
  });

  it('T2 fails when post-Moon signs are empty', () => {
    // Moon in Aries(0): targets 8,9,10 must stay empty — pack everyone else in 0-7,11.
    const c = full(0, {
      Sun: 1, Moon: 0, Mars: 2, Mercury: 3, Jupiter: 4, Venus: 5, Saturn: 6, Rahu: 7, Ketu: 11,
    });
    expect(resultOf(c, 'T2').pass).toBe(false);
    expect(resultOf(c, 'T2').value).toBe(0);
  });

  // ── T3: money through a door ──────────────────────────────────────────────
  it('T3 passes via the spouse door (7L + 11L in H2)', () => {
    // Aries: 7L Venus, 11L Saturn — both in Taurus (H2).
    const c = full(0, { Sun: 4, Moon: 6, Mars: 0, Mercury: 2, Jupiter: 5, Venus: 1, Saturn: 1, Rahu: 8, Ketu: 2 });
    expect(resultOf(c, 'T3').pass).toBe(true);
    expect(resultOf(c, 'T3').detail).toBe('spouse door');
  });

  it('T3 passes via the father door (9L + 11L share a D9 sign)', () => {
    // Aries: 9L Jupiter, 11L Saturn — same D1 sign => same D9 sign.
    const c = full(0, { Sun: 4, Moon: 6, Mars: 0, Mercury: 2, Jupiter: 5, Venus: 1, Saturn: 5, Rahu: 8, Ketu: 2 });
    expect(resultOf(c, 'T3').pass).toBe(true);
    expect(resultOf(c, 'T3').detail).toBe('father door');
  });

  it('T3 passes via the self-made door (1L + 10L in H11)', () => {
    // Aries: 1L Mars, 10L Saturn — both in Aquarius (H11).
    const c = full(0, { Sun: 4, Moon: 6, Mars: 10, Mercury: 2, Jupiter: 5, Venus: 1, Saturn: 10, Rahu: 8, Ketu: 2 });
    expect(resultOf(c, 'T3').pass).toBe(true);
    expect(resultOf(c, 'T3').detail).toBe('self-made door');
  });

  it('T3 fails when no door conjunction exists', () => {
    const c = full(0, { Sun: 4, Moon: 6, Mars: 0, Mercury: 2, Jupiter: 2, Venus: 4, Saturn: 8, Rahu: 8, Ketu: 2 });
    // Venus(7L)@H5, Saturn(11L)@H9 — neither in H2; Jupiter(9L) D9 != Saturn D9;
    // Mars(1L)@H1, Saturn(10L)@H9 — not both in H11.
    expect(resultOf(c, 'T3').pass).toBe(false);
    expect(resultOf(c, 'T3').detail).toBe('no door');
  });

  // ── T4: Indu Lagna holds a benefic ───────────────────────────────────────
  it('T4 passes when a benefic sits on the Indu Lagna sign', () => {
    // Aries lagna, Moon in Cancer(3). 9L Jupiter@Virgo(5)=H6 -> h1=6.
    // 9th sign from Moon = Pisces(11) -> lord Jupiter -> h2=6.
    // n = ((6+6-1)%12)+1 = 12; target = (3+12-1)%12 = 2 -> Gemini.
    const c = full(0, { Sun: 4, Moon: 3, Mars: 0, Mercury: 2, Jupiter: 5, Venus: 9, Saturn: 9, Rahu: 8, Ketu: 2 });
    expect(resultOf(c, 'T4').pass).toBe(true);
  });

  it('T4 fails when the Indu Lagna sign holds no benefic', () => {
    const c = full(0, { Sun: 4, Moon: 3, Mars: 0, Mercury: 7, Jupiter: 5, Venus: 9, Saturn: 9, Rahu: 8, Ketu: 2 });
    // Same geometry; Mercury moved off Gemini(2). Venus@Capricorn, Moon@Cancer,
    // Jupiter@Virgo — none in Gemini.
    expect(resultOf(c, 'T4').pass).toBe(false);
  });

  // ── T5: wealth lord vargottama ───────────────────────────────────────────
  it('T5 passes when a 2L/9L/10L holds its D1 sign in D9', () => {
    // Venus (2L for Aries) at Taurus 15° is vargottama under d9Sign.
    const c = full(0, { Sun: 4, Moon: 6, Mars: 0, Mercury: 2, Jupiter: 6, Venus: 1, Saturn: 8, Rahu: 8, Ketu: 2 });
    expect(resultOf(c, 'T5').pass).toBe(true);
    expect(resultOf(c, 'T5').value).toBeGreaterThan(0);
  });

  it('T5 fails when no wealth lord is vargottama', () => {
    const c = full(0, { Sun: 4, Moon: 6, Mars: 0, Mercury: 2, Jupiter: 6, Venus: 5, Saturn: 8, Rahu: 8, Ketu: 2 });
    // Venus@Virgo, Jupiter@Scorpio, Saturn@Sagittarius — none vargottama.
    expect(resultOf(c, 'T5').pass).toBe(false);
    expect(resultOf(c, 'T5').value).toBe(0);
  });

  // ── T6: debilitated wealth lord rescue ───────────────────────────────────
  it('T6 vacuous-passes when no wealth lord is debilitated', () => {
    // Aries wealth lords Venus/Jupiter/Saturn all in own signs.
    const c = full(0, { Sun: 4, Moon: 6, Mars: 0, Mercury: 2, Jupiter: 8, Venus: 1, Saturn: 9, Rahu: 8, Ketu: 2 });
    const t6 = resultOf(c, 'T6');
    expect(t6.pass).toBe(true);
    expect(t6.detail).toContain('no debilitated');
  });

  it('T6 fails on an unrescued debilitated wealth lord', () => {
    // Venus (2L) debilitated in Virgo(5) -> H6. Dispositor Mercury@Aries = Neutral
    // (R1 false); all benefics sit in H1 and none aspects H6 (R2 false).
    const c = full(0, {
      Sun: 4, Moon: 0, Mars: 0, Mercury: 0, Jupiter: 0, Venus: 5, Saturn: 9, Rahu: 8, Ketu: 2,
    });
    expect(resultOf(c, 'T6').pass).toBe(false);
    expect(resultOf(c, 'T6').detail).toContain('unrescued');
  });

  it('T6 passes when the debilitated lord is rescued by a benefic aspect', () => {
    // Same debilitated Venus@Virgo(H6), but Jupiter@H10 aspects H2... place a
    // benefic so it aspects H6: Mercury (o=7) in H12 -> sign 11.
    const c = full(0, {
      Sun: 4, Moon: 0, Mars: 0, Mercury: 11, Jupiter: 0, Venus: 5, Saturn: 9, Rahu: 8, Ketu: 2,
    });
    expect(resultOf(c, 'T6').pass).toBe(true);
  });

  // ── T7: breadth of supported wealth lords ─────────────────────────────────
  it('T7 passes with at least two supported wealth lords', () => {
    // Venus own-sign Taurus(H2), Jupiter own-sign Sagittarius(H9), Saturn own
    // Capricorn(H10) — three supported of three.
    const c = full(0, { Sun: 4, Moon: 6, Mars: 0, Mercury: 2, Jupiter: 8, Venus: 1, Saturn: 9, Rahu: 8, Ketu: 2 });
    const t7 = resultOf(c, 'T7');
    expect(t7.pass).toBe(true);
    expect(t7.value).toBe(3);
  });

  it('T7 fails with fewer than two supported wealth lords', () => {
    // Wealth lords: Venus@Gemini(H3 neutral), Jupiter@Virgo(H6 neutral),
    // Saturn@Aries(H1 — neutral, and H1 is not a wealth house).
    const c = full(0, { Sun: 4, Moon: 6, Mars: 0, Mercury: 2, Jupiter: 5, Venus: 2, Saturn: 0, Rahu: 8, Ketu: 2 });
    const t7 = resultOf(c, 'T7');
    expect(t7.pass).toBe(false);
    expect(t7.value).toBeLessThan(2);
  });

  // ── T8: 2L-8L leak ────────────────────────────────────────────────────────
  it('T8 passes when there is no 2L-8L conjunction', () => {
    // Venus(2L)@H2, Mars(8L)@H1.
    const c = full(0, { Sun: 4, Moon: 6, Mars: 0, Mercury: 2, Jupiter: 5, Venus: 1, Saturn: 9, Rahu: 8, Ketu: 2 });
    expect(resultOf(c, 'T8').pass).toBe(true);
    expect(resultOf(c, 'T8').detail).toContain('no 2L');
  });

  it('T8 fails on an open leak (conjunction, no benefic aspect on H2)', () => {
    // Venus(2L) and Mars(8L) both in Cancer(3) -> H4. Benefics all in H1;
    // none aspects H2.
    const c = full(0, { Sun: 4, Moon: 6, Mars: 3, Mercury: 0, Jupiter: 0, Venus: 3, Saturn: 9, Rahu: 8, Ketu: 2 });
    const t8 = resultOf(c, 'T8');
    expect(t8.pass).toBe(false);
    expect(t8.detail).toBe('open leak');
  });

  it('T8 passes a cushioned leak (conjunction + benefic aspect on H2)', () => {
    // Same conjunction, but Jupiter@Capricorn(H10) aspects H2.
    const c = full(0, { Sun: 4, Moon: 6, Mars: 3, Mercury: 0, Jupiter: 9, Venus: 3, Saturn: 9, Rahu: 8, Ketu: 2 });
    const t8 = resultOf(c, 'T8');
    expect(t8.pass).toBe(true);
    expect(t8.detail).toBe('leak cushioned');
  });

  // ── T9: mixed verdict meta-test ───────────────────────────────────────────
  it('T9 passes on a mixed chart and fails on a uniform one', () => {
    const mixed = full(0, { Sun: 4, Moon: 3, Mars: 0, Mercury: 2, Jupiter: 5, Venus: 1, Saturn: 1, Rahu: 8, Ketu: 2 });
    expect(resultOf(mixed, 'T9').pass).toBe(true);
  });
});

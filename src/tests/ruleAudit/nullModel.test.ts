import { describe, it, expect } from 'vitest';
import { ALL_RULES } from '@/services/ruleAudit/wealthRules';
import { runNull } from '@/services/ruleAudit/nullModel';
import { RULE_IDS } from '@/services/ruleAudit/types';
import { mk } from './fixtures';

const corpus = [mk(0, undefined, 'a'), mk(3, undefined, 'b'), mk(7, undefined, 'c')];

describe('ruleAudit nullModel', () => {
  it('is deterministic: same seed gives identical counts', () => {
    const a = runNull(ALL_RULES, corpus, 500, 'N1', 42);
    const b = runNull(ALL_RULES, corpus, 500, 'N1', 42);
    expect(a).toEqual(b);
  });

  it('N1 and N2 differ on a fixed seed', () => {
    const n1 = runNull(ALL_RULES, corpus, 2000, 'N1', 7);
    const n2 = runNull(ALL_RULES, corpus, 2000, 'N2', 7);
    // At least one rule must diverge between the two nulls.
    const differs = RULE_IDS.some((id) => n1[id] !== n2[id]);
    expect(differs).toBe(true);
  });

  it('output keys match the rule ids', () => {
    const counts = runNull(ALL_RULES, corpus, 100, 'N2', 1);
    expect(Object.keys(counts).sort()).toEqual([...RULE_IDS].sort());
  });
});

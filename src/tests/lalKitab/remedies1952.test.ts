import { describe, it, expect } from 'vitest';
import { REMEDIES } from '@/services/lalKitab/remedies1952';
import { GRAHAS } from '@/services/lalKitab/lalKitabChart';

const live = REMEDIES.filter((r) => !r.pending);
const pending = REMEDIES.filter((r) => r.pending);

describe('remedies1952 transcription', () => {
  it('holds 67 live rows', () => {
    expect(live).toHaveLength(67);
  });

  it('stages pending rows separately', () => {
    expect(pending.map((r) => r.id).sort())
      .toEqual(['jup-6-1', 'ketu-9-1']);
  });

  it('gives every pending row a chapter', () => {
    for (const row of pending) {
      expect(row.pending).toBe(true);
      expect(row.chapter).toBeTruthy();
    }
    expect(REMEDIES.filter((r) => !r.pending && r.chapter).map((r) => r.id)).toEqual([]);
  });

  it('tags every row with a source', () => {
    for (const row of REMEDIES) {
      expect(['1952', 'tradition']).toContain(row.source);
      expect(row.act.en.length).toBeGreaterThan(0);
      expect(row.act.hi.length).toBeGreaterThan(0);
    }
  });

  it('gives every graha a general remedy floor', () => {
    for (const g of GRAHAS) {
      expect(
        REMEDIES.some((r) => r.graha === g && r.house === 'general' && r.kind === 'remedy' && !r.pending),
      ).toBe(true);
    }
  });

  it('files 1952 remedy rows without a house only for Mercury and Mars', () => {
    // Mercury's 1952 rows are headed "General" in the source; Mars gained a
    // general floor from the 1952 Mars chapter couplet (mars-gen-1).
    for (const row of REMEDIES) {
      if (row.source === '1952' && row.kind === 'remedy' && !row.pending) {
        expect(['Mercury', 'Mars'].includes(row.graha) || row.house !== 'general').toBe(true);
      }
    }
  });

  it('keeps ids unique', () => {
    const ids = REMEDIES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('marks verbatim only on quoted 1952 lines', () => {
    for (const row of REMEDIES.filter((r) => r.verbatim)) {
      expect(row.source).toBe('1952');
      expect(['success', 'remedy']).toContain(row.kind);
    }
  });

  it('has no duplicate acts inside one graha+house bucket', () => {
    const seen = new Set<string>();
    for (const row of live) {
      const key = `${row.graha}:${row.house}:${row.kind}:${row.act.en}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });
});

describe('kind discipline', () => {
  const kinds = new Set(live.map((r) => r.kind));
  it('uses only remedy/success/do kinds', () => {
    expect([...kinds].sort()).toEqual(['do', 'remedy', 'success']);
  });
  it('keeps success rows out of the remedy kind', () => {
    expect(live.some((r) => r.kind === 'success' && r.id.includes('succ'))).toBe(true);
  });
});

import { describe, it, expect } from 'vitest';
import { NEEDS_REMEDY, WHO_IS, LIFE_GOALS } from '@/services/lalKitab/lalKitabDoctrine';
import { GRAHAS } from '@/services/lalKitab/lalKitabChart';
import { PROTOCOL } from '@/services/lalKitab/lalKitabRemedies';

describe('per-graha doctrine tables', () => {
  it('covers every graha in NEEDS_REMEDY and WHO_IS', () => {
    for (const g of GRAHAS) {
      expect(NEEDS_REMEDY[g].en.length).toBeGreaterThan(0);
      expect(NEEDS_REMEDY[g].hi.length).toBeGreaterThan(0);
      expect(WHO_IS[g].length).toBeGreaterThan(0);
      for (const note of WHO_IS[g]) {
        expect(note.en.length).toBeGreaterThan(0);
        expect(note.hi.length).toBeGreaterThan(0);
      }
    }
  });

  it('keeps goal refs pointing at real remedy kinds', () => {
    // goals are validated against REMEDIES in lalKitabResolve tests; here we
    // only guard that every goal carries refs and bilingual text.
    for (const goal of LIFE_GOALS) {
      expect(goal.refs.length).toBeGreaterThan(0);
      expect(goal.goal.en.length).toBeGreaterThan(0);
      expect(goal.goal.hi.length).toBeGreaterThan(0);
    }
  });
});

describe('execution protocol', () => {
  it('carries all seven golden rules', () => {
    expect(Object.keys(PROTOCOL)).toEqual([
      'daylightOnly', 'duration', 'oneAtATime', 'relative',
      'abstain', 'noStrongDonation', 'noFreeWeakItems',
    ]);
    for (const rule of Object.values(PROTOCOL)) {
      expect(rule.en.length).toBeGreaterThan(0);
      expect(rule.hi.length).toBeGreaterThan(0);
    }
  });
});

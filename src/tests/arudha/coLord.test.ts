// SPDX-License-Identifier: MIT
/**
 * coLord.test.ts — co-lord convention tests (single vs nodes).
 */
import { describe, it, expect } from 'vitest';
import { calculateArudhaPada, type JaiminiPlanet } from '@/services/jaiminiService';

function planetAt(name: string, rashiIndex: number): JaiminiPlanet {
  return { name, rashiIndex, degrees: 10, house: (rashiIndex % 12) + 1 };
}

describe('CoLord convention — single vs nodes', () => {
  it('Scorpio bhava: single (Mars) vs nodes (Ketu) produce different padas when lords are in different signs', () => {
    // house=8 from Aries asc=0 → target=7 (Scorpio)
    const planets = [
      planetAt('Mars', 2), planetAt('Ketu', 5),
      planetAt('Venus', 1), planetAt('Mercury', 3), planetAt('Moon', 4),
      planetAt('Sun', 6), planetAt('Jupiter', 8), planetAt('Saturn', 9),
    ];
    const single = calculateArudhaPada(8, 0, planets, { coLords: 'single' });
    const nodes  = calculateArudhaPada(8, 0, planets, { coLords: 'nodes' });
    expect(single.ok).toBe(true);
    expect(nodes.ok).toBe(true);
    if (!single.ok || !nodes.ok) return;
    expect(single.value.rashiIndex).not.toBe(nodes.value.rashiIndex);
  });

  it('Aquarius bhava: single (Saturn) vs nodes (Rahu) produce different padas', () => {
    // house=11 from Aries asc=0 → target=10 (Aquarius)
    const planets = [
      planetAt('Saturn', 3), planetAt('Rahu', 8),
      planetAt('Mars', 0), planetAt('Venus', 1), planetAt('Mercury', 2),
      planetAt('Moon', 4), planetAt('Sun', 5), planetAt('Jupiter', 6),
    ];
    const single = calculateArudhaPada(11, 0, planets, { coLords: 'single' });
    const nodes  = calculateArudhaPada(11, 0, planets, { coLords: 'nodes' });
    expect(single.ok).toBe(true);
    expect(nodes.ok).toBe(true);
    if (!single.ok || !nodes.ok) return;
    expect(single.value.rashiIndex).not.toBe(nodes.value.rashiIndex);
  });

  it('Non-Scorpio/Aquarius bhava: both conventions give identical results', () => {
    // house=1 from Aries asc=0 → target=0 (Aries); lord Mars in both conventions
    const planets = [
      planetAt('Mars', 3), planetAt('Venus', 1), planetAt('Mercury', 2),
      planetAt('Moon', 4), planetAt('Sun', 5), planetAt('Jupiter', 6), planetAt('Saturn', 9),
    ];
    const single = calculateArudhaPada(1, 0, planets, { coLords: 'single' });
    const nodes  = calculateArudhaPada(1, 0, planets, { coLords: 'nodes' });
    expect(single.ok).toBe(true);
    expect(nodes.ok).toBe(true);
    if (!single.ok || !nodes.ok) return;
    expect(single.value.rashiIndex).toBe(nodes.value.rashiIndex);
  });

  it('no options (default) equals single convention', () => {
    const planets = [
      planetAt('Mars', 2), planetAt('Venus', 1), planetAt('Mercury', 3),
      planetAt('Moon', 4), planetAt('Sun', 5), planetAt('Jupiter', 8),
      planetAt('Saturn', 9), planetAt('Ketu', 6),
    ];
    const def    = calculateArudhaPada(8, 0, planets);
    const single = calculateArudhaPada(8, 0, planets, { coLords: 'single' });
    expect(def.ok).toBe(true);
    expect(single.ok).toBe(true);
    if (!def.ok || !single.ok) return;
    expect(def.value.rashiIndex).toBe(single.value.rashiIndex);
  });
});

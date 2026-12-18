import { GRAHAS, type AuditChart, type Graha } from '@/services/ruleAudit/types';

/**
 * Chart builder: every graha sits at `signIndex * 30 + 15` sidereal degrees,
 * so `vRashiIdx`/`vNakIdx`/`d9Sign`/`vDignity` all resolve deterministically.
 * Unspecified grahas are spread across consecutive signs from the ascendant.
 */
export function mk(
  ascendantSign: number,
  signs?: Partial<Record<Graha, number>>,
  label = 'fixture',
): AuditChart {
  const planets = {} as Record<Graha, number>;
  GRAHAS.forEach((g, i) => {
    const s = signs?.[g] ?? (ascendantSign + i) % 12;
    planets[g] = (((s % 12) + 12) % 12) * 30 + 15;
  });
  return {
    label,
    ascendant: (((ascendantSign % 12) + 12) % 12) * 30 + 15,
    planets,
  };
}

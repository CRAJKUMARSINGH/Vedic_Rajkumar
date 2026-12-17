/**
 * Stored-Moon integrity audit (non-gating for known conflicts).
 *
 * `JATAKS_DATABASE.json` carries optional, hand-entered Moon labels
 * (`moonRashi` / `moonRashiIndex` / `nakshatra`). `calculateAshtakuta`
 * consumes the stored `nakshatra` as an override — see
 * src/services/ashtakutaService.ts — so a stale label silently changes
 * Kundli Milan results.
 *
 * This audit recomputes the Moon from the recorded birth data with the
 * Swiss-validated engine (`precisionEphemerisService`, Moon ±0.05°) and
 * reports every record whose stored label disagrees.
 *
 * It does NOT change any stored value: whether the label or the birth data
 * is authoritative is a human decision that cannot be derived from the repo.
 * The four conflicts already on record are reported but do not fail the run;
 * a NEW conflict does, so a mismatch cannot silently reappear.
 *
 * Context: CODE-JUNCTION/Expert reads.txt (external review) flagged these.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { calculatePreciseChart } from '@/services/precisionEphemerisService';

interface Jatak {
  id: string;
  name: string;
  dateOfBirth: string;
  timeOfBirth: string;
  coordinates?: { latitude?: string; longitude?: string };
  moonRashi?: string;
  moonRashiIndex?: number;
  nakshatra?: string;
}

// The historical conflicts (jatak_007/017/018/019) were reconciled on
// 2026-12-09: the stored labels were corrected to match the birth data
// ("birth data wins"). No known conflicts remain, so any stored label that
// now disagrees with the engine fails this audit.
const KNOWN_CONFLICTS = new Set<string>([]);

const RASHIS = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
];

// The engine spells this nakshatra "Mrigashira"; the seed bank uses the
// common spelling "Mrigashirsha".
const NAKSHATRA_ALIASES: Record<string, string> = { mrigashirsha: 'mrigashira' };
const normalizeNakshatra = (n: string) => {
  const key = n.trim().toLowerCase().replace(/[^a-z]/g, '');
  return NAKSHATRA_ALIASES[key] ?? key;
};

const parseCoord = (s?: string): number => {
  const m = s?.match(/([0-9.]+)/);
  return m ? Number(m[1]) : NaN;
};

const db = JSON.parse(
  readFileSync(join(process.cwd(), 'src/data/jataks/JATAKS_DATABASE.json'), 'utf8'),
) as { jataks: Jatak[] };

describe('stored Moon labels vs the validated engine', () => {
  const audited = db.jataks.filter(
    (j) => j.moonRashiIndex !== undefined || j.moonRashi !== undefined || j.nakshatra !== undefined,
  );

  it('reports every stored Moon/nakshatra label that disagrees with the birth data', () => {
    // Guard against a vacuous pass if the data shape changes.
    expect(audited.length).toBeGreaterThan(0);

    const conflicts: string[] = [];
    for (const j of audited) {
      const chart = calculatePreciseChart(
        j.dateOfBirth,
        j.timeOfBirth,
        parseCoord(j.coordinates?.latitude),
        parseCoord(j.coordinates?.longitude),
      );

      const problems: string[] = [];
      if (j.moonRashiIndex !== undefined && j.moonRashiIndex !== chart.moonRashiIndex) {
        problems.push(
          `moonRashi ${j.moonRashiIndex} (${j.moonRashi ?? '?'}) != ${chart.moonRashiIndex} (${RASHIS[chart.moonRashiIndex]})`,
        );
      }
      if (j.nakshatra && normalizeNakshatra(j.nakshatra) !== normalizeNakshatra(chart.nakshatra.name)) {
        problems.push(`nakshatra ${j.nakshatra} != ${chart.nakshatra.name}`);
      }

      if (problems.length > 0) conflicts.push(j.id);
      console.log(`${problems.length > 0 ? 'CONFLICT' : 'ok      '} ${j.id} ${j.name} — ${problems.length > 0 ? problems.join('; ') : 'consistent'}`);
    }

    console.log(
      `\nstored-Moon audit: ${audited.length} labeled records, ${conflicts.length} conflict(s): ${conflicts.join(', ') || 'none'}`,
    );
    console.log(
      'Known conflicts (reported, not fixed): ' + [...KNOWN_CONFLICTS].join(', '),
    );

    const unexpected = conflicts.filter((id) => !KNOWN_CONFLICTS.has(id));
    expect(unexpected).toEqual([]);
  });
});

import { readFileSync } from 'node:fs';
import { allPositions, calcAscendant, lahiriAyanamsa, toJD } from '@/services/vedicAstroEngine';
import { GRAHAS, type AuditChart, type Graha } from './types';

interface RawJatak { readonly [k: string]: unknown }

export interface CorpusResult { readonly charts: readonly AuditChart[]; readonly skipped: readonly string[]; }

const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);

/** "23.84°N" | "23.84N" | 23.84 -> 23.84 */
const coordNum = (v: unknown): number | null => {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const s = str(v);
  if (!s) return null;
  const m = s.match(/(-?\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : null;
};

const coords = (e: RawJatak): { lat: number; lon: number } | null => {
  const directLat = coordNum(e.lat);
  const directLon = coordNum(e.lon);
  if (directLat !== null && directLon !== null) return { lat: directLat, lon: directLon };

  // JATAKS_DATABASE.json shape: coordinates: { latitude: "23.84°N", longitude: "73.71°E" }
  const c = e.coordinates;
  if (c && typeof c === 'object') {
    const o = c as Record<string, unknown>;
    const lat = coordNum(o.latitude);
    const lon = coordNum(o.longitude);
    if (lat !== null && lon !== null) return { lat, lon };
  }

  const raw = str(e.coordinates) ?? str(e.place) ?? str(e.placeOfBirth);
  if (!raw) return null;
  const m = raw.match(/(-?\d+(?:\.\d+)?)\s*[,\-°]\s*(-?\d+(?:\.\d+)?)/);
  if (!m) return null;
  const a = Number(m[1]);
  const b = Number(m[2]);
  return { lat: a, lon: b };
};

/** Tolerant read: field names vary across seeds. Unparsed entries are reported, never guessed. */
export function loadCorpus(path: string, tzHours = 5.5): CorpusResult {
  const raw = JSON.parse(readFileSync(path, 'utf8')) as RawJatak[] | { jataks: RawJatak[] };
  const list = Array.isArray(raw) ? raw : raw.jataks;
  const charts: AuditChart[] = [];
  const skipped: string[] = [];
  for (const e of list) {
    const label = str(e.name) ?? str(e.id) ?? 'unknown';
    const date = str(e.dob) ?? str(e.birthDate) ?? str(e.date) ?? str(e.dateOfBirth);
    const time = str(e.tob) ?? str(e.birthTime) ?? str(e.time) ?? str(e.timeOfBirth);
    const c = coords(e);
    if (!date || !time || !c) { skipped.push(label); continue; }
    const [y, mo, d] = date.split('-').map(Number);
    const [hh, mm] = time.split(':').map(Number);
    if ([y, mo, d, hh, mm].some((x) => Number.isNaN(x))) { skipped.push(label); continue; }
    const jd = toJD(y, mo, d, hh + mm / 60 - tzHours);
    const ay = lahiriAyanamsa(jd);
    const tr = allPositions(jd);
    const planets = Object.fromEntries(GRAHAS.map((g) => [g, ((tr[g] - ay) % 360 + 360) % 360])) as Record<Graha, number>;
    charts.push({ label, ascendant: ((calcAscendant(jd, c.lat, c.lon) - ay) % 360 + 360) % 360, planets });
  }
  return { charts, skipped };
}

import { NAKSHATRA_DATA } from '@/services/precisionEphemerisService';
import type { BirthInput, ChartResponse } from './schemas/chart';
import { calculateChartForBirth } from '@/services/chartWithTimezone';

function resolveOffset(date: string, time: string, timezone: string): number | null {
  const local = `${date}T${time.length === 5 ? time + ':00' : time}`;
  const wallTime = Date.parse(local + 'Z');
  if (!Number.isFinite(wallTime) || new Date(wallTime).toISOString().slice(0, 19) !== local) return null;

  let format: Intl.DateTimeFormat;
  try {
    format = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone, timeZoneName: 'longOffset', hour: '2-digit',
    });
  } catch {
    return null;
  }

  const offsets = new Set<number>();
  for (const probe of [-86400000, 0, 86400000]) {
    const value = format.formatToParts(new Date(wallTime + probe)).find(part => part.type === 'timeZoneName')?.value;
    if (value === 'GMT') offsets.add(0);
    const match = value?.match(/^GMT([+-])(\d{2}):(\d{2})(?::(\d{2}))?$/);
    if (match) offsets.add((match[1] === '-' ? -1 : 1) *
      (Number(match[2]) + Number(match[3]) / 60 + Number(match[4] ?? 0) / 3600));
  }
  const matches = [...offsets].filter(offset => {
    const utc = wallTime - offset * 3600000;
    const expected = format.formatToParts(new Date(utc)).find(part => part.type === 'timeZoneName')?.value;
    const m = expected?.match(/^GMT([+-])(\d{2}):(\d{2})(?::(\d{2}))?$/);
    const resolved = expected === 'GMT' ? 0 : m && (m[1] === '-' ? -1 : 1) *
      (Number(m[2]) + Number(m[3]) / 60 + Number(m[4] ?? 0) / 3600);
    return resolved === offset;
  });
  return matches.length === 1 ? matches[0] : null;
}

export function computeChart(input: BirthInput): ChartResponse | null {
  const offset = resolveOffset(input.date, input.time, input.timezone);
  if (offset === null) return null;
  const chart = calculateChartForBirth(input.date, input.time, input.latitude, input.longitude, offset);
  return {
    id: crypto.randomUUID(),
    lagna: { sign: chart.ascendant.rashiName, degree: chart.ascendant.siderealLongitude % 30 },
    planets: chart.planets.map(planet => {
      const quarter = Math.floor(planet.siderealLongitude * 108 / 360);
      return {
        graha: planet.name, sign: planet.rashiName, degree: planet.siderealLongitude % 30,
        nakshatra: NAKSHATRA_DATA[Math.floor(quarter / 4)].name,
        pada: quarter % 4 + 1, retrograde: planet.isRetrograde, house: planet.house,
      };
    }),
    houses: chart.houses.map(house => ({ house: house.house, sign: house.rashiName })),
  };
}

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { it, expect, vi } from 'vitest';
import { validateNatal, triage } from '@/lib/intake/triage';
import { resolveBirthTimezone, lmtOffsetHours } from '@/lib/birthTimezone';
import { classifyQuestionDetailed, analyzeQuestion } from '@/services/questionAnalysisService';
import { calculatePreciseChart } from '@/services/precisionEphemerisService';
import { calculateShodashVarga } from '@/services/divisionalChartsService';
import { calculatePanchangForDate } from '@/services/panchangService';
import { calculateAbhijitMuhurat } from '@/services/muhuratService';
import { generateComprehensiveHoroscope } from '@/services/horoscopeService';
import { calculateAshtakuta } from '@/services/ashtakutaService';
import { calculateEnhancedAshtakuta } from '@/services/ashtakutaServiceEnhanced';
import { preloadCommonLocations } from '@/services/geocodingService';
import { exportMatchReport } from '@/services/matchmakingPdfService';

const pdfCapture = vi.hoisted(() => ({ bytes: null as ArrayBuffer | null }));
vi.mock('jspdf', async importOriginal => {
  const original = await importOriginal<typeof import('jspdf')>();
  class CapturePdf extends original.jsPDF {
    constructor(...options: ConstructorParameters<typeof original.jsPDF>) {
      super(...options);
      this.save = ((() => {
        pdfCapture.bytes = this.output('arraybuffer');
        return this;
      }) as unknown) as typeof this.save;
    }
  }
  return { ...original, jsPDF: CapturePdf };
});

type Birth = {
  name: string; dob: string; time: string | null; place: string | null;
  latitude: number | null; longitude: number | null; condition: string;
};
type Request = {
  feature: string; route: string; text?: string; question?: string; date?: string; time?: string;
  city?: string; location?: { city: string; latitude: number; longitude: number } | null;
  remediesRequested?: boolean;
};
type Input = {
  build: string; id: string; level: string; language: 'en' | 'hi'; mixed: boolean;
  primary: Birth | null; partner: Birth | null; requests: Request[];
};
type Finding = { code: string; severity: 'Partial' | 'Fail'; detail: string };
type Step = {
  feature: string; route: string; findings: Finding[]; delivered: string[]; withheld: string[];
  errors: string[]; languageRequested: string; ms: number; response?: unknown;
  fields?: Record<string, boolean>; kootaLabels?: number;
  pdf?: { file: string; bytes: number; pdfSignature: boolean };
};
const cities: Record<string, [number, number]> = {
  Delhi: [28.61, 77.23], Mumbai: [19.08, 72.88], Pune: [18.52, 73.86], Kolkata: [22.57, 88.36],
  Chennai: [13.08, 80.27], Jaipur: [26.91, 75.79], Varanasi: [25.32, 83.01], Hyderabad: [17.39, 78.49],
};
const stamp = process.env.VEDIC_SUITE_STAMP;
const observe = (step: Step, code: string, detail: string, severity: Finding['severity'] = 'Partial') => {
  step.findings.push({ code, detail, severity });
};
const writeJson = (path: string, data: unknown) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
const full = (birth: Birth | null): birth is Birth & { time: string; place: string; latitude: number; longitude: number } =>
  Boolean(birth?.dob && birth.time && birth.place && birth.latitude !== null && birth.longitude !== null);

async function runFeature(input: Input, request: Request, step: Step, output: string) {
  const { primary, partner } = input;
  const lang = input.language;
  switch (request.feature) {
    case 'horoscope': {
      if (!primary?.dob) {
        step.withheld.push('Horoscope withheld without a date.');
        return;
      }
      const result = generateComprehensiveHoroscope(primary.dob, 'daily', '2026-12-03');
      step.response = result;
      step.delivered.push('Date-based horoscope service payload');
      observe(step, 'horoscope-date-only', 'The horoscope reading uses DOB only. The form also collects time and place.');
      return;
    }
    case 'kundli': {
      const resolution = primary?.place && resolveBirthTimezone({ date: primary.dob, location: primary.place });
      const tz = resolution ? resolution.label : primary?.place;
      const validation = validateNatal({ dob: primary?.dob, tob: primary?.time, place: primary?.place,
        latitude: primary?.latitude, longitude: primary?.longitude, timezone: tz });
      step.response = { validation, timezone: resolution };
      if (!full(primary) || validation.state !== 'complete') {
        step.withheld.push('Birth chart withheld for incomplete or invalid inputs by service preflight.');
        return;
      }
      if (!resolution) {
        step.withheld.push('Precise chart withheld pending independently resolved local timezone.');
        observe(step, 'unknown-timezone', 'The application birth timezone resolver returned no offset for the supplied location.');
        return;
      }
      const offset = resolution.label.startsWith('LMT') ? lmtOffsetHours(primary.longitude) : resolution.offsetHours;
      const chart = calculatePreciseChart(primary.dob, primary.time, primary.latitude, primary.longitude, offset);
      const vargas = calculateShodashVarga(Object.fromEntries(chart.planets.map(p => [p.name, p.siderealLongitude])),
        chart.ascendant.siderealLongitude);
      step.response = { validation, timezone: { ...resolution, offsetUsed: offset }, chart, vargas };
      step.fields = { longitude: chart.planets.length === 9, cusp: false,
        ayanamsa: Number.isFinite(chart.ayanamsa), pada: chart.nakshatra.pada >= 1 && chart.nakshatra.pada <= 4 };
      if (chart.planets.some(p => !Number.isFinite(p.siderealLongitude) || p.siderealLongitude < 0 || p.siderealLongitude >= 360) ||
          chart.houses.length !== 12 || !step.fields.pada || !step.fields.ayanamsa || vargas.charts.length !== 16) {
        observe(step, 'chart-invariant', 'Longitude, houses, moon pada, ayanamsa or divisional count failed structural checks.', 'Fail');
      }
      step.delivered.push('Precision service D1 and 16 vargas with longitudes, Lahiri ayanamsa and Moon pada');
      observe(step, 'transparency', 'House rows are ascendant-plus-30° offsets. Independent cusp values and individual planetary padas were unavailable in this payload.');
      if (primary.condition !== 'ordinary') {
        observe(step, 'historical-unverified', 'Timezone choice and chart values are recorded. The exact synthetic tuple has no independent reference match.');
      }
      return;
    }
    case 'panchang': {
      const [lat, lon] = cities[request.city!];
      const result = calculatePanchangForDate(request.date!, lat, lon, 'Asia/Kolkata');
      const abhijit = result.sunset > result.sunrise ? calculateAbhijitMuhurat(result.date, result.sunrise, result.sunset) : null;
      step.response = { coordinates: { lat, lon }, panchang: result, abhijit };
      step.delivered.push('Panchang five-limb payload and calculated Abhijit Muhurat');
      if (!abhijit || !(abhijit.startTime > result.sunrise && abhijit.endTime < result.sunset)) {
        observe(step, 'muhurat-invariant', 'Computed Abhijit interval was unavailable or outside daylight.', 'Fail');
      }
      observe(step, 'karana-first-half', 'The Panchang path forces the first half of every tithi when selecting Karana.');
      return;
    }
    case 'prashna': {
      const moment = new Date(`${request.date}T${request.time}:00+05:30`);
      const loc = request.location;
      const intake = triage({ question: request.question!, natal: {}, prashna: { moment,
        place: loc?.city, latitude: loc?.latitude, longitude: loc?.longitude } },
        text => classifyQuestionDetailed(text));
      step.response = { intake };
      if (intake.blockAnswer || !loc) {
        step.withheld.push('Prashna withheld until question location is explicit.');
        return;
      }
      const result = await analyzeQuestion({ question: request.question!, questionTime: moment,
        questionLocation: { lat: loc.latitude, lon: loc.longitude, label: loc.city } });
      step.response = { intake, analysis: result, requestedLanguageAnswer: result.answer[lang] };
      step.delivered.push('Guest Prashna verdict, timing and bilingual payload');
      step.fields = { longitude: false, cusp: false, ayanamsa: false, pada: false };
      observe(step, 'transparency', 'Prashna service did not return longitudes, cusps, ayanamsa or padas.');
      observe(step, 'prashna-coordinate-use', 'Verdict path accepts coordinates but safeCalculatePositions ignores them.');
      if (request.remediesRequested) {
        observe(step, 'remedies-unverified', 'The primary question service payload does not establish the separate browser remedies presentation.');
      }
      return;
    }
    case 'previewComparison':
      step.withheld.push('No synthetic calculation available on this comparison route.');
      observe(step, 'comparison-demo', 'The compare page uses fixed DEMO_SCORES and was excluded from engine execution.');
      return;
    case 'milan':
    case 'pdf': {
      if (!full(primary) || !full(partner)) {
        step.withheld.push('Scored compatibility and PDF withheld for incomplete profiles by service preflight.');
        return;
      }
      const toPartner = (person: typeof primary) => ({ name: person.name, dateOfBirth: person.dob,
        timeOfBirth: person.time, placeOfBirth: person.place });
      const [male, female] = [toPartner(primary), toPartner(partner)];
      const enhanced = request.feature === 'pdf' ? await calculateEnhancedAshtakuta(male, female) : null;
      const compatibility = enhanced?.ashtakuta ?? await calculateAshtakuta(male, female);
      step.response = { compatibility, enhanced };
      step.kootaLabels = compatibility.categories.length;
      const maxima = compatibility.categories.map(factor => factor.maxPoints).join(',');
      if (maxima !== '1,2,3,4,5,6,7,8' || compatibility.maxPoints !== 36 ||
          compatibility.categories.some(factor => factor.points < 0 || factor.points > factor.maxPoints || !Number.isFinite(factor.points)) ||
          Math.abs(compatibility.totalPoints - compatibility.categories.reduce((n, f) => n + f.points, 0)) > 1e-9) {
        observe(step, 'koota-invariant', 'Eight factors, classical caps, valid points or sum-to-total check failed.', 'Fail');
      }
      step.delivered.push('Eight-factor Ashta Koota service payload');
      if (lang === 'hi' && !compatibility.recommendations.hi.some(line => /[\u0900-\u097f]/.test(line))) {
        observe(step, 'translation-unverified', 'Expected Hindi recommendations were absent.');
      }
      if (!enhanced) return;
      if (lang === 'hi') observe(step, 'pdf-forced-english', 'Enhanced match UI passes an English-only PDF option without enabling Devanagari.');
      if (primary.place === 'Varanasi' || partner.place === 'Varanasi') {
        observe(step, 'geocode-offline', 'Varanasi is outside the existing preload cache. Remote lookup is blocked in this suite, so enhanced Manglik can fall back to India centre.');
      }
      pdfCapture.bytes = null;
      await exportMatchReport(enhanced, { person1DisplayName: male.name, person2DisplayName: female.name, language: 'en' });
      if (!pdfCapture.bytes) throw new Error('PDF generator did not call its save boundary.');
      const bytes = Buffer.from(pdfCapture.bytes);
      const file = 'match-report.pdf';
      writeFileSync(join(output, file), bytes);
      step.pdf = { file, bytes: bytes.length, pdfSignature: bytes.subarray(0, 5).toString() === '%PDF-' };
      if (step.pdf.pdfSignature) step.delivered.push('Production exporter PDF bytes');
      else observe(step, 'invalid-pdf', 'PDF signature check failed.');
    }
  }
}

it.skipIf(!stamp)('runs all 453 saved synthetic operations through local application services', async () => {
  expect(stamp).toMatch(/^\d{4}-\d\d-\d\d_\d{6}_IST$/);
  const root = resolve('outputs');
  const folders = readdirSync(root).filter(folder =>
    folder.startsWith(stamp + '_') && /_(beginner|intermediate|advanced)_[bia]-\d{3}$/.test(folder)).sort();
  expect(folders).toHaveLength(453);
  preloadCommonLocations();
  vi.stubGlobal('fetch', async () => { throw new Error('External requests blocked by synthetic review suite.'); });
  let completed = 0;
  try {
    for (const folder of folders) {
      const base = join(root, folder);
      const input = JSON.parse(readFileSync(join(base, 'input/request.json'), 'utf8')) as Input;
      const output = join(base, 'output');
      const start = performance.now();
      const steps: Step[] = [];
      const browserAttempt = existsSync(join(output, 'browser-attempt.json'));
      for (const request of input.requests) {
        const step: Step = { feature: request.feature, route: request.route, findings: [], delivered: [],
          withheld: [], errors: [], languageRequested: input.language, ms: 0 };
        const started = performance.now();
        try {
          await runFeature(input, request, step, output);
        } catch (error) {
          const detail = String(error);
          step.errors.push(detail);
          observe(step, 'service-exception', detail, 'Fail');
        }
        step.ms = Number((performance.now() - started).toFixed(2));
        steps.push(step);
      }
      const findings = steps.flatMap(step => step.findings);
      const successful = steps.some(step => step.delivered.length ||
        step.withheld.some(text => !text.includes('comparison route')) && !step.findings.some(finding => finding.severity === 'Fail'));
      const status = !successful ? 'Fail' : findings.length ? 'Partial' : 'Pass';
      writeJson(join(output, 'response.json'), {
        build: input.build, id: input.id, level: input.level, status, mode: 'service-level',
        browserAttempt, ms: Number((performance.now() - start).toFixed(2)), steps,
      });
      completed++;
    }
  } finally {
    vi.unstubAllGlobals();
  }
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim();
  writeJson(join(root, stamp + '_synthetic_suite', 'run.json'), { build: 'Current prototype / review build',
    stamp, head: git('rev-parse', 'HEAD'), candidate: git('rev-parse', 'MERGE_HEAD'),
    blockedRemoteRequests: true, mode: 'services', cases: completed });
  expect(completed).toBe(453);
}, 120000);

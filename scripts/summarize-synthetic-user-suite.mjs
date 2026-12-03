import { readFile, readdir, writeFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';

const stamp = process.argv[2];
if (!/^\d{4}-\d\d-\d\d_\d{6}_IST$/.test(stamp ?? '')) {
  throw new Error('Pass the exact Asia/Kolkata suite timestamp.');
}
const root = resolve('outputs');
const out = resolve(root, stamp + '_synthetic_suite');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const folders = (await readdir(root)).filter(folder =>
  folder.startsWith(stamp + '_') && /_(beginner|intermediate|advanced)_[bia]-\d{3}$/.test(folder)).sort();
const cases = [];
for (let offset = 0; offset < folders.length; offset += 32) {
  cases.push(...await Promise.all(folders.slice(offset, offset + 32).map(async folder => {
    const data = resolve(root, folder);
    const [input, result] = await Promise.all([
      read(resolve(data, 'input', 'request.json')),
      read(resolve(data, 'output', 'response.json')),
    ]);
    if (input.id !== result.id || input.level !== result.level) throw new Error('Mismatched evidence in ' + folder);
    return { folder, input, result };
  })));
}
if (cases.length !== 453 || new Set(cases.map(item => item.input.id)).size !== 453) {
  throw new Error('Expected 453 paired cases with unique IDs.');
}
for (const level of ['beginner', 'intermediate', 'advanced']) {
  if (cases.filter(item => item.input.level === level).length !== 151) throw new Error('Invalid level total: ' + level);
}
const meta = await read(resolve(out, 'run.json'));
const steps = cases.flatMap(({ input, result }) => result.steps.map(step => ({ ...step, id: input.id })));
const findings = new Map();
for (const step of steps) {
  for (const observation of step.findings) {
    const occurrences = findings.get(observation.code) ?? [];
    occurrences.push({ id: step.id, feature: step.feature, ...observation });
    findings.set(observation.code, occurrences);
  }
}
const count = (items, check) => items.filter(check).length;
const tally = cases => Object.fromEntries(['Pass', 'Partial', 'Fail'].map(status => [status, count(cases, item => item.result.status === status)]));
const mean = xs => xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
const cell = value => String(value ?? '—').replaceAll('|', '\\|').replace(/\s+/g, ' ').trim();
const row = values => '| ' + values.map(cell).join(' | ') + ' |';
const pdfs = count(steps, step => step.pdf?.pdfSignature);
const levels = ['beginner', 'intermediate', 'advanced'];
const requested = feature => count(cases, item => item.input.requests.some(request => request.feature === feature));
const recorded = feature => count(steps, step => step.feature === feature);
const withholds = count(steps, step => step.withheld.some(text => !/comparison route/.test(text)));
const missingBirthRequests = count(cases, item => item.input.primary && (!item.input.primary.time || !item.input.primary.place) ||
  item.input.partner && (!item.input.partner.time || !item.input.partner.place));
const missingBirthWithholds = count(cases, item => item.result.steps.some(step =>
  step.withheld.some(text => /incomplete/.test(text))) && (item.input.primary && (!item.input.primary.time || !item.input.primary.place) ||
  item.input.partner && (!item.input.partner.time || !item.input.partner.place)));
const guestCasts = count(steps, step => step.feature === 'prashna' && step.response?.analysis?.mode === 'prasna');
const completePrint = count(steps, step => step.feature === 'horoscope' && step.delivered.length > 0);
const totals = tally(cases);
const orderedFindings = [...findings.entries()].sort((a, b) => b[1].length - a[1].length);
const browserAttempts = cases.filter(item => item.result.browserAttempt);
const browserLog = [];
for (const item of browserAttempts) {
  const evidence = await read(resolve(root, item.folder, 'output', 'browser-attempt.json'));
  for (const step of evidence.steps) {
    for (const finding of step.findings) {
      browserLog.push(`- ${item.input.id} / ${step.feature} · ${finding.code} — ${finding.detail.replace(/\u001b\[[\d;]*m/g, '').replace(/\s+/g, ' ').trim()}`);
    }
  }
}

const corrections = {
  'session-setup': ['Test environment', 'Blocker', 'Browser or local review server failed to initialize. See the exact setup error.', 'Resolve runtime dependency/startup errors and rerun in a fresh browser context.'],
  'interaction-failed': ['Browser interactions', 'High', 'See the exact locator or navigation exception. Selector and timeout errors may belong to the harness.', 'Reproduce each unique signature on a cold local page, correct the harness or repair the app control as appropriate.'],
  'no-result': ['Feature results', 'High', 'The required result marker did not become visible in the observation window.', 'Add reliable result-ready and error markers, then check the engine and worker response for each affected route.'],
  'chart-validation': ['Kundli intake', 'High', 'Complete synthetic data did not enable submission. Check date bounds, place resolution and validation.', 'Expose precise validation causes and allow explicit, validated coordinates and historical times where supported.'],
  'unsafe-natal-validation': ['Kundli intake', 'Blocker', 'The birth form enabled an incomplete or invalid request.', 'Apply strict, shared date/time/place validation before dispatching to the chart worker.'],
  'historical-unverified': ['Accuracy and provenance', 'High', 'The fixture has no published expected reference values for the complete synthetic tuple.', 'Record resolved timezone, instant and ephemeris source. Generate independently calculated synthetic references, including polar house policy.'],
  'horoscope-date-only': ['Horoscope input fidelity', 'High', 'HoroscopePage forwards birthDate alone to HoroscopeCard after collecting time and place.', 'Wire precise inputs into a supported worker-backed path or label the output as a date-only horoscope.'],
  'incomplete-milan': ['Matching validation', 'Blocker', 'A compatibility report was reachable without complete, explicitly entered profiles.', 'Require resolved times and locations from both profiles or provide a clearly labeled limited result when support exists.'],
  'milan-no-result': ['Compatibility output', 'High', 'The normal match page did not expose a compatibility result for the supplied pair.', 'Check geocoding, validation and engine errors. Offer a local resolved-city path and explicit surfaced failure state.'],
  'koota-disclosure': ['Compatibility evidence', 'Medium', 'The rendered result evidence could not verify all eight factor labels.', 'Expose and verify structured per-factor scoring with caps and a 36-point total.'],
  'pdf-prerequisite': ['PDF export', 'High', 'Enhanced matchmaking did not reach its report download action for complete inputs.', 'Verify city selection and validation, then expose explicit computation errors and an accessible export control.'],
  'pdf-no-download': ['PDF export', 'High', 'The export click produced no observed browser download.', 'Surface PDF failure details, provide local font assets, and test the Download event and expected content.'],
  'invalid-pdf': ['PDF export', 'High', 'Saved download lacked a PDF file signature.', 'Validate the export payload and serve or save a verified PDF with the correct MIME type.'],
  'prashna-withhold': ['Prashna intake', 'Blocker', 'Location clarification and absence of a cast could not both be established.', 'Require explicit coordinates/location confirmation before casting and assert the guarded state.'],
  'remedies-unverified': ['Prashna scope', 'Medium', 'The primary analysis payload does not establish the separate browser remedies presentation.', 'Test rendered remedies for each relevant intake lane and disclose when they are unavailable.'],
  'comparison-demo': ['Preview labeling', 'High', 'The compare page returns fixed DEMO_SCORES, independent of form input.', 'Remove computed-score claims for the demo or connect the actual Ashta Koota service after validating complete profiles.'],
  'browser-error': ['Runtime exceptions', 'High', 'The browser raised an uncaught error. Exact messages are recorded per case.', 'Group by exception and trace back to the initial throw before rerunning the affected cases.'],
  'nonfinite-display': ['Numerical integrity', 'High', 'Rendered text contains NaN or Infinity.', 'Find the invalid engine or presentation input and withhold the affected field with an explicit reason.'],
  'transparency': ['Calculation payloads', 'High', 'One or more requested calculation fields are absent from the service payload.', 'Return structured source and values for longitudes, house cusps, ayanamsa and padas with an explicit unavailable state.'],
  'language-control': ['Bilingual coverage', 'Medium', 'No Hindi switch was available on the inspected feature surface.', 'Wire the feature to its supported locale picker and localize its result and validation views.'],
  'translation-unverified': ['Bilingual coverage', 'Medium', 'Visible result did not show Devanagari after the language switch.', 'Use localized output assertions per panel and verify quality with bilingual review.'],
  'slow-step': ['Performance', 'Medium', 'Navigation, setup, input and observation exceeded the five-second local harness threshold.', 'Profile warm and cold chart/worker durations separately from Vite compilation and locator polling.'],
  'unknown-timezone': ['Timezones', 'High', 'The Indian historical timezone resolver cannot resolve the supplied foreign location.', 'Use place-to-IANA-zone resolution and ask for confirmation when the historical offset is ambiguous.'],
  'chart-invariant': ['Numerical integrity', 'High', 'At least one structural check failed in the precision chart or varga output.', 'Reproduce the exact synthetic input and check the source values before publishing the result.'],
  'muhurat-invariant': ['Panchang', 'High', 'Calculated interval failed daylight bounds or was unavailable.', 'Check sunrise and sunset validity, then expose an unavailable state when there is no valid interval.'],
  'karana-first-half': ['Panchang', 'High', 'calculatePanchangForDate always passes true for the first half of the tithi.', 'Derive the active half from sidereal Moon–Sun elongation and verify against independent almanac fixtures.'],
  'prashna-coordinate-use': ['Prashna calculation', 'Blocker', 'safeCalculatePositions accepts lat/lon but never uses them, so the verdict casting path lacks a place-derived ascendant.', 'Compute Lagna from the question instant and coordinates using the verified kernel. Require a successful cast before issuing a verdict.'],
  'koota-invariant': ['Compatibility calculation', 'High', 'Factor caps, factor count, point bounds or the reported total failed checks.', 'Trace per-factor outputs and check the result against an independently scored worked example.'],
  'pdf-forced-english': ['PDF localization', 'High', 'EnhancedKundliMilan hard-codes English and leaves the Devanagari-font flag disabled.', 'Pass the selected locale and use a verified Devanagari font and text shaping path.'],
  'geocode-offline': ['Offline geocoding', 'High', 'Enhanced matchmaking can substitute the geographic centre of India when geocoding fails.', 'Use the user-confirmed city coordinates or withhold location-dependent Manglik analysis with an explicit reason.'],
  'service-exception': ['Service exceptions', 'High', 'A service threw while processing a recorded synthetic input.', 'Reproduce the exception with the exact saved request and surface an explicit feature error state.'],
};
const table = [
  '# Per-user summary · Current prototype / review build', '',
  '| User ID | Level | Key request and data completeness | App delivered | Status | Key gaps or flags |',
  '|---|---|---|---|---|---|',
];
const narrative = [
  '# Detailed session evidence · Current prototype / review build', '',
  'Each case has exact input JSON and raw service output. Timings measure the sequential local service run, including export generation where applicable. Calculation transparency refers to available payload fields. Browser display and numerical accuracy require separate checks.',
  '',
];
for (const { input, result, folder } of cases) {
  const describe = p => p ? ['DOB', 'time', 'place'].filter((label, i) => [p.dob, p.time, p.place][i]).join('+') || 'empty' : 'no birth';
  const delivered = result.steps.flatMap(step => step.delivered);
  const withheld = result.steps.flatMap(step => step.withheld);
  const concerns = [...new Set(result.steps.flatMap(step => step.findings.map(item => item.code)))];
  table.push(row([input.id, input.level,
    input.requests.map(request => request.feature).join(' + ') + ' · ' + describe(input.primary) +
      (input.partner ? ' / ' + describe(input.partner) : ''),
    [...delivered, ...withheld].join('; ') || 'No verified result', result.status, concerns.join(', ') || '—']));
  narrative.push('## ' + input.id + ' · ' + input.level + ' · ' + result.status, '',
    'Evidence folder ' + folder + '. ' + result.ms + ' ms overall.', '',
    `Language ${input.language}${input.mixed ? ' (code-mixed request)' : ''}.`, '');
  for (const [label, person] of [['Primary', input.primary], ['Partner', input.partner]]) {
    if (!person) continue;
    narrative.push(`- ${label} ${person.name}, DOB ${person.dob ?? 'absent'}, time ${person.time ?? 'absent'}, place ${person.place ?? 'absent'}, coordinates ${person.latitude ?? 'absent'}, ${person.longitude ?? 'absent'}. Condition ${person.condition}.`);
  }
  if (!input.primary) narrative.push('- Birth details absent.');
  for (const request of input.requests) {
    narrative.push('- Request on ' + request.route + ' — ' + (request.text ?? request.question) +
      (request.date ? ` Date ${request.date}${request.time ? ', time ' + request.time : ''}.` : '') +
      (request.city ? ' City ' + request.city + '.' : '') +
      (request.feature === 'prashna' ? ' Location ' + (request.location ?
        `${request.location.city} (${request.location.latitude}, ${request.location.longitude})` : 'unconfirmed') +
        '. Remedies ' + (request.remediesRequested ? 'requested.' : 'not requested.') : ''));
  }
  for (const step of result.steps) {
    narrative.push(`- ${step.feature} delivered ${step.delivered.join(', ') || 'no verified result'}. Withheld ${step.withheld.join(' ') || 'none recorded'}. Browser locale presentation unverified.`);
    if (step.fields) narrative.push('- Calculation payload fields ' + Object.entries(step.fields).map(([key, shown]) => key + ' ' + (shown ? 'present' : 'absent')).join(', ') + '.');
    if (step.kootaLabels !== undefined) narrative.push('- Verified koota label matches ' + step.kootaLabels + ' of 8.');
    if (step.pdf) narrative.push('- PDF export ' + step.pdf.bytes + ' bytes. PDF signature ' + step.pdf.pdfSignature + '.');
    for (const observation of step.findings) {
      narrative.push('- ' + observation.code + ' — ' + observation.detail.replace(/\s+/g, ' ').trim());
    }
    for (const error of step.errors) narrative.push('- Runtime exception — ' + error.replace(/\s+/g, ' ').trim());
  }
  narrative.push('');
}
const bugs = ['# Difficulties and bugs log · Current prototype / review build', '',
  'Some findings indicate an unverified result or collection failure. Code findings are called out separately. Every recorded occurrence is listed below.', ''];
const plan = ['# Rectification plan · Current prototype / review build', '',
  '| Category | Finding | Observations | Cause or diagnostic | Concrete fix | Priority | State |',
  '|---|---|---:|---|---|---|---|'];
for (const [code, observations] of orderedFindings) {
  const [category, priority, cause, fix] = corrections[code] ?? ['Other', 'Medium', 'See case evidence.', 'Reproduce and eliminate the failure.'];
  plan.push(row([category, code, observations.length, cause, fix, priority, 'Open']));
  bugs.push('## ' + category + ' · ' + code, '', observations.length + ' observations.', '');
  for (const item of observations) bugs.push(`- ${item.id} / ${item.feature} · ${item.severity} — ${item.detail.replace(/\s+/g, ' ').trim()}`);
  bugs.push('');
}
const inspected = [
  ['Access control', 'Existing answer assets tracked under public/answers and client references to the seed-bank JSON', 'The checkout contains tracked public answer files and imports the seed JSON into frontend modules. This suite blocked answer assets and substituted an empty synthetic registry.', 'Move private data to an authenticated server path, verify authorization and non-admin redaction, and review deployments before declaring the issue resolved.', 'Blocker'],
  ['Panchang fallback', 'PanchangCard rendered fixed Abhijit start/end strings when the data was absent', 'Hard-coded placeholders were indistinguishable from calculated values.', 'Reuse the existing daylight-based Abhijit calculation and show an unavailable state without valid sunrise and sunset.', 'High', 'Fixed'],
  ['Divisional preview', 'Extended divisional data are labeled demo and use synthetic preset parameters', 'The dashboard uses mock parameters and the page advertises the demo scope.', 'Keep the demonstration separate and use the live DivisionalChartsCard with traceable data for validation.', 'Low'],
  ['Numerical assurance', 'Synthetic inputs lack independent expected values for the exact tuples tested', 'The published reference corpus and browser session fixtures serve different purposes.', 'Keep the existing published accuracy gate and add independent reference fixtures for discrepancies and unverified historical cases.', 'High'],
  ['Report quality', 'PDF inspection verifies exported bytes and the PDF signature', 'Browser download, PDF text, layout and Devanagari glyphs were outside the verified boundary.', 'Verify browser download and inspect bilingual text and pages against the match report.', 'Medium'],
];
bugs.push('## Local browser attempts', '', ...browserLog, '', '## Source inspection and coverage limits', '');
plan.push(row(['Browser environment', 'Loopback Vite response timed out before page interaction', browserAttempts.length,
  'Chromium launched and the Vite port listened, but no tested route completed navigation.', 'Investigate local Vite or host networking and run the Playwright harness on a working loopback server.', 'Blocker', 'Open']));
for (const [category, finding, cause, fix, priority, state = 'Open'] of inspected) {
  bugs.push('- ' + category + ' — ' + finding + '. ' + cause);
  plan.push(row([category, finding, 'Source review', cause, fix, priority, state]));
}
const summary = [
  '# 453-case synthetic user suite · Current prototype / review build', '',
  `Batch ${stamp}. Candidate ${meta.candidate}. Base HEAD ${meta.head}.`, '',
  `All cases ran as independent service requests with external fetches blocked. ${browserAttempts.length} retained browser attempts timed out during local navigation, so browser coverage remains open. Reports are local under the Git-ignored outputs directory.`, '',
  '| Level | Total | Pass | Partial | Fail | Pass rate | Mean session time |', '|---|---:|---:|---:|---:|---:|---:|',
];
for (const level of levels) {
  const group = cases.filter(item => item.input.level === level);
  const stat = tally(group);
  summary.push(row([level, group.length, stat.Pass, stat.Partial, stat.Fail,
    (100 * stat.Pass / group.length).toFixed(1) + '%', mean(group.map(item => item.result.ms)) + ' ms']));
}
summary.push(row(['All', cases.length, totals.Pass, totals.Partial, totals.Fail,
  (100 * totals.Pass / cases.length).toFixed(1) + '%', mean(cases.map(item => item.result.ms)) + ' ms']), '',
  `- ${steps.length} recorded feature or setup outcomes across ${cases.length} independent case records.`,
  `- ${pdfs} PDFs with a valid signature captured from the production exporter. ${completePrint} date-based horoscope payloads. Browser download and print remain unverified.`,
  `- ${missingBirthWithholds} of ${missingBirthRequests} partial-birth cases had an explicit expected withholding observation. ${withholds} expected withholding events overall.`,
  `- ${guestCasts} guest Prashna verdict payloads without birth details. The coordinate-use defect applies to these results.`, '',
  '| Feature | Requested | Recorded | Verified delivery | Mean service time (ms) |', '|---|---:|---:|---:|---:|');
for (const feature of ['kundli', 'horoscope', 'milan', 'pdf', 'prashna', 'panchang', 'previewComparison']) {
  const subset = steps.filter(step => step.feature === feature);
  summary.push(row([feature, requested(feature), recorded(feature), count(subset, step => step.delivered.length),
    mean(subset.map(step => step.ms).filter(Number.isFinite)) ?? '—']));
}
summary.push('', '## Most common findings', '');
for (const [code, observations] of orderedFindings.slice(0, 8)) summary.push(`- ${code} · ${observations.length}`);
summary.push('', '## Interpretation', '',
  'Pass means the expected result or explicit withholding was observed with no recorded findings. Partial means the session produced at least one verified result or correct withholding, with at least one gap. Fail means a requested operation failed and no result or correct withholding was verified.',
  '',
  'The synthetic runs check service behavior and selected invariants. The published Swiss Ephemeris comparison ran separately. PDF visual quality and end-to-end bilingual presentation remain unverified.',
  '',
  'See the accuracy status file, detailed case report, difficulties log and rectification plan in this directory.');
for (const [filename, lines] of [
  ['SUMMARY.md', summary], ['PER-USER.md', table], ['DETAILED-REPORT.md', narrative],
  ['DIFFICULTIES-AND-BUGS.md', bugs], ['RECTIFICATION-PLAN.md', plan],
]) await writeFile(resolve(out, filename), lines.join('\n') + '\n');
console.log(basename(out), totals, { pdfs, withholds, guestCasts, meanMs: mean(cases.map(item => item.result.ms)) });

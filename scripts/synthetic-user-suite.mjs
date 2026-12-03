import { chromium } from 'playwright';
import { createServer } from 'vite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const build = 'Current prototype / review build';
const stamp = process.env.VEDIC_SUITE_STAMP ?? new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Kolkata', dateStyle: 'short', timeStyle: 'medium',
}).format(new Date()).replace(' ', '_').replaceAll(':', '') + '_IST';
const report = resolve('outputs', stamp + '_synthetic_suite');
const json = (path, value) => writeFile(path, JSON.stringify(value, null, 2) + '\n');
const levels = ['beginner', 'intermediate', 'advanced'];
const cities = [
  ['Delhi', 28.6139, 77.209], ['Mumbai', 19.076, 72.8777], ['Pune', 18.5204, 73.8567],
  ['Kolkata', 22.5726, 88.3639], ['Chennai', 13.0827, 80.2707], ['Jaipur', 26.9124, 75.7873],
  ['Varanasi', 25.3176, 82.9739], ['Hyderabad', 17.385, 78.4867],
];
const historical = [
  ['1901-08-14', '00:00', ['Mumbai', 19.076, 72.8777], 'pre-IST'],
  ['1943-03-16', '00:02', ['Kolkata', 22.5726, 88.3639], 'wartime'],
  ['1996-02-29', '00:00', ['Longyearbyen', 78.2232, 15.6267], 'polar leap-day midnight'],
  ['2000-02-29', '23:59', ['Ushuaia', -54.8019, -68.303], 'southern leap day'],
  ['1936-02-29', '00:00', ['Mumbai', 19.076, 72.8777], 'historical leap-day midnight'],
  ['2001-02-29', '00:00', cities[0], 'invalid leap day'],
];
const dateOf = n => `${1960 + (n * 17) % 46}-${String(n % 12 + 1).padStart(2, '0')}-${String(n % 28 + 1).padStart(2, '0')}`;
const timeOf = n => `${String(n * 7 % 24).padStart(2, '0')}:${String(n * 13 % 60).padStart(2, '0')}`;
const birth = (id, n, edge) => {
  const [dob, time, [place, latitude, longitude], condition] =
    edge ?? [dateOf(n), timeOf(n), cities[n % cities.length], 'ordinary'];
  return { name: 'Synthetic ' + id, dob, time, place, latitude, longitude, condition };
};
const routes = { kundli: '/divisional-charts', horoscope: '/horoscope', milan: '/matchmaking',
  pdf: '/enhanced-matchmaking', previewComparison: '/kundli-compare', prashna: '/question', panchang: '/panchang' };
const sequences = [
  ['kundli', 'kundli', 'horoscope', 'milan', 'panchang', 'prashna', 'pdf'],
  ['kundli+milan', 'kundli', 'prashna', 'prashna', 'panchang', 'milan', 'pdf'],
  ['kundli', 'kundli', 'prashna', 'prashna', 'milan', 'panchang', 'kundli+prashna', 'pdf', 'previewComparison'],
];
function createCase(level, l, i) {
  const id = `${level[0]}-${String(i + 1).padStart(3, '0')}`;
  const seed = l * 151 + i + 1;
  const features = sequences[l][i % sequences[l].length].split('+');
  const natal = features.some(f => !['prashna', 'panchang'].includes(f));
  const edge = l === 2 && features.includes('kundli') ? historical[Math.floor(i / 9) % historical.length] : undefined;
  const primary = natal ? birth(id, seed, edge) : null;
  const partner = features.some(f => ['milan', 'pdf', 'previewComparison'].includes(f))
    ? birth(id + '-partner', seed + 91) : null;
  if (l === 1 && primary && i % 4 === 1) primary.time = null;
  if (l === 2 && partner && i % 2 === 0) partner.time = null;
  if (l === 2 && primary && i % 7 === 0) {
    primary.place = null;
    primary.latitude = null;
    primary.longitude = null;
  }
  const language = i % (l === 0 ? 5 : 3) === 0 ? 'en' : l === 0 ? 'en' : 'hi';
  const mixed = l === 2 && language === 'hi' && i % 2 === 0;
  const questions = [
    ['Will I get the job I interviewed for?', 'क्या जिस नौकरी का साक्षात्कार दिया था वह मिलेगी?', 'क्या मेरा job interview सफल होगा?'],
    ['Will my pending promotion come through this year?', 'क्या इस साल मेरी पदोन्नति होगी?', 'क्या इस साल promotion मिलेगा?'],
    ['Is the coming year a good time to buy a home?', 'क्या अगले साल घर खरीदने का समय ठीक है?', 'क्या अगले साल home purchase ठीक रहेगा?'],
    ['Can I expect better work opportunities after moving?', 'स्थान बदलने के बाद क्या काम के बेहतर अवसर मिलेंगे?', 'क्या relocation के बाद काम बेहतर होगा?'],
  ];
  const [city, latitude, longitude] = cities[seed % cities.length];
  return { build, id, level, language, mixed, primary, partner,
    requests: features.map(feature => {
      const common = { feature, route: routes[feature] };
      if (feature === 'panchang') return { ...common, city, date: `2026-12-${String(seed % 28 + 1).padStart(2, '0')}`,
        text: language === 'en' ? 'Show the daily Panchang and auspicious times.' : 'दिन का पंचांग और शुभ मुहूर्त दिखाएँ।' };
      if (feature === 'prashna') return { ...common, birthDetailsUsed: false,
        question: questions[Math.floor(i / 3) % questions.length][mixed ? 2 : language === 'hi' ? 1 : 0],
        date: '2026-12-03', time: timeOf(seed), location: i % 3 === 0 ? null : { city, latitude, longitude },
        remediesRequested: l > 0 };
      return { ...common, text: ({
        kundli: ['Show my D1 and available divisional charts with longitudes, cusps, Lahiri ayanamsa and nakshatra padas.',
          'मेरी D1 और उपलब्ध वर्ग कुंडलियाँ, ग्रहों के देशांतर, भाव-संधियाँ, लाहिड़ी अयनांश और नक्षत्र पाद दिखाएँ।'],
        horoscope: ['Read my horoscope from my birth details.', 'मेरे जन्म विवरण से राशिफल बताएं।'],
        milan: ['Is this a good match? Show all eight Ashta Koota scores.', 'क्या यह जोड़ी अनुकूल है? आठों कूटों के अंक दिखाएं।'],
        pdf: ['Calculate all eight compatibility scores and download the match PDF.', 'आठों कूटों के अंक निकालें और मिलान की PDF दें।'],
        previewComparison: ['Compare our charts and show how the eight koota scores were computed.', 'कुंडलियाँ मिलाकर आठों कूटों की गणना समझाएँ।'],
      })[feature][language === 'hi' ? 1 : 0] };
    }),
  };
}
const rows = levels.flatMap((level, l) => Array.from({ length: 151 }, (_, i) => createCase(level, l, i)));
const folders = new Map();
for (const input of rows) {
  const folder = resolve('outputs', `${stamp}_${input.level}_${input.id}`);
  folders.set(input.id, folder);
  if (process.env.VEDIC_SUITE_STAMP) continue;
  await mkdir(resolve(folder, 'input'), { recursive: true });
  await mkdir(resolve(folder, 'output'), { recursive: true });
  await json(resolve(folder, 'input', 'request.json'), input);
}
await mkdir(report, { recursive: true });
if (process.argv.includes('--generate-only')) {
  console.log(stamp);
  process.exit(0);
}
const results = [];
const add = (step, code, severity, detail) => step.findings.push({ code, severity, detail });
const wait = (locator, timeout = 3500) => locator.first().waitFor({ state: 'visible', timeout }).then(() => true, () => false);
const fill = (page, selector, value) => page.locator(selector).fill(value ?? '', { timeout: 1800 });
const resultContent = page => page.locator('main').first().innerText({ timeout: 900 }).catch(() => '');
const resultLocator = (page, regex) => page.getByText(regex);
const hit = async (step, locator, expected) => {
  if (await wait(locator)) {
    step.delivered.push(expected);
    return true;
  }
  add(step, 'no-result', 'Fail', 'Expected result did not appear: ' + expected);
  return false;
};
async function setLanguage(page, input, expected, step) {
  if (input.language !== 'hi') return;
  const toggles = page.getByTestId('lang-toggle');
  if (!await wait(toggles, 500)) {
    if (expected) add(step, 'language-control', 'Partial', 'No Hindi control on the requested surface.');
    return;
  }
  await toggles.last().click({ timeout: 1800 });
  const option = page.getByRole('menuitem', { name: /हिन्दी|हिंदी|Hindi/i }).last();
  await option.click({ timeout: 1500 });
  step.languageSwitched = true;
}
const complete = person => Boolean(person?.dob && person.time && person.place);
async function chart(page, input, step) {
  const person = input.primary;
  const [year, month, day] = person.dob.split('-');
  await fill(page, '#dob', `${day}/${month}/${year}`);
  await fill(page, '#tob', person.time);
  await fill(page, '#pob', person.place);
  if (person.place) {
    const suggestion = page.getByRole('option', { name: new RegExp(person.place, 'i') });
    if (await wait(suggestion, 650)) await suggestion.first().click({ timeout: 1000 });
  }
  const submit = page.getByTestId('get-transit-cta');
  const shouldReject = !complete(person) || person.condition === 'invalid leap day';
  if (!await submit.isEnabled()) {
    if (shouldReject) step.withheld.push('Birth chart correctly blocked for incomplete or invalid input.');
    else add(step, 'chart-validation', 'Fail', 'Complete input left the birth form disabled.');
    return;
  }
  if (shouldReject) {
    add(step, 'unsafe-natal-validation', 'Fail', 'Birth form enabled submission with incomplete or invalid input.');
  }
  await submit.click({ timeout: 2000 });
  if (step.feature === 'horoscope') {
    await hit(step, page.getByRole('button', { name: /^print$|^प्रिंट$/i }), 'Horoscope report shell and print action');
    add(step, 'horoscope-date-only', 'Partial', 'Horoscope component consumes birth date alone; requested time and place do not feed its reading.');
  } else {
    await hit(step, page.getByText(/Navamsha|Navamsa|नवमांश/).filter({ hasText: /^D9|^Navamsha$|^नवमांश$/i }), 'Divisional chart controls/results');
    if (person.place && !await page.locator('#pob').count()) {
      const capturedPlace = await page.locator('main').innerText().catch(() => '');
      step.placeDisplayed = capturedPlace.split('\n').find(line => line.includes(person.place)) ?? null;
    }
    if (person.condition !== 'ordinary' && !shouldReject) {
      add(step, 'historical-unverified', 'Partial', 'Historical/polar output requires independent case-specific reference values and explicit timezone metadata.');
    }
  }
}
async function milan(page, input, step) {
  for (const [prefix, person] of [['male', input.primary], ['female', input.partner]]) {
    for (const [field, value] of Object.entries({ name: person.name, date: person.dob, time: person.time, place: person.place })) {
      await fill(page, `#${prefix}-${field}`, value);
    }
  }
  const button = page.getByRole('button', { name: /Calculate Compatibility|अनुकूलता की गणना करें/i });
  const missing = !complete(input.primary) || !complete(input.partner);
  if (await button.isEnabled()) await button.click({ timeout: 1600 });
  const matched = await wait(page.locator('#mm-result-heading'), missing ? 750 : 4200);
  if (missing) {
    if (matched) add(step, 'incomplete-milan', 'Fail', 'A compatibility result appeared with incomplete birth data.');
    else step.withheld.push('Scored match withheld for incomplete profiles.');
  } else if (matched) {
    step.delivered.push('Compatibility result');
    const scoped = await page.locator('[aria-labelledby=mm-result-heading]').innerText();
    const labels = [/Varna|वर्ण/i, /Vashya|Vasya|वश्य/i, /Tara|तारा/i, /Yoni|योनि/i,
      /Graha Maitri|ग्रह मैत्री/i, /Gana|गण/i, /Bhakoot|भकूट/i, /Nadi|नाड़ी/i];
    step.kootaLabels = labels.filter(regex => regex.test(scoped)).length;
    if (step.kootaLabels !== 8) add(step, 'koota-disclosure', 'Partial', 'Could not verify all eight Ashta Koota labels in the compatibility result.');
    step.compatibility = scoped;
  } else add(step, 'milan-no-result', 'Fail', 'Two complete synthetic profiles yielded no compatibility result.');
}
async function pdf(page, input, step, folder) {
  const form = page.locator('form').first();
  const names = form.locator('input[type=text]');
  const numbers = form.locator('input[type=number]');
  const months = form.locator('select');
  for (const [index, person] of [input.primary, input.partner].entries()) {
    const [year, month, day] = person.dob.split('-').map(Number);
    const base = index * 4;
    await names.nth(index * 2).fill(person.name, { timeout: 1600 });
    await numbers.nth(base).fill(String(day));
    await months.nth(index).selectOption(String(month));
    await numbers.nth(base + 1).fill(String(year));
    const [hour, minute] = person.time?.split(':').map(Number) ?? [];
    await numbers.nth(base + 2).fill(person.time ? String(hour % 12 || 12) : '');
    await numbers.nth(base + 3).fill(person.time ? String(minute) : '');
    if (person.time) await form.getByRole('button', { name: hour >= 12 ? 'PM' : 'AM', exact: true }).nth(index).click();
    const cityInput = names.nth(index * 2 + 1);
    await cityInput.fill(person.place ?? '', { timeout: 1600 });
    if (person.place) {
      const suggestions = form.getByRole('button', { name: new RegExp(person.place, 'i') });
      if (await wait(suggestions, 1300)) await suggestions.first().click();
    }
  }
  const submit = form.locator('button[type=submit]');
  const missing = !complete(input.primary) || !complete(input.partner);
  if (await submit.isEnabled()) await submit.click({ timeout: 2200 });
  const download = page.getByRole('button', { name: /Download Match Report PDF|मिलान रिपोर्ट PDF डाउनलोड करें/ });
  const found = await wait(download, missing ? 700 : 4800);
  if (missing) {
    if (found) add(step, 'incomplete-milan', 'Fail', 'Enhanced match enabled PDF with incomplete birth data.');
    else step.withheld.push('Match and PDF withheld for incomplete profiles.');
    return;
  }
  if (!found) {
    add(step, 'pdf-prerequisite', 'Fail', 'Complete profiles did not reach the report download control.');
    return;
  }
  step.delivered.push('Enhanced compatibility report');
  const event = page.waitForEvent('download', { timeout: 6000 }).catch(() => null);
  await download.click();
  const file = await event;
  if (!file) {
    add(step, 'pdf-no-download', 'Partial', 'Export control did not produce a download.');
    return;
  }
  const path = resolve(folder, 'output', 'match-report.pdf');
  await file.saveAs(path);
  const bytes = await readFile(path);
  step.pdf = { file: 'match-report.pdf', bytes: bytes.length, pdfSignature: bytes.subarray(0, 5).toString() === '%PDF-' };
  if (!step.pdf.pdfSignature) add(step, 'invalid-pdf', 'Partial', 'Downloaded artifact did not have a PDF signature.');
  else step.delivered.push('Match report PDF');
}
async function prashna(page, request, step) {
  await page.locator('#m-anon').click({ timeout: 1800 });
  await fill(page, 'textarea', request.question);
  await fill(page, 'input[type=date]', request.date);
  await fill(page, 'input[type=time]', request.time);
  if (request.location) {
    await fill(page, 'input[placeholder=City]', request.location.city);
    const fields = page.locator('input').filter({ visible: true });
    const city = page.locator('input[placeholder=City]');
    const box = city.locator('xpath=../..');
    const inputs = box.locator('input');
    if (await inputs.count() === 3) {
      await inputs.nth(1).fill(String(request.location.latitude));
      await inputs.nth(2).fill(String(request.location.longitude));
    } else if (await fields.count() < 5) throw new Error('Question coordinate fields missing.');
  }
  await page.getByRole('button', { name: /Get Phaladesh|फलादेश पाएं|फलादेश पाएँ/ }).click({ timeout: 2000 });
  const proceed = page.getByRole('button', { name: /proceed with Horary|केवल प्रश्न समय/ });
  if (await wait(proceed, 500)) await proceed.first().click();
  const answer = page.getByRole('tab', { name: /^(Summary|सारांश)$/ });
  if (!request.location) {
    const asked = await wait(page.getByTestId('intake-asks'));
    if (asked && !await answer.count()) step.withheld.push('Prashna withheld until the question location is confirmed.');
    else add(step, 'prashna-withhold', 'Fail', 'Unable to confirm location clarification and absence of a cast.');
  } else if (await hit(step, answer, 'Prashna verdict')) {
    if (request.remediesRequested) {
      const remedies = page.getByRole('tab', { name: /Remed|उपाय/i });
      if (await wait(remedies, 900)) {
        await remedies.first().click();
        step.delivered.push('Remedies tab');
      } else add(step, 'remedies-unverified', 'Partial', 'Requested remedies could not be verified.');
    }
  }
  step.intake = await page.getByTestId('intake-panel').innerText({ timeout: 650 }).catch(() => null);
}
async function panchang(page, request, step) {
  await fill(page, '#panchang-date', request.date);
  await page.locator('#panchang-city').selectOption(request.city, { timeout: 1600 });
  const tabs = page.getByRole('tab', { name: /^Muhurat$|^मुहूर्त$/ });
  if (await hit(step, tabs, 'Panchang with Muhurat tab')) {
    step.panchang = await resultContent(page);
    await tabs.click({ timeout: 1800 });
    await hit(step, page.getByRole('heading', { name: /Abhijit Muhurat|अभिजित मुहूर्त/i }), 'Abhijit Muhurat');
  }
}
const privateAsset = /(?:^|\/)(?:answers|jataks|outputs|\.git|\.env(?:\.[^/]+)?)(?:\/|$)|(?:^|\/)public\/\.well-known|\/api\/v1\/answer/i;
let server, browser, setupError;
console.log('Inputs ready', rows.length, stamp);
try {
  server = await createServer({
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { host: '127.0.0.1', port: 5193, strictPort: true, hmr: false, preTransformRequests: false, fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/outputs/**'] } },
    plugins: [{
      name: 'synthetic-suite-private-data',
      enforce: 'pre',
      configureServer(vite) {
        vite.middlewares.use((req, res, next) => {
          const path = decodeURIComponent((req.url ?? '').split('?')[0]);
          if (path.endsWith('/JATAKS_DATABASE.json') && req.url.includes('?import')) return next();
          if (privateAsset.test(path)) {
            res.statusCode = 404;
            return res.end('Not available in the synthetic review build');
          }
          next();
        });
      },
      load(id) {
        if (id.split('?')[0].endsWith('/JATAKS_DATABASE.json')) return '{"jataks":[]}';
      },
    }],
  });
  await server.listen();
  console.log('Vite listening');
  browser = await chromium.launch({ executablePath: process.env.VEDIC_CHROME ||
    'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, timeout: 15000 });
  console.log('Browser launched');
} catch (error) {
  setupError = String(error);
}
const origin = 'http://127.0.0.1:5193';
async function execute(input) {
  const folder = folders.get(input.id);
  const start = performance.now();
  const steps = [];
  let context;
  try {
    if (setupError) throw new Error(setupError);
    context = await browser.newContext({ timezoneId: 'Asia/Kolkata', locale: input.language === 'hi' ? 'hi-IN' : 'en-IN',
      viewport: input.level === 'beginner' ? { width: 390, height: 844 } : { width: 1360, height: 900 },
      serviceWorkers: 'block', acceptDownloads: true });
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      return url.origin === origin ? route.continue() : route.abort();
    });
    await context.routeWebSocket('**/*', socket => socket.close());
    await context.addInitScript(() => {
      localStorage.setItem('vr-consent', JSON.stringify({ given: false, timestamp: new Date().toISOString(), version: 1 }));
    });
    const page = await context.newPage();
    page.setDefaultTimeout(2200);
    for (const request of input.requests) {
      const step = { feature: request.feature, route: request.route, findings: [], delivered: [], withheld: [],
        errors: [], languageRequested: input.language };
      steps.push(step);
      const started = performance.now();
      const onError = error => step.errors.push(error.message);
      page.on('pageerror', onError);
      try {
        await page.goto(origin + request.route, { waitUntil: 'domcontentloaded', timeout: 22000 });
        await page.locator('h1').first().waitFor({ timeout: 12000 });
        const dialog = page.getByRole('button', { name: /^(Reject All|Decline|Reject|अस्वीकार करें)$/i });
        if (await dialog.first().isVisible()) await dialog.first().click();
        await setLanguage(page, input, request.feature !== 'previewComparison', step);
        switch (request.feature) {
          case 'kundli':
          case 'horoscope': await chart(page, input, step); break;
          case 'milan': await milan(page, input, step); break;
          case 'pdf': await pdf(page, input, step, folder); break;
          case 'panchang': await panchang(page, request, step); break;
          case 'prashna': await prashna(page, request, step); break;
          case 'previewComparison':
            add(step, 'comparison-demo', 'Partial', 'Accessible compare route uses fixed demo scores. Sample records and the demo score action were withheld from the suite.');
            step.withheld.push('No synthetic calculation available on this comparison route.');
        }
      } catch (error) {
        add(step, 'interaction-failed', 'Fail', String(error));
      } finally {
        step.response = await resultContent(page);
        if (!step.response && request.feature !== 'previewComparison') {
          step.response = await page.locator('h1').allTextContents().then(values => values.join('\n')).catch(() => '');
        }
        if (step.errors.length) add(step, 'browser-error', 'Fail', 'Uncaught browser exceptions recorded in the case evidence.');
        if (/\bNaN\b|\bInfinity\b/.test(step.response)) add(step, 'nonfinite-display', 'Fail', 'Rendered response contains a non-finite numeric marker.');
        if (['kundli', 'prashna'].includes(step.feature) && step.delivered.length) {
          const chartData = step.response.split('\n').filter(line =>
            /Longitude|Ayan[āa]m[sś][aā]|Cusp|\bPada\b|देशांतर|अयनांश|संधि|पाद|\d+°/i.test(line));
          step.calculationEvidence = chartData;
          step.fields = Object.fromEntries(Object.entries({
            longitude: /Longitude|देशांतर/i, cusp: /Cusp|भाव.संधि/i,
            ayanamsa: /Ayan[āa]m[sś][aā]|अयनांश/i, pada: /\bPada\b|पाद/i,
          }).map(([field, regex]) => [field, chartData.some(line => regex.test(line))]));
          const absent = Object.keys(step.fields).filter(field => !step.fields[field]);
          if (absent.length) add(step, 'transparency', 'Partial', 'Result text lacked identifiable fields for ' + absent.join(', '));
        }
        if (step.languageSwitched && step.delivered.length && !/[\u0900-\u097F]/.test(step.response)) {
          add(step, 'translation-unverified', 'Partial', 'Hindi mode selected without visible Devanagari in captured result.');
        }
        step.ms = Math.round(performance.now() - started);
        if (step.ms > 5000) add(step, 'slow-step', 'Partial', 'Local browser interaction exceeded the 5-second review threshold.');
        page.off('pageerror', onError);
      }
    }
  } catch (error) {
    steps.push({ feature: 'session', findings: [{ code: 'session-setup', severity: 'Fail', detail: String(error) }],
      delivered: [], withheld: [], errors: [String(error)] });
  } finally {
    if (context) await context.close().catch(() => {});
  }
  const findings = steps.flatMap(step => step.findings);
  const success = steps.some(step => step.delivered.length || step.withheld.length && !step.findings.some(item => item.severity === 'Fail'));
  const status = findings.some(item => item.severity === 'Fail') && !success ? 'Fail' : findings.length ? 'Partial' : 'Pass';
  const record = { build, id: input.id, level: input.level, status, ms: Math.round(performance.now() - start), steps };
  await json(resolve(folder, 'output', 'response.json'), record);
  return record;
}
let next = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (next < rows.length) {
    const index = next++;
    results[index] = await execute(rows[index]);
    if (results.filter(Boolean).length % 25 === 0) console.log('Completed', results.filter(Boolean).length);
  }
}));
await browser?.close();
await server?.close();
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const head = git('rev-parse', 'HEAD');
const candidate = git('rev-parse', '--revs-only', '--verify', 'MERGE_HEAD') || head;
await json(resolve(report, 'run.json'), { build, stamp, head: git('rev-parse', 'HEAD'),
  candidate, blockedRemoteRequests: true, mode: 'browser', concurrency: 4, cases: results.length });
console.log(report);


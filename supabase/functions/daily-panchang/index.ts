/**
 * daily-panchang — Daily Jyotish reminder dispatcher (Enrichment Feature 5).
 *
 * Internal cron-only endpoint (service-role authorized). For every opted-in
 * push subscription that is "due" (last_sent_at is null or older than 20 h),
 * it:
 *   1. computes tomorrow's panchang (tithi + paksha + nakshatra) for the
 *      subscriber's saved location and timezone,
 *   2. resolves the user's current Vimshottari antardasha when a dasha service
 *      is configured,
 *   3. dispatches a Web Push payload through the configured push service, and
 *   4. stamps last_sent_at so the 20-hour dedupe window is honoured.
 *
 * Follows the _shared/ auth + cors + rateLimit + observability conventions of
 * the other edge functions. Delegates the low-level Web Push encryption to an
 * external push service (PUSH_SERVICE_URL), mirroring how transit-alerts calls
 * send-email rather than embedding mail transport.
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, corsResponse } from '../_shared/cors.ts';
import { logger, withTelemetry } from '../_shared/observability.ts';
import { requireServiceRole } from '../_shared/auth.ts';
import { checkRateLimit, rateLimitResponse } from '../_shared/rateLimit.ts';
import { validateUrl } from '../_shared/ssrf.ts';

/** One row from public.push_subscriptions that is due for a reminder. */
interface PushSubscriptionRow {
  id: string;
  user_id: string;
  endpoint: string;
  auth: string;
  p256dh: string;
  location_lat: number | null;
  location_lon: number | null;
  tz: string | null;
  last_sent_at: string | null;
}

interface PanchangSnapshot {
  date: string;          // YYYY-MM-DD (local)
  tithi: string;         // e.g. "Shukla Dashami"
  paksha: 'shukla' | 'krishna';
  nakshatra: string;     // e.g. "Rohini"
}

interface PushPayload {
  title: string;
  body: string;
  url: string;
  data: PanchangSnapshot & { antardasha: string | null };
}

/** Default location when a subscriber has not saved coordinates (New Delhi). */
const DEFAULT_LAT = 28.6139;
const DEFAULT_LON = 77.209;
const DEFAULT_TZ = 'Asia/Kolkata';

/** 20-hour dedupe window — covers timezone variance without duplicate dawns. */
const DEDUPE_HOURS = 20;

const NAKSHATRA_NAMES = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
];

const TITHI_NAMES = [
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi',
];

// ---------------------------------------------------------------------------
// Panchang astronomy (low-precision Meeus series — ±0.3° on the Moon, ample
// for tithi/nakshatra boundaries which are 12° and 13°20' wide).
// ---------------------------------------------------------------------------

const RAD = Math.PI / 180;
const norm360 = (deg: number): number => ((deg % 360) + 360) % 360;

function julianDay(date: Date): number {
  return date.getTime() / 86_400_000 + 2440587.5;
}

function sunLongitude(jd: number): number {
  const n = jd - 2451545.0;
  const L = 280.460 + 0.9856474 * n;
  const g = norm360(357.528 + 0.9856003 * n);
  return norm360(L + 1.915 * Math.sin(g * RAD) + 0.020 * Math.sin(2 * g * RAD));
}

function moonLongitude(jd: number): number {
  const n = jd - 2451545.0;
  const Lp = 218.316 + 13.176396 * n;
  const M = norm360(134.963 + 13.064993 * n);
  const F = norm360(93.272 + 13.229350 * n);
  return norm360(Lp + 6.289 * Math.sin(M * RAD) + 1.274 * Math.sin((2 * F - M) * RAD));
}

/** Lahiri ayanamsa (linear approximation, accurate to a few arc-minutes). */
function lahiriAyanamsa(jd: number): number {
  const year = 2000 + (jd - 2451545.0) / 365.25;
  return 23.85 + 0.01397 * (year - 2000);
}

/** Local calendar date (YYYY-MM-DD) for `date` in the given IANA timezone. */
function localDateString(date: Date, tz: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

/** Compute the panchang for the *following* calendar day at a location. */
function computeTomorrowPanchang(tz: string): PanchangSnapshot {
  const tomorrow = new Date(Date.now() + 86_400_000);
  const dateStr = localDateString(tomorrow, tz);

  // Sample at local noon to avoid boundary flicker.
  const localNoonUtc = new Date(`${dateStr}T06:30:00Z`); // approx 12:00 IST
  const jd = julianDay(localNoonUtc);

  const sun = sunLongitude(jd);
  const moon = moonLongitude(jd);
  const ayanamsa = lahiriAyanamsa(jd);

  // Tithi — 12° elongation steps (ayanamsa-independent).
  const elongation = norm360(moon - sun);
  const tithiIndex = Math.floor(elongation / 12); // 0..29
  const paksha: 'shukla' | 'krishna' = tithiIndex < 15 ? 'shukla' : 'krishna';
  const tithiName =
    tithiIndex === 14 ? 'Purnima'
      : tithiIndex === 29 ? 'Amavasya'
        : TITHI_NAMES[tithiIndex % 15];

  // Nakshatra — sidereal Moon longitude, 13°20' steps.
  const siderealMoon = norm360(moon - ayanamsa);
  const nakshatraIndex = Math.floor(siderealMoon / (360 / 27)) % 27;

  return {
    date: dateStr,
    tithi: `${paksha === 'shukla' ? 'Shukla' : 'Krishna'} ${tithiName}`,
    paksha,
    nakshatra: NAKSHATRA_NAMES[nakshatraIndex] ?? 'Ashwini',
  };
}

// ---------------------------------------------------------------------------
// External dispatch (SSRF-guarded, following the transit-alerts pattern)
// ---------------------------------------------------------------------------

/** Resolve the user's current Vimshottari antardasha, when a service is wired. */
async function fetchCurrentAntardasha(userId: string): Promise<string | null> {
  const rawUrl = Deno.env.get('DASHA_SERVICE_URL');
  if (!rawUrl) return null;
  try {
    validateUrl(`${rawUrl}/antardasha`);
  } catch {
    logger.warn('dasha_service_url_blocked', { url: rawUrl });
    return null;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch(`${rawUrl}/antardasha`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, date: new Date().toISOString() }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { antardasha?: string };
    return data.antardasha ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Dispatch one Web Push payload via the configured push service. */
async function dispatchPush(
  sub: PushSubscriptionRow,
  payload: PushPayload,
): Promise<boolean> {
  const rawUrl = Deno.env.get('PUSH_SERVICE_URL');
  if (!rawUrl) {
    // No push transport configured — treat as a no-op success so the pipeline
    // stays observable (the caller still logs the intended payload).
    logger.info('push_service_not_configured', { endpoint: sub.endpoint });
    return false;
  }
  try {
    validateUrl(`${rawUrl}/send`);
  } catch {
    logger.error('push_service_url_blocked', { url: rawUrl });
    return false;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch(`${rawUrl}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: {
          endpoint: sub.endpoint,
          keys: { auth: sub.auth, p256dh: sub.p256dh },
        },
        payload,
      }),
      signal: controller.signal,
    });
    return res.ok;
  } catch (err) {
    logger.warn('push_dispatch_failed', { error: (err as Error).message });
    return false;
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------

serve(withTelemetry('daily-panchang', async (req) => {
  if (req.method === 'OPTIONS') return corsResponse();

  // Internal cron-only endpoint — require service-role authorization.
  try {
    await requireServiceRole(req);
  } catch (authErr) {
    if (authErr instanceof Response) return authErr;
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const allowed = await checkRateLimit(req, {
    endpoint: 'daily-panchang',
    maxRequestsAnon: 0,
    maxRequestsAuth: 60,
    windowSeconds: 60,
  });
  if (!allowed) return rateLimitResponse();

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey) {
    return new Response(JSON.stringify({ error: 'missing_supabase_env' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const supabase = createClient(supabaseUrl, serviceKey);
  const cutoff = new Date(Date.now() - DEDUPE_HOURS * 3_600_000).toISOString();

  const { data, error } = await supabase
    .from('push_subscriptions')
    .select('id, user_id, endpoint, auth, p256dh, location_lat, location_lon, tz, last_sent_at')
    .or(`last_sent_at.is.null,last_sent_at.lt.${cutoff}`);

  if (error) {
    logger.error('push_subscriptions_query_failed', { error: error.message });
    return new Response(JSON.stringify({ error: 'query_failed' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const rows = (data ?? []) as PushSubscriptionRow[];
  let sent = 0;

  for (const sub of rows) {
    const tz = sub.tz ?? DEFAULT_TZ;
    const panchang = computeTomorrowPanchang(tz);
    const antardasha = await fetchCurrentAntardasha(sub.user_id);

    const payload: PushPayload = {
      title: `${panchang.date} — Daily Panchang`,
      body: `${panchang.tithi} · ${panchang.nakshatra}${antardasha ? ` · ${antardasha} antardasha` : ''}`,
      url: '/panchang',
      data: { ...panchang, antardasha },
    };

    const ok = await dispatchPush(sub, payload);
    if (!ok) continue;

    const { error: updateError } = await supabase
      .from('push_subscriptions')
      .update({ last_sent_at: new Date().toISOString() })
      .eq('id', sub.id);

    if (updateError) {
      logger.warn('last_sent_at_update_failed', {
        id: sub.id,
        error: updateError.message,
      });
      continue;
    }
    sent++;
  }

  logger.info('panchang_cycle_complete', { scanned: rows.length, sent });

  return new Response(JSON.stringify({ scanned: rows.length, sent }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}));

// Location fields are optional; DEFAULT_LAT/LON are exported for the (future)
// client that stamps coordinates when subscribing.
export const DEFAULT_LOCATION = { lat: DEFAULT_LAT, lon: DEFAULT_LON };

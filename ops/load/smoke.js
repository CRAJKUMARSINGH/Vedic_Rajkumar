import http from 'k6/http';
import { check } from 'k6';

export const options = {
  maxRedirects: 0,
  scenarios: {
    smoke: {
      executor: 'constant-arrival-rate',
      rate: 1,
      timeUnit: '1s',
      duration: '30s',
      preAllocatedVUs: 2,
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<800', 'p(99)<1500'],
    dropped_iterations: ['count==0'],
    checks: ['rate>0.99'],
    http_req_failed: ['rate<0.01'],
  },
};

const BASE = (__ENV.BASE_URL || '').replace(/\/$/, '');
if (!BASE) throw new Error('BASE_URL is not set');
const KEY = __ENV.API_KEY;
if (!KEY) throw new Error('API_KEY is not set');

export default function () {
  const res = http.post(`${BASE}/v1/charts`, JSON.stringify({
    date: '1990-01-01', time: '12:00', latitude: 28.6, longitude: 77.2, timezone: 'Asia/Kolkata',
  }), { headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY}` } });

  check(res, {
    'status 2xx': (r) => r.status >= 200 && r.status < 300,
    'has lagna': (r) => {
      try {
        const lagna = r.json('lagna');
        return typeof lagna?.sign === 'string' && Number.isFinite(lagna.degree);
      } catch {
        return false;
      }
    },
  });
}

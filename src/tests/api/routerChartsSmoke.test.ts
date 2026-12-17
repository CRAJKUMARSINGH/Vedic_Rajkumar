import { describe, expect, it, vi } from 'vitest';
import { api } from '@/api/v1/router';
import { ChartResponse } from '@/api/v1/schemas/chart';

vi.mock('@/api/v1/middleware/auth', () => ({
  authenticate: (req: Request) => req.headers.get('Authorization') === 'Bearer synthetic'
    ? { keyId: 'synthetic', userId: 'synthetic', tier: 'developer', scopes: ['charts:write'] }
    : null,
  requireScope: (ctx: { scopes: string[] }, scope: string) => ctx.scopes.includes(scope),
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

const chartInput = {
  date: '1990-01-01', time: '12:00', latitude: 28.6, longitude: 77.2, timezone: 'Asia/Kolkata',
};
const post = (body: string, token = 'synthetic') => api.request('/v1/charts', {
  method: 'POST', body,
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
});

describe('chart API smoke', () => {
  it('has an unauthenticated health check and guards chart creation', async () => {
    const health = await api.request('/health');
    expect(health.status).toBe(200);
    expect(await health.json()).toEqual({ status: 'healthy' });
    expect((await post(JSON.stringify(chartInput), 'invalid')).status).toBe(401);
  });

  it('returns a calculated lagna, nine grahas, and twelve houses', async () => {
    const response = await post(JSON.stringify(chartInput));
    expect(response.status).toBe(201);
    const chart = ChartResponse.parse(await response.json());
    expect(chart.lagna.degree).toBeGreaterThanOrEqual(0);
    expect(chart.lagna.degree).toBeLessThan(30);
    expect(chart.planets).toHaveLength(9);
    expect(chart.houses).toHaveLength(12);
  });

  it.each([
    '{',
    JSON.stringify({ ...chartInput, date: '2001-02-29' }),
    JSON.stringify({ ...chartInput, timezone: 'Not/AZone' }),
    JSON.stringify({ ...chartInput, date: '2025-03-09', time: '02:30', timezone: 'America/New_York' }),
    JSON.stringify({ ...chartInput, date: '2025-11-02', time: '01:30', timezone: 'America/New_York' }),
  ])('rejects malformed or ambiguous input %#', async (body) => {
    expect((await post(body)).status).toBe(422);
  });
});

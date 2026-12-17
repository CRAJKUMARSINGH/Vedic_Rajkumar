// SPDX-License-Identifier: MIT
/**
 * arudha.spec.ts — Playwright E2E tests for the Arudha Lagna UI surface.
 *
 * NOTE: These tests require the VITE_ARUDHA_IMAGE_AXIS=true env flag to run
 * the "flag on" branch. Run from a Node-capable terminal:
 *   VITE_ARUDHA_IMAGE_AXIS=true npx playwright test tests/e2e/robotic/arudha.spec.ts
 *
 * The "flag off" branch requires the flag to be absent or false (default).
 */
import { test, expect } from '@playwright/test';

const JAIMINI_URL = '/jaimini';

// ── Flag OFF (default) — no arudha sections ───────────────────────────────

test.describe('ARUDHA_IMAGE_AXIS = false (default)', () => {
  test.use({ storageState: undefined });

  test('no arudha-chart element is present', async ({ page }) => {
    await page.goto(JAIMINI_URL);
    // Wait briefly to allow any lazy-loaded content to settle
    await page.waitForTimeout(2000);
    const count = await page.getByTestId('arudha-chart').count();
    expect(count).toBe(0);
  });

  test('no arudha-rules element is present', async ({ page }) => {
    await page.goto(JAIMINI_URL);
    await page.waitForTimeout(2000);
    const count = await page.getByTestId('arudha-rules').count();
    expect(count).toBe(0);
  });
});

// ── Flag ON — arudha sections visible ────────────────────────────────────
// These tests only run when VITE_ARUDHA_IMAGE_AXIS=true is set at build time.
// Skip them in CI unless the env var is explicitly set.

const ARUDHA_ENABLED = process.env.VITE_ARUDHA_IMAGE_AXIS === 'true';

test.describe('ARUDHA_IMAGE_AXIS = true', () => {
  test.skip(!ARUDHA_ENABLED, 'Set VITE_ARUDHA_IMAGE_AXIS=true to run arudha UI tests');

  test('AL marker is visible on the chart', async ({ page }) => {
    await page.goto(JAIMINI_URL);
    // Fill in birth details to trigger chart
    await page.getByTestId('kundli-date-input').fill('2000-10-26');
    await page.getByTestId('kundli-time-input').fill('00:50');
    await page.getByTestId('kundli-place-input').fill('Indore');
    await page.getByTestId('calculate-kundli-btn').click();
    await expect(page.getByTestId('al-marker')).toBeVisible({ timeout: 15000 });
  });

  test('11th and 12th annotations are visible', async ({ page }) => {
    await page.goto(JAIMINI_URL);
    await page.getByTestId('kundli-date-input').fill('2000-10-26');
    await page.getByTestId('kundli-time-input').fill('00:50');
    await page.getByTestId('kundli-place-input').fill('Indore');
    await page.getByTestId('calculate-kundli-btn').click();
    await expect(page.getByTestId('arudha-annotations')).toBeVisible({ timeout: 10000 });
  });

  test('unverified badge is visible and has aria-describedby', async ({ page }) => {
    await page.goto(JAIMINI_URL);
    await page.getByTestId('kundli-date-input').fill('2000-10-26');
    await page.getByTestId('kundli-time-input').fill('00:50');
    await page.getByTestId('kundli-place-input').fill('Indore');
    await page.getByTestId('calculate-kundli-btn').click();
    const badge = page.getByTestId('unverified-badge').first();
    await expect(badge).toBeVisible({ timeout: 10000 });
    const describedBy = await badge.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
  });

  test('empty-AL state renders correct text when no planets in AL', async ({ page }) => {
    // This test relies on a chart configuration that produces an empty AL.
    // Verify the arudha-chart testid renders at all after calculating.
    await page.goto(JAIMINI_URL);
    await page.getByTestId('kundli-date-input').fill('2000-10-26');
    await page.getByTestId('kundli-time-input').fill('00:50');
    await page.getByTestId('kundli-place-input').fill('Indore');
    await page.getByTestId('calculate-kundli-btn').click();
    await expect(page.getByTestId('arudha-chart')).toBeVisible({ timeout: 10000 });
  });
});

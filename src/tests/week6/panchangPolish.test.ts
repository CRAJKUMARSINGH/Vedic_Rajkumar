/**
 * Week 6: Panchang Polish Tests
 *
 * Verifies the Week 6 improvements to PanchangPage:
 *  - noindex meta tag present (stub data)
 *  - aria-live + role="region" on result container
 *  - Accessible labels on date and city inputs
 *  - SEO noIndex prop passed
 */

import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import PanchangCard from '@/components/PanchangCard';
import { calculatePanchangForDate } from '@/services/panchangService';
import { calculateAbhijitMuhurat } from '@/services/muhuratService';
import * as fs from 'fs';
import * as path from 'path';

describe('PanchangCard Abhijit timing', () => {
  function openMuhurat(latitude: number, longitude: number, timezone: string, date: string) {
    render(createElement(PanchangCard, { date, latitude, longitude, timezone, lang: 'en' }));
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Muhurat' }), { button: 0, ctrlKey: false });
  }

  it('renders the calculated daylight interval for the selected city and date', () => {
    const date = '2026-12-03';
    const timezone = 'Asia/Kolkata';
    const panchang = calculatePanchangForDate(date, 19.08, 72.88, timezone);
    const interval = calculateAbhijitMuhurat(panchang.date, panchang.sunrise, panchang.sunset);
    const format = (value: Date) =>
      value.toLocaleTimeString('en-IN', { timeZone: timezone, hour: '2-digit', minute: '2-digit' });
    openMuhurat(19.08, 72.88, timezone, date);
    expect(screen.getByLabelText(`Abhijit Muhurat: ${format(interval.startTime)} – ${format(interval.endTime)}`))
      .toBeVisible();
  });

  it('withholds the time when there is no valid daylight interval', () => {
    openMuhurat(78.2232, 15.6267, 'Europe/Oslo', '2026-12-03');
    expect(screen.getByText('Time unavailable')).toBeVisible();
    expect(screen.queryByLabelText(/Abhijit Muhurat:/)).not.toBeInTheDocument();
  });
});

const SOURCE_PATH = path.resolve(
  __dirname,
  '../../pages/PanchangPage.tsx',
);

function getSource(): string {
  return fs.readFileSync(SOURCE_PATH, 'utf-8');
}

// ─── SEO noIndex ──────────────────────────────────────────────────────────────

describe('PanchangPage — noindex for stub data', () => {
  it('passes noIndex={true} to SEO component', () => {
    const source = getSource();
    expect(source).toContain('noIndex={true}');
  });

  it('SEO component is present on the page', () => {
    const source = getSource();
    expect(source).toContain('<SEO');
    expect(source).toContain('canonical="/panchang"');
  });
});

// ─── Aria roles ───────────────────────────────────────────────────────────────

describe('PanchangPage — accessibility attributes', () => {
  it('result container has aria-live="polite"', () => {
    const source = getSource();
    expect(source).toContain('aria-live="polite"');
  });

  it('result container has role="region"', () => {
    const source = getSource();
    expect(source).toContain('role="region"');
  });

  it('result container has aria-label', () => {
    const source = getSource();
    // Check the result div has an aria-label for the Panchang result region
    expect(source).toContain('Panchang result');
  });

  it('date input has an associated label (htmlFor)', () => {
    const source = getSource();
    expect(source).toContain('htmlFor="panchang-date"');
    expect(source).toContain('id="panchang-date"');
  });

  it('city select has an associated label (htmlFor)', () => {
    const source = getSource();
    expect(source).toContain('htmlFor="panchang-city"');
    expect(source).toContain('id="panchang-city"');
  });

  it('date input has aria-label', () => {
    const source = getSource();
    expect(source).toContain('aria-label=');
  });
});

// ─── Suspense fallback ────────────────────────────────────────────────────────

describe('PanchangPage — standardized loading', () => {
  it('uses LoadingSkeleton instead of raw spinner div', () => {
    const source = getSource();
    expect(source).toContain('LoadingSkeleton');
    // Should NOT have the old inline spinner pattern
    expect(source).not.toContain('animate-spin rounded-full h-8 w-8 border-b-2 border-primary');
  });

  it('Suspense fallback has role="status"', () => {
    const source = getSource();
    expect(source).toContain('role="status"');
  });
});

// ─── ErrorBoundary ────────────────────────────────────────────────────────────

describe('PanchangPage — error handling', () => {
  it('wraps PanchangCard in ErrorBoundary', () => {
    const source = getSource();
    expect(source).toContain('ErrorBoundary');
    expect(source).toContain('ChartErrorState');
  });
});

// ─── PanchangCard time element aria-labels ─────────────────────────────────

describe('PanchangCard — time element accessibility (R7)', () => {
  const CARD_SOURCE_PATH = path.resolve(__dirname, '../../components/PanchangCard.tsx');

  it('celestial times use unique enLabel key (not generic label)', () => {
    const source = fs.readFileSync(CARD_SOURCE_PATH, 'utf-8');
    // Should map over items using enLabel key, not generic label
    expect(source).toContain('enLabel');
  });

  it('celestial time paragraphs have aria-label attribute', () => {
    const source = fs.readFileSync(CARD_SOURCE_PATH, 'utf-8');
    // Each celestial time value <p> should have aria-label
    expect(source).toContain('aria-label={`${enLabel}: ${val}`}');
  });

  it('Rahu Kaal time paragraph has aria-label', () => {
    const source = fs.readFileSync(CARD_SOURCE_PATH, 'utf-8');
    expect(source).toContain('Rahu Kaal:');
  });

  it('Abhijit Muhurat time paragraph has aria-label', () => {
    const source = fs.readFileSync(CARD_SOURCE_PATH, 'utf-8');
    expect(source).toContain('Abhijit Muhurat:');
  });

  it('inauspicious period time paragraphs have aria-label', () => {
    const source = fs.readFileSync(CARD_SOURCE_PATH, 'utf-8');
    expect(source).toContain('(avoid):');
  });

  it('Sun and Moon icons inside CelestialTimes have aria-hidden', () => {
    const source = fs.readFileSync(CARD_SOURCE_PATH, 'utf-8');
    // Should have aria-hidden="true" on the Icon inside the map
    expect(source).toContain('aria-hidden="true"');
  });
});

// ─── Full spec compliance ─────────────────────────────────────────────────────

describe('PanchangPage — Week 6 spec compliance', () => {
  it('imports Label from ui/label', () => {
    const source = getSource();
    expect(source).toContain("from '@/components/ui/label'");
  });

  it('imports ChartErrorState', () => {
    const source = getSource();
    expect(source).toContain("ChartErrorState");
  });

  it('imports ErrorBoundary', () => {
    const source = getSource();
    expect(source).toContain("ErrorBoundary");
  });
});

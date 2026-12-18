/**
 * Task 3.6 — HoraryAstrologyPage KP gate.
 *
 * The KP verdict column is gated on `calculateKPChart` returning a chart:
 *  - chart present → `kp-column` rendered.
 *  - chart null    → `kp-requires-birth-time` badge with a link to
 *                    `/birth-time-rectification` rendered instead.
 *
 * `kpSystemService` is mocked so the gate can be exercised deterministically.
 * Inputs are synthetic — no real seed-bank birth data.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';

// ─── Mock heavy/irrelevant deps ───────────────────────────────────────────────

vi.mock('@/services/kpSystemService', () => ({
  calculateKPChart: vi.fn(),
}));

vi.mock('@/components/UniversalPrasnaResearch', () => ({
  default: () => null,
}));

// ─── Imports (after mocks) ────────────────────────────────────────────────────

import HoraryAstrologyPage from '@/pages/HoraryAstrologyPage';
import { calculateKPChart, type KPChart } from '@/services/kpSystemService';

const mockedCalculateKPChart = vi.mocked(calculateKPChart);

const SAMPLE_CHART: KPChart = {
  cusps: [
    {
      houseNumber: 1,
      degrees: 0,
      sign: 1,
      signName: 'Aries',
      signNameHi: 'मेष',
      starLord: 'Ketu',
      starLordHi: 'केतु',
      subLord: 'Venus',
      subLordHi: 'शुक्र',
      subSubLord: 'Sun',
      subSubLordHi: 'सूर्य',
    },
  ],
  planets: [],
  subLords: [],
  significators: [],
  predictions: [
    {
      category: 'marriage',
      categoryHi: 'विवाह',
      prediction: 'Favourable for marriage',
      predictionHi: 'विवाह के लिए अनुकूल',
      timing: '2027',
      timingHi: '2027',
      probability: 72,
      significators: ['Venus'],
      significatorsHi: ['शुक्र'],
    },
  ],
  timing: [],
};

function renderPage() {
  return render(
    <HelmetProvider>
      <MemoryRouter>
        <HoraryAstrologyPage />
      </MemoryRouter>
    </HelmetProvider>,
  );
}

/** Populate the KP form and click "Compute KP verdict". */
function computeKP() {
  fireEvent.change(screen.getByLabelText('KP birth date'), {
    target: { value: '1990-01-01' },
  });
  fireEvent.change(screen.getByLabelText('KP birth time'), {
    target: { value: '10:30' },
  });
  fireEvent.change(screen.getByLabelText('KP latitude'), {
    target: { value: '19.07' },
  });
  fireEvent.change(screen.getByLabelText('KP longitude'), {
    target: { value: '72.87' },
  });
  fireEvent.click(screen.getByRole('button', { name: /compute kp verdict/i }));
}

beforeEach(() => {
  mockedCalculateKPChart.mockReset();
});

describe('HoraryAstrologyPage — KP gate (Task 3.6)', () => {
  it('renders no verdict column before computing', () => {
    renderPage();
    expect(screen.getByTestId('kp-section')).toBeInTheDocument();
    expect(screen.queryByTestId('kp-column')).not.toBeInTheDocument();
    expect(screen.queryByTestId('kp-requires-birth-time')).not.toBeInTheDocument();
  });

  it('renders the KP column when calculateKPChart returns a chart', async () => {
    mockedCalculateKPChart.mockReturnValue(SAMPLE_CHART);
    renderPage();

    computeKP();

    expect(await screen.findByTestId('kp-column')).toBeInTheDocument();
    expect(screen.queryByTestId('kp-requires-birth-time')).not.toBeInTheDocument();
    expect(screen.getByText(/venus/i)).toBeInTheDocument();
  });

  it('renders the "requires precise birth time" badge + link when chart is null', async () => {
    mockedCalculateKPChart.mockReturnValue(null);
    renderPage();

    computeKP();

    const badge = await screen.findByTestId('kp-requires-birth-time');
    expect(badge).toBeInTheDocument();
    expect(screen.queryByTestId('kp-column')).not.toBeInTheDocument();

    const link = screen.getByRole('link', { name: /rectify birth time/i });
    expect(link).toHaveAttribute('href', '/birth-time-rectification');
  });
});

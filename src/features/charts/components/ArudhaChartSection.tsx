// SPDX-License-Identifier: MIT
/**
 * ArudhaChartSection.tsx — AL-referenced chart section.
 * Lazy-loadable default export.
 *
 * Builds a minimal ChartViewModel from JaiminiAnalysis.arudhaPadas and
 * delegates rendering to NorthIndianChart, passing alSignIndex so an amber
 * ring is drawn on the AL house.
 */
import { lazy, Suspense, useMemo } from 'react';
import type { JaiminiAnalysis } from '@/services/jaiminiService';
import type { ChartViewModel, HouseView } from '../model/chartViewModel';

const NorthIndianChart = lazy(() =>
  import('./NorthIndianChart').then((m) => ({ default: m.NorthIndianChart }))
);

interface ArudhaChartSectionProps {
  analysis: JaiminiAnalysis;
  lang: 'en' | 'hi';
}

const RASHI_NAMES_EN = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
];
const RASHI_NAMES_HI = [
  'मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या',
  'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुम्भ', 'मीन',
];

/** Build a minimal ChartViewModel for the AL-referenced chart. */
function buildArudhaViewModel(analysis: JaiminiAnalysis): ChartViewModel {
  const padas = analysis.arudhaPadas;

  const houses: HouseView[] = Array.from({ length: 12 }, (_, i) => {
    const pada = padas[i] ?? null;
    const signIdx = pada?.rashiIndex ?? null;
    const signNameEn = signIdx !== null ? RASHI_NAMES_EN[signIdx] ?? null : null;
    const signNameHi = signIdx !== null ? RASHI_NAMES_HI[signIdx] ?? null : null;
    return {
      house: i + 1,
      sign: signIdx,
      signName:
        signNameEn !== null && signNameHi !== null
          ? { en: signNameEn, hi: signNameHi }
          : null,
      planets: [],
      isAscendant: i === 0,
    };
  });

  return {
    chartType: 'AL',
    layout: 'north',
    ascendantSign: padas[0]?.rashiIndex ?? null,
    houses,
    planets: [],
    calculation: {
      engine: 'jaiminiService',
      version: '3',
      ayanamsa: 'Lahiri',
      zodiac: 'sidereal',
      houseSystem: 'Whole Sign (Vedic)',
    },
    warnings: [],
  };
}

function ArudhaChartSectionInner({ analysis, lang }: ArudhaChartSectionProps) {
  const al = analysis.padaLagna;
  const isHi = lang === 'hi';

  const viewModel = useMemo(() => buildArudhaViewModel(analysis), [analysis]);

  if (!al) {
    return (
      <div
        className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
        data-testid="arudha-chart"
      >
        <p>
          {isHi
            ? 'आरूढ लग्न की गणना नहीं हो सकी।'
            : 'Arudha Lagna could not be computed.'}
        </p>
      </div>
    );
  }

  const alSign = al.rashiIndex;
  const sign11 = (alSign + 10) % 12;
  const sign12 = (alSign + 11) % 12;
  const isEmpty = analysis.arudhaMetrics.planetsInAl === 0;

  return (
    <div className="flex flex-col gap-3" data-testid="arudha-chart">
      <h3 className="font-semibold text-amber-900">
        {isHi ? 'आरूढ लग्न चक्र' : 'Arudha Lagna Chart'}
      </h3>

      {isEmpty && (
        <div
          className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800"
          data-testid="arudha-empty-al"
        >
          {isHi
            ? 'आरूढ लग्न में कोई ग्रह नहीं — आरूढेश देखें'
            : 'No planet in the AL — read the AL lord'}
        </div>
      )}

      <Suspense fallback={<div className="animate-pulse h-48 bg-amber-100 rounded" />}>
        <NorthIndianChart
          viewModel={viewModel}
          alSignIndex={alSign}
          lang={lang}
          showDetails={false}
          interactive={false}
        />
      </Suspense>

      <div
        className="flex gap-4 text-xs text-muted-foreground"
        data-testid="arudha-annotations"
      >
        <span>
          <span className="font-medium">{isHi ? '11वाँ' : '11th'}</span>{' '}
          {isHi ? RASHI_NAMES_HI[sign11] : RASHI_NAMES_EN[sign11]}
        </span>
        <span>
          <span className="font-medium">{isHi ? '12वाँ' : '12th'}</span>{' '}
          {isHi ? RASHI_NAMES_HI[sign12] : RASHI_NAMES_EN[sign12]}
        </span>
      </div>
    </div>
  );
}

export default ArudhaChartSectionInner;

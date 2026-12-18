// Sundara Rajan classical wealth rules — 9-test evaluator surface.
// Research/unverified layer: see docs/accuracy/UNVERIFIED.md.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import EnhancedBirthInputForm from '@/components/EnhancedBirthInputForm';
import EnhancedLanguageToggle from '@/components/EnhancedLanguageToggle';
import { type SupportedLanguage } from '@/services/multiLanguageService';
import {
  evaluateWealthRules,
  type WealthRulesReport,
  type WealthVerdict,
} from '@/services/wealthRulesService';
import { SEO } from '@/components/SEO';

const parseCoords = (location: string) => {
  const m = location.match(/\(([^,]+),\s*([^)]+)\)/);
  if (m) {
    const lat = parseFloat(m[1]);
    const lon = parseFloat(m[2]);
    if (!isNaN(lat) && !isNaN(lon)) return { lat, lon };
  }
  return { lat: 23.0, lon: 72.0 };
};

const VERDICT_STYLE: Record<WealthVerdict, string> = {
  pass: 'bg-green-100 text-green-800 border-green-200',
  partial: 'bg-amber-100 text-amber-800 border-amber-200',
  fail: 'bg-red-100 text-red-800 border-red-200',
};

const WealthRulesPage = () => {
  const [lang, setLang] = useState<SupportedLanguage>('en');
  const [rawBirth, setRawBirth] = useState<{ date: string; time: string; location: string } | null>(null);
  const [report, setReport] = useState<WealthRulesReport | null>(null);
  const isHi = lang === 'hi';
  const hiLang = (isHi ? 'hi' : 'en') as 'en' | 'hi';

  const handleSubmit = (data: { date: string; time: string; location: string }) => {
    const coords = parseCoords(data.location);
    setRawBirth(data);
    setReport(
      evaluateWealthRules({
        dateOfBirth: data.date,
        timeOfBirth: data.time,
        latitude: coords.lat,
        longitude: coords.lon,
      }),
    );
  };

  return (
    <>
      <SEO
        title="Wealth Rules — Sundara Rajan 9 Tests"
        description="Evaluate a birth chart against the nine classical wealth rules of N. Sundara Rajan (1996): wealth-lord linkage, Indu Lagna, Vargottama, rescues, leaks and the mixed-verdict meta-test."
        keywords="wealth astrology, dhana yoga, sundara rajan, classical wealth rules, indu lagna, vargottama"
        canonical="/wealth-rules"
      />
      <div className="min-h-screen bg-background">
        <header className="border-b border-border bg-card">
          <div className="container max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🧮</span>
              <div>
                <h1 className={`text-xl font-bold ${isHi ? 'font-hindi' : ''}`}>
                  {isHi ? 'धन नियम — सुंदरा राजन ९ परीक्षण' : 'Wealth Rules — Sundara Rajan 9 Tests'}
                </h1>
                <p className="text-xs text-muted-foreground">
                  {isHi ? 'शास्त्रीय धन योग • २/९/१०/११ भाव • इंदु लग्न' : 'Classical wealth tests • 2/9/10/11 houses • Indu Lagna'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/" className="text-sm text-primary underline underline-offset-2">
                {isHi ? 'होम' : 'Home'}
              </Link>
              <EnhancedLanguageToggle currentLang={lang} onChange={setLang} showRegion={false} autoDetect={false} />
            </div>
          </div>
        </header>

        <main className="container max-w-4xl mx-auto px-4 py-8 space-y-6">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800">
            🔬 <strong>Research / unverified.</strong> These are classical rule checks on computed
            positions — not a validated wealth prediction. The underlying corpus audit found most
            rules carry little discriminating power. Educational use only.
          </div>

          {!rawBirth ? (
            <div className="bg-card border rounded-xl p-5">
              <p className="text-sm text-muted-foreground mb-4 text-center">
                {isHi
                  ? 'अपने जन्म विवरण दर्ज करें — ९ शास्त्रीय धन परीक्षण चलेंगे'
                  : 'Enter your birth details to run the nine classical wealth tests'}
              </p>
              <EnhancedBirthInputForm lang={hiLang} onSubmit={handleSubmit} />
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs bg-muted px-2 py-1 rounded">{rawBirth.date}</span>
                <button
                  onClick={() => {
                    setRawBirth(null);
                    setReport(null);
                  }}
                  className="text-xs text-primary underline"
                >
                  {isHi ? 'बदलें' : 'Change'}
                </button>
              </div>

              {report && (
                <div className="space-y-4">
                  <div className="bg-card border rounded-xl p-4 flex flex-wrap gap-4 text-sm">
                    <div>
                      <div className="text-xs text-muted-foreground">{isHi ? 'लग्न' : 'Lagna'}</div>
                      <div className="font-semibold">
                        {report.lagna.sign} {report.lagna.degree}°
                        {report.lagna.boundaryWarning && (
                          <span className="ml-2 text-xs text-amber-600">⚠ {isHi ? 'सीमा के पास' : 'near boundary'}</span>
                        )}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">D9 {isHi ? 'लग्न' : 'Lagna'}</div>
                      <div className="font-semibold">{report.d9Lagna.sign}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">{isHi ? 'परिणाम' : 'Score'}</div>
                      <div className="font-semibold">
                        {report.tests.filter((t) => t.verdict === 'pass').length} pass /{' '}
                        {report.tests.filter((t) => t.verdict === 'fail').length} fail /{' '}
                        {report.tests.filter((t) => t.verdict === 'partial').length} partial
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {report.tests.map((t) => (
                      <div key={t.id} className="bg-card border rounded-xl p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-sm font-medium">
                              <span className="text-muted-foreground mr-2">{t.id}</span>
                              {t.name}
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">{t.detail}</p>
                          </div>
                          <span
                            className={`shrink-0 text-xs font-medium px-2 py-1 rounded-full border ${VERDICT_STYLE[t.verdict]}`}
                          >
                            {t.verdict.toUpperCase()}
                            {t.value ? ` · ${t.value}` : ''}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <p className="text-xs text-muted-foreground">
                    {isHi
                      ? 'नियम स्रोत: N. Sundara Rajan (1996) / उत्तर कालामृत / पराशर — ७ कुंडलियों का शास्त्रीय परीक्षण। एकल नियम निर्णायक नहीं; T9 यह दर्शाता है।'
                      : 'Rule source: N. Sundara Rajan (1996) / Uttara Kalamrita / Parashara — the classical 7-chart audit. No single rule is decisive; T9 reports whether the verdicts are mixed.'}
                  </p>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </>
  );
};

export default WealthRulesPage;

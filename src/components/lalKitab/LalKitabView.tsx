import { useMemo, type ComponentProps } from 'react';
import type { SupportedLanguage } from '@/services/multiLanguageService';
import { SEO } from '@/components/SEO';
import EnhancedBirthInputForm from '@/components/EnhancedBirthInputForm';
import EnhancedLanguageToggle from '@/components/EnhancedLanguageToggle';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PROTOCOL } from '@/services/lalKitab/lalKitabRemedies';
import { chartCoverage } from '@/services/lalKitab/lalKitabCoverage';
import { classifyRin } from '@/services/lalKitab/lalKitabRin';
import { resolveGoals } from '@/services/lalKitab/lalKitabResolve';
import {
  GRAHAS, type Condition,
} from '@/services/lalKitab/lalKitabChart';
import {
  HISTORY, MISTAKES, NEEDS_REMEDY, SPECIAL_REMEDIES, WAY_OF_LIFE, WHO_IS,
} from '@/services/lalKitab/lalKitabDoctrine';
import type { BuildResult } from '@/services/lalKitab/fromChart';
import type { RemedyChain } from '@/services/lalKitab/lalKitabResolve';
import type { Remedy } from '@/services/lalKitab/remedies1952';

export interface LalKitabViewProps {
  readonly lang: SupportedLanguage;
  readonly onLangChange: (lang: SupportedLanguage) => void;
  readonly rawBirth: { readonly date: string; readonly time: string } | null;
  readonly built: BuildResult;
  readonly chain: RemedyChain;
  readonly isCalculating: boolean;
  readonly onSubmit: ComponentProps<typeof EnhancedBirthInputForm>['onSubmit'];
  readonly locationRequired?: boolean;
  readonly onReset: () => void;
}

const LABEL: Record<Condition, { en: string; hi: string }> = {
  pakka: { en: 'Pakka Ghar', hi: 'पक्का घर' },
  good: { en: 'Good', hi: 'शुभ' },
  neutral: { en: 'Neutral', hi: 'सम' },
  care: { en: 'Needs care', hi: 'सावधानी' },
  debilitated: { en: 'Debilitated', hi: 'नीच' },
};

const CLASS: Record<Condition, string> = {
  pakka: 'bg-green-600 text-white',
  good: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  neutral: 'bg-muted text-muted-foreground',
  care: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  debilitated: 'bg-red-600 text-white',
};

const SourceChip = ({ source, t }: { source: Remedy['source']; t: (en: string, hi: string) => string }) => (
  <Badge
    variant={source === '1952' ? 'default' : 'outline'}
    className="text-[11px] font-medium shrink-0"
    data-testid={source === '1952' ? 'lk-source-1952' : 'lk-source-tradition'}
  >
    {source === '1952' ? '1952' : t('tradition', 'परंपरा')}
  </Badge>
);

const RemedyItem = ({ rem, t, isHi }: { rem: Remedy; t: (en: string, hi: string) => string; isHi: boolean }) => (
  <li className="text-sm flex gap-2 items-start" data-testid="lk-remedy">
    <SourceChip source={rem.source} t={t} />
    <span lang={isHi ? 'hi' : 'en'}>{isHi ? rem.act.hi : rem.act.en}</span>
  </li>
);

export const LalKitabView = ({
  lang, onLangChange, rawBirth, built, chain, isCalculating, onSubmit, onReset, locationRequired,
}: LalKitabViewProps) => {
  const isHi = lang === 'hi';
  const t = (en: string, hi: string) => (isHi ? hi : en);
  const lk = built.chart;

  const goals = useMemo(() => resolveGoals(lk ?? undefined), [lk]);
  const rin = useMemo(() => (lk ? classifyRin(lk) : []), [lk]);
  const cov = useMemo(() => (lk ? chartCoverage(lk) : null), [lk]);

  const remedyTotal = chain.steps.reduce((n, s) => n + s.remedies.length, 0);
  const citedTotal = chain.steps.reduce((n, s) => n + s.citedCount, 0);

  return (
    <>
      <SEO
        title="Lal Kitab - Red Book Astrology"
        description="Lal Kitab analysis on the fixed-Aries frame with Pucca Ghar, Andha planets, baalig check and sourced Khana remedies."
        keywords="lal kitab, red book astrology, totke, pucca ghar, khana remedy"
        canonical="/lal-kitab"
      />
      <div lang={lang} className="min-h-screen bg-background">
        <a
          href="#lk-main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-2 focus:py-1 focus:text-xs focus:ring-2"
        >
          {t('Skip to the chart', 'चार्ट पर जाएं')}
        </a>
        <header className="border-b border-border bg-card">
          <div className="container max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-3xl" aria-hidden="true">📕</span>
              <div>
                <h1 className={`text-xl font-bold ${isHi ? 'font-hindi' : ''}`}>
                  {t('Lal Kitab', 'लाल किताब')}
                </h1>
                <p className={`text-xs text-muted-foreground ${isHi ? 'font-hindi' : ''}`}>
                  {t('Red Book analysis — fixed Aries frame', 'लाल किताब विश्लेषण — स्थिर मेष चक्र')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <a href="/" className="text-sm text-primary underline underline-offset-2">
                {t('Home', 'होम')}
              </a>
              <EnhancedLanguageToggle currentLang={lang} onChange={onLangChange} showRegion={false} autoDetect={false} />
            </div>
          </div>
        </header>

        <main id="lk-main" className="container max-w-4xl mx-auto px-4 py-8 space-y-6">
          {!rawBirth ? (
            <div className="space-y-6">
              <div className="max-w-2xl mx-auto bg-card border rounded-xl p-6 shadow-sm">
                <p className={`text-center text-sm text-muted-foreground mb-4 ${isHi ? 'font-hindi' : ''}`}>
                  {t('Enter birth details. Aries is house 1 for every chart — the lagna is not used.', 'जन्म विवरण दर्ज करें। हर कुंडली में मेष प्रथम भाव है — लग्न नहीं गिना जाता।')}
                </p>
                <EnhancedBirthInputForm lang={isHi ? 'hi' : 'en'} onSubmit={onSubmit} />
                {locationRequired && <p role="alert" className="mt-2 text-sm text-destructive">
                  {t('Select a birthplace from the suggestions to confirm its coordinates.', 'निर्देशांक की पुष्टि के लिए सुझावों से जन्मस्थान चुनें।')}
                </p>}
              </div>
              <Card className="max-w-2xl mx-auto">
                <CardHeader>
                  <CardTitle className={isHi ? 'font-hindi' : ''}>{t('Lal Kitab Key Principles', 'लाल किताब के मूल सिद्धांत')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {(isHi ? HISTORY.slice(0, 3).map((h) => h.hi) : HISTORY.slice(0, 3).map((h) => h.en)).map((c, i) => (
                      <li key={i} className={`text-sm text-muted-foreground ${isHi ? 'font-hindi' : ''}`}>• {c}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex gap-2 text-xs flex-wrap items-center">
                  <span className="px-2 py-1 rounded bg-muted">{rawBirth.date}</span>
                  <span className="px-2 py-1 rounded bg-muted">{rawBirth.time}</span>
                  <Badge variant="outline" data-testid="lk-unverified">{t('Unverified layer', 'असत्यापित परत')}</Badge>
                </div>
                <button onClick={onReset} className="text-sm text-primary underline underline-offset-2">
                  {t('Change', 'बदलें')}
                </button>
              </div>

              {isCalculating && (
                <div className="flex justify-center items-center gap-2" data-testid="lk-loading" role="status">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" aria-hidden="true" />
                  <span className="sr-only">{t('Calculating', 'गणना हो रही है')}</span>
                </div>
              )}

              {!isCalculating && !lk && (
                <Card>
                  <CardContent className="py-4 text-sm text-muted-foreground space-y-2" data-testid="lk-empty">
                    <p>{t('The engine returned no placeable longitudes, so no Lal Kitab chart is shown.', 'इंजन से कोई स्थिति नहीं मिली, इसलिए लाल किताब चक्र नहीं दिखाया गया।')}</p>
                    <p className="italic">{isHi ? WAY_OF_LIFE.verse.hi : WAY_OF_LIFE.verse.en}</p>
                  </CardContent>
                </Card>
              )}

              {lk && (
                <div className="space-y-4" data-testid="lk-chart">
                  {lk.isBaalig && (
                    <div className="rounded-lg border border-green-600/40 bg-green-600/10 px-4 py-3 text-sm" data-testid="lk-baalig">
                      <span className="font-semibold">{t('Baalig chart.', 'बालिग टेवा।')}</span>{' '}
                      {t('Surya Dev in 1, 5 or 11 ripens the whole chart — its promise is not delayed.', 'सूर्य देव 1, 5 या 11 में पूरा टेवा बालिग कर देते हैं — प्रतिज्ञा विलंबित नहीं रहती।')}
                    </div>
                  )}

                  {built.unresolved.length > 0 && (
                    <p className="text-xs text-muted-foreground" data-testid="lk-unresolved">
                      {t('Not placed:', 'स्थित नहीं:')} {built.unresolved.join(', ')}
                    </p>
                  )}

                  <Card>
                    <CardHeader>
                      <CardTitle className={isHi ? 'font-hindi' : ''}>{t('Placements (fixed houses)', 'स्थितियां (स्थिर भाव)')}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <table className="w-full text-sm">
                        <caption className="sr-only">{t('Your placements, one per row', 'आपकी स्थितियां, प्रति पंक्ति एक')}</caption>
                        <thead>
                          <tr className="text-left text-xs text-muted-foreground">
                            <th scope="col" className="pb-2">{t('Graha', 'ग्रह')}</th>
                            <th scope="col" className="pb-2">{t('House', 'भाव')}</th>
                            <th scope="col" className="pb-2">{t('Sign', 'राशि')}</th>
                            <th scope="col" className="pb-2">{t('Condition', 'स्थिति')}</th>
                            <th scope="col" className="pb-2">{t('Stands for', 'अर्थ')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {lk.placements.map((p) => (
                            <tr key={p.graha} className="border-t" data-testid="lk-placement">
                              <th scope="row" className="py-2 font-semibold text-left">{p.graha}</th>
                              <td className="py-2">{p.house}</td>
                              <td className="py-2 text-muted-foreground">{p.rashi}</td>
                              <td className="py-2">
                                <span className="flex gap-1 flex-wrap">
                                  <Badge className={`text-xs ${CLASS[p.condition]}`}>{isHi ? LABEL[p.condition].hi : LABEL[p.condition].en}</Badge>
                                  {p.isAndha && <Badge variant="outline" className="text-xs">{t('Andha', 'अंधा')}</Badge>}
                                  {p.isExalted && <Badge variant="outline" className="text-xs">{t('Exalted', 'उच्च')}</Badge>}
                                </span>
                              </td>
                              <td className="py-2 text-xs text-muted-foreground">{isHi ? p.significator.hi : p.significator.en}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </CardContent>
                  </Card>

                  {lk.scapegoatHits.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className={isHi ? 'font-hindi' : ''}>{t('Scapegoat rule', 'बलि का नियम')}</CardTitle>
                      </CardHeader>
                      <CardContent className="text-sm space-y-1" data-testid="lk-scapegoat">
                        {lk.scapegoatHits.map((hit) => (
                          <p key={`${hit.victim}-${hit.payer}`}>
                            {t(`${hit.victim} is troubled and makes ${hit.payer} pay.`, `${hit.victim} परेशान है और ${hit.payer} को बलि चढ़ाता है।`)}
                          </p>
                        ))}
                      </CardContent>
                    </Card>
                  )}

                  {rin.length > 0 && (
                    <section data-testid="lk-rin">
                      <h2 className="text-sm font-semibold">{t('Rin — inherited debt', 'ऋण — पैतृक बोझ')}</h2>
                      <ul className="mt-2 space-y-1.5">
                        {rin.map((hit) => (
                          <li key={`${hit.rule.id}-${hit.placement.house}`} className="text-xs text-muted-foreground">
                            <span className="flex items-start gap-1.5">
                              <span>{isHi ? hit.rule.rin.hi : hit.rule.rin.en}</span>
                              <Badge variant="outline" className="text-[11px] font-medium shrink-0">{t('tradition', 'परंपरा')}</Badge>
                            </span>
                            <span className="mt-0.5 block text-[11px]">
                              {hit.payer
                                ? t(`${hit.placement.graha} in ${hit.placement.house}, carried by ${hit.payer}.`, `${hit.placement.graha} ${hit.placement.house} में, ${hit.payer} द्वारा वहन।`)
                                : t(`${hit.placement.graha} in ${hit.placement.house}, no carrier named.`, `${hit.placement.graha} ${hit.placement.house} में, कोई वाहक नहीं।`)}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2 text-[11px] text-muted-foreground">
                        {t('Rule set, not a transcription. The source names rin once and gives no table.', 'नियम-समुच्चय, अक्षरशः नहीं। स्रोत ऋण का एक बार नाम लेता है, तालिका नहीं देता।')}
                      </p>
                    </section>
                  )}

                  <Card>
                    <CardHeader>
                      <CardTitle className={isHi ? 'font-hindi' : ''}>{t('Execution protocol', 'उपाय का नियम')}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm" data-testid="lk-protocol">
                      {[PROTOCOL.daylightOnly, PROTOCOL.duration, PROTOCOL.oneAtATime, PROTOCOL.relative, PROTOCOL.abstain, PROTOCOL.noStrongDonation, PROTOCOL.noFreeWeakItems].map((rule, i) => (
                        <p key={i}>• {isHi ? rule.hi : rule.en}</p>
                      ))}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className={isHi ? 'font-hindi' : ''}>{t('Remedy plan — companion first', 'उपाय योजना — पहले साथी ग्रह')}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-xs text-muted-foreground" data-testid="lk-cited-count">
                        {t(
                          `${citedTotal} of ${remedyTotal} rows below are transcribed from the 1952 volume; the rest are general practice.`,
                          `नीचे ${remedyTotal} में से ${citedTotal} पंक्तियां 1952 ग्रंथ से हैं; शेष सामान्य परंपरा हैं।`,
                        )}
                      </p>
                      {cov && (
                        <p className="text-xs text-muted-foreground" data-testid="lk-coverage">
                          {cov.emptyGrahas.length === 0
                            ? t(
                                `Every planet here has a house-specific row: ${cov.slots} placements, ${cov.distinctActs} distinct instructions.`,
                                `यहां हर ग्रह के लिए भाव-विशिष्ट पंक्ति है: ${cov.slots} स्थितियां, ${cov.distinctActs} भिन्न निर्देश।`,
                              )
                            : t(
                                `${cov.slots} of your placements have a house-specific row, covering ${cov.distinctActs} distinct instructions. ${cov.emptyGrahas.length} ${cov.emptyGrahas.length === 1 ? 'planet falls' : 'planets fall'} back to general practice.`,
                                `आपकी ${cov.slots} स्थितियों के लिए भाव-विशिष्ट पंक्ति है, कुल ${cov.distinctActs} भिन्न निर्देश। यहां ${cov.emptyGrahas.length} ग्रह सामान्य परंपरा पर जाते हैं।`,
                              )}
                        </p>
                      )}

                      {chain.steps.length === 0 && (
                        <p className="text-sm" data-testid="lk-no-remedy">
                          {t('No placement needs repair in this chart.', 'इस चक्र में कोई स्थिति मरम्मत नहीं मांगती।')}
                        </p>
                      )}

                      <ol
                        className="space-y-4"
                        data-testid="lk-remedy-chain"
                        aria-label={t('Remedy plan, one step per placement', 'उपाय योजना, प्रति स्थिति एक चरण')}
                      >
                        {chain.steps.map((step, i) => (
                          <li key={`${step.because.graha}-${i}`} className="border-l-2 border-primary/40 pl-3">
                            <div className="text-sm font-semibold mb-1 flex items-center gap-2 flex-wrap">
                              <span>{step.because.graha} — {t('house', 'भाव')} {step.because.house}</span>
                              {step.fallback && (
                                <Badge variant="outline" className="text-[11px] font-medium" data-testid="lk-step-fallback">
                                  {t('general practice', 'सामान्य परंपरा')}
                                </Badge>
                              )}
                            </div>
                            <ul className="space-y-1">
                              {step.remedies.map((rem) => (
                                <RemedyItem key={rem.id} rem={rem} t={t} isHi={isHi} />
                              ))}
                            </ul>
                            {step.success.length > 0 && (
                              <ul className="mt-2 list-none space-y-1 text-xs italic text-muted-foreground" data-testid="lk-step-success" role="list">
                                {step.success.map((r) => (
                                  <li key={r.id} className="flex gap-1.5">
                                    <span aria-hidden="true">→</span>
                                    <span lang={isHi ? 'hi' : 'en'}>{isHi ? r.act.hi : r.act.en}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                            {step.doLines.length > 0 && (
                              <ul className="mt-2 list-none space-y-1 text-xs text-muted-foreground" data-testid="lk-step-do" role="list">
                                {step.doLines.map((r) => (
                                  <li key={r.id} className="flex gap-1.5">
                                    <span aria-hidden="true">✓</span>
                                    <span lang={isHi ? 'hi' : 'en'}>{isHi ? r.act.hi : r.act.en}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </li>
                        ))}
                      </ol>
                    </CardContent>
                  </Card>

                  <Card data-testid="lk-doctrine">
                    <CardHeader>
                      <CardTitle className={isHi ? 'font-hindi' : ''}>{t('Doctrine', 'सिद्धांत')}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-sm italic" data-testid="lk-way">
                        {isHi ? WAY_OF_LIFE.verse.hi : WAY_OF_LIFE.verse.en}
                      </p>
                      <p className="text-sm">{isHi ? WAY_OF_LIFE.closing.hi : WAY_OF_LIFE.closing.en}</p>

                      <details open data-testid="lk-goals">
                        <summary className="text-sm font-semibold cursor-pointer">
                          {t('By life goal', 'जीवन-लक्ष्य से')}
                        </summary>
                        <ul className="mt-2 space-y-3">
                          {goals.map(({ goal, graha, remedies }) => (
                            <li key={`${goal.id}-${graha}`} className="text-sm">
                              <div className="font-medium">{isHi ? goal.goal.hi : goal.goal.en} <span className="text-xs text-muted-foreground">({graha})</span></div>
                              <ul className="mt-1 space-y-1">
                                {remedies.map((rem) => (
                                  <li key={rem.id} className="text-sm flex gap-2 items-start" data-testid="lk-goal-remedy">
                                    <SourceChip source={rem.source} t={t} />
                                    <span lang={isHi ? 'hi' : 'en'}>{isHi ? rem.act.hi : rem.act.en}</span>
                                  </li>
                                ))}
                              </ul>
                            </li>
                          ))}
                        </ul>
                      </details>

                      <details data-testid="lk-specials">
                        <summary className="text-sm font-semibold cursor-pointer">
                          {t('Special remedies', 'विशेष उपाय')}
                        </summary>
                        <ul className="mt-2 space-y-1 text-sm">
                          {SPECIAL_REMEDIES.map((sp) => (
                            <li key={sp.id}>• <span lang={isHi ? 'hi' : 'en'}>{isHi ? sp.act.hi : sp.act.en}</span></li>
                          ))}
                        </ul>
                      </details>

                      <details data-testid="lk-mistakes">
                        <summary className="text-sm font-semibold cursor-pointer">
                          {t('What voids a plan', 'जो उपाय बेकार कर दे')}
                        </summary>
                        <ul className="mt-2 space-y-1 text-sm">
                          {MISTAKES.map((m) => (
                            <li key={m.id}>• <span lang={isHi ? 'hi' : 'en'}>{isHi ? m.act.hi : m.act.en}</span></li>
                          ))}
                        </ul>
                      </details>

                      <details data-testid="lk-grahas">
                        <summary className="text-sm font-semibold cursor-pointer">
                          {t('The nine grahas — who each is, when to remedy', 'नौ ग्रह — परिचय व उपाय का समय')}
                        </summary>
                        <ul className="mt-2 space-y-3">
                          {GRAHAS.map((g) => (
                            <li key={g} className="text-sm">
                              <div className="font-medium">
                                {g}
                                <span className="ml-2 text-xs font-normal text-muted-foreground">
                                  {t('Needs a remedy when', 'उपाय कब')}: {isHi ? NEEDS_REMEDY[g].hi : NEEDS_REMEDY[g].en}
                                </span>
                              </div>
                              <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                                {WHO_IS[g].map((note, i) => (
                                  <li key={i}>• <span lang={isHi ? 'hi' : 'en'}>{isHi ? note.hi : note.en}</span></li>
                                ))}
                              </ul>
                            </li>
                          ))}
                        </ul>
                      </details>

                      <details data-testid="lk-history">
                        <summary className="text-sm font-semibold cursor-pointer">
                          {t('About the book', 'पुस्तक के बारे में')}
                        </summary>
                        <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                          {HISTORY.map((line, i) => (
                            <li key={i}>• <span lang={isHi ? 'hi' : 'en'}>{isHi ? line.hi : line.en}</span></li>
                          ))}
                        </ul>
                      </details>
                    </CardContent>
                  </Card>

                  <p className="text-xs text-muted-foreground">
                    {t(
                      'Houses are fixed to signs, so a lagna change never moves this chart. Houses without a row fall back to general practice. Interpretations are not yet gated — see /accuracy.',
                      'भाव राशियों से बंधे हैं, इसलिए लग्न बदलने से यह चक्र नहीं हिलता। बिना पंक्ति वाले भाव सामान्य परंपरा पर जाते हैं। व्याख्या अभी गेटेड नहीं है — /accuracy देखें।',
                    )}
                  </p>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </>
  );
};

export default LalKitabView;

import { HOUSE_QUESTIONS } from '@/lib/intake/houseQuestions';
/**
 * QuestionPage — unified Prashna interface
 *
 * Architecture (top → bottom):
 *   1. UniversalPrasnaResearch bar  — standalone Prasna Marga classifier
 *      with Direction (Arudha Lagna) selector  [prasnaResearchEngine]
 *   2. Ask-Your-Question form       — enrolled jatak OR anonymous querent
 *   3. Results panel                — verdict, PrasnaMargaMeters, indicators, chart
 *      • PrasnaMargaMeters: Tarabala (Ch.3-4), Chandra Bala (Ch.3),
 *        Gulika Kala (Ch.6), Pranakshara Nakshatra (Ch.24)
 *      • Chart tab: PrashnaKundaliChart (horary chart at question time)
 *      • Progeny questions: ProgenyAnalysisCard (Ch.18 Santhana Prasna)
 *   4. PrasnaReadingHistory — localStorage, last 15 readings
 */

import { lazy, Suspense, useEffect, useMemo, useState, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Clock,
  Compass,
  MapPin,
  User,
  HelpCircle,
  Sparkles,
  Loader2,
  AlertCircle,
  Share2,
  MessageSquareQuote,
  BookOpen,
  Calendar,
  HeartHandshake,
} from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { SEO } from '@/components/SEO';
import { triage, LANE_BADGE, INTAKE_ENGINES, type TriageResult } from '@/lib/intake/triage';

import { calculateCompletePlanetaryPositions } from '@/services/ephemerisService';

import {
  analyzeQuestion,
  classifyQuestionDetailed,
  RASHIS_EN,
  RASHIS_HI,
  type QuestionAnalysis,
} from '@/services/questionAnalysisService';

import {
  generateEnhancedClassicalAnswer,
  type ClassicalAnswer,
  type EnhancedClassicalAnswer,
} from '@/services/classicalAnswerEngine';

import { buildUniversalResearchPayload, type Direction } from '@/services/prasnaResearchEngine';

import UniversalPrasnaResearch from '@/components/UniversalPrasnaResearch';
import ProgenyAnalysisCard from '@/components/ProgenyAnalysisCard';
import PrasnaMargaMeters from '@/components/PrasnaMargaMeters';
import PrasnaReadingHistory from '@/components/PrasnaReadingHistory';

import {
  getPrasnaTarabala,
  getChandraBala,
  getGulikaKala,
  getPranaksharaNakshatraDetail,
  saveReadingHistory,
  type PrasnaTarabalaResult,
  type ChandraBalaResult,
  type GulikaKalaResult,
  type PranaksharaNakshatraDetail,
} from '@/services/prasnaMargaExtras';
import { faqSchema } from '@/components/SEO';

const PrashnaKundaliChart = lazy(() => import('@/components/PrashnaKundaliChart'));

import jataksDb from '@/data/jataks/JATAKS_DATABASE.json';
import { useSubjectiveAnalysis } from '@/hooks/useSubjectiveAnalysis';
import EnhancedAnalysisPanel from '@/components/EnhancedAnalysisPanel';
import { ValidationInProgressNotice } from '@/components/PrototypeStatusBanner';
import EnhancedLanguageToggle from '@/components/EnhancedLanguageToggle';
import { type SupportedLanguage } from '@/services/multiLanguageService';
import { toRomanHindi, deepTransliterate, detectLanguage } from '@/lib/hinglish';
import { resolveFestival } from '@/lib/festival';
import ChartLoadingState from '@/components/ChartLoadingState';
import ChartEmptyState from '@/components/ChartEmptyState';
import ChartErrorState from '@/components/ChartErrorState';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import FamilyProfileSelector from '@/components/FamilyProfileSelector';
import { getProfileById } from '@/lib/familyProfiles';
import type { FamilyProfile } from '@/lib/familyProfiles';
import { DATE_INPUT_FORMAT_HINT } from '@/lib/dateValidation';
import {
  canAskPrashna,
  getPrashnaUsedToday,
  recordPrashnaQuestion,
  isPro,
  isTestingWaiverActive,
  FREE_LIMITS,
} from '@/services/subscriptionService';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface JatakRecord {
  id: string;
  name: string;
  dateOfBirth: string;
  timeOfBirth: string;
  placeOfBirth: string;
  state?: string;
  country?: string;
  coordinates?: { latitude: string; longitude: string };
  relationship?: string;
  moonRashi?: string;
  moonRashiIndex?: number;
}

const JATAKS: JatakRecord[] = (jataksDb as { jataks: JatakRecord[] }).jataks ?? [];

const DIRECTIONS: Direction[] = ['East', 'West', 'North', 'South', 'NE', 'NW', 'SE', 'SW'];

const DIRECTION_HI: Record<Direction, string> = {
  East: 'पूर्व',
  West: 'पश्चिम',
  North: 'उत्तर',
  South: 'दक्षिण',
  NE: 'उत्तर-पूर्व',
  NW: 'उत्तर-पश्चिम',
  SE: 'दक्षिण-पूर्व',
  SW: 'दक्षिण-पश्चिम',
};

function parseCoord(raw: string | undefined): number {
  if (!raw) return 0;
  const m = raw.match(/(\d+(?:\.\d+)?)/);
  if (!m) return 0;
  const num = parseFloat(m[1]);
  if (/[Ss]/.test(raw) || /[Ww]/.test(raw)) return -num;
  return num;
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

const QuestionPage = () => {
  const [lang, setLang] = useState<SupportedLanguage>('en');
  useEffect(() => {
    const urlLang = new URLSearchParams(window.location.search).get('lang');
    if (urlLang === 'hi') setLang('hi');
    else if (urlLang === 'hi-Latn' || urlLang === 'roman' || urlLang === 'hinglish') {
      setLang('hi-Latn');
    }
  }, []);
  const isHi = lang === 'hi';
  const isRoman = lang === 'hi-Latn';
  const hindiLike = isHi || isRoman;
  /** Devanagari for `hi`, Latin transliteration for `hi-Latn`, English for `en`. */
  const L = (en: string, hi: string) => (isHi ? hi : isRoman ? toRomanHindi(hi) : en);
  const festival = resolveFestival(window.location.search) !== null;
  const [langLocked, setLangLocked] = useState(false);

  // Mode: jatak vs anonymous
  const [mode, setMode] = useState<'jatak' | 'anonymous'>(
    JATAKS.length > 0 ? 'jatak' : 'anonymous'
  );
  const [selectedJatakId, setSelectedJatakId] = useState<string>(JATAKS[0]?.id ?? '');

  // Custom birth details states
  const [customName, setCustomName] = useState('Guest');
  const [customDate, setCustomDate] = useState('1995-01-01');
  const [customTime, setCustomTime] = useState('12:00');
  const [customPlace, setCustomPlace] = useState('New Delhi');
  const [customLat, setCustomLat] = useState('28.6139');
  const [customLon, setCustomLon] = useState('77.2090');
  const [selectedProfileId, setSelectedProfileId] = useState<string | undefined>();

  // Handle profile selection
  const handleProfileSelect = (profile: FamilyProfile) => {
    // Validate profile before using it to prevent data leakage
    const validatedProfile = getProfileById(profile.id);
    if (!validatedProfile) {
      return;
    }
    
    setSelectedProfileId(profile.id);
    setCustomName(validatedProfile.name);
    setCustomDate(validatedProfile.birthDate);
    setCustomTime(validatedProfile.birthTime);
    setCustomPlace(validatedProfile.birthPlace);
    setCustomLat(validatedProfile.birthLat.toString());
    setCustomLon(validatedProfile.birthLon.toString());
    setMode('jatak');
    setSelectedJatakId('custom');
  };

  // Prompt states
  const [showBirthPrompt, setShowBirthPrompt] = useState(false);
  const [hasPromptedForBirth, setHasPromptedForBirth] = useState(false);

  // Direction (Arudha Lagna) — used both by UniversalPrasnaResearch and the form
  const [direction, setDirection] = useState<Direction>('East');

  // Question fields
  const [question, setQuestion] = useState('');
  const [questionHouse, setQuestionHouse] = useState(12);
  const selectedQuestionHouse = HOUSE_QUESTIONS[questionHouse - 1];

  // Typing Roman Hindi flips the answer language automatically, until the user
  // picks a language by hand (langLocked).
  useEffect(() => {
    if (langLocked || question.trim().length < 6) return;
    if (detectLanguage(question) === 'hi-Latn') setLang('hi-Latn');
  }, [question, langLocked]);

  const nowDefault = useMemo(() => {
    const d = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    return {
      date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
    };
  }, []);
  const [qDate, setQDate] = useState(nowDefault.date);
  const [qTime, setQTime] = useState(nowDefault.time);

  // Anonymous-only: question location (defaults to New Delhi)
  const [qLat, setQLat] = useState('28.6139');
  const [qLon, setQLon] = useState('77.2090');
  const [qPlace, setQPlace] = useState('New Delhi');
  // The Delhi default must never be applied *silently*. Until the user edits the
  // city (or explicitly confirms Delhi) the location counts as unconfirmed and
  // the intake router asks for it instead of casting a Delhi chart.
  const [placeExplicit, setPlaceExplicit] = useState(false);

  // Intake triage — the router that decides which engine (if any) may run.
  const [intake, setIntake] = useState<TriageResult | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<QuestionAnalysis | null>(null);
  const [classicalAnswer, setClassicalAnswer] = useState<EnhancedClassicalAnswer | null>(null);
  const [prasnaPayload, setPrasnaPayload] = useState<ReturnType<
    typeof buildUniversalResearchPayload
  > | null>(null);

  // ── Five-step extra indicators (prasnaMargaExtras) ──
  const [prasnaTarabala, setPrasnaTarabala] = useState<PrasnaTarabalaResult | null>(null);
  const [chandraBala, setChandraBala] = useState<ChandraBalaResult | null>(null);
  const [gulikaKala, setGulikaKala] = useState<GulikaKalaResult | null>(null);
  const [pranaksharaDetail, setPranaksharaDetail] = useState<PranaksharaNakshatraDetail | null>(
    null
  );
  const [historyKey, setHistoryKey] = useState(0);
  const [copied, setCopied] = useState(false);

  // Free-plan Prashna quota — the same "3 questions/day" the UpgradeBanner
  // advertises, now actually enforced for the UI. Pro is never limited.
  const [prashnaUsed, setPrashnaUsed] = useState(() => getPrashnaUsedToday());
  const proActive = isPro();
  // Testing-stage waiver — limits stay lifted until 15 Aug 2027, so the gate
  // must remain open even after the free count is spent.
  const testingWaiverActive = isTestingWaiverActive();
  const remainingFree = Math.max(0, FREE_LIMITS.questionsPerDay - prashnaUsed);
  const quotaExhausted = !proActive && !testingWaiverActive && remainingFree === 0;

  const selectedJatak = JATAKS.find(j => j.id === selectedJatakId);

  // Hook for 13-layer subjective analysis engine
  const subjectiveReading = useSubjectiveAnalysis({
    enabled: !!result,
    question,
    questionDate: qDate,
    questionTime: qTime,
    questionLat:
      mode === 'jatak' && selectedJatak?.coordinates ? selectedJatak.coordinates.latitude : qLat,
    questionLon:
      mode === 'jatak' && selectedJatak?.coordinates ? selectedJatak.coordinates.longitude : qLon,
    mode,
    referenceType: mode === 'jatak' ? 'natal' : 'prashna',
    jatakDetails:
      mode === 'jatak'
        ? {
            name: selectedJatakId === 'custom' ? customName : (selectedJatak?.name ?? 'Guest'),
            date:
              selectedJatakId === 'custom'
                ? customDate
                : (selectedJatak?.dateOfBirth ?? '1995-01-01'),
            time:
              selectedJatakId === 'custom' ? customTime : (selectedJatak?.timeOfBirth ?? '12:00'),
            lat:
              selectedJatakId === 'custom'
                ? parseFloat(customLat)
                : parseCoord(selectedJatak?.coordinates?.latitude),
            lon:
              selectedJatakId === 'custom'
                ? parseFloat(customLon)
                : parseCoord(selectedJatak?.coordinates?.longitude),
          }
        : undefined,
  });

  const onSubmit = async (overrideAnon = false) => {
    setError(null);
    setResult(null);
    setClassicalAnswer(null);
    setPrasnaPayload(null);
    setPrasnaTarabala(null);
    setChandraBala(null);
    setGulikaKala(null);
    setPranaksharaDetail(null);
    if (!question.trim()) {
      setError(L('Please type your question.', 'कृपया अपना प्रश्न लिखें।'));
      return;
    }

    // ── Intake triage — decide the lane BEFORE any engine is invoked ──
    // Validation (what was supplied) is separate from route selection: the
    // router reads completeness states, never a bare `hasBirthData` boolean.
    const parseNum = (v: string): number | null => {
      const n = Number.parseFloat(v);
      return Number.isFinite(n) ? n : null;
    };

    const natalInputs =
      mode === 'jatak'
        ? selectedJatakId === 'custom'
          ? {
              dob: customDate,
              tob: customTime,
              place: customPlace,
              latitude: parseNum(customLat),
              longitude: parseNum(customLon),
            }
          : selectedJatak
            ? {
                dob: selectedJatak.dateOfBirth,
                tob: selectedJatak.timeOfBirth,
                place: selectedJatak.placeOfBirth,
                latitude: parseCoord(selectedJatak.coordinates?.latitude),
                longitude: parseCoord(selectedJatak.coordinates?.longitude),
              }
            : {}
        : {};

    const prashnaInputs = {
      moment: `${qDate}T${qTime}:00`,
      // The Delhi default is only honoured once the user has confirmed it.
      place: placeExplicit ? qPlace : null,
      latitude: placeExplicit ? parseNum(qLat) : null,
      longitude: placeExplicit ? parseNum(qLon) : null,
    };

    const verdict = triage(
      { question: question.trim(), natal: natalInputs, prashna: prashnaInputs },
      classifyQuestionDetailed,
    );
    setIntake(verdict);

    if (verdict.blockAnswer) {
      // Either nothing usable was supplied, or the required inputs for the
      // routed lane are incomplete (e.g. no city). Nothing is cast.
      setLoading(false);
      return;
    }

    if (verdict.lane === 'placements_only') {
      // House-only input has NO calculation engine: a typed-placements summary
      // is rendered instead. The Prashna engine is never used as a substitute,
      // and no dated window is produced.
      setLoading(false);
      return;
    }

    if (!canAskPrashna()) {
      setError(
        L(
          `You've used all ${FREE_LIMITS.questionsPerDay} free Prashna questions today. Upgrade to Pro for unlimited questions.`,
          `आपने आज के सभी ${FREE_LIMITS.questionsPerDay} निःशुल्क प्रश्न उपयोग कर लिए। असीमित प्रश्नों के लिए प्रो में अपग्रेड करें।`
        )
      );
      setPrashnaUsed(getPrashnaUsedToday());
      return;
    }

    if (mode === 'anonymous' && !hasPromptedForBirth && !overrideAnon) {
      setShowBirthPrompt(true);
      return;
    }

    setLoading(true);
    try {
      const questionTime = new Date(`${qDate}T${qTime}:00`);

      // Location comes from the VALIDATED intake, never from a silent default.
      // The lane gate above already guaranteed a cast-ready location; this
      // narrows the type and removes the old Delhi fallback entirely.
      const loc =
        verdict.lane === 'natal_full'
          ? {
              lat: verdict.validation.natal.latitude,
              lon: verdict.validation.natal.longitude,
              label: verdict.validation.natal.place,
            }
          : {
              lat: verdict.validation.prashna.latitude,
              lon: verdict.validation.prashna.longitude,
              label: verdict.validation.prashna.place,
            };
      if (loc.lat === null || loc.lon === null) {
        setError(L('A city is required before casting.', 'कुंडली बनाने से पहले नगर आवश्यक है।'));
        setLoading(false);
        return;
      }
      const qLatNum = loc.lat;
      const qLonNum = loc.lon;
      const locLabel = loc.label ?? qPlace;

      // Build Prasna Marga research payload (direction-aware)
      const payload = buildUniversalResearchPayload(question.trim(), direction, questionTime);
      setPrasnaPayload(payload);

      // The selected lane CONTROLS which engine runs. Only `natal_full` may
      // hand the natal pipeline a subject; a Prashna cast is never fed natal
      // data, and a freshly cast Prashna chart is never presented as the
      // user's own chart.
      const natal =
        verdict.lane === 'natal_full'
          ? selectedJatakId === 'custom'
            ? {
                name: customName,
                date: verdict.validation.natal.dob!,
                time: verdict.validation.natal.tob!,
                lat: qLatNum,
                lon: qLonNum,
                moonRashiIndex: undefined,
              }
            : selectedJatak
              ? {
                  name: selectedJatak.name,
                  date: verdict.validation.natal.dob!,
                  time: verdict.validation.natal.tob!,
                  lat: qLatNum,
                  lon: qLonNum,
                  moonRashiIndex: selectedJatak.moonRashiIndex,
                }
              : undefined
          : undefined;

      const analysis = await analyzeQuestion({
        question: question.trim(),
        questionTime,
        questionLocation: { lat: qLatNum, lon: qLonNum, label: locLabel },
        natal,
      });
      setResult(isRoman ? deepTransliterate(analysis) : analysis);
      // The question has been answered — spend one of today's free questions.
      setPrashnaUsed(recordPrashnaQuestion());

      const classicalAns = await generateEnhancedClassicalAnswer({
        question: question.trim(),
        verdict: {
          outcome: analysis.verdict.outcome as 'favorable' | 'mixed' | 'unfavorable',
          score: analysis.verdict.score,
        },
        horaLord: analysis.horaLord,
        moonRashi: analysis.moonRashi,
        prashnaLagna: analysis.prashnaLagnaRashi,
        direction,
        isHi: hindiLike,
        questionTime: questionTime,
        lat: qLatNum,
        lon: qLonNum,
      });
      setClassicalAnswer(isRoman ? deepTransliterate(classicalAns) : classicalAns);

      // ── Compute the five Prasna Marga Extra indicators ──
      const prasnaMoonRashi = analysis.moonRashi;

      // Extract or dynamically compute birth Moon rashi
      let birthMoonRashiIndex: number | undefined = undefined;
      if (mode === 'jatak') {
        if (selectedJatakId === 'custom') {
          try {
            const birthPositions = calculateCompletePlanetaryPositions(
              customDate,
              customTime
            );

            const getMoonRashi = (positions: any): number => {
              for (const k of ['moon', 'Moon']) {
                const v = positions[k];
                if (v && typeof v === 'object') {
                  if (typeof v.rashi === 'number') return v.rashi;
                  if (typeof v.sign === 'number') return v.sign;
                  if (typeof v.longitude === 'number') return Math.floor(v.longitude / 30) % 12;
                }
              }
              return 0;
            };
            birthMoonRashiIndex = getMoonRashi(birthPositions);
          } catch (e) {
            console.warn('Could not calculate custom birth Moon', e);
          }
        } else {
          birthMoonRashiIndex = selectedJatak?.moonRashiIndex;
        }
      }

      // 1 & 2: Tarabala + Chandra Bala (require birth Moon rashi)
      if (mode === 'jatak' && birthMoonRashiIndex !== undefined) {
        const bMoon = birthMoonRashiIndex;
        const tb = getPrasnaTarabala(bMoon, prasnaMoonRashi);
        const cb = getChandraBala(bMoon, prasnaMoonRashi);
        setPrasnaTarabala(tb);
        setChandraBala(cb);

        // 5: Save to history
        const pranaksharaLetter = question.trim()[0]?.toUpperCase() ?? '?';
        const pranakshara = getPranaksharaNakshatraDetail(pranaksharaLetter);
        setPranaksharaDetail(pranakshara);

        // 3: Gulika Kala
        const gulika = getGulikaKala(questionTime, analysis.prashnaLagnaRashi);
        setGulikaKala(gulika);

        const rawOutcome = analysis.verdict.outcome as string;
        const mappedOutcome: 'favorable' | 'unfavorable' | 'neutral' =
          rawOutcome === 'favorable'
            ? 'favorable'
            : rawOutcome === 'unfavorable'
              ? 'unfavorable'
              : 'neutral';
        saveReadingHistory({
          timestamp: questionTime.toISOString(),
          question: question.trim(),
          direction,
          jatakName: selectedJatakId === 'custom' ? customName : (selectedJatak?.name ?? 'Guest'),
          outcome: mappedOutcome,
          score: analysis.verdict.score,
          tarabalaCat: tb.category,
          chandraBalaStrength: cb.strength,
          gulikaInHora: gulika.isQuestionInGulikaHora,
          pranaksharaLetter,
          pranaksharaNakshatra: pranakshara.nakshatra.nameEn,
          intakeLane: verdict.lane,
        });
        setHistoryKey(k => k + 1);
      } else {
        // Anonymous: still show Gulika + Pranakshara
        const pranaksharaLetter = question.trim()[0]?.toUpperCase() ?? '?';
        const pranakshara = getPranaksharaNakshatraDetail(pranaksharaLetter);
        setPranaksharaDetail(pranakshara);
        const gulika = getGulikaKala(questionTime, analysis.prashnaLagnaRashi);
        setGulikaKala(gulika);

        const rawOutcomeAnon = analysis.verdict.outcome as string;
        const mappedOutcomeAnon: 'favorable' | 'unfavorable' | 'neutral' =
          rawOutcomeAnon === 'favorable'
            ? 'favorable'
            : rawOutcomeAnon === 'unfavorable'
              ? 'unfavorable'
              : 'neutral';
        saveReadingHistory({
          timestamp: questionTime.toISOString(),
          question: question.trim(),
          direction,
          jatakName: null,
          outcome: mappedOutcomeAnon,
          score: analysis.verdict.score,
          tarabalaCat: '—',
          chandraBalaStrength: '—',
          gulikaInHora: gulika.isQuestionInGulikaHora,
          pranaksharaLetter,
          pranaksharaNakshatra: pranakshara.nakshatra.nameEn,
          intakeLane: verdict.lane,
        });
        setHistoryKey(k => k + 1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setLoading(false);
    }
  };

  const rashiName = (i: number) =>
    isHi ? RASHIS_HI[i] : isRoman ? toRomanHindi(RASHIS_HI[i]) : RASHIS_EN[i];
  const faqs = [
    {
      q: isHi
        ? 'क्या यह प्रश्न कुंडली हिंदी में उत्तर देती है?'
        : 'Does this question page answer in Hindi?',
      a: isHi
        ? 'हाँ, enrolled-user foreign-travel questions के लिए bilingual जवाब मिलता है।'
        : 'Yes — English, Devanagari Hindi and Roman Hindi (Hinglish) input are all accepted, and answers can be returned in Roman Hindi.',
    },
    {
      q: isHi ? 'क्या यहाँ जन्म डेटा सेव होता है?' : 'Is birth data saved here?',
      a: isHi
        ? 'हाँ, enrolled jataks database से चुने गए प्रोफाइल का उपयोग होता है।'
        : 'Yes, enrolled jataks use the saved profile database.',
    },
  ];
  const shareText = result
    ? `${L('Question / Prashna', 'प्रश्न शास्त्र')}: ${question.trim()}\n${L('Answer', 'उत्तर')}: ${hindiLike ? result.answer.hi : result.answer.en}\n${typeof window !== 'undefined' ? window.location.href : ''}`
    : '';
  const copyShare = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(shareText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const questionTextareaRef = useRef<HTMLTextAreaElement>(null);

  const handleRetry = () => {
    if (question.trim() !== '') {
      void onSubmit(false);
    } else {
      setError(null);
      questionTextareaRef.current?.focus();
    }
  };

  // Detect if this is a progeny question (house 5)
  const isProgenyQuestion = result?.category.house === 5;

  // Question time for PrashnaKundaliChart
  const questionTime = useMemo(() => new Date(`${qDate}T${qTime}:00`), [qDate, qTime]);
  const chartLat =
    mode === 'jatak' && selectedJatak?.coordinates
      ? parseCoord(selectedJatak.coordinates.latitude)
      : parseFloat(qLat);
  const chartLon =
    mode === 'jatak' && selectedJatak?.coordinates
      ? parseCoord(selectedJatak.coordinates.longitude)
      : parseFloat(qLon);

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <Helmet>
        <title>
          {isHi ? 'प्रश्न शास्त्र — Question / Prashna' : 'Question / Prashna — Vedic Answers'}
        </title>
        <meta
          name="description"
          content="Ask any question and receive a classical Prasna Marga analysis based on B.V. Raman's Prasnatantra."
        />
      </Helmet>
      <SEO
        title={isHi ? 'प्रश्न शास्त्र — Question / Prashna' : 'Question / Prashna — Vedic Answers'}
        description={
          isHi
            ? 'प्रश्न मार्ग, जन्म + गोचर, और द्विभाषी उत्तर.'
            : 'Prasna Marga, natal + transit, and bilingual answers.'
        }
        canonical="/question"
        structuredData={faqSchema(faqs)}
      />

      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <Link
            to="/"
            className="inline-flex items-center text-sm text-amber-700 hover:text-amber-900"
          >
            <ArrowLeft className="w-4 h-4 mr-1" /> {isHi ? 'होम' : 'Home'}
          </Link>
          <div className="flex items-center gap-3">
            <FamilyProfileSelector
              onSelect={handleProfileSelect}
              selectedId={selectedProfileId}
              triggerLabel={isHi ? 'परिवार प्रोफ़ाइल' : 'Family Profile'}
              lang={lang}
            />
            <EnhancedLanguageToggle
              currentLang={lang}
              onChange={next => {
                setLang(next);
                setLangLocked(true);
              }}
              showRegion={false}
            />
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="inline-flex items-center gap-2 mb-3">
            <Sparkles className="w-7 h-7 text-amber-600" />
            <h1 className={`text-4xl font-bold text-amber-900 ${isHi ? 'font-hindi' : ''}`}>
              {isHi ? 'प्रश्न शास्त्र — Prashna' : 'Question / Prashna'}
            </h1>
          </div>
          <p className={`text-amber-800 max-w-2xl mx-auto ${isHi ? 'font-hindi' : ''}`}>
            {isHi
              ? 'अपना प्रश्न पूछें — नामांकित जातक को जन्म कुंडली + गोचर का उत्तर मिलेगा; अन्य को प्रश्न समय की कुंडली।'
              : 'Ask any question. Enrolled jataks get a combined natal + transit verdict; others get a pure Prasna chart from the time and place of the question.'}
          </p>
          <p className="text-xs text-amber-700 mt-2">
            {isHi ? 'स्रोत: ' : 'Source: '}
            <em>Prasna Marga</em> (Panakkattu Nambudiripad) &amp; B.V. Raman, <em>Prasnatantra</em>.
          </p>
        </motion.div>

        <div className="mb-6">
          <ValidationInProgressNotice isHi={isHi} compact={true} />
        </div>

        {/* ── SECTION 1: Universal Prasna Research bar ── */}
        <div className="mb-6">
          <UniversalPrasnaResearch isHi={isHi} initialQuestion={question} />
        </div>

        {/* ── SECTION 2: Ask-Your-Question form ── */}
        <Card className="border-amber-200 shadow-lg mb-6">
          <CardHeader className="bg-gradient-to-r from-amber-100 to-orange-100">
            <CardTitle className={`text-amber-900 ${isHi ? 'font-hindi' : ''}`}>
              <HelpCircle className="inline w-5 h-5 mr-2" />
              {isHi ? 'पूर्ण प्रश्न विश्लेषण (फलादेश)' : 'Full Prashna Analysis (Phaladesh)'}
            </CardTitle>
            <p className="text-xs text-amber-700 mt-1">
              {isHi
                ? 'नीचे दिए गए फ़ॉर्म से जन्म कुंडली + गोचर + प्रश्न कुंडली का सम्पूर्ण विश्लेषण पाएं।'
                : 'Get a combined natal + transit + horary verdict from the form below.'}
            </p>
          </CardHeader>
          <CardContent className="pt-6 space-y-5">
            {/* Mode: jatak vs anonymous */}
            <RadioGroup
              value={mode}
              onValueChange={v => setMode(v as 'jatak' | 'anonymous')}
              className="flex flex-wrap gap-4"
            >
              <label className="flex items-center gap-2 cursor-pointer">
                <RadioGroupItem value="jatak" id="m-jatak" />
                <span className={isHi ? 'font-hindi' : ''}>
                  {isHi
                    ? 'नामांकित जातक (जन्म डेटा उपलब्ध)'
                    : 'Enrolled jatak (birth data on file)'}
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <RadioGroupItem value="anonymous" id="m-anon" />
                <span className={isHi ? 'font-hindi' : ''}>
                  {isHi ? 'अन्य (केवल प्रश्न समय)' : 'Other (time of question only)'}
                </span>
              </label>
            </RadioGroup>

            {/* Jatak selector */}
            {mode === 'jatak' && (
              <div className="space-y-4">
                <div>
                  <Label className={`flex items-center gap-1 ${isHi ? 'font-hindi' : ''}`}>
                    <User className="w-4 h-4" />
                    {isHi ? 'जातक चुनें' : 'Select jatak'}
                  </Label>
                  <Select value={selectedJatakId} onValueChange={setSelectedJatakId}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {JATAKS.map(j => (
                        <SelectItem key={j.id} value={j.id}>
                          {j.name} — {j.dateOfBirth} {j.timeOfBirth} ({j.placeOfBirth})
                          {j.relationship ? ` · ${j.relationship}` : ''}
                        </SelectItem>
                      ))}
                      <SelectItem key="custom" value="custom">
                        ✨{' '}
                        {isHi
                          ? 'नया जातक (कस्टम जन्म विवरण प्रविष्ट करें)...'
                          : 'New Jatak (Enter custom birth details)...'}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  {selectedJatak && selectedJatakId !== 'custom' && (
                    <p className="text-xs text-slate-600 mt-1">
                      {isHi ? 'जन्म' : 'Born'}: {selectedJatak.dateOfBirth}{' '}
                      {selectedJatak.timeOfBirth} — {selectedJatak.placeOfBirth},{' '}
                      {selectedJatak.state}
                      {selectedJatak.moonRashi
                        ? ` · ${isHi ? 'चंद्र राशि' : 'Moon'}: ${selectedJatak.moonRashi}`
                        : ''}
                    </p>
                  )}
                </div>

                {/* Custom Birth Details Input Form */}
                {selectedJatakId === 'custom' && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 rounded-xl border border-amber-300 bg-amber-50/50 space-y-4 shadow-inner"
                  >
                    <h3 className="text-sm font-semibold text-amber-900 flex items-center gap-1">
                      <Sparkles className="w-4 h-4 text-amber-600 animate-pulse" />
                      {isHi ? 'कस्टम जन्म विवरण प्रविष्ट करें' : 'Enter Custom Birth Details'}
                    </h3>
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div>
                        <Label>{isHi ? 'नाम' : 'Name'}</Label>
                        <Input
                          value={customName}
                          onChange={e => setCustomName(e.target.value)}
                          className="mt-1 bg-white"
                        />
                      </div>
                      <div>
                        <Label htmlFor="prashna-custom-date">{isHi ? 'जन्म तिथि' : 'Birth Date'}</Label>
                        <Input
                          id="prashna-custom-date"
                          type="date"
                          value={customDate}
                          onChange={e => setCustomDate(e.target.value)}
                          aria-describedby="prashna-custom-date-format"
                          className="mt-1 bg-white"
                        />
                        <p id="prashna-custom-date-format" className="mt-1 text-[11px] text-muted-foreground">
                          {isHi ? `प्रारूप: ${DATE_INPUT_FORMAT_HINT}` : `Format: ${DATE_INPUT_FORMAT_HINT}`}
                        </p>
                      </div>
                      <div>
                        <Label>{isHi ? 'जन्म समय' : 'Birth Time'}</Label>
                        <Input
                          type="time"
                          value={customTime}
                          onChange={e => setCustomTime(e.target.value)}
                          className="mt-1 bg-white"
                        />
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div>
                        <Label>{isHi ? 'जन्म स्थान' : 'Birth Place'}</Label>
                        <Input
                          value={customPlace}
                          onChange={e => setCustomPlace(e.target.value)}
                          className="mt-1 bg-white"
                        />
                      </div>
                      <div>
                        <Label>{isHi ? 'अक्षांश (Lat)' : 'Latitude'}</Label>
                        <Input
                          value={customLat}
                          onChange={e => setCustomLat(e.target.value)}
                          className="mt-1 bg-white"
                        />
                      </div>
                      <div>
                        <Label>{isHi ? 'रेखांश (Lon)' : 'Longitude'}</Label>
                        <Input
                          value={customLon}
                          onChange={e => setCustomLon(e.target.value)}
                          className="mt-1 bg-white"
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            )}

            {/* Question textarea */}
            <div>
              <Label className={isHi ? 'font-hindi' : ''}>
                {isHi ? 'आपका प्रश्न' : 'Your question'}
              </Label>
              <Textarea
                ref={questionTextareaRef}
                value={question}
                onChange={e => setQuestion(e.target.value)}
                placeholder={
                  isHi
                    ? 'उदा. क्या मेरी नौकरी में पदोन्नति होगी? / क्या यह विवाह सफल होगा?'
                    : isRoman
                      ? 'e.g. Kya meri naukri mein promotion hogi? / Kya yah shaadi safal hogi?'
                      : 'e.g. Will I get the promotion at work? / Is this the right time to buy a house?'
                }
                rows={3}
                className="mt-1"
              />
              <p className="text-xs text-slate-500 mt-1">
                {isHi
                  ? 'अपनी भाषा में (हिं/अंग्रेजी) प्रश्न पूछें — विषय स्वतः वर्गीकृत होगा।'
                  : 'Ask in your own words — English, हिन्दी or Roman Hindi (Hinglish). The topic is auto-classified into a Bhava (house).'}
              </p>
              {isRoman && (
                <p className="text-xs text-amber-700 mt-1">
                  Roman Hindi detected — verdict, timing and remedies will be shown in Roman Hindi.
                </p>
              )}
            </div>

            <section aria-labelledby="house-question-heading" className="space-y-2">
              <h3 id="house-question-heading" className="text-sm font-medium">
                {L('Questions for all twelve houses', 'बारह भावों के प्रश्न')}
              </h3>
              <label htmlFor="question-house" className="text-sm">
                {L('Choose a house', 'भाव चुनें')}
              </label>
              <select id="question-house" value={questionHouse}
                onChange={event => setQuestionHouse(Number(event.target.value))}
                className="block w-full rounded-md border bg-background p-2 text-sm">
                {HOUSE_QUESTIONS.map(house => (
                  <option value={house.house} key={house.house}>
                    {house.house} · {L(house.title.en, house.title.hi)}
                  </option>
                ))}
              </select>
              <p className="text-sm text-muted-foreground">
                {L(selectedQuestionHouse.distinction.en, selectedQuestionHouse.distinction.hi)}
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedQuestionHouse.prompts.map(prompt => {
                  const text = L(prompt.en, prompt.hi);
                  return (
                    <Button key={prompt.en} type="button" variant="outline" size="sm"
                      className="h-auto whitespace-normal py-1.5 text-left"
                      onClick={() => {
                        setQuestion(text);
                        questionTextareaRef.current?.focus();
                      }}>
                      {text}
                    </Button>
                  );
                })}
              </div>
            </section>

            {/* Date + Time + Direction */}
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <Label className={`flex items-center gap-1 ${isHi ? 'font-hindi' : ''}`}>
                  <Clock className="w-4 h-4" />
                  {isHi ? 'प्रश्न तिथि' : 'Question date'}
                </Label>
                <Input
                  type="date"
                  value={qDate}
                  onChange={e => setQDate(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className={isHi ? 'font-hindi' : ''}>{isHi ? 'समय' : 'Time'}</Label>
                <Input
                  type="time"
                  value={qTime}
                  onChange={e => setQTime(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className={`flex items-center gap-1 ${isHi ? 'font-hindi' : ''}`}>
                  <Compass className="w-4 h-4" />
                  {isHi ? 'दिशा (अरुढ़ लग्न)' : 'Direction (Arudha)'}
                </Label>
                <Select value={direction} onValueChange={v => setDirection(v as Direction)}>
                  <SelectTrigger className="mt-1 border-amber-300">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DIRECTIONS.map(d => (
                      <SelectItem key={d} value={d}>
                        {isHi ? `${DIRECTION_HI[d]} (${d})` : d}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-amber-700 mt-1">
                  {isHi
                    ? 'प्रश्न करते समय आप किस दिशा में मुख करके बैठे हैं?'
                    : 'Which direction are you facing when asking the question?'}
                </p>
              </div>
            </div>

            {/* Arudha hint display (from prasnaResearchEngine) */}
            {direction && (
              <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-2 text-xs text-amber-800">
                <span className="font-semibold">
                  {isHi ? 'अरुढ़ लग्न संकेत:' : 'Arudha Lagna hint:'}
                </span>{' '}
                {direction} →{' '}
                {buildUniversalResearchPayload(
                  'question',
                  direction,
                  new Date()
                ).researchPrompt.match(/ARUDHA LAGNA HINT: (.+)/)?.[1] ?? ''}
              </div>
            )}

            {/* Anonymous location */}
            {mode === 'anonymous' && (
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="sm:col-span-3">
                  <Label className={`flex items-center gap-1 ${isHi ? 'font-hindi' : ''}`}>
                    <MapPin className="w-4 h-4" />
                    {isHi ? 'प्रश्न स्थान' : 'Question place'}
                  </Label>
                  <Input
                    value={qPlace}
                    onChange={e => {
                      setQPlace(e.target.value);
                      // Editing the city counts as confirming a location — the
                      // Delhi default is never applied silently thereafter.
                      setPlaceExplicit(true);
                    }}
                    placeholder="City"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Lat</Label>
                  <Input
                    value={qLat}
                    onChange={e => {
                      setQLat(e.target.value);
                      setPlaceExplicit(true);
                    }}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Lon</Label>
                  <Input
                    value={qLon}
                    onChange={e => {
                      setQLon(e.target.value);
                      setPlaceExplicit(true);
                    }}
                    className="mt-1"
                  />
                </div>
              </div>
            )}

            {/* The Delhi default is never silent. Until the querent confirms a
                city this amber chip states plainly which default would be used
                and invites an explicit change. */}
            {mode === 'anonymous' && !placeExplicit && (
              <div
                data-testid="place-default-warning"
                className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800"
              >
                {isHi
                  ? 'पूर्व-निर्धारित स्थान: नई दिल्ली (28.6139, 77.2090)। कुंडली बनाने से पहले नगर बदलें या पुष्टि करें।'
                  : 'Default location: New Delhi (28.6139, 77.2090). Change or confirm the city before casting.'}
              </div>
            )}

            {showBirthPrompt && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-5 rounded-xl border-2 border-amber-400 bg-amber-50 dark:bg-slate-900 space-y-4 shadow-xl"
              >
                <div className="flex items-start gap-3">
                  <Sparkles className="w-6 h-6 text-amber-600 animate-pulse shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-amber-900 dark:text-amber-100 flex items-center gap-1">
                      {isHi
                        ? '🌌 अपनी सटीक जन्म कुंडली + गोचर विश्लेषण सक्रिय करें!'
                        : '🌌 Personalize Your Astrological Analysis!'}
                    </h4>
                    <p className="text-sm text-amber-800 dark:text-amber-300 mt-1 leading-relaxed">
                      {isHi
                        ? 'अपना जन्म विवरण देने से जन्म कुंडली + गोचर का संयुक्त विश्लेषण संभव होता है, जिससे अधिक पूर्ण और सुदृढ़ फलादेश मिलता है। क्या आप अपना जन्म विवरण दर्ज करना चाहेंगे?'
                        : 'Providing your birth details enables a combined Natal Chart + Gochar (Transit) analysis, producing a more complete and grounded reading. Would you like to enter your birth details?'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Button
                    size="sm"
                    className="bg-amber-600 hover:bg-amber-700 text-white font-medium shadow"
                    onClick={() => {
                      setMode('jatak');
                      setSelectedJatakId('custom');
                      setShowBirthPrompt(false);
                      setHasPromptedForBirth(true);
                    }}
                  >
                    ✨ {isHi ? 'हाँ, जन्म विवरण दर्ज करें' : 'Yes, enter birth details'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-amber-400 hover:bg-amber-100 text-amber-900 dark:text-amber-100 dark:hover:bg-slate-800"
                    onClick={() => {
                      setHasPromptedForBirth(true);
                      setShowBirthPrompt(false);
                      setTimeout(() => {
                        onSubmit(true);
                      }, 0);
                    }}
                  >
                    🚫{' '}
                    {isHi
                      ? 'नहीं, केवल प्रश्न समय (प्रश्न लग्न) पर उत्तर दें'
                      : 'No, proceed with Horary (Prashna)'}
                  </Button>
                </div>
              </motion.div>
            )}

            <div className="flex flex-col items-center gap-2 pt-2">
              <Button
                size="lg"
                className="bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white shadow-md hover:shadow-lg transition-all"
                onClick={() => onSubmit(false)}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {isHi ? 'विश्लेषण...' : 'Analysing...'}
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    {isHi ? 'फलादेश पाएं' : 'Get Phaladesh'}
                  </>
                )}
              </Button>
              {!proActive && !testingWaiverActive && (
                <p className="text-xs text-muted-foreground" aria-live="polite">
                  {quotaExhausted
                    ? L('Daily free limit reached.', 'आज की निःशुल्क सीमा समाप्त।')
                    : L(
                        `${remainingFree} of ${FREE_LIMITS.questionsPerDay} free questions left today`,
                        `आज ${FREE_LIMITS.questionsPerDay} में से ${remainingFree} निःशुल्क प्रश्न शेष`
                      )}
                  {quotaExhausted && (
                    <>
                      {' '}
                      <Link to="/pricing" className="font-medium text-amber-600 hover:underline">
                        {L('Upgrade to Pro', 'प्रो में अपग्रेड करें')}
                      </Link>
                    </>
                  )}
                </p>
              )}
            </div>

          </CardContent>
        </Card>

        {/* ── SECTION 2b: Intake lane ──────────────────────────────────────
            Rendered from the router's decision, before (and independently of)
            any engine output. A lane describes the *input shape*; it is not a
            claim that a calculation engine exists for it. `placements_only`
            has no engine, so it shows a house summary and never a dated
            window. */}
        {intake && (
          <Card data-testid="intake-panel" className="mb-6 border-slate-300 shadow-sm">
            <CardContent className="pt-6 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge data-testid="intake-lane" variant="outline" className="text-sm">
                  {isHi ? LANE_BADGE[intake.lane].hi : LANE_BADGE[intake.lane].en}
                </Badge>
                {!INTAKE_ENGINES[intake.lane] && (
                  <span
                    data-testid="intake-no-engine"
                    className="text-xs text-muted-foreground"
                  >
                    {L(
                      'No calculation engine for this input shape.',
                      'इस इनपुट के लिए कोई गणना इंजन नहीं।',
                    )}
                  </span>
                )}
              </div>

              {intake.lane === 'placements_only' && (
                <div data-testid="placements-summary" className="space-y-2">
                  <p className="text-sm font-medium">
                    {L(
                      'Placement summary (from your typed description)',
                      'ग्रह-भाव सारांश (आपके लिखे विवरण से)',
                    )}
                  </p>
                  {intake.validation.placements.mentions.length > 0 && (
                    <ul className="flex flex-wrap gap-2">
                      {intake.validation.placements.mentions.map((m, i) => (
                        <li key={`${m.planet}-${m.house}-${i}`}>
                          <Badge variant="secondary">
                            {m.isLagna ? L('Lagna', 'लग्न') : m.planet} → {L('House', 'भाव')}{' '}
                            {m.house}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                  {intake.validation.placements.unresolved.length > 0 && (
                    <p
                      data-testid="placements-unresolved"
                      className="text-xs text-amber-700"
                    >
                      {L('House unknown for: ', 'इनका भाव अज्ञात: ')}
                      {[...new Set(intake.validation.placements.unresolved.map(u => u.planet))].join(
                        ', ',
                      )}
                    </p>
                  )}
                  {intake.validation.placements.conflicts.length > 0 && (
                    <p data-testid="placements-conflicts" className="text-xs text-rose-700">
                      {intake.validation.placements.conflicts
                        .map(c => `${c.planet}: ${c.houses.join('/')}`)
                        .join(' · ')}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground" data-testid="placements-no-timing">
                    {L(
                      'House-only descriptions cannot yield dates, dashas or precise timing. Add birth details for a full reading.',
                      'केवल भाव विवरण से तिथि, दशा या सटीक समय नहीं निकलता। पूर्ण फलादेश हेतु जन्म विवरण जोड़ें।',
                    )}
                  </p>
                </div>
              )}

              {intake.asks.length > 0 && (
                <div data-testid="intake-asks" className="space-y-1">
                  <p className="text-sm font-medium">{L('To proceed:', 'आगे बढ़ने के लिए:')}</p>
                  <ul className="list-disc pl-5 text-sm text-slate-700">
                    {intake.asks.slice(0, 2).map(a => (
                      <li key={a.id}>{isHi ? a.hi : a.en}</li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* ── SECTION 3: Results panel ── */}
        {loading && (
          <ChartLoadingState
            message={
              isHi
                ? 'प्रश्न मार्ग विधियों से आपका प्रश्न विश्लेषण हो रहा है…'
                : 'Analyzing your question with Prasna Marga methods…'
            }
            className="mb-6"
          />
        )}

        {!loading && error && (
          <ChartErrorState
            message={error}
            onRetry={handleRetry}
            className="mb-6"
          />
        )}

        {!loading && !error && !result && (
          <ChartEmptyState
            icon={<HelpCircle className="h-8 w-8" />}
            title={isHi ? 'अभी कोई प्रश्न विश्लेषण नहीं हुआ' : 'No question analyzed yet'}
            description={
              isHi
                ? "ऊपर अपना प्रश्न दर्ज करें और 'फलादेश पाएं' दबाएं — प्रश्न समय की कुंडली, राशि-विश्लेषण, और प्रश्न मार्ग मीटर दिखेंगे।"
                : "Enter your question above and click Get Phaladesh. You'll see the Prashna chart, verdict summary, and Prasna Marga strength meters."
            }
          />
        )}

        {result && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
            aria-live="polite"
            aria-atomic="false"
            aria-label={isHi ? 'प्रश्न विश्लेषण परिणाम' : 'Prashna analysis result'}
          >
            <Card
              className={`border-amber-300 shadow-xl ${festival ? 'festival-accent' : ''}`}
            >
              <CardHeader
                className={
                  result.verdict.outcome === 'favorable'
                    ? 'bg-gradient-to-r from-emerald-100 to-teal-100'
                    : result.verdict.outcome === 'unfavorable'
                      ? 'bg-gradient-to-r from-rose-100 to-red-100'
                      : 'bg-gradient-to-r from-amber-100 to-yellow-100'
                }
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <CardTitle className={`text-2xl ${isHi ? 'font-hindi' : ''}`}>
                    {hindiLike ? result.verdict.outcomeLabel.hi : result.verdict.outcomeLabel.en}
                  </CardTitle>
                  <Badge variant="outline" className="text-base">
                    {isHi ? 'अंक' : 'Score'}: {result.verdict.score}
                  </Badge>
                </div>

                {/* Direction + Pranakshara meta (from prasnaPayload) */}
                {prasnaPayload && (
                  <div className="flex flex-wrap gap-2 mt-2 text-xs text-amber-800">
                    <Badge variant="secondary">
                      <Compass className="w-3 h-3 mr-1" />
                      {isHi ? 'दिशा:' : 'Direction:'} {prasnaPayload.metadata.direction}
                    </Badge>
                    <Badge variant="secondary">
                      {isHi ? 'अरुढ़:' : 'Arudha:'}{' '}
                      {prasnaPayload.researchPrompt
                        .match(/ARUDHA LAGNA HINT: (.+)/)?.[1]
                        ?.split('—')[0]
                        ?.trim() ?? ''}
                    </Badge>
                    <Badge variant="secondary">
                      {isHi ? 'प्राणाक्षर:' : 'Pranakshara:'} {prasnaPayload.metadata.pranakshara}
                      {' → '}
                      {prasnaPayload.researchPrompt.match(/Rashi: (.+)/)?.[1] ?? ''}
                    </Badge>
                    <Badge variant="secondary">
                      {prasnaPayload.chapterFocus.chapterRef.split(',')[0]}
                    </Badge>
                  </div>
                )}

                {result.jatakName && (
                  <p className="text-sm text-slate-700 mt-1">
                    <User className="inline w-3 h-3 mr-1" />
                    {isHi ? 'जातक' : 'Jatak'}: <strong>{result.jatakName}</strong> ·{' '}
                    {isHi ? 'मोड: जन्म + गोचर' : 'mode: natal + transit'}
                  </p>
                )}
                {!result.jatakName && (
                  <p className="text-sm text-slate-700 mt-1">
                    {isHi ? 'मोड: शुद्ध प्रश्न कुंडली' : 'Mode: pure Prasna chart'}
                  </p>
                )}
              </CardHeader>

              <CardContent className="pt-6">
                <Tabs defaultValue="summary">
                  <TabsList className="grid grid-cols-2 gap-1 sm:grid-cols-4 sm:gap-2 w-full">
                    <TabsTrigger value="summary" className="text-xs sm:text-sm shrink-0 min-w-0 whitespace-normal">
                      {isHi ? 'सारांश' : 'Summary'}
                    </TabsTrigger>
                    <TabsTrigger value="classical" className="text-xs sm:text-sm shrink-0 min-w-0 whitespace-normal">
                      {isHi ? 'शास्त्रीय फलादेश' : 'Classical Reading'}
                    </TabsTrigger>
                    <TabsTrigger value="indicators" className="text-xs sm:text-sm shrink-0 min-w-0 whitespace-normal">
                      {isHi ? 'योग' : 'Indicators'}
                    </TabsTrigger>
                    <TabsTrigger value="chart" className="text-xs sm:text-sm shrink-0 min-w-0 whitespace-normal">
                      {isHi ? 'प्रश्न कुंडली' : 'Prashna Chart'}
                    </TabsTrigger>
                  </TabsList>

                  {/* Summary tab */}
                  <TabsContent value="summary" className="space-y-4 mt-4">
                    <div className="rounded-lg border bg-white p-4">
                      <p className="text-sm text-slate-500 mb-1">
                        {isHi ? 'प्रश्न का विषय' : 'Question topic'}
                      </p>
                      <div className={`text-lg font-semibold ${isHi ? 'font-hindi' : ''}`}>
                        {hindiLike ? result.category.label.hi : result.category.label.en}{' '}
                        <Badge variant="secondary" className="ml-2">
                          {isHi ? 'भाव' : 'House'} {result.category.house}
                        </Badge>
                        <Badge variant="outline" className="ml-1">
                          {isHi ? 'कारक' : 'Karaka'}: {result.category.karaka}
                        </Badge>
                      </div>
                    </div>

                    {/* Pancha Sutra from prasnaPayload */}
                    {prasnaPayload && (
                      <div className="rounded-lg border bg-amber-50 border-amber-200 p-4">
                        <p className="text-xs font-semibold text-amber-800 mb-2">
                          {isHi
                            ? 'पंच सूत्र विधि (प्रश्न मार्ग)'
                            : 'Pancha Sutra Method (Prasna Marga)'}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {prasnaPayload.chapterFocus.pancha_sutra.split(' → ').map((step, i) => (
                            <Badge
                              key={i}
                              variant="outline"
                              className="text-xs text-amber-800 border-amber-300"
                            >
                              {i + 1}. {step}
                            </Badge>
                          ))}
                        </div>
                        <p className="text-xs text-amber-700 mt-2 italic">
                          {prasnaPayload.chapterFocus.chapterHint}
                        </p>
                      </div>
                    )}

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div className="rounded-lg border bg-white p-3">
                        <p className="text-xs text-slate-500">
                          {isHi ? 'प्रश्न लग्न' : 'Prashna Lagna'}
                        </p>
                        <p className={`text-lg font-semibold ${isHi ? 'font-hindi' : ''}`}>
                          {rashiName(result.prashnaLagnaRashi)}
                        </p>
                      </div>
                      <div className="rounded-lg border bg-white p-3">
                        <p className="text-xs text-slate-500">
                          {isHi ? 'चंद्र राशि' : 'Moon Rashi'}
                        </p>
                        <p className={`text-lg font-semibold ${isHi ? 'font-hindi' : ''}`}>
                          {rashiName(result.moonRashi)}
                        </p>
                      </div>
                      <div className="rounded-lg border bg-white p-3">
                        <p className="text-xs text-slate-500">
                          {isHi ? 'होरा स्वामी' : 'Hora Lord'}
                        </p>
                        <p className="text-lg font-semibold">{result.horaLord}</p>
                      </div>
                      <div className="rounded-lg border bg-white p-3">
                        <p className="text-xs text-slate-500">{isHi ? 'वार स्वामी' : 'Day Lord'}</p>
                        <p className="text-lg font-semibold">{result.dayLord}</p>
                      </div>
                    </div>

                    {/* Bilingual Analysis Cards — Ported from Replit aesthetic */}
                    <div className="grid gap-6">
                      {/* English Analysis Card */}
                      <Card className="border-border bg-card shadow-sm overflow-hidden">
                        <CardHeader className="pb-3 border-b border-border/50 bg-muted/20">
                          <CardTitle className="font-heading text-lg flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-primary" />
                            English Analysis
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-4 space-y-6">
                          <div>
                            <h4 className="text-sm font-semibold text-primary uppercase tracking-wider mb-2">
                              Predictive Answer
                            </h4>
                            <p className="text-base leading-relaxed text-foreground/90 font-medium">
                              {result.answer.en}
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-semibold text-primary uppercase tracking-wider mb-2">
                              Timing Advice
                            </h4>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                              {result.timing.en}
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-semibold text-primary uppercase tracking-wider mb-2">
                              Conclusion
                            </h4>
                            <p className="text-sm leading-relaxed">
                              {result.verdict.conclusion.en}
                            </p>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Hindi Analysis Card */}
                      <Card className="border-border bg-card shadow-sm overflow-hidden">
                        <CardHeader className="pb-3 border-b border-border/50 bg-muted/20">
                          <CardTitle className="font-heading text-lg flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-amber-500" />
                            हिन्दी विश्लेषण
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-4 space-y-6 font-hindi">
                          <div>
                            <h4 className="text-sm font-semibold text-amber-600 uppercase tracking-wider mb-2">
                              भविष्यवाणी
                            </h4>
                            <p className="text-lg leading-relaxed text-foreground/90 font-medium">
                              {result.answer.hi}
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-semibold text-amber-600 uppercase tracking-wider mb-2">
                              समय निर्देश
                            </h4>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                              {result.timing.hi}
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-semibold text-amber-600 uppercase tracking-wider mb-2">
                              निष्कर्ष
                            </h4>
                            <p className="text-sm leading-relaxed">
                              {result.verdict.conclusion.hi}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <Button variant="outline" size="sm" onClick={copyShare} className="gold-glow">
                        <Share2 className="w-4 h-4 mr-2" />
                        {copied ? (isHi ? 'कॉपी हुआ' : 'Copied') : isHi ? 'शेयर करें' : 'Share'}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => window.print()}>
                        <MessageSquareQuote className="w-4 h-4 mr-2" />
                        {isHi ? 'प्रिंट / सेव' : 'Print / Save'}
                      </Button>
                    </div>

                    {/* Parihara from prasnaPayload */}
                    {prasnaPayload?.parihara && (
                      <Alert className="border-rose-300 bg-rose-50">
                        <AlertTitle className="text-rose-800">
                          {isHi ? 'परिहार (उपाय) आवश्यक' : 'Parihara (Remedial Measures) Advised'}
                        </AlertTitle>
                        <AlertDescription className="text-rose-700 space-y-1 text-sm mt-1">
                          {prasnaPayload.parihara.deity && (
                            <p>
                              <strong>{isHi ? 'देवता:' : 'Deity:'}</strong>{' '}
                              {prasnaPayload.parihara.deity}
                            </p>
                          )}
                          {prasnaPayload.parihara.mantra && (
                            <p>
                              <strong>{isHi ? 'मंत्र:' : 'Mantra:'}</strong>{' '}
                              {prasnaPayload.parihara.mantra}
                            </p>
                          )}
                          {prasnaPayload.parihara.day && (
                            <p>
                              <strong>{isHi ? 'दिन:' : 'Day:'}</strong> {prasnaPayload.parihara.day}
                            </p>
                          )}
                          {prasnaPayload.parihara.ritual && (
                            <p>
                              <strong>{isHi ? 'अनुष्ठान:' : 'Ritual:'}</strong>{' '}
                              {prasnaPayload.parihara.ritual}
                            </p>
                          )}
                          <p className="text-xs italic mt-1">{prasnaPayload.parihara.note}</p>
                        </AlertDescription>
                      </Alert>
                    )}

                    <p className="text-xs text-slate-500 italic">{result.reference}</p>
                  </TabsContent>

                  {/* Classical tab */}
                  <TabsContent value="classical" className="space-y-4 mt-4">
                    {classicalAnswer ? (
                      <div className="space-y-6">
                        {/* Section 1: Direct Answer */}
                        <div className="rounded-lg border bg-gradient-to-br from-amber-50 to-orange-50/20 p-4">
                          <h4 className="font-bold text-amber-900 mb-2 flex items-center gap-2">
                            <BookOpen className="w-5 h-5 text-amber-700" />
                            {isHi
                              ? '१. प्रत्यक्ष उत्तर (संभाव्यता)'
                              : '1. Direct Answer (Probability Frame)'}
                          </h4>
                          <p className="text-slate-800 leading-relaxed font-semibold">
                            {hindiLike
                              ? classicalAnswer.directAnswer.hi
                              : classicalAnswer.directAnswer.en}
                          </p>
                          <div className="mt-3 flex gap-2 flex-wrap">
                            <Badge variant="secondary">
                              {isHi ? 'विश्वास स्तर: ' : 'Confidence: '}
                              {classicalAnswer.directAnswer.confidence.toUpperCase()}
                            </Badge>
                            <Badge
                              variant="outline"
                              className="border-amber-500 text-amber-700 bg-amber-50"
                            >
                              {isHi ? 'संभाव्यता: ' : 'Probability: '}
                              {hindiLike
                                ? classicalAnswer.directAnswer.probabilityLabel.hi
                                : classicalAnswer.directAnswer.probabilityLabel.en}
                            </Badge>
                          </div>
                        </div>

                        {/* Section 2: Astrological Reasoning */}
                        <div className="rounded-lg border bg-white p-4">
                          <h4 className="font-bold text-amber-900 mb-2 flex items-center gap-2">
                            <MessageSquareQuote className="w-5 h-5 text-amber-700" />
                            {isHi
                              ? '२. ज्योतिषीय तर्क एवं शास्त्रीय प्रमाण'
                              : '2. Astrological Reasoning & Classical Sources'}
                          </h4>
                          <p className="text-slate-700 leading-relaxed mb-4">
                            {hindiLike ? classicalAnswer.reasoning.hi : classicalAnswer.reasoning.en}
                          </p>
                          <div className="space-y-3">
                            <p className="text-sm font-semibold text-slate-800">
                              {isHi ? 'शास्त्रीय सूत्र:' : 'Classical Rules Applied:'}
                            </p>
                            <div className="grid gap-3">
                              {classicalAnswer.reasoning.classicalRules.map((rule, idx) => (
                                <div key={idx} className="p-3 bg-slate-50 rounded border text-xs">
                                  <span className="font-bold text-amber-800 block mb-1">
                                    {rule.source}
                                  </span>
                                  <p className="text-slate-600 mb-1">
                                    <strong>Rule:</strong> {rule.rule}
                                  </p>
                                  <p className="text-slate-800">
                                    <strong>Application:</strong> {rule.application}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Section 3: Timing Windows */}
                        <div className="rounded-lg border bg-white p-4">
                          <h4 className="font-bold text-amber-900 mb-2 flex items-center gap-2">
                            <Calendar className="w-5 h-5 text-amber-700" />
                            {isHi
                              ? '३. अनुकूल समय सीमा (गोचर एवं दशा)'
                              : '3. Auspicious Timing Windows (Transit + Dasha)'}
                          </h4>
                          <div className="grid md:grid-cols-2 gap-4 mt-2">
                            {classicalAnswer.timing.windows.map((win, idx) => (
                              <div
                                key={idx}
                                className="p-3 bg-amber-50/50 rounded border border-amber-100"
                              >
                                <span className="font-bold text-amber-900 block">{win.label}</span>
                                <p className="text-sm text-slate-700 mt-1">{win.basis}</p>
                                <Badge className="mt-2" variant="outline">
                                  {isHi ? 'विश्वास: ' : 'Confidence: '}
                                  {win.confidence}
                                </Badge>
                              </div>
                            ))}
                          </div>
                          <div className="mt-4 text-xs text-rose-800">
                            <strong>{isHi ? 'वर्जित समय सीमा:' : 'Periods to Avoid:'}</strong>
                            <ul className="list-disc pl-4 mt-1 space-y-1">
                              {classicalAnswer.timing.avoidPeriods.map((p, i) => (
                                <li key={i}>{p}</li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        {/* Section 4: Cautions */}
                        <div className="rounded-lg border border-rose-200 bg-rose-50/10 p-4">
                          <h4 className="font-bold text-rose-900 mb-2 flex items-center gap-2">
                            <AlertCircle className="w-5 h-5 text-rose-600" />
                            {isHi
                              ? '४. जोखिम और चेतावनियां'
                              : '4. Risks & Cautions (Non-Fatalistic)'}
                          </h4>
                          <ul className="list-disc pl-5 text-slate-700 text-sm space-y-1 mb-3">
                            {classicalAnswer.risks.cautions.map((c, i) => (
                              <li key={i}>{c}</li>
                            ))}
                          </ul>
                          <p className="text-xs text-slate-500 italic border-t pt-2">
                            {classicalAnswer.risks.antiHarmNote}
                          </p>
                        </div>

                        {/* Section 5: Remedies */}
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50/10 p-4">
                          <h4 className="font-bold text-emerald-950 mb-2 flex items-center gap-2">
                            <HeartHandshake className="w-5 h-5 text-emerald-600" />
                            {isHi
                              ? '५. व्यावहारिक क्रियाएं एवं वैदिक उपाय'
                              : '5. Practical Actions & Vedic Remedies'}
                          </h4>
                          <div className="space-y-3">
                            <div>
                              <p className="text-xs font-semibold text-slate-800 mb-1">
                                {isHi ? 'व्यावहारिक सुझाव:' : 'Practical Actions:'}
                              </p>
                              <ul className="list-disc pl-5 text-slate-700 text-sm space-y-1">
                                {classicalAnswer.remedies.actions.map((act, i) => (
                                  <li key={i}>{act}</li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-slate-800 mb-1">
                                {isHi ? 'वैदिक उपाय (वैकल्पिक):' : 'Vedic Remedies (Optional):'}
                              </p>
                              <div className="grid gap-2">
                                {classicalAnswer.remedies.optionalRemedies.map((rem, idx) => (
                                  <div
                                    key={idx}
                                    className="p-2 bg-emerald-50/40 rounded border border-emerald-100 text-xs"
                                  >
                                    <span className="font-semibold text-emerald-950 block capitalize">
                                      {rem.type}
                                    </span>
                                    <p className="text-slate-800 mt-0.5">{rem.description}</p>
                                    <span className="text-slate-500 text-[10px] block mt-0.5">
                                      Source: {rem.source}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <p className="text-[10px] text-slate-400 border-t pt-2">
                              {classicalAnswer.remedies.disclaimer}
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div
                        role="status"
                        aria-live="polite"
                        className="space-y-4"
                      >
                        <LoadingSkeleton variant="card" rows={3} />
                        <LoadingSkeleton variant="card" rows={5} />
                        <LoadingSkeleton variant="card" rows={4} />
                        <LoadingSkeleton variant="card" rows={3} />
                        <LoadingSkeleton variant="card" rows={4} />
                      </div>
                    )}
                  </TabsContent>

                  {/* Indicators tab */}
                  <TabsContent value="indicators" className="space-y-2 mt-4">
                    {result.verdict.indicators.map((ind, i) => (
                      <div
                        key={i}
                        className={`rounded-lg border p-3 flex items-start justify-between ${
                          ind.weight > 0
                            ? 'bg-emerald-50 border-emerald-200'
                            : ind.weight < 0
                              ? 'bg-rose-50 border-rose-200'
                              : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex-1">
                          <p className="text-xs uppercase tracking-wide text-slate-500">
                            {ind.name}
                          </p>
                          <p className={`text-sm ${isHi ? 'font-hindi' : ''}`}>
                            {hindiLike ? ind.detail.hi : ind.detail.en}
                          </p>
                        </div>
                        <Badge
                          variant={
                            ind.weight > 0
                              ? 'default'
                              : ind.weight < 0
                                ? 'destructive'
                                : 'secondary'
                          }
                        >
                          {ind.weight > 0 ? `+${ind.weight}` : ind.weight}
                        </Badge>
                      </div>
                    ))}
                  </TabsContent>

                  {/* Chart tab — PrashnaKundaliChart */}
                  <TabsContent value="chart" className="mt-4">
                    <Suspense
                      fallback={
                        <div role="status" aria-label={isHi ? 'कुंडली लोड हो रही है' : 'Loading chart'}>
                          <div className="space-y-3 p-2">
                            <div className="h-4 w-1/3 rounded bg-muted animate-pulse" />
                            <div className="h-48 w-full rounded bg-muted animate-pulse" />
                            <div className="h-3 w-2/3 rounded bg-muted animate-pulse" />
                          </div>
                        </div>
                      }
                    >
                      <PrashnaKundaliChart
                        questionTime={questionTime}
                        questionLat={chartLat}
                        questionLon={chartLon}
                        question={question}
                        lang={isHi ? 'hi' : 'en'}
                      />
                    </Suspense>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>

            {HOUSE_QUESTIONS.filter(house => house.house === result.category.house).map(house => (
              <div key={house.house} className="rounded-md border p-3 text-sm">
                <h3 className="font-medium">{L('How to read this topic', 'इस विषय के फलादेश को कैसे पढ़ें')}</h3>
                <p className="mt-1 text-muted-foreground">{L(house.distinction.en, house.distinction.hi)}</p>
              </div>
            ))}
            {/* 🔮 SECTION 3d: Deep Subjective Analysis (13-Layer Convergence) 🔮 */}
            {classicalAnswer && <EnhancedAnalysisPanel answer={classicalAnswer} isHi={isHi} />}

            {/* ── SECTION 3b: Prasna Marga Classical Meters (five-step extras) ── */}
            {gulikaKala && pranaksharaDetail && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                <PrasnaMargaMeters
                  tarabala={prasnaTarabala}
                  chandraBala={chandraBala}
                  gulikaKala={gulikaKala}
                  pranakshara={pranaksharaDetail}
                  isHi={isHi}
                />
              </motion.div>
            )}

            {/* ── SECTION 3c: Santhana Prasna (Ch.18) — shown for progeny questions ── */}
            {isProgenyQuestion && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                <div className="mb-2 flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs">
                    {isHi ? 'प्रश्न मार्ग अध्याय १८' : 'Prasna Marga Chapter 18'}
                  </Badge>
                  <span className="text-xs text-slate-500">
                    {isHi
                      ? '— संतान प्रश्न विस्तृत विश्लेषण'
                      : '— Santhana Prasna detailed analysis'}
                  </span>
                </div>
                <ProgenyAnalysisCard isHi={isHi} />
              </motion.div>
            )}
          </motion.div>
        )}

        {/* ── SECTION 4: Reading History (localStorage, last 15) ── */}
        <div className="mt-8">
          <PrasnaReadingHistory
            key={historyKey}
            isHi={isHi}
            onReload={() => setHistoryKey(k => k + 1)}
          />
        </div>
      </div>
    </div>
  );
};

export default QuestionPage;

/**
 * Birth-Time Rectification Page (Feature 1)
 *
 * Lets the user supply a birth date, an approximate time, the birth place, and
 * 1–5 known life events. Scans ±240 minutes around the approximate time and
 * ranks candidate birth times by how well the active Vimshottari lords match
 * the classical significators for each event.
 *
 * The chosen ("Use this time") candidate is stored in component state so the
 * user can copy it or forward it to other pages (e.g. the horary KP column).
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPin, Sparkles, CheckCircle2 } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import EnhancedLanguageToggle from '@/components/EnhancedLanguageToggle';
import { type SupportedLanguage } from '@/services/multiLanguageService';
import {
  rectifyBirthTime,
  type EventType,
  type LifeEvent,
  type RectificationResult,
  type RectifiedCandidate,
} from '@/services/birthTimeRectificationService';

// ─── Event type catalogue ─────────────────────────────────────────────────────

const EVENT_TYPES: { value: EventType; en: string; hi: string }[] = [
  { value: 'marriage',          en: 'Marriage',          hi: 'विवाह' },
  { value: 'firstJob',          en: 'First Job',         hi: 'पहली नौकरी' },
  { value: 'parentDeath',       en: 'Parent Death',      hi: 'माता/पिता का देहांत' },
  { value: 'childBirth',        en: 'Child Birth',       hi: 'संतान जन्म' },
  { value: 'accident',          en: 'Accident',          hi: 'दुर्घटना' },
  { value: 'foreignTravel',     en: 'Foreign Travel',    hi: 'विदेश यात्रा' },
  { value: 'propertyPurchase',  en: 'Property Purchase', hi: 'संपत्ति क्रय' },
  { value: 'divorce',           en: 'Divorce',           hi: 'तलाक' },
];

const MAX_EVENTS = 5;

interface EventRow {
  date:      string;
  eventType: EventType;
}

const CONFIDENCE_STYLES: Record<RectifiedCandidate['confidenceLevel'], string> = {
  high:   'bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-300',
  medium: 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900/30 dark:text-yellow-300',
  low:    'bg-red-100 text-red-800 border-red-300 dark:bg-red-900/30 dark:text-red-300',
};

const BirthTimeRectificationPage = () => {
  const [lang, setLang] = useState<SupportedLanguage>('en');
  const isHi = lang === 'hi';

  const [birthDate, setBirthDate] = useState('1999-10-08');
  const [approximateTime, setApproximateTime] = useState('07:43');
  const [place, setPlace] = useState('Udaipur, Rajasthan');
  const [lat, setLat] = useState('24.58');
  const [lon, setLon] = useState('73.68');
  const [tz, setTz] = useState('Asia/Kolkata');
  const [events, setEvents] = useState<EventRow[]>([{ date: '', eventType: 'marriage' }]);

  const [result, setResult] = useState<RectificationResult | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const addEvent = () => {
    if (events.length >= MAX_EVENTS) return;
    setEvents(prev => [...prev, { date: '', eventType: 'marriage' }]);
  };

  const removeEvent = (index: number) => {
    setEvents(prev => prev.filter((_, i) => i !== index));
  };

  const updateEvent = (index: number, patch: Partial<EventRow>) => {
    setEvents(prev => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const handleSubmit = () => {
    setError(null);
    setResult(null);
    setSelectedTime(null);

    const lifeEvents: LifeEvent[] = events
      .filter(row => row.date)
      .map(row => ({ date: row.date, eventType: row.eventType }));

    if (!birthDate || !approximateTime) {
      setError(isHi ? 'जन्म तिथि और समय आवश्यक है।' : 'Birth date and approximate time are required.');
      return;
    }

    try {
      const res = rectifyBirthTime(
        birthDate,
        approximateTime,
        { lat: parseFloat(lat), lon: parseFloat(lon), tz },
        lifeEvents,
      );
      setResult(res);
    } catch (err) {
      setError((err as Error).message ?? 'Rectification failed.');
    }
  };

  const handleCopy = async (time: string) => {
    setSelectedTime(time);
    try {
      await navigator.clipboard.writeText(`${birthDate} ${time} — ${place}`);
    } catch {
      /* clipboard may be unavailable — selection state is still stored */
    }
  };

  return (
    <>
      <SEO
        title="Birth Time Rectification"
        description="Rectify an uncertain birth time by matching known life events against Vimshottari dasha significators."
        keywords="birth time rectification, dasha, vimshottari, jyotish, kundli rectification"
        canonical="/birth-time-rectification"
      />
      <div className="min-h-screen bg-background text-foreground">
        <header className="border-b border-border bg-card">
          <div className="container max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Clock className="h-6 w-6 text-primary" aria-hidden="true" />
              <div>
                <h1 className={`text-xl font-bold ${isHi ? 'font-hindi' : ''}`}>
                  {isHi ? 'जन्म समय संशोधन' : 'Birth Time Rectification'}
                </h1>
                <p className={`text-xs text-muted-foreground ${isHi ? 'font-hindi' : ''}`}>
                  {isHi
                    ? 'जीवन-घटनाओं से दशा मिलाकर समय-संशोधन'
                    : 'Match life events to dasha periods'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/" className="text-sm text-primary underline underline-offset-2">
                {isHi ? 'होम' : 'Home'}
              </Link>
              <EnhancedLanguageToggle
                currentLang={lang}
                onChange={setLang}
                showRegion={false}
                autoDetect={false}
              />
            </div>
          </div>
        </header>

        <main className="container max-w-4xl mx-auto px-4 py-8 space-y-6">
          {/* Birth details */}
          <section className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-4">
            <h2 className="flex items-center gap-2 font-semibold">
              <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
              {isHi ? 'जन्म विवरण' : 'Birth Details'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="btr-date">{isHi ? 'जन्म तिथि' : 'Birth Date'}</Label>
                <Input id="btr-date" type="date" value={birthDate} onChange={e => setBirthDate(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="btr-time">{isHi ? 'अनुमानित समय' : 'Approximate Time'}</Label>
                <Input id="btr-time" type="time" value={approximateTime} onChange={e => setApproximateTime(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor="btr-place">{isHi ? 'जन्म स्थान' : 'Place of Birth'}</Label>
                <Input id="btr-place" type="text" value={place} onChange={e => setPlace(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="btr-lat">{isHi ? 'अक्षांश' : 'Latitude'}</Label>
                <Input id="btr-lat" type="number" step="0.01" value={lat} onChange={e => setLat(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="btr-lon">{isHi ? 'रेखांश' : 'Longitude'}</Label>
                <Input id="btr-lon" type="number" step="0.01" value={lon} onChange={e => setLon(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor="btr-tz">{isHi ? 'समय क्षेत्र' : 'Timezone'}</Label>
                <Input id="btr-tz" type="text" value={tz} onChange={e => setTz(e.target.value)} />
              </div>
            </div>
          </section>

          {/* Life events */}
          <section className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-semibold">
                <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                {isHi ? 'जीवन घटनाएँ' : 'Life Events'}
              </h2>
              <Button
                variant="outline"
                size="sm"
                onClick={addEvent}
                disabled={events.length >= MAX_EVENTS}
              >
                {isHi ? '+ घटना जोड़ें' : '+ Add Event'}
              </Button>
            </div>

            <div className="space-y-3">
              {events.map((row, i) => (
                <div key={i} className="flex flex-col sm:flex-row gap-2 sm:items-end">
                  <div className="flex flex-col gap-1.5 flex-1">
                    <Label htmlFor={`btr-ev-date-${i}`}>{isHi ? 'तिथि' : 'Date'}</Label>
                    <Input
                      id={`btr-ev-date-${i}`}
                      type="date"
                      value={row.date}
                      onChange={e => updateEvent(i, { date: e.target.value })}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5 flex-1">
                    <Label htmlFor={`btr-ev-type-${i}`}>{isHi ? 'घटना प्रकार' : 'Event Type'}</Label>
                    <select
                      id={`btr-ev-type-${i}`}
                      value={row.eventType}
                      onChange={e => updateEvent(i, { eventType: e.target.value as EventType })}
                      className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    >
                      {EVENT_TYPES.map(t => (
                        <option key={t.value} value={t.value}>
                          {isHi ? t.hi : t.en}
                        </option>
                      ))}
                    </select>
                  </div>
                  {events.length > 1 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeEvent(i)}
                      aria-label={isHi ? 'घटना हटाएँ' : 'Remove event'}
                    >
                      ✕
                    </Button>
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <Button onClick={handleSubmit}>
                {isHi ? 'संशोधन करें' : 'Rectify Time'}
              </Button>
            </div>

            {error && (
              <p className="text-sm text-destructive" role="alert">{error}</p>
            )}
          </section>

          {/* Results */}
          {result && (
            <section className="space-y-4" aria-live="polite">
              <div className="flex items-center gap-2">
                <h2 className="font-semibold">{isHi ? 'श्रेष्ठ संभावित समय' : 'Top Candidate Times'}</h2>
                <span className="text-xs text-muted-foreground">
                  {isHi
                    ? `स्कैन विंडो: ±${result.scanWindowMinutes / 2} मिनट`
                    : `Scan window: ±${result.scanWindowMinutes / 2} min`}
                </span>
              </div>

              {result.topCandidates.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {isHi ? 'कोई उम्मीदवार नहीं मिला।' : 'No candidates found.'}
                </p>
              ) : (
                <div className="space-y-3">
                  {result.topCandidates.map((candidate, i) => (
                    <div
                      key={`${candidate.birthTime}-${i}`}
                      className="bg-card border border-border rounded-xl p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-3">
                          <span className="text-xl font-bold text-foreground">{candidate.birthTime}</span>
                          <Badge variant="outline" className={CONFIDENCE_STYLES[candidate.confidenceLevel]}>
                            {candidate.confidenceLevel.toUpperCase()}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {isHi ? 'स्कोर' : 'Score'}: {candidate.score}/{candidate.maxPossibleScore}
                          </span>
                        </div>
                        <Button
                          variant={selectedTime === candidate.birthTime ? 'secondary' : 'outline'}
                          size="sm"
                          onClick={() => void handleCopy(candidate.birthTime)}
                        >
                          {selectedTime === candidate.birthTime ? (
                            <>
                              <CheckCircle2 className="h-4 w-4 mr-1" />
                              {isHi ? 'चयनित' : 'Selected'}
                            </>
                          ) : (
                            isHi ? 'यह समय चुनें' : 'Use this time'
                          )}
                        </Button>
                      </div>

                      {candidate.matchedEvents.length > 0 && (
                        <div className="space-y-1">
                          <div className="text-xs font-medium text-muted-foreground">
                            {isHi ? 'मेल खाती घटनाएँ' : 'Matched events'}
                          </div>
                          <ul className="space-y-1">
                            {candidate.matchedEvents.map((m, j) => (
                              <li key={j} className="text-xs text-muted-foreground">
                                <span className="text-foreground">{m.event.date}</span>{' · '}
                                {EVENT_TYPES.find(t => t.value === m.event.eventType)?.[isHi ? 'hi' : 'en'] ?? m.event.eventType}
                                {' → '}
                                <span className="text-primary">{m.matchedLord}</span>
                                {' ('}
                                {m.expectedLords.join(', ')}
                                {')'}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {selectedTime && (
                <div className="bg-muted/40 border border-border rounded-xl p-4 text-sm">
                  {isHi ? 'चयनित जन्म समय: ' : 'Selected birth time: '}
                  <span className="font-semibold">{birthDate} {selectedTime}</span>
                  {' — '}{place}
                </div>
              )}
            </section>
          )}
        </main>
      </div>
    </>
  );
};

export default BirthTimeRectificationPage;

import { useMemo, useState } from 'react';
import type { SupportedLanguage } from '@/services/multiLanguageService';
import LalKitabView, { type LalKitabViewProps } from '@/components/lalKitab/LalKitabView';
import { useLalKitabChart, type LalKitabBirthInput } from '@/services/lalKitab/useLalKitabChart';
import { resolveRemedyChain, type RemedyChain } from '@/services/lalKitab/lalKitabResolve';

const EMPTY_CHAIN: RemedyChain = { steps: [] };

const LalKitabPage = () => {
  const [lang, setLang] = useState<SupportedLanguage>('en');
  const [rawBirth, setRawBirth] = useState<{ date: string; time: string } | null>(null);
  const [locationRequired, setLocationRequired] = useState(false);
  const [input, setInput] = useState<LalKitabBirthInput | null>(null);

  const { built, isCalculating } = useLalKitabChart(input);
  const chain = useMemo(
    () => (built.chart ? resolveRemedyChain(built.chart) : EMPTY_CHAIN),
    [built.chart],
  );

  const onSubmit = (data: Parameters<LalKitabViewProps['onSubmit']>[0]) => {
    const coords = data.coordinates;
    setLocationRequired(!coords);
    if (!coords) return;
    setRawBirth({ date: data.date, time: data.time });
    setInput({ date: data.date, time: data.time, lat: coords.lat, lon: coords.lon });
  };

  const onReset = () => {
    setRawBirth(null);
    setInput(null);
  };

  return (
    <LalKitabView
      lang={lang}
      onLangChange={setLang}
      rawBirth={rawBirth}
      built={built}
      chain={chain}
      isCalculating={isCalculating}
      onSubmit={onSubmit}
      locationRequired={locationRequired}
      onReset={onReset}
    />
  );
};

export default LalKitabPage;

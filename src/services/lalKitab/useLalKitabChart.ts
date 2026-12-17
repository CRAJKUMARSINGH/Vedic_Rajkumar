import { useMemo } from 'react';
import { useChartCalculation } from '@/hooks/useChartCalculation';
import { buildFromEngine, type BuildResult } from './fromChart';

export interface LalKitabBirthInput {
  readonly date: string;
  readonly time: string;
  readonly lat: number;
  readonly lon: number;
}

export interface LalKitabChartState {
  readonly built: BuildResult;
  readonly isCalculating: boolean;
  readonly hasInput: boolean;
}

const EMPTY: BuildResult = { chart: null, unresolved: [] };

/** Adapt the engine's sidereal positions to the Lal Kitab frame. */
export function useLalKitabChart(input: LalKitabBirthInput | null): LalKitabChartState {
  const { data, isCalculating } = useChartCalculation(input);
  const planets = data.planetaryPositions?.planets;
  const built = useMemo(
    () => (input && planets?.length ? buildFromEngine(planets) : EMPTY),
    [input, planets],
  );

  return { built, isCalculating: Boolean(isCalculating), hasInput: input !== null };
}

// SPDX-License-Identifier: MIT
/**
 * interpretationLayer.test.ts — reference isolation and PII safety
 * for the ArudhaFacts interpretation layer.
 */
import { describe, it, expect } from 'vitest';
import { buildArudhaFacts, type ArudhaFacts } from '@/services/answerCard/arudhaFacts';
import { analyzeJaimini, type JaiminiPlanet } from '@/services/jaiminiService';

function planetAt(name: string, rashiIndex: number): JaiminiPlanet {
  return { name, rashiIndex, degrees: 10, house: (rashiIndex % 12) + 1 };
}

function makeAnalysis(planets: JaiminiPlanet[], asc = 0) {
  return analyzeJaimini(planets, asc, 1990);
}

describe('ArudhaFacts reference isolation', () => {
  it('arudhaFacts is a new object — not the same reference as any part of analysis', () => {
    const planets = [
      planetAt('Mars', 0), planetAt('Venus', 1), planetAt('Mercury', 2),
      planetAt('Moon', 3), planetAt('Sun', 4), planetAt('Jupiter', 8), planetAt('Saturn', 9),
    ];
    const analysis = makeAnalysis(planets);
    const facts = buildArudhaFacts(analysis);
    // Not the same reference as analysis itself or any sub-object
    expect(facts).not.toBe(analysis);
    expect(facts).not.toBe(analysis.arudhaMetrics);
    expect(facts).not.toBe(analysis.padaLagna);
  });

  it('buildArudhaFacts does not mutate the analysis object', () => {
    const planets = [
      planetAt('Mars', 0), planetAt('Venus', 1), planetAt('Mercury', 2),
      planetAt('Moon', 3), planetAt('Sun', 4), planetAt('Jupiter', 8), planetAt('Saturn', 9),
    ];
    const analysis = makeAnalysis(planets);
    const alSignBefore = analysis.padaLagna?.rashiIndex;
    const metricsBefore = { ...analysis.arudhaMetrics };
    buildArudhaFacts(analysis);
    expect(analysis.padaLagna?.rashiIndex).toBe(alSignBefore);
    expect(analysis.arudhaMetrics.retentionScore).toBe(metricsBefore.retentionScore);
  });
});

describe('ArudhaFacts shape', () => {
  it('returns valid shape when AL can be computed', () => {
    const planets = [
      planetAt('Mars', 0), planetAt('Venus', 1), planetAt('Mercury', 2),
      planetAt('Moon', 3), planetAt('Sun', 4), planetAt('Jupiter', 8), planetAt('Saturn', 9),
    ];
    const facts: ArudhaFacts = buildArudhaFacts(makeAnalysis(planets));
    expect(typeof facts.planetsInAl).toBe('number');
    expect(typeof facts.retentionScore).toBe('number');
    expect(Array.isArray(facts.firedRules)).toBe(true);
    expect(facts.retentionScore).toBeGreaterThanOrEqual(-1);
    expect(facts.retentionScore).toBeLessThanOrEqual(1);
  });

  it('returns null alSign and empty arrays when AL lord is missing', () => {
    // Empty planet list → no lord found → padaLagna will be null
    const facts = buildArudhaFacts(makeAnalysis([]));
    expect(facts.alSign).toBeNull();
    expect(facts.firedRules).toHaveLength(0);
    expect(facts.planetsInAlNames).toHaveLength(0);
  });
});

describe('No PII fields in ArudhaFacts', () => {
  const PII_KEYS = ['dob', 'tob', 'place', 'lat', 'lon', 'tz', 'tz_defaulted'];

  it('ArudhaFacts contains no raw birth fields', () => {
    const planets = [
      planetAt('Mars', 0), planetAt('Venus', 1), planetAt('Mercury', 2),
      planetAt('Moon', 3), planetAt('Sun', 4), planetAt('Jupiter', 8), planetAt('Saturn', 9),
    ];
    const facts = buildArudhaFacts(makeAnalysis(planets));
    const json = JSON.stringify(facts);
    for (const key of PII_KEYS) {
      expect(json, `ArudhaFacts contains PII key: ${key}`).not.toContain(`"${key}"`);
    }
  });
});

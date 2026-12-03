/**
 * hindiFullPipeline.test.ts
 *
 * Gap #9 — bilingual rendering, full pipeline.
 *
 * Existing coverage: hindi.test.ts verifies the gloss engine in isolation;
 * langParity.test.ts verifies the answerCardBuilder emits both lang fields.
 * Missing: no test verifies that the RENDERED output (renderAnswerMarkdown)
 * actually contains Devanagari when lang='hi', and English prose when
 * lang='en', using the same jatak and same pipeline entry point.
 *
 * This closes that gap. It does not duplicate the gloss-engine tests — it
 * tests the integration at the boundary that consumers (the app UI, the API
 * endpoint, and the emitter script) all call.
 */
import { describe, it, expect } from 'vitest';
import { resolveJatak } from '@/lib/jataks/resolveJatak';
import { buildAnswerCard } from '@/services/answerCard/answerCardBuilder';
import { renderAnswerMarkdown } from '@/services/answerCard/answerCardRender';

const JATAK_NAME = 'Priyansh Singh Chauhan';
const AS_OF = '2026-01-01';
const TOPIC = ['career'] as const;
const DEVANAGARI = /[\u0900-\u097F]/;

describe('bilingual rendering — full pipeline (buildAnswerCard → renderAnswerMarkdown)', () => {
  it('Hindi card markdown contains Devanagari characters', () => {
    const jatak = resolveJatak(JATAK_NAME);
    expect(jatak).not.toBeNull();
    const card = buildAnswerCard(jatak!, 'career', [...TOPIC], 'hi', AS_OF);
    const md = renderAnswerMarkdown(card);
    expect(md).toMatch(DEVANAGARI);
  });

  it('English card markdown does not contain Devanagari in the main verdict line', () => {
    const jatak = resolveJatak(JATAK_NAME);
    expect(jatak).not.toBeNull();
    const card = buildAnswerCard(jatak!, 'career', [...TOPIC], 'en', AS_OF);
    const md = renderAnswerMarkdown(card);
    // The first non-empty line (direct answer) must be ASCII/Latin for English.
    const firstContentLine = md.split('\n').find(l => l.trim().length > 0) ?? '';
    expect(firstContentLine).not.toMatch(DEVANAGARI);
  });

  it('Hindi and English cards for the same subject produce different markdown', () => {
    const jatak = resolveJatak(JATAK_NAME)!;
    const hi = renderAnswerMarkdown(buildAnswerCard(jatak, 'career', [...TOPIC], 'hi', AS_OF));
    const en = renderAnswerMarkdown(buildAnswerCard(jatak, 'career', [...TOPIC], 'en', AS_OF));
    expect(hi).not.toBe(en);
  });

  it('Hindi card markdown does not contain the string "undefined"', () => {
    const jatak = resolveJatak(JATAK_NAME)!;
    const md = renderAnswerMarkdown(buildAnswerCard(jatak, 'career', [...TOPIC], 'hi', AS_OF));
    expect(md).not.toContain('undefined');
    expect(md).not.toContain('null');
  });

  it('English card markdown does not contain the string "undefined"', () => {
    const jatak = resolveJatak(JATAK_NAME)!;
    const md = renderAnswerMarkdown(buildAnswerCard(jatak, 'career', [...TOPIC], 'en', AS_OF));
    expect(md).not.toContain('undefined');
    expect(md).not.toContain('null');
  });
});

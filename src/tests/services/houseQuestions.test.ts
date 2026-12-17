import { describe, expect, it } from 'vitest';
import { toRomanHindi } from '@/lib/hinglish';
import { HOUSE_QUESTIONS } from '@/lib/intake/houseQuestions';
import { classifyQuestionDetailed } from '@/services/questionAnalysisService';

describe('twelve-house question guide', () => {
  it('covers every house in canonical order', () => {
    expect(HOUSE_QUESTIONS.map(entry => entry.house)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
  });

  it.each(HOUSE_QUESTIONS)('routes prompts for house $house in three display languages', entry => {
    for (const prompt of entry.prompts) {
      for (const text of [prompt.en, prompt.hi, toRomanHindi(prompt.hi)]) {
        expect(classifyQuestionDetailed(text).house, text).toBe(entry.house);
      }
    }
  });

  it.each([
    ['Could a short trip give me a fresh perspective?', 3],
    ['Is a long pilgrimage practical next spring?', 9],
    ['Will the visa application take longer?', 12],
    ['What is delaying the inheritance settlement?', 8],
    ['Could my professional network open new doors?', 11],
  ])('classifies related wording: %s', (question, house) => {
    expect(classifyQuestionDetailed(question).house).toBe(house);
  });
});

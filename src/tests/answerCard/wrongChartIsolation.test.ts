/**
 * wrongChartIsolation.test.ts
 *
 * Gap #5 — wrong-chart answer prevention.
 *
 * The confidentiality standing order (AGENTS.md) requires that one subject's
 * card is never served to a different subject. This test verifies the structural
 * property at the service layer: two distinct jataks must produce distinct
 * slugs, distinct jatak_ids, and distinct card content. If a future change to
 * resolveJatak or buildAnswerCard collapses two records into one, every
 * assertion here fails loudly.
 *
 * Independent oracle: the assertions use the resolver's public API and check
 * structural properties (inequality), not the computed astrology values, so
 * the same code cannot generate both the input and the expected output.
 */
import { describe, it, expect } from 'vitest';
import { resolveJatak, slugify } from '@/lib/jataks/resolveJatak';
import { buildAnswerCard } from '@/services/answerCard/answerCardBuilder';

// Two real jataks that must never be confused with each other.
const NAME_A = 'Priyansh Singh Chauhan';
const NAME_B = 'Vishwaraj Singh Chauhan';

describe('wrong-chart isolation — two distinct jataks', () => {
  it('resolveJatak returns two distinct records', () => {
    const a = resolveJatak(NAME_A);
    const b = resolveJatak(NAME_B);
    expect(a).not.toBeNull();
    expect(b).not.toBeNull();
    expect(a!.id).not.toBe(b!.id);
    expect(a!.name).not.toBe(b!.name);
  });

  it('slugs are distinct', () => {
    const slugA = slugify(NAME_A);
    const slugB = slugify(NAME_B);
    expect(slugA).not.toBe(slugB);
  });

  it('buildAnswerCard produces cards with different subject slugs', () => {
    const a = resolveJatak(NAME_A)!;
    const b = resolveJatak(NAME_B)!;
    const cardA = buildAnswerCard(a, 'career', ['career'], 'en', '2026-01-01');
    const cardB = buildAnswerCard(b, 'career', ['career'], 'en', '2026-01-01');
    expect(cardA.subject.slug).not.toBe(cardB.subject.slug);
  });

  it('buildAnswerCard produces cards with different jatak_ids', () => {
    const a = resolveJatak(NAME_A)!;
    const b = resolveJatak(NAME_B)!;
    const cardA = buildAnswerCard(a, 'career', ['career'], 'en', '2026-01-01');
    const cardB = buildAnswerCard(b, 'career', ['career'], 'en', '2026-01-01');
    expect(cardA.subject.jatak_id).not.toBe(cardB.subject.jatak_id);
  });

  it('provenance card_hash differs between the two subjects', () => {
    const a = resolveJatak(NAME_A)!;
    const b = resolveJatak(NAME_B)!;
    const cardA = buildAnswerCard(a, 'career', ['career'], 'en', '2026-01-01');
    const cardB = buildAnswerCard(b, 'career', ['career'], 'en', '2026-01-01');
    // A card_hash collision between two different subjects would mean the
    // answer-serving layer could hand out the wrong card.
    expect(cardA.provenance.card_hash).not.toBe(cardB.provenance.card_hash);
  });

  it("a card built for A does not contain B's name in subject", () => {
    const a = resolveJatak(NAME_A)!;
    const cardA = buildAnswerCard(a, 'career', ['career'], 'en', '2026-01-01');
    expect(cardA.subject.name).toBe(NAME_A);
    expect(cardA.subject.name).not.toBe(NAME_B);
  });
});

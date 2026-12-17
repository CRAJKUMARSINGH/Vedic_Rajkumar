/**
 * AnswerCard.types.ts — the strict-TS schema for a precomputed answer card.
 *
 * Design rule, non-negotiable: `direct_answer` is field #1. An AI (or a
 * consumer) reads the verdict and stops; `provenance` explains how the app
 * arrived there without being forced into the reply.
 */

import type { VerdictType } from '@/services/conclusiveJatakJudgmentService';
import type { ComposedAnswer } from './answerComposer';

export type Topic =
  | 'health' | 'house_construction' | 'career' | 'marriage' | 'finance' | 'business';
export type Lang = 'hi' | 'en';
export type Band = 'excellent' | 'good' | 'average' | 'caution' | 'avoid';

export const ALL_TOPICS: readonly Topic[] = [
  'health',
  'house_construction',
  'career',
  'marriage',
  'finance',
  'business',
] as const;

/**
 * Every language a card is emitted in. Locale standing rule (AGENTS.md): every
 * generated artifact exists in both, named `<name>.<lang>.<ext>`, with the
 * default locale also reachable at the un-suffixed path.
 */
export const LANGUAGES: readonly Lang[] = ['hi', 'en'] as const;

/** The locale served at the un-suffixed path. */
export const DEFAULT_LANG: Lang = 'hi';

/**
 * Version of the agent-facing contract — `public/llms.txt` and
 * `public/.well-known/vedic-rajkumar.json` both advertise it. Bumping the
 * contract means bumping this constant in the same change; `guideContract.test.ts`
 * fails if the three disagree.
 *
 * 1.2 — additive: bilingual artifacts (`languages`, `default_language`,
 * per-language path templates). No field removed or renamed, so a 1.1 reader
 * still parses every card.
 *
 * 1.3 — additive: optional `composed` reading layer (verdict_line, ranked
 * decisions, why/sequence/remedy sections, verified app links). Legacy
 * cards without `composed` remain valid; readers must treat it as optional.
 *
 * 1.4 — additive: the `business` (ownership) topic, and deep-reading sections
 * riding in `composed.sections` (computed positions, aspects, divisional,
 * sudarshana-chakra, shadbala, dasha timeline, timing windows, support,
 * ownership form, risks). No field removed or renamed.
 *
 * 1.5 — additive: cards may carry an optional `arudha` section (gated by
 * ARUDHA_IMAGE_AXIS flag) with `firedRules`, `retentionScore`, and `alSign`.
 * All rules carry `verified: false` until pandit sign-off. No field removed
 * or renamed; a 1.4 reader ignores the new section.
 */
export const ANSWER_CONTRACT_VERSION = '1.5';

/** 1:1 from the engine's VerdictType — no meaning invented. */
export const BAND_FROM_VERDICT: Record<VerdictType, Band> = {
  DELIVERING: 'good',
  CONDITIONAL: 'average',
  DELAYED: 'caution',
  BLOCKED: 'avoid',
};

export const BAND_WORD: Record<Band, { en: string; hi: string }> = {
  excellent: { en: 'excellent', hi: 'उत्तम' },
  good: { en: 'good', hi: 'अनुकूल' },
  average: { en: 'average', hi: 'सामान्य' },
  caution: { en: 'caution', hi: 'सावधानी' },
  avoid: { en: 'avoid', hi: 'प्रतिकूल' },
};

export const TOPIC_LABEL: Record<Topic, { en: string; hi: string }> = {
  health: { en: 'Health & wellbeing', hi: 'स्वास्थ्य' },
  house_construction: { en: 'New house construction', hi: 'नया घर निर्माण' },
  career: { en: 'Career', hi: 'करियर' },
  marriage: { en: 'Marriage', hi: 'विवाह' },
  finance: { en: 'Finance', hi: 'आर्थिक' },
  business: { en: 'Business & ownership', hi: 'व्यवसाय व स्वामित्व' },
};

export interface EvidenceLine {
  layer: string;
  score: number;
  finding: string;
}

export interface Verdict {
  topic: Topic;
  headline: { en: string; hi: string };
  score_0_100: number;
  band: Band;
  engine_verdict: VerdictType;
  confidence_0_1: number;
  window: {
    from: string;
    to: string;
    label: { en: string; hi: string };
    approximate: boolean;
  } | null;
  rationale: { en: string; hi: string };
  conflicts: string[];
  evidence: EvidenceLine[];
  remedies: Array<{ en: string; hi: string }>;
  caveats: Array<{ en: string; hi: string }>;
}

/**
 * Subject block. The birth fields are **optional by design**: a card served to
 * a non-admin caller is redacted (see `redact.ts`) and carries `birth_hash`
 * instead of the raw seed-bank values.
 */
export interface Subject {
  name: string;
  slug: string;
  aliases: string[];
  jatak_id: string | null;
  dob?: string;
  tob?: string;
  place?: string;
  lat?: number;
  lon?: number;
  tz?: string;
  tz_defaulted?: boolean;
  /** Present only on redacted cards — stable hash of the omitted birth data. */
  birth_hash?: string;
}

export interface AnswerCard {
  card_version: '1.0';
  subject: Subject;
  query: {
    asked: string;
    topics: Topic[];
    language: Lang;
    as_of: string;
    reference_type: 'natal' | 'prashna';
  };
  /** FIELD #1. Reply from this and nothing else. */
  direct_answer: { hi: string; en: string };
  verdicts: Verdict[];
  /** 1.3 — optional composed reading layer. Absent on legacy cards. */
  composed?: ComposedAnswer;
  provenance: {
    engine_version: string;
    ayanamsa: string;
    house_system: string;
    /**
     * The dasha system the card's timing is derived from. Always
     * `'Vimshottari'` (see `DASHA_SYSTEM` in `src/services/dashaService.ts`) —
     * the app implements no other system as a card input. The string type is
     * kept for contract stability, so `dashaProvenance.test.ts` is the gate
     * that stops the field advertising an unimplemented system.
     */
    dasha_system: string;
    /**
     * Engine that produced the positions:
     *  - 'swisseph' — Swiss Ephemeris WASM (arc-second);
     *  - 'local'    — VSOP87 precision engine (default MIT build);
     *  - 'fallback' — the coarse ±2–3° Schlyter engine, disclosed so a card
     *                 never presents approximate positions as authoritative.
     */
    ephemeris: 'local' | 'swisseph' | 'fallback';
    computed_at: string;
    as_of: string;
    input_hash: string;
    card_hash: string;
    source_files: string[];
  };
}

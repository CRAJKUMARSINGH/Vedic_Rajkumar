// SPDX-License-Identifier: MIT
/**
 * recitation.ts — shared types for the Parrot voice contract.
 *
 * Every user-visible astrological claim becomes a `Recitation` or a `Refusal`.
 * No third state: blank output, `—`, `0`, or "computation failed" are defects.
 *
 * Rules:
 *   1. No `rendered` without `verse` — a claim without a source is an opinion.
 *   2. No `'definite'` confidence on a conditional rule.
 *   3. `trace` is not optional — the arithmetic must be auditable.
 *   4. `Refusal` names the reason and the nearest covered topic; never blank.
 *
 * Landing these types is Parrot Dose Week 1 (foundation). Surfaces are wired
 * in Weeks 2–8. Until then, the answer path wraps existing string output in a
 * `Recitation` shim with `verse: null, confidence: 'indicative'` to make the
 * gap visible (unflattering by design — it drives Week 4 cleanup).
 */

/** Confidence tier — must be explicit, never inferred from prose tone. */
export type Confidence = 'definite' | 'conditional' | 'indicative';

/**
 * One step in a calculation trace.
 * `file` and `line` are populated at build time where possible, or left as
 * `'runtime'` / `0` where the call depth makes static annotation impractical.
 */
export interface CalcTrace {
  step: string;
  input: unknown;
  op: string;
  output: unknown;
  file: string;
  line: number;
}

/** A verse reference — the minimum citation for a verifiable claim. */
export interface Verse {
  ref: string;      // e.g. 'BPHS 29.4-5', 'Jaimini Sutras 1.1.30-32'
  textEn: string;
  textHi: string;
}

/** Who signed off that this rule may ship. */
export interface Signer {
  name: string;
  date: string;     // ISO 8601
  scope: string;    // what exactly was reviewed
}

/** A verified or labelled claim — the parrot's atom of speech. */
export interface Recitation {
  id: string;        // stable, deterministic — e.g. 'al.occupant.jupiter.h11'
  ruleId: string;    // FK into the dictionary
  verse: Verse | null;
  signer: Signer | null;
  /** JSON-path keys into the computed fact set this recitation consumed. */
  factPath: string[];
  trace: CalcTrace[];
  confidence: Confidence;
  verified: boolean;
  rendered: { en: string; hi: string };
}

/** Why a claim was not made. Never render these as silence or blank space. */
export type Refusal =
  | {
      kind: 'not-taught';
      topic: string;
      /** Topics this build can speak to — guide the user toward them. */
      nearestCovered: string[];
    }
  | {
      kind: 'input-missing';
      field: string;
      /** What changes in the output when this field is absent. */
      effect: string;
    }
  | {
      kind: 'withheld';
      reason: 'unsigned' | 'flagged-off' | 'conflict';
    };

/** The union every answer-path surface returns. */
export type Emission = Recitation | Refusal;

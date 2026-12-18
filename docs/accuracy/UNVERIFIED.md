# Unverified layers

**This file is the inventory of everything the app computes and shows that has
not been checked against an external authority.** It is deliberately short: a
layer is listed here only while it is _deterministic but unverified_, and it
leaves the list the moment a gate exists.

The table below is **gated**. `src/tests/accuracy/unverifiedDoc.test.ts` reads it
and fails if it drifts from `UNVERIFIED_AREAS` in `src/lib/accuracyReport.ts`,
which is what the public `/accuracy` page renders at `data-testid="unverified-list"`.
So the published disclosure and this document cannot disagree.

## The list

| Area                          | Why                                                                                                                                                                                                  |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Varas (weekday)               | derived from the calendar, never cross-checked against a fixture.                                                                                                                                    |
| Vimshottari dasha dates       | computed twice by independent code and the two agree, but neither is checked against JHora.                                                                                                          |
| Yogas                         | rule-based; no external authority consulted.                                                                                                                                                         |
| Shadbala                      | a formula chain with no published worked example in the corpus.                                                                                                                                      |
| Ashtakavarga                  | same as shadbala.                                                                                                                                                                                    |
| Divisional charts (D9 and up) | inherit a verified ascendant and Moon, but their own transform is unverified.                                                                                                                        |
| Interpretation prose          | authored text; no accuracy claim applies.                                                                                                                                                            |
| Lal Kitab remedies            | house-keyed rows transcribed from one 1952 printing plus practitioner tradition; rin is a defined rule set, not a transcription.                                                                     |
| Sundara Rajan wealth rules    | a nine-test classical checklist applied to computed positions; the rule set is interpretive and its corpus audit showed most tests carry little discriminating power — no outcome validation exists. |

## Arudha Pada Interpretation Rules

- **Status:** Unverified (pending pandit sign-off — see `docs/PRASNA_GATE.md`)
- **Rules file:** `src/data/jaimini/arudhaRules.ts`
- **Convention:** `jaimini-arudha-v3-four-distance` (ADR-015)
- **Gate:** `answers:check` will fail if any rule ships with `verified: true` before sign-off

Every interpretive output in the app must be labelled **verified** or
**unverified**. A surface that renders one of the areas above carries a badge
saying so; the absence of a badge is a claim of verification and must not be made
by accident.

## Dasha systems — implemented scope

The Vimshottari row above is about _accuracy_ (dates not checked against JHora).
This table is about _scope_: which dasha systems the app implements at all. A
system that is not implemented must never be advertised as a capability, in the
UI, in documentation or in an AnswerCard's `provenance.dasha_system`.

| System                                 | Status in this repository                                                                                                          |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| **Vimshottari Dasha** (विंशोत्तरी दशा) | **Implemented** — `src/services/dashaService.ts` (120-year, 9-lord cycle). The primary forecast system.                            |
| Chara Dasha (Jaimini)                  | Implemented — `src/services/jaiminiService.ts`.                                                                                    |
| Mudda Dasha (Varshaphal)               | Implemented — `src/services/varshaphalService.ts` (annual period).                                                                 |
| Ashtottari / Yogini / Kalachakra       | **Not implemented.** Named only in a legacy type union (`vimshottariDashaService.ts`); no calculation, no dates, no output exists. |

Only `Vimshottari` is a valid AnswerCard input, so emitted cards pin
`provenance.dasha_system` to that one value (`DASHA_SYSTEM` in `dashaService.ts`),
asserted by `src/tests/answerCard/dashaProvenance.test.ts`. Re-adding any of the
unimplemented names to a public surface is a documentation lie, not a roadmap
item — it requires a calculation and a verified fixture first (see "How a layer
leaves this list" below).

## What "unverified" does and does not mean

- **Verified** means: gated against an authority that is _not this codebase_ — Swiss
  Ephemeris for the astronomical layer, per `docs/accuracy/METHODOLOGY.md`.
- **Unverified** does **not** mean "wrong". It means "no one outside this repository
  has confirmed it". A layer can be internally consistent and still unverified:
  computing the same value twice with two code paths only proves the two agree.
- Where a layer is **known to be wrong** it is called out explicitly below; that is
  a stronger statement than "unverified" and is recorded so it cannot be mistaken
  for a safe default.

## Known concrete defects under these headings

These are not "perhaps imprecise" — they are specific, reproducible divergences.
Each is pinned by a test so a fix is forced to update the test and this file
together.

| Defect                             | Where                                        | Detail                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Varga rules missing for D4/D20/D60 | `src/services/divisionalChartsService.ts`    | `calculateVargaRashi` special-cases only 2, 3, 7, 9, 12, 30. D4/D20/D60 fall through to the generic `(rashi × n + part) % 12`. For D60 this collapses to `part % 12` (60 ≡ 0 mod 12), making the divisional sign independent of the rashi. See `docs/accuracy/SHADBALA.md` and `shadbala.varga.test.ts`.                                                                                                                                                                                                                                                                  |
| Sun's required Shadbala minimum    | `src/services/shadabalaService.ts`           | `REQUIRED_RUPAS.Sun = 6.5` against BPHS's 5. Every other graha's minimum agrees. Pinned in `shadbala.corpus.test.ts`.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Sthana Bala scale                  | `src/services/shadabalaService.ts`           | Engine caps Sthana at 3.0 Rupas; the classical ceiling is 465 virupas = 7.75 Rupas. A different (simplified) model, not a rounding error.                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Non-deterministic strength fields  | `src/services/divisionalChartsService.ts`    | `shadbala.total` / `shadbala.ratio` and `overall` are seeded from `Math.random()`. Decorative only; must never be read as a Shadbala value. Not yet removed because removing them changes a rendered surface.                                                                                                                                                                                                                                                                                                                                                             |
| Shadbala approximations            | `tools/accuracy/shadabalaReference.mjs`      | Coarse Cheshta Bala (three values from the sign of speed), approximate Drik Bala, no Graha Yuddha in the oracle, natural-only friendship (not panchadha maitri). Enumerated in `docs/accuracy/SHADBALA.md`.                                                                                                                                                                                                                                                                                                                                                               |
| Fabricated SAV default             | `src/services/ashtakavargaTransitService.ts` | A **second**, parallel Ashtakavarga implementation. Called without `savScores` it falls back to `DEFAULT_SAV_SCORES`, a hard-coded `house1: 28 …` table that no chart produces — so a rendered "SAV score" is invented, not read. It also indexes the BAV arrays positionally, so its "house" labels are really rashi indices unless the lagna is Aries. The gated engine is `ashtakavargaService.ts`; the wired transit path (`dynamicTransitService.computeAshtakavargaTransitPoints`) reads it. Pinned in `ashtakavarga.invariants.test.ts` and logged as **DEF-012**. |

## How a layer leaves this list

1. A gate exists that compares the layer against a non-repository authority (or a
   published worked example), and
2. the gate runs in CI, and
3. the entry is removed from both `UNVERIFIED_AREAS` and this table in the same
   change.

Verification is per _claim_, not per _module_: a chart whose ascendant is verified
by Swiss Ephemeris does not make its yogas verified. That distinction is the whole
point of the list.

## Synthetic review suite scope

The 453-session December 2026 review checks service intake, calculation payloads,
matching factor limits, and PDF generation using synthetic inputs. The browser
attempts timed out during local navigation. The 15-chart corpus and the extended
Swiss Ephemeris validation remain separate gates. Structural checks on D1 and
divisional payloads do not expand their independently verified scope.

The review identified two source-level calculation gaps that remain open.
The primary question-analysis casting path accepts place coordinates but
does not pass them to its ephemeris calculation. The date-based Panchang path
always selects the first half of the tithi when computing Karana. The review
also replaced a fixed Abhijit timing placeholder with the existing daylight
calculation and an explicit unavailable state.

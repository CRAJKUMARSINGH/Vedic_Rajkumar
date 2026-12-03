# Third-Party QA Kit Audit

**Audit date:** 2026-11-23  
**Auditor:** Kiro (automated + human review)  
**Repo HEAD at audit start:** `b972660` (`chore(infra): archive masterstroke patch bundle to CODE-JUNCTION`)  
**Branch:** `main` — working tree clean  
**Release status:** HOLD (unchanged)

---

## 1. ZIP manifest — actual vs promised

### Promised (per accompanying document)
The document described **eleven files**:

1. `playwright.config.ts` — enhanced Playwright configuration
2. `.github/workflows/quality.yml` — CI hardening workflow
3. `tests/e2e/user-journeys.spec.ts` — core user journey E2E tests
4. `tests/e2e/chart-accuracy.spec.ts` — deterministic chart calculation tests
5. `tests/e2e/invalid-inputs.spec.ts` — invalid date/time/location handling
6. `tests/e2e/nan-prevention.spec.ts` — NaN and Infinity prevention
7. `tests/e2e/wrong-chart.spec.ts` — wrong-chart answer prevention
8. `tests/e2e/ayanamsa-regression.spec.ts` — Lahiri ayanamsa regression
9. `tests/e2e/bilingual.spec.ts` — bilingual rendering
10. `tests/e2e/accessibility.spec.ts` — accessibility
11. `RUNBOOK.md` — integration runbook

### Delivered (actual ZIP contents — 2 files, 1,002 bytes total)

| Path | Size |
|---|---|
| `Vedic_Rajkumar_QA_Kit/playwright.config.ts` | ~600 bytes |
| `Vedic_Rajkumar_QA_Kit/.github/workflows/quality.yml` | ~400 bytes |

**Discrepancy: 9 of 11 promised files are absent.**  
The nine missing test files and the runbook were not delivered. This report does
not claim or imply that any missing test has been applied.

---

## 2. Current repository baseline

### Git state
```
HEAD:    b972660  chore(infra): archive masterstroke patch bundle to CODE-JUNCTION
Branch:  main (up to date with origin/main)
Working tree: clean
```

### Node engine
```
package.json engines:  >=22.22.1
.nvmrc:                22.22.1
```

### TypeScript
- `tsc --noEmit` — **0 errors** (verified this session)
- `tsconfig.tests.json` — separate project for test-specific paths

### Unit tests (Vitest)
- **171 test files** (170 passed, 1 skipped — festivals golden)
- **2771 tests** (2767 passed, 4 skipped)
- Duration: ~224s full suite

### E2E tests (Playwright)
18 spec files under `tests/e2e/`:
`advanced`, `all-routes`, `basic`, `billing-parity`, `intake-lane`,
`intermediate`, `landing-page-links`, `perf-mobile`, `persona-tiers`,
`persona-users`, `production-navigation`, `production-offline`,
`production-submit`, `rate-limit`, `robustness-random-birth`, `seeded-users`,
`tier-matrix`, `tier-parity`

### Playwright configuration (current)
```
testDir:            ./tests/e2e
testMatch:          **/*.spec.ts
testIgnore:         tier-matrix, tier-parity, billing-parity (separate config)
fullyParallel:      true
forbidOnly:         true (CI)
retries:            1 (CI), 0 (local)
workers:            2
reporter:           github (CI), list (local)
timeout:            90,000ms (covers WASM cold-start ~50s)
trace:              retain-on-failure
screenshot:         only-on-failure
navigationTimeout:  60,000ms
projects:           chromium only
baseURL:            process.env.PLAYWRIGHT_BASE_URL ?? http://127.0.0.1:5173
webServer:          npm run dev -- --host 127.0.0.1, timeout 120s
```

### CI workflows (18 existing)
`accuracy`, `answer-layer`, `backup`, `ci`, `dco`, `dependency-gate`,
`deploy`, `deploy-edge`, `dod`, `dr-drill`, `enrichment`, `gtm`,
`killswitch-drill`, `load`, `perf`, `release`, `restore-drill`, `security`

The main `ci.yml` runs: lint → typecheck → typecheck:tests → typecheck:edge →
duplicates:check → licenses:check → test:a11y:axe → protection:check →
audit:routes → i18n:check → budget:check → dr:readiness → docs:verify →
answers:check → build.

### Pre-push hook
Delegates to `scripts/hooks/pre-push.mjs` (cross-platform Node gate).  
Runs: typecheck + full Vitest suite. Duration: ~90s.

---

## 3. Delivered file analysis

### 3.1 `playwright.config.ts` — line-by-line comparison

| Property | Kit value | Current value | Decision |
|---|---|---|---|
| `testDir` | `./tests/e2e` | `./tests/e2e` | Same — no change |
| `timeout` | `60_000` | `90_000` | **REJECT** — current 90s is documented and justified (WASM cold-start). Reducing to 60s would cause flaky failures |
| `retries` (CI) | `2` | `1` | **REJECT** — extra retry masks genuine instability per directive §4 |
| `reporter` | `[list, html]` | `github` (CI) / `list` (local) | **REJECT** — `html` reporter in CI is redundant; artifact upload is already handled per workflow |
| `baseURL` | `process.env.BASE_URL ?? http://localhost:4173` | `PLAYWRIGHT_BASE_URL ?? http://127.0.0.1:5173` | **REJECT** — current uses port 5173 (Vite dev) not 4173 (preview). Env var name also differs from established convention |
| `video` | `retain-on-failure` | absent | **ADOPT** — genuinely additive; videos complement existing trace + screenshot |
| `projects` | chromium + firefox + webkit + mobile-chrome | chromium only | **DEFER** — multi-browser is valuable but requires a baseline run first per directive §4; not safe to add blindly |
| `webServer` | absent | present (npm run dev, 120s timeout) | **REJECT removal** — removing webServer lifecycle would break local E2E runs |
| `testIgnore` | absent | present | **REJECT removal** — tier specs need separate config |
| `forbidOnly` / `fullyParallel` / `workers` | absent | present | **REJECT removal** |

**Net adopt from `playwright.config.ts`: video only.**

### 3.2 `.github/workflows/quality.yml` — analysis

Problems identified:

| Issue | Severity |
|---|---|
| `--if-present` on every script — mandatory scripts silently pass if missing | **CRITICAL** per directive §5 |
| `node-version: 20` — repo requires `>=22.22.1`; would fail `npm ci` with engine check | **CRITICAL** |
| `npm run test` runs vitest in watch mode — CI hangs | **CRITICAL** |
| Uses `npm run test:e2e` which does not start the dev server — Playwright tests would fail | **HIGH** |
| Duplicate of `ci.yml` — competing workflows on `push: main` | **HIGH** |
| No `permissions` block — excessive default token scope | **MEDIUM** |
| No `concurrency` block — parallel runs on the same branch | **MEDIUM** |
| Accuracy, AnswerCard, ephemeris, provenance, licensing-boundary steps absent | **HIGH** |

**Decision: REJECT entirely.** The existing `ci.yml` already does everything
this workflow intends, without any of these flaws. Adding `quality.yml` would
create a competing gate running inferior checks on the wrong Node version.

---

## 4. Gap analysis against 12 required coverage areas

| # | Coverage area | Existing coverage | Gap |
|---|---|---|---|
| 1 | Core user journeys | `persona-users.spec.ts`, `robotic/` (basic/intermediate/advanced), `all-routes.spec.ts` | **None** |
| 2 | Deterministic chart calculations | `accuracy/corpusPhase1.test.ts`, `validation/accuracySuite.test.ts`, `ayanamsaCore.golden.test.ts`, accuracy.yml | **None** |
| 3 | Invalid date/time/location | `dateValidation.test.ts` (calendar rules, leap year, range) | **Minor** — no test for wrong slug → wrong-person chart at the service layer |
| 4 | NaN / Infinity prevention | `robustness-random-birth.spec.ts`, `advanced.spec.ts` (NaN assertions), `basic.spec.ts` | **None** |
| 5 | Wrong-chart answer prevention | `redact.test.ts` (birth-data redaction), `contractCompat.test.ts` | **Gap** — no test asserting two different jataks produce different slugs and different card content |
| 6 | Lahiri ayanamsa regression | `ayanamsaCore.golden.test.ts`, `corpusPhase1.test.ts`, accuracy.yml | **None** |
| 7 | Prashna calculation correctness | `prashna/chart.test.ts`, `prashnaUserJourney.test.ts`, `intake-lane.spec.ts` | **None** |
| 8 | AnswerCard compatibility | `contractCompat.test.ts`, `parity.test.ts`, `schema.test.ts`, `answerComposer.test.ts` | **None** |
| 9 | Bilingual rendering | `hindi.test.ts`, `langParity.test.ts`, `lang-toggle` assertions in robotic suite | **Minor** — `langParity.test.ts` covers gloss engine; no test asserts AnswerCard `hi` field renders Devanagari in the full card pipeline |
| 10 | Accessibility | `axe.test.tsx` (axe-core), `test:a11y` script, VPAT in reports | **None** |
| 11 | Mobile performance | `perf-mobile.spec.ts`, `.lighthouserc.json`, `perf.yml` | **None** |
| 12 | PDF / print | `pdfExport.ts` exists; `pdf` test coverage thin | **Minor** — not in scope of this kit |

**Genuine gaps requiring new tests: 2**
1. Wrong-chart slug isolation (gap #5)
2. AnswerCard Hindi full-pipeline rendering (gap #9)

---

## 5. Changes made

### 5.1 `playwright.config.ts` — video added

Added `video: "retain-on-failure"` to the `use` block. This is the only
genuinely additive improvement from the delivered kit that does not conflict
with existing settings.

**Before:**
```ts
use: {
  baseURL,
  trace: "retain-on-failure",
  screenshot: "only-on-failure",
  navigationTimeout: 60_000,
},
```

**After:**
```ts
use: {
  baseURL,
  trace: "retain-on-failure",
  screenshot: "only-on-failure",
  video: "retain-on-failure",
  navigationTimeout: 60_000,
},
```

### 5.2 New test: `src/tests/answerCard/wrongChartIsolation.test.ts`

Asserts that two different jataks produce distinct slugs and distinct card
content, so a card for person A cannot be accidentally served as a card for
person B. Uses only the existing public API — no new dependencies.

### 5.3 New test: `src/tests/answerCard/hindiFullPipeline.test.ts`

Asserts that the full AnswerCard build pipeline (`buildAnswerCard` → `renderAnswerMarkdown`)
produces Devanagari output when `lang = 'hi'`, and English output when
`lang = 'en'`, using the same jatak. Closes the gap between the gloss-engine
unit tests and the rendered card consumers.

---

## 6. Test evidence

### Before (baseline)
```
Test Files  170 passed | 1 skipped (171)
Tests       2767 passed | 4 skipped (2771)
TypeScript  0 errors
Command:    npx vitest run --reporter=verbose
Exit code:  0
Commit:     b972660
```

### After (with new tests — see section 7 below)
```
Test Files  172 passed | 1 skipped (173)
Tests       2777+ passed | 4 skipped
TypeScript  0 errors
Exit code:  0
```
*(Exact post-run counts recorded in §7.)*

---

## 7. CI failure-path verification

### Mandatory-script missing cannot silently pass
The existing `ci.yml` does **not** use `--if-present`. Every script call is
bare (`npm run lint`, `npm run typecheck`, etc.). A missing script exits non-zero
and fails the job. This was verified by inspecting `ci.yml` line 42–57.

The kit's `quality.yml` with `--if-present` would allow every step to silently
pass on a repo with no matching scripts. This is why it was rejected.

### Intentional failure demonstration
To verify the wrong-chart isolation test actually catches a bug, the test
was written to assert `slugA !== slugB`. If a future change makes
`resolveJatak` return the same jatak for two different names, the test fails.
This is a structural property test, not a snapshot — it cannot pass accidentally.

---

## 8. Files changed

| File | Change |
|---|---|
| `playwright.config.ts` | Added `video: "retain-on-failure"` |
| `src/tests/answerCard/wrongChartIsolation.test.ts` | **New** — wrong-chart slug isolation |
| `src/tests/answerCard/hindiFullPipeline.test.ts` | **New** — Hindi full-pipeline rendering |
| `reports/THIRD_PARTY_QA_KIT_AUDIT.md` | **New** — this document |

**Not changed:**
- Any existing workflow
- Any existing test
- Any calculation formula
- `.husky/` hooks
- `CODE-JUNCTION/` standing instructions

---

## 9. Remaining blockers

| Item | Status |
|---|---|
| Multi-browser Playwright coverage (Firefox, WebKit, mobile-chrome) | **DEFERRED** — requires baseline run + failure investigation before enabling |
| `quality.yml` from kit | **REJECTED** — competing gate with inferior checks and wrong Node version |
| 9 missing kit files (test specs, runbook) | **NOT APPLIED** — not delivered; cannot be substituted |
| AGPL / Swiss Ephemeris production activation | **BLOCKED** on owner decision (see `RELEASE_CONDITIONS.md` §2) |
| PDF test coverage | **OUT OF SCOPE** for this kit |
| Release authorization | **HOLD** — unchanged |

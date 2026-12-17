# ANSWER-LEAK-MAP.md

**Branch:** `fix/public-answer-containment`  
**Baseline commit:** `c53d5c2` (HEAD at map time)  
**Authored:** 2026-12-03  
**Purpose:** Phase 1 — map every exposure before touching any file.  

---

## 0. Baseline counts

| Path | Tracked files |
|---|---|
| `public/answers/` | 841 |
| `public/a/` | 44 |

---

## 1. Tracked paths under `public/answers/` — classified

### 1a. The 20 personal folders (by slug, alphabetical)

| # | Slug | Relationship note |
|---|---|---|
| 1 | `ajit-singh-chauhan` | Brother/Relative |
| 2 | `anukrati-sharma` | Prospect (Female) |
| 3 | `arpit` | Prospect (Male) |
| 4 | `dhairya-bittu-arthuna` | Relative's Child |
| 5 | `hunar-jain` | Niece/Nephew |
| 6 | `jaya-sisodia` | Friend/Relative |
| 7 | `jyoti-chauhan` | Relative |
| 8 | `kanchi-jain` | Daughter |
| 9 | `kiwangi-jain` | Daughter |
| 10 | `mummy` | Mother |
| 11 | `naman-shah` | Friend/Relative |
| 12 | `parshvi-sharma` | Prospect (Female) |
| 13 | `premlata-jain` | Mother |
| 14 | `priyanka-jain` | Wife |
| 15 | `priyansh-singh-chauhan` | Son |
| 16 | `priyawrit-singh-ranawat` | Friend/Relative |
| 17 | `priyraj-singh-ranawat` | Friend/Relative |
| 18 | `rajkumar` | Self |
| 19 | `swami-rajeev-anand` | Friend |
| 20 | `vishwaraj-singh-chauhan` | Son |

**Note:** `pankaj-jain` does NOT appear in `public/answers/` (removed by c53d5c2) but DOES appear in `public/a/` (pankaj-jain.html, pankaj-jain.en.html) and in `public/a/sitemap.xml`. Orphan pages requiring cleanup.

### 1b. File types per folder

Each of the 20 personal folders contains 42 files (841 files − 1 for index.json = 840 / 20 = 42):

| Pattern | Count per folder | Classification |
|---|---|---|
| `_all.json` | 1 | Personal card — all topics, default locale |
| `_all.md` | 1 | Personal card — all topics, default locale (markdown) |
| `_all.hi.json` | 1 | Personal card — all topics, Hindi |
| `_all.hi.md` | 1 | Personal card — all topics, Hindi (markdown) |
| `_all.en.json` | 1 | Personal card — all topics, English |
| `_all.en.md` | 1 | Personal card — all topics, English (markdown) |
| `{topic}.json` × 6 | 6 | Per-topic card, default locale (business, career, finance, health, house_construction, marriage) |
| `{topic}.md` × 6 | 6 | Per-topic card, default locale (markdown) |
| `{topic}.hi.json` × 6 | 6 | Per-topic card, Hindi |
| `{topic}.hi.md` × 6 | 6 | Per-topic card, Hindi (markdown) |
| `{topic}.en.json` × 6 | 6 | Per-topic card, English |
| `{topic}.en.md` × 6 | 6 | Per-topic card, English (markdown) |
| **Total** | **42** | |

### 1c. index.json

`public/answers/index.json` — the router manifest for LLM agents and the `/v1/answer` route.  
Contains: `name`, `aliases`, `slug`, `topics`, card/text path maps per language.  
Does NOT contain: birth fields (`dob`, `tob`, `place`, `lat`, `lon`, `tz`, coordinates).  
Classification: **redacted metadata — no PII**. However, it lists all 20 real names and slugs world-readable, which makes name discovery trivial. This is accepted exposure for the agent-layer contract (see §8 below).

---

## 2. Tracked paths under `public/a/` — classified

44 files total:

| Pattern | Count | Classification |
|---|---|---|
| `{slug}.html` × 20 | 20 | Prerendered HTML — default locale (hi) |
| `{slug}.en.html` × 20 | 20 | Prerendered HTML — English |
| `index.html` | 1 | Hub listing page (verdict-only, no birth data) |
| `sitemap.xml` | 1 | Per-person URL list — enumerates all name-bearing slugs |
| `pankaj-jain.html` | 1 | ORPHAN — jatak removed in c53d5c2 but HTML not removed |
| `pankaj-jain.en.html` | 1 | ORPHAN — same |

**Anomaly:** `pankaj-jain` appears in `public/a/sitemap.xml` and in the two HTML files. It has no corresponding `public/answers/pankaj-jain/` folder. The prerender script's orphan assertion would have caught this if re-run after the remove — it was not re-run as part of c53d5c2.

---

## 3. Parity test — decision recorded here

**File:** `src/tests/answerCard/parity.test.ts`

**What it does:** Calls `buildAnswerCard(resolveJatak('Premlata Jain')!, ...)` live (in-process) for each language. The `card_hash` stability and `birth_hash` cross-language assertions are **entirely in-memory** — they never read a file. Only the markdown parity assertion reads a disk file (`public/answers/premlata-jain/_all.{lang}.md`) to compare against the live render.

**Decision: untrack and ignore the generated output directory.**

Reason: The parity test does not read JSON cards from `public/answers/` for any of its core assertions. The only file read is the `.md` for a byte-equality check that proves the renderer has not drifted. After untracking:
- The hash stability tests keep passing (in-memory, not disk-dependent).
- The birth_hash cross-language test keeps passing (in-memory).
- The markdown parity test will pass as long as `npm run answers:emit` has been run locally before `vitest run` — exactly the same precondition that existed before untracking. The test is not making a CI tracking-state guarantee; it is making a renderer-output guarantee. That does not change.

The `schema.test.ts` confidentiality block also reads `public/answers/**` on disk. It will keep passing after untracking as long as the files are present locally (generated by `npm run answers:emit`). In CI, the `answers:emit` script must run before `vitest`. That is already true for the `ship` pipeline and must be enforced in the CI workflow (`ci.yml`) with an explicit `npm run answers:emit` step before `vitest run`. See §7 (open items).

**Verdict:** Clean untrack. No test fixture migration required.

---

## 4. Frontend modules importing the seed bank or index.json

### 4a. Static imports of `JATAKS_DATABASE.json` into client React code

| File | Line | Symbol | Pull type |
|---|---|---|---|
| `src/lib/jataks/resolveJatak.ts` | 10 | `JATAKS_DATABASE` | Full record — builder/emitter use only (SSR, not shipped to browser) |
| `src/pages/QuestionPage.tsx` | 94 | `jataksDb` | Full record — **bundled into browser JS** |
| `src/pages/ProspectComparisonPage.tsx` | 16 | `JATAKS_RAW` | Full record — **bundled into browser JS** |
| `src/components/EnhancedBirthInputForm.tsx` | 28 | `jataksDB` | Full record — **bundled into browser JS** |

`resolveJatak.ts` is used only by the emitter script (Node SSR) and test suite. It is not reachable from a browser entry point. The other three are React client modules; Vite includes their static imports in `dist/assets/*.js`. Anyone who downloads the app JS bundle gets the full seed bank.

### 4b. Dynamic / fetch access to index.json

`src/lib/agentMode.ts` fetches `/answers/index.json` at runtime via `fetch()` — not a static import. No birth data in that file (confirmed §1c). No action required beyond untracking the file so it is not in Git.

---

## 5. `redact.ts` — call sites and emit paths that bypass it

### 5a. All call sites

| File | Call | Viewer arg |
|---|---|---|
| `scripts/emitAnswerCards.mjs` (line ~165) | `redactAnswerCard(card, 'public')` | `'public'` — strips all birth fields |
| `scripts/emitAnswerCards.mjs` (line ~172) | `redactAnswerCard(single, 'public')` | `'public'` — per-topic cards |
| `src/api/v1/router.ts` (line ~108) | `redactAnswerCard(card, 'public')` | `'public'` — the `/v1/answer` HTTP route |

### 5b. Paths that bypass `redact.ts`

`supabase/functions/answer-cards/index.ts` does NOT call `redactAnswerCard`. It relies on RLS to gate the full card and serves it raw to authenticated owner/admin callers. This is correct by design — owner/admin are the only callers that reach a 200 response on that function. The function's `Viewer` type is `'owner' | 'admin'` only; `'public'` is excluded.

No other emit path was found that writes to `public/` without going through `redact.ts`.

---

## 6. `answer-cards` edge function — auth/response trace

**File:** `supabase/functions/answer-cards/index.ts`

### 6a. Auth check
`authenticateRequest(req)` runs before any data access. Any failure returns a `Response` (401) immediately.

### 6b. Owner comparison
No explicit field comparison. The code creates `asCaller` — a Supabase client carrying the caller's JWT — and reads from `answer_cards` with it. RLS (`20261025120000_answer_cards_rls.sql`) enforces ownership at the database layer. If the caller does not own the row, `data` is `null` → 404.

### 6c. Admin check
Service-role callers are immediately `'admin'`. Regular callers are checked against `user_roles` for `role IN ('owner', 'admin')`.

### 6d. Response per branch

| Caller state | Status | Body |
|---|---|---|
| Unauthenticated | 401 | (from `_shared/auth.ts`) |
| Rate-limited | 429 | rate limit error |
| Kill switch active | varies | kill switch response |
| `person` missing | 422 | `{ error: 'invalid_input: person is required' }` |
| `lang` invalid | 422 | `{ error: 'invalid_input: lang must be hi or en' }` |
| Person not in DB | 404 | `{ error: 'not_found' }` |
| Non-owner (RLS denies row) | 404 | `{ error: 'not_found' }` |
| Owner / Admin | 200 | `{ data: <full card>, viewer: 'owner'|'admin', lang, updated_at }` |
| Internal error | 500 | `{ error: 'Internal edge error' }` |

**Suspected leak assessed:** The 200 response for the owner branch returns `data.card` which is the full unredacted card (as upserted by `emitAnswerCards.mjs` via `upsertFullCards`). This is correct and intentional — the owner/admin sees raw birth data. The subject-owner getting the full record is not a bug; it is the design. `1e7384b` claimed verdict-only for owners; that claim was wrong. The current code is correct.

**No leak found** in the edge function. The public surface (`/answers/**`, `/a/**`) is separately governed by `assertNoPii` and `redactAnswerCard`.

---

## 7. Build pipeline trace

### 7a. Card generation
Script: `scripts/emitAnswerCards.mjs`  
Trigger: `npm run answers:emit`  
Reads: `src/data/jataks/JATAKS_DATABASE.json` (via `resolveJatak.ts`)  
Writes: `public/answers/<slug>/**` (redacted), `public/answers/index.json`  
Also upserts: full cards to Supabase `answer_cards` table (private, RLS-locked)

### 7b. HTML prerender
Script: `scripts/prerenderAnswers.mjs`  
Trigger: `npm run answers:html`  
Reads: `public/answers/index.json` + per-slug `_all.<lang>.json`  
Writes: `public/a/<slug>[.<lang>].html`, `public/a/index.html`, `public/a/sitemap.xml`

### 7c. Main build
`npm run build` = `vite build`  
`prebuild` = `npm run flags:gen`  
Copies entire `public/` into `dist/` as-is.  
**A plain `npm run build` does NOT run `answers:emit` or `answers:html`.**  
The `ship` script runs all three in order: `answers:emit` → `answers:html` → `build`.

### 7d. Sitemap generation
`public/sitemap.xml` — generated by an unknown script or committed statically. Does NOT enumerate `/a/` URLs. Enumerates only feature routes (`/horoscope`, `/panchang`, etc.).  
`public/a/sitemap.xml` — generated by `prerenderAnswers.mjs`. Enumerates ALL name-bearing slugs as `https://vedicrajkumar.com/a/{slug}` with hreflang alternates.

---

## 8. Sitemap exposure assessment

### `public/sitemap.xml` (root)
Does NOT enumerate any `/a/{slug}` or `/answers/{slug}` URLs. **No name-bearing URLs.** Safe.

### `public/a/sitemap.xml` (prerender sitemap)
Enumerates every person slug as a canonical URL with hreflang alternates:
```
https://vedicrajkumar.com/a/ajit-singh-chauhan
https://vedicrajkumar.com/a/priyanka-jain
https://vedicrajkumar.com/a/rajkumar
...
```
This includes `pankaj-jain` (removed from seed bank but still present in this sitemap).

**Decision:** This is **accepted exposure with a written reason**, not an oversight.

Reason: The pages at `/a/{slug}` are intentionally public — they are the web-readable, verdict-only prerender of each person's answer card. The name-bearing slug is the designed URL for that surface. Crawlers discovering these URLs is expected behavior. The content of those pages carries no birth data (enforced by `assertNoPiiInHtml`). The names themselves are the deliberate output of the Answer Layer.

What must be corrected: `pankaj-jain` must be removed from `public/a/sitemap.xml`, `public/a/pankaj-jain.html`, and `public/a/pankaj-jain.en.html` — these are orphan pages for a subject who was removed in c53d5c2.

The `public/a/sitemap.xml` should NOT be tracked in Git (it is generated output) and should not appear in `public/sitemap.xml`. After untracking and adding to `.gitignore`, the sitemap will only be re-generated during `npm run answers:html`. Its post-generation state (after removing orphans) is correct.

---

## 9. `public/llms.txt` — exposure assessment

`public/llms.txt` names `premlata-jain` by slug as an example card path:
```
- [Example card](/answers/premlata-jain/_all.md) — the exact shape to relay.
```
It also references `/answers/index.json` as an open read target.

**Assessment:** The name `premlata-jain` and all 20 person names appear in `public/answers/index.json` already (world-readable). The `llms.txt` reference adds no new disclosure beyond what `index.json` already provides. However, it does point an LLM agent directly to a named person's card, which is an operational concern if the goal is to remove names from the public-crawlable surface entirely.

**Decision:** After untracking `public/answers/`, the path `/answers/premlata-jain/_all.md` will be a live URL only if the files are present on disk at deploy time. If `answers:emit` is gated behind an env flag (Phase 2 step 5), then a production deploy without that flag will 404 on those paths. The `llms.txt` will need updating to reference the gated behavior. Recorded as an open item.

---

## 10. Open items (blockers and next steps)

| # | Item | Phase | Blocker |
|---|---|---|---|
| OI-1 | `public/a/pankaj-jain.html` and `.en.html` are orphan pages (jatak removed) | 2 | None |
| OI-2 | `public/a/sitemap.xml` lists `pankaj-jain` | 2 | None |
| OI-3 | `QuestionPage.tsx`, `ProspectComparisonPage.tsx`, `EnhancedBirthInputForm.tsx` import full seed bank into browser bundle | 2 | Each needs a typed API call or projection with no birth fields |
| OI-4 | CI workflow (`ci.yml`) must run `npm run answers:emit` before `vitest run` once files are untracked | 2 | Confirm `ci.yml` current step order |
| OI-5 | `public/llms.txt` names a specific person; needs update after containment | 2 | After answers:emit is gated |
| OI-6 | `public/answers/` and `public/a/` untrack silently breaks parity-test disk reads in CI if emit doesn't run | 2 | Confirmed safe (see §3) — emit must run before vitest |
| OI-7 | Pre-existing failing check (1 of 24): do not fix in this pass | — | Out of scope |
| OI-8 | Exposure history: `git log --all --diff-filter=A -- public/answers` returned empty — introduction commits not found in local history. May require `git log --follow` or remote fetch. Manual CDN cache invalidation must be run by a human for all slugs. | 4 | Human action required |
| OI-9 | `docs/DEFINITION-OF-DONE.md` or equivalent release conditions doc needs an entry for the exposure history and filter-repo note | 4 | After Phase 2 |

---

## 11. Summary verdict

| Surface | Status | Action |
|---|---|---|
| `public/answers/**` JSON/MD | Verdict-only, no birth fields in files. But tracked in Git — world-readable via raw.githubusercontent.com and deployed to CDN. | **Untrack + gitignore** |
| `public/a/**` HTML | Verdict-only HTML. Tracked in Git. | **Untrack + gitignore** |
| `public/a/sitemap.xml` | Enumerates all name-bearing slugs. Generated output tracked. | **Untrack + gitignore** |
| `public/answers/index.json` | Names + slugs only, no birth data. | **Untrack + gitignore** (generated output) |
| `JATAKS_DATABASE.json` | Raw birth data. In `src/data/jataks/` (not `public/`). **Currently bundled into browser JS** via three client imports. | **Remove client imports** |
| `answer-cards` edge function | Correctly gated (401/404/200). Full card to owner/admin only via RLS. | No change required |
| `redact.ts` | Correctly called on every public emit path. | No change required |
| `public/sitemap.xml` | No name-bearing URLs. | No change required |
| `public/a/sitemap.xml` | Names are accepted exposure (verdict-only pages are intentionally public). Orphan `pankaj-jain` entries need removal. | Remove orphans; untrack file |
| `public/llms.txt` | Names a specific person by slug. Needs update after emit is gated. | Update in Phase 2 |

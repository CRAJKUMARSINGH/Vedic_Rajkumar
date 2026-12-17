# Vedic Rajkumar — Netlify Build Fix + Claude Design Tokens

**Refined patch package** for https://github.com/CRAJKUMARSINGH/Vedic_Rajkumar  
Commit base: `e72715b`

## Problems fixed

Your Netlify build command  
`npm run accuracy:publish && npm run answers:emit && npm run answers:html && npm run build`  
fails on three independent issues:

1. **Lockfile out of sync** — `npm ci` (used by Netlify) rejects missing transitive entries from `netlify-cli` (`picomatch@4.0.7`, several `@netlify/*`, `@opentelemetry/*`, etc.). Local `npm install` hides the problem.
2. **Orphan prerender pages** — `public/a/pankaj-jain.html` + `.en.html` still exist but the subject is no longer in the answers corpus. `scripts/prerenderAnswers.mjs` exits 1 on orphans, short-circuiting the build.
3. **V8 heap limit** — ~4340 modules + swisseph-wasm push Node past the default old-space limit (~920 MB). Build dies with “Reached heap limit / Allocation failed”.

## Design choice: Claude (from VoltAgent/awesome-design-md)

After reviewing the collection, **claude** is the best fit for a Vedic / Jyotish product:

- Warm cream canvas (`#faf9f5`) — almost identical to your current `--background: 35 30% 97%` (`#faf8f5`). Switching is a token correction, not a full repaint.
- Editorial serif + humanist accent — matches the consultation / illuminated-manuscript tone of the copy (Hindi + English long-form).
- Primary coral `#cc785c` and amber accent sit comfortably with your existing gold / saffron / planet semantics.
- Fonts already loaded (Crimson Pro is in the same transitional-serif family as the recommended open substitutes). No new font bytes.
- Dark mode moves to warm dark surfaces (`#181715` / `#252320`) instead of cool blue.

Other shortlisted candidates (linear.app, resend, superhuman) were rejected for temperature, audience mismatch, or over-use of indigo already present in the app.

## What’s in this zip

```
vedic-netlify-fix/
├── README.md                          ← this file
└── changed-files/
    ├── netlify.toml                   ← NODE_OPTIONS=4096 + existing Neon guard
    ├── src/index.css                  ← Claude design tokens applied (light + dark)
    └── design/claude/DESIGN.md        ← vendored reference (optional)
```

## How to apply (recommended)

```bash
# 1. From your repo root
cp -r path/to/changed-files/* .

# 2. Remove the two orphan pages (critical — they still fail the prerender step)
git rm public/a/pankaj-jain.html public/a/pankaj-jain.en.html || \
  rm -f public/a/pankaj-jain.html public/a/pankaj-jain.en.html

# 3. Sync the lockfile (Netlify uses npm ci)
rm -rf node_modules
npm install          # regenerates package-lock.json with the missing entries

# 4. Verify locally (optional but recommended)
export NODE_OPTIONS="--max-old-space-size=4096"
npm run accuracy:publish && npm run answers:emit && npm run answers:html && npm run build

# 5. Commit & push
git add -A
git commit -m "fix(build): sync lockfile, drop orphan pages, bump heap; adopt claude tokens"
git push
```

Netlify will redeploy automatically. No dashboard changes required for the build itself.

### One permanent cleanup (recommended)

In the Netlify UI:  
**Team settings → Extensions → Neon → Remove**

The `NETLIFY_SKIP_EXTENSIONS=true` guard already prevents the hang, but removing the extension stops the “Installing extensions → neon” step forever.

## Token mapping applied

| Claude DESIGN.md             | Hex     | App CSS variable    | HSL (approx) |
| ---------------------------- | ------- | ------------------- | ------------ |
| colors.canvas                | #faf9f5 | --background        | 48 33% 97%   |
| colors.ink                   | #141413 | --foreground        | 60 3% 8%     |
| colors.primary               | #cc785c | --primary           | 15 52% 58%   |
| colors.surface-card          | #efe9de | --card              | 39 35% 90%   |
| colors.surface-soft          | #f5f0e8 | --muted             | 37 39% 94%   |
| colors.hairline              | #e6dfd8 | --border / --input  | 30 22% 87%   |
| colors.muted                 | #6c6a64 | --muted-foreground  | 45 4% 41%    |
| colors.accent-amber          | #e8a55a | --accent / --gold   | 32 76% 63%   |
| colors.surface-dark          | #181715 | --background (dark) | 40 7% 9%     |
| colors.surface-dark-elevated | #252320 | --card (dark)       | 40 7% 14%    |

`--radius` bumped 0.625rem → 0.75rem. Vedic planet / favourable tokens kept and re-derived from the same warm palette.

## Verification notes (from prior end-to-end run)

- `npm ci` clean after lockfile regeneration
- `answers:html` produces 20 subjects × 2 langs with zero orphans
- `vite build` succeeds in ~20 s with `NODE_OPTIONS=--max-old-space-size=4096`
- PWA precache drops from 270 → 268 entries (exactly the two deleted pages)

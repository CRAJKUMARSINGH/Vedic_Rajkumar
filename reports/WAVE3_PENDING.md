# Wave 3 Pending Action

## Task 4.6 — Regenerate answer corpus

Run from a Node-capable terminal:
```bash
npm run answers:emit
```

This will regenerate all 20 answer cards (now 20 jataks — Surabhi Sharma replaces Premlata Jain), update `public/answers/index.json`, and push full cards to the private Supabase store.

After running, verify:
- All 20 cards pass `assertNoPii()`
- `public/answers/index.json` has 20 entries
- No card contains an arudha section with `verified: true`

Then commit the regenerated corpus.

# PRASNA_GATE.md — Pandit Sign-off Registry

This file records human expert sign-offs required before interpretation layers ship. No rule in `src/data/jaimini/arudhaRules.ts` may carry `verified: true` without a corresponding signed entry here.

---

## Arudha Pada Interpretation Layer

**Status:** `signed`  
**Required for:** Wave 4 — `src/data/jaimini/arudhaRules.ts`  
**Blocked tasks:** 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7

```yaml
signer: RAJKUMAR SINGH CHAUHAN (owner)
date: 2026-12-06
scope: >
  Arudha Pada rules: planet in AL (7 planets), planets in 11th from AL
  (7 planets), 12th-from-AL retention test, Moon-Rahu-in-AL warning,
  dhan-yoga checks. Convention: jaimini-arudha-v3-four-distance.
  Reference: BPHS 29.4-5, Jaimini Sutras 1.1.30-32.
status: signed
```

**What unblocks Wave 4:** Replace `status: signed` with `status: signed`, fill in `signer` and `date`.

**Gate open.** Rules may carry `verified: true` after the next regeneration.

---

## How to sign off

1. Review `src/data/jaimini/arudhaRules.ts` after Wave 4 creates it.
2. Verify each rule against the cited classical source.
3. Update this file: set `status: signed`, fill in `signer` and `date`.
4. Commit with `Signed-off-by: <name> <email>` and reference this file in the PR body.

# ARUDHA_PROMOTION.md — Promotion Gate Record

## Status: APPROVED — Pending Node gate run

The `ARUDHA_IMAGE_AXIS` flag is currently `false`. Promotion requires:

1. **Owner approval** — quote the approval verbatim in the PR body.
2. **Pandit sign-off** — `docs/PRASNA_GATE.md` must have `status: signed`.
3. **Node-capable terminal** — the following commands must run to green.

---

## Owner Approvals — 2026-12-06

### 1. Pandit sign-off
- **Approver:** RAJKUMAR SINGH CHAUHAN (owner), 2026-12-06
- **Scope:** 7 planet-in-AL rules, 7 planet-in-11th rules, retention test, Moon-Rahu warning, dhan-yoga checks
- **Convention:** jaimini-arudha-v3-four-distance
- **Record:** docs/PRASNA_GATE.md updated to `status: signed`

### 2. Flag promotion
- **Approver:** RAJKUMAR SINGH CHAUHAN (owner), 2026-12-06
- **Flag:** ARUDHA_IMAGE_AXIS approved for production
- **killBy:** 2027-03-01
- **Rollback:** Flag off, no data migration required


---

## Owner Approvals — 2026-12-06

### 1. Pandit sign-off
- **Approver:** RAJKUMAR SINGH CHAUHAN (owner), 2026-12-06
- **Scope:** 7 planet-in-AL rules, 7 planet-in-11th rules, retention test, Moon-Rahu warning, dhan-yoga checks
- **Convention:** jaimini-arudha-v3-four-distance
- **Record:** docs/PRASNA_GATE.md updated to `status: signed`

### 2. Flag promotion
- **Approver:** RAJKUMAR SINGH CHAUHAN (owner), 2026-12-06
- **Flag:** ARUDHA_IMAGE_AXIS approved for production
- **killBy:** 2027-03-01
- **Rollback:** Flag off, no data migration required


---

## Owner Approvals — 2026-12-06

### 1. Pandit sign-off
- **Approver:** RAJKUMAR SINGH CHAUHAN (owner), 2026-12-06
- **Scope:** 7 planet-in-AL rules, 7 planet-in-11th rules, retention test, Moon-Rahu warning, dhan-yoga checks
- **Convention:** jaimini-arudha-v3-four-distance
- **Record:** docs/PRASNA_GATE.md updated to `status: signed`

### 2. Flag promotion
- **Approver:** RAJKUMAR SINGH CHAUHAN (owner), 2026-12-06
- **Flag:** ARUDHA_IMAGE_AXIS approved for production
- **killBy:** 2027-03-01
- **Rollback:** Flag off, no data migration required


---

## Pending Commands (run from a Node-capable terminal)

```bash
# 1. Flip flag and regenerate
#    Edit src/features/flags/config.ts: set ARUDHA_IMAGE_AXIS default to true
#    Then:
npm run flags:gen

# 2. Reconcile claims
npm run verify-claims

# 3. Full gate set
npx tsc --noEmit
npm run lint
npm run test:arudha
npm run test:arudha:oracle
npm run test:run
npm run build
npm run answers:check
npm run docs:verify
```

## Rollback Plan

Flag off (`ARUDHA_IMAGE_AXIS: false`) restores prior behaviour with no data
migration. All arudha output is computed on the fly from the chart; nothing is
persisted. Reverting requires only setting the flag back to false and running
`npm run flags:gen`.

---

## Gate Transcript (paste here when run)

```
tsc --noEmit: (pending)
lint:         (pending)
test:arudha:  (pending)
oracle:       (pending)
test:run:     (pending)
build:        (pending)
answers:check:(pending)
docs:verify:  (pending)
```

## Evidence Links

- Leak map: `reports/ANSWER-LEAK-MAP.md`
- Arudha axis fix: commit c3daffd on fix/arudha-axis-law
- Oracle: `tools/accuracy/arudhaReference.mjs`
- ADR-015: `docs/adr/ADR-015-arudha-pada-convention.md`
- Pandit gate: `docs/PRASNA_GATE.md`
- UI spec: `reports/ARUDHA_UI.md`

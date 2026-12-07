# ADR-015 — Arudha Pada Convention: axis law, exception map, and co-lord option

**Date:** 2026-12-06 · **Status:** Accepted · **Convention tag:** `jaimini-arudha-v3-four-distance`

## Context

`calculateArudhaPada` in `src/services/jaiminiService.ts` is the single calculation point for all twelve Arudha Padas. Every interpretation layer (AL psychology, A10 career, UL marriage, graha arudhas, retention heuristic) reads its output. The function carries a convention tag that is embedded in every `PadaExtended` object it emits, so callers can verify which rule set produced the result.

This ADR codifies the normative algorithm, the exception map, the historical correction from v2 to v3, the optional co-lord variant, the retention heuristic formula, and the conditions under which any of these may change.

---

## Axis Law (normative)

BPHS 29.4-5 imposes two constraints. Together they constitute the **axis law**:

1. The Arudha of a bhava cannot fall in the bhava itself (1st position from target).
2. The Arudha of a bhava cannot fall in the 7th from the bhava.

When the raw calculation places the pada in either forbidden position, an exception applies and the pada moves to a correction position instead.

### §0 Truth table — Aries source (asc = 0, house = 1, target = 0)

All 12 possible lord placements are enumerated. The lord for Aries is Mars.

| dist | lord sign | raw pada | exception? | final pada sign | final pada name |
|------|-----------|----------|------------|-----------------|-----------------|
|  1   | Aries (0) | Aries (0) | yes → +9  | Capricorn (9)   | Capricorn       |
|  2   | Taurus (1) | Taurus (1) | no       | Taurus (1)      | Taurus          |
|  3   | Gemini (2) | Gemini (2) | no       | Gemini (2)      | Gemini          |
|  4   | Cancer (3) | Libra (6)  | yes → +3 | Cancer (3)      | Cancer          |
|  5   | Leo (4)    | Sagittarius (8) | no  | Sagittarius (8) | Sagittarius     |
|  6   | Virgo (5)  | Aquarius (10) | no    | Aquarius (10)   | Aquarius        |
|  7   | Libra (6)  | Aries (0)  | yes → +3 | Cancer (3)      | Cancer          |
|  8   | Scorpio (7) | Taurus (1) | no      | Taurus (1)      | Taurus          |
|  9   | Sagittarius (8) | Leo (4) | no   | Leo (4)         | Leo             |
| 10   | Capricorn (9) | Libra (6) | yes → +3 | Cancer (3)   | Cancer          |
| 11   | Aquarius (10) | Scorpio (7) | no  | Scorpio (7)     | Scorpio         |
| 12   | Pisces (11) | Pisces (11) | no    | Pisces (11)     | Pisces          |

Exception distances: **1** (raw = bhava itself → 1st), **4** (raw = 7th from bhava), **7** (raw = bhava itself via 7th), **10** (raw = 7th from bhava).

### Algorithm

```
target  = (ascRashi + houseNumber - 1) % 12
dist    = ((lordSign - target + 12) % 12) + 1          // inclusive, 1..12
raw     = (target + 2 * (dist - 1)) % 12
offset  = { 1: 9, 4: 3, 7: 3, 10: 3 }[dist]           // undefined if no exception
result  = offset !== undefined ? (target + offset) % 12 : raw
```

The offset map is keyed on `dist` (lord's distance from the bhava), **not** on the raw pada value. This is the fix that separates v3 from v2.

---

## Exception Authority

| dist | raw pada lands on     | BPHS clause   | correction |
|------|-----------------------|---------------|------------|
|  1   | bhava itself (1st)    | BPHS 29.4     | 10th from bhava (offset +9) |
|  7   | bhava itself (via 7th)| BPHS 29.4     | 4th from bhava (offset +3)  |
|  4   | 7th from bhava        | BPHS 29.5     | 4th from bhava (offset +3)  |
| 10   | 7th from bhava        | BPHS 29.5     | 4th from bhava (offset +3)  |

BPHS 29.4 addresses the case where the lord sits in the same sign as the bhava (dist 1) or returns the arudha to the bhava through the double-distance formula (dist 7). BPHS 29.5 addresses the case where the arudha falls in the 7th from the bhava, which covers both dist 4 and dist 10 (both yield `raw = target + 6`).

---

## Historical Correction (v2 → v3)

The pre-fix implementation had two defects:

1. **dist 1 offset was +10 instead of +9.** The formula `target + 2*dist` for the correction gave the 11th from the bhava, not the 10th. The correct BPHS reading is "count 10 from the bhava."
2. **dist 4 and dist 10 were absent from the exception map.** Both produce `raw = target + 6` (the 7th axis), so both fall under BPHS 29.5. Without the exception, those charts returned the 7th-from-bhava pada — a silent wrong answer with no error signal.

**Blast radius:** approximately 1 chart in 6 is affected (any chart where a bhava lord is at distance 1, 4, 7, or 10 from the bhava).

**Convention tag** was bumped from `jaimini-arudha-v2` to `jaimini-arudha-v3-four-distance` on correction. The tag is embedded in every `PadaExtended` object; downstream consumers can detect stale cached results by checking the tag.

**Oracle harness:** `tools/accuracy/arudha/harness.mjs` runs all 1,728 cases (12 ascendants × 12 houses × 12 lord placements) against `tools/accuracy/arudhaReference.mjs` and must exit 0 before any change to the exception map is merged.

---

## Co-lord Option

Classical Jaimini gives Scorpio two lords (Mars and Ketu) and Aquarius two lords (Saturn and Rahu). The default convention (`'single'`) uses Mars for Scorpio and Saturn for Aquarius, preserving the history of all prior calculations.

An optional `{ coLords: 'nodes' }` parameter switches Scorpio's lord to Ketu and Aquarius's lord to Rahu:

```typescript
calculateArudhaPada(house, asc, planets, { coLords: 'nodes' })
```

This affects roughly 1 in 6 charts — any chart where house 8 (Scorpio bhava from Aries asc) or house 11 (Aquarius bhava) are queried and Mars/Saturn vs Ketu/Rahu occupy different signs.

**Default remains `'single'`** to avoid retroactively changing stored answer cards. The `'nodes'` variant ships behind the parameter and is not used by any existing caller until a pandit sign-off is recorded in `docs/PRASNA_GATE.md`.

---

## Retention Heuristic Formula

```
retentionScore = (in11 − in12) / max(1, in11 + in12)
```

Where `in11` = planet count in the 11th sign from AL, `in12` = planet count in the 12th sign from AL.

Range: −1 (all planets in 12th, outflow dominant) to +1 (all in 11th, inflow dominant).

This is a **heuristic**, not a canonical BPHS rule. It is marked `verified: false` in `src/data/jaimini/arudhaRules.ts` until a pandit sign-off is recorded in `docs/PRASNA_GATE.md`. The gate at `answers:check` will block any rule with `verified: true` that lacks a corresponding signed entry.

---

## Rejected Alternatives

| Alternative | Why rejected |
|-------------|--------------|
| **Raw-pada-keyed correction** — apply exception when `raw === target` or `raw === (target+6)%12` | Fails to distinguish dist 1 (needs +9) from dist 7 (needs +3); both land on the same raw pada but require different offsets. The dist-keyed map is unambiguous. |
| **Skip dist 4 and dist 10** — treat only dist 1 and 7 as exceptions | Produces wrong output for any chart where the bhava lord is 4 or 10 signs ahead of the bhava. Violates BPHS 29.5 directly. |
| **`'nodes'` as the default co-lord convention** | Breaks all existing answer cards that were computed with the single-lord map. Retroactive invalidation of stored hashes is unacceptable without an explicit migration. |
| **Merge the correction into the double-distance formula itself** | Obscures intent and makes the exception map non-auditable. A separate `EXCEPTION_OFFSET` constant is explicitly testable. |

---

## Revisit Condition

Revisit this ADR if:

- Published classical commentary (Rangacharya translation, Hart de Fouw, or a pandit sign-off) demonstrates a different correction rule for dist 4 or dist 10 specifically.
- The `'nodes'` co-lord variant is adopted as the default after pandit sign-off; at that point the `'single'` variant becomes the opt-in and this ADR should record the transition.
- The oracle harness identifies a case in the 1,728-case space that the current algorithm handles incorrectly.

---

## Related

- `src/services/jaiminiService.ts` — implementation
- `tools/accuracy/arudhaReference.mjs` — reference oracle (uses `RASHI_LORDS` directly)
- `tools/accuracy/arudha/harness.mjs` — 1,728-case accuracy gate
- `docs/PRASNA_GATE.md` — pandit sign-off registry (retention heuristic and interpretation rules)
- `src/tests/arudha/axisLaw.test.ts` — reachability assertions for all exception branches

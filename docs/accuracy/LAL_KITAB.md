# Lal Kitab — frame, tables and limits

Status: unverified layer. Registered in `docs/accuracy/UNVERIFIED.md`.

## Frame rule

Aries is house 1 for every chart. The lagna is not read. House = `floor(longitude / 30) + 1`.
Reading a Vedic kundali and applying Lal Kitab remedies to it is the first common mistake.
The preview asks the user to select a birthplace suggestion for its coordinates before charting.
The underlying chart engine may still use an approximate offset for locations outside its known birth-time-zone coverage.

## Tables

Pakki ghars (1952 text):

| Graha   | Houses          |
| ------- | --------------- |
| Sun     | 1               |
| Moon    | 4               |
| Mars    | 3, 8            |
| Mercury | 7               |
| Jupiter | 2, 5, 9, 11, 12 |
| Venus   | 7               |
| Saturn  | 8, 10           |
| Rahu    | 12              |
| Ketu    | 6               |

Debilitation houses: Sun 7 · Moon 8 · Mars 4 · Mercury 12 · Jupiter 10 ·
Venus 6 · Saturn 1 · Rahu 9/12 · Ketu 3/6. Exaltation houses: Sun 1 ·
Moon 2 · Mars 10 · Mercury 6 · Jupiter 4 · Venus 12 · Saturn 7 · Rahu 3/6 ·
Ketu 9/12 — reported as the `isExalted` flag, never merged into `condition`.
Andha (blind) houses are a
separate axis: Sun 7 · Moon 8 · Mars 8 · Mercury 2 · Jupiter 6 · Venus 6/8 ·
Saturn 3 · Rahu 9 · Ketu 3.

Scapegoat pairs: Sun→Jupiter, Jupiter→Ketu, Venus→Saturn — a troubled graha
makes its companion pay, and the companion's remedies run first
(ilaaj graha saathi ka). Sun in 1, 5 or 11 makes the chart baalig.

## Rin

Defined rule set, not transcribed. The source names rin once, as a joint family
settlement, and supplies no table.

| Rule id | Graha   | Houses | Rin                         |
| ------- | ------- | ------ | --------------------------- |
| pitru   | Sun     | 7      | Pitru Rin — father line     |
| matru   | Moon    | 8      | Matru Rin — mother line     |
| guru    | Jupiter | 10     | Guru Rin — teachers/elders  |
| karam   | Saturn  | 1      | Karam Rin — one's own doing |
| putra   | Ketu    | 3, 6   | Putra Rin — son line        |

Rules accumulate; nothing overwrites. Payer is the scapegoat payer where one
exists, otherwise the companion, otherwise unstated. No strength score.

## Coverage

House-specific remedy rows live in `src/services/lalKitab/remedies1952.ts`,
each tagged `source: '1952' | 'tradition'`; `pending` rows are staged for
review and filtered from every lookup. Houses without a row fall back to that
graha's general rows — never to another house's row.

## Protocol

Every plan carries it: daylight only, 40 to 43 days unbroken, one planet at a
time, a blood relative may perform it, no lying/alcohol/meat while it runs, do
not donate a strong planet's items, do not accept free items of a weak one.

Per-graha doctrine (who each graha is, and the trouble domains that call for
a remedy) lives in `lalKitabDoctrine.ts` as `WHO_IS` and `NEEDS_REMEDY` —
prose from the chapters, untagged like `HISTORY`.

## Known gaps

- Coverage is partial: only the houses the source treats carry rows; the rest
  fall back to general practice (shown on the page via `chartCoverage`).
- Rin rules are `tradition`-tagged definitions, not 1952 text.
- Moon/Sun longitudes come from the same engine as the rest of the app; the
  Lal Kitab frame itself (fixed Aries) is doctrine, not a verified convention.

## Sources

1952 transcription (Hindi), Mahajan ch. 12–20, Kaushik. Per-row provenance is
in `remedies1952.ts` (`source` + `chapter` on pending rows).

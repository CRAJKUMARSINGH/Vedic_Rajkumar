/**
 * Expert Readings — editorial article content.
 *
 * CONFIDENTIALITY (see AGENTS.md): this content is served from the public
 * bundle. It must NOT contain seed-bank birth data — no name+DOB+tob+place,
 * no coordinates, and no roster that names the seed-bank subjects. Personal
 * figures appear only in aggregate or with raw birth fields withheld.
 *
 * Articles are authored as markdown and rendered with `marked` + DOMPurify
 * (same pipeline as src/components/MarkdownViewer.tsx).
 */

export interface ExpertArticle {
  slug: string;
  title: string;
  titleHi: string;
  /** Display author / curator line. */
  author: string;
  /** ISO date (yyyy-mm-dd). */
  publishedAt: string;
  tags: string[];
  summary: string;
  summaryHi: string;
  /** Outbound source credits shown under the title. */
  credits: { label: string; href: string }[];
  /** Body, markdown. */
  body: string;
}

export const EXPERT_ARTICLES: ExpertArticle[] = [
  {
    slug: 'nine-rules-of-wealth',
    title: 'Nine Classical Rules for Wealth — and What One Honest Test Shows',
    titleHi: 'धन के लिए नौ शास्त्रीय नियम — और एक ईमानदार परीक्षण क्या दिखाता है',
    author: 'Vedic Rajkumar — Expert Readings',
    publishedAt: '2026-12-09',
    tags: ['Wealth', 'Classical Rules', 'Method'],
    summary:
      'A 1996 study tested nine classical wealth rules against real charts. We re-run those nine rules over a small in-house corpus and a null model to ask a sharper question: are the rules *rare*, or are they *true*?',
    summaryHi:
      '1996 के एक अध्ययन ने धन के नौ शास्त्रीय नियमों को वास्तविक कुंडलियों पर परखा। हम उन्हीं नौ नियमों को एक छोटे निजी संग्रह और एक नल-मॉडल पर दोबारा चलाकर अधिक सटीक प्रश्न पूछते हैं: नियम *दुर्लभ* हैं या *सत्य*?',
    credits: [
      {
        label: 'Source thread — Saurabh Mohnot (@TvamAstrology) on X',
        href: 'https://x.com/tvamastrology/status/2130148346195275943',
      },
      {
        label: 'Underlying paper — Shri N. Sundara Rajan, B.A. (1996)',
        href: 'https://x.com/tvamastrology/status/2130148346195275943',
      },
    ],
    body: `## Where this comes from

A ten-post thread by **Saurabh Mohnot (@TvamAstrology)** unpacks a 1996 study by
**Shri N. Sundara Rajan, B.A.**, which tested a set of classical wealth rules
against seven classified lives. Its closing line is the honest part:

> *"What holds up: 2, 9, 10, 11 linked together; Moon and D9 checked too.
> What doesn't: one yoga = rich; one debilitated planet = poor. Seven charts
> can't prove a rule. But they can teach us how to look."*

We took that literally and ran the same nine rules through our own engine —
first on a single chart, then across a small in-house corpus, and finally
against a null model. The interesting result is not which rules "pass". It is
that a **pass rate is the wrong instrument** for judging a rule at all.

## The nine rules

| # | Rule | Classical source claim |
|---|---|---|
| 1 | The 2nd (savings), 9th (luck), 10th (work) and 11th (gains) lords are all linked to the Lagna lord | Sundara Rajan 1996, Chart 4 |
| 2 | Count 9/10/11 from the **Moon** as well — "if you only count from Lagna you miss half the story" | Nadi rule, Charts 2 & 5 |
| 3 | Money enters through a *door*: spouse (7th + 11th lords in the 2nd) · father (9th + 11th together in D9) · self-made (Lagna + 10th lords in the 11th) | Charts 2, 4, 5 |
| 4 | **Indu Lagna** (Sun 30, Moon 16, Mars 6, Mercury 8, Jupiter 10, Venus 12, Saturn 1) with a benefic placed on it | Uttara Kalamrita |
| 5 | **Vargottama** (same sign in D1 and D9): "D1 shows the promise. D9 shows if it holds." | Charts 4, 5 |
| 6 | Weak is not doomed — a debilitated wealth lord can be rescued by Neechabhanga or a benefic aspect on the 2nd | Chart 1 |
| 7 | One great planet is not enough — even exalted planets can sit beside empty wealth houses | Charts 6, 7 |
| 8 | Find the leak — a 2nd lord joined to the 8th lord with no benefic aspect on the 2nd | Parashara, Chart 6 |
| 9 | No single rule decides — millionaires and strugglers both match part of the set | Charts 4, 6 |

## Worked example — the founder's own chart

To keep this honest and private, the worked chart is **our own founder's**,
reproduced with the raw birth fields (date, time, place, coordinates)
**withheld**. Sign-level positions and dignities are shown; the birth data is not.

**D1 — Ascendant 22.47° Leo, lord Sun** (Lahiri ayanamsa ~23.35°)

| Planet | Rashi | House | Nakshatra | Dignity |
|---|---|---|---|---|
| Sun | Leo | 1 | Uttara Phalguni 1 | Own sign |
| Moon | Cancer | 12 | Ashlesha 3 | Own sign |
| Mars | Libra | 3 | Swati 1 | Neutral |
| Mercury | Virgo | 2 | Uttara Phalguni 4 | Exalted |
| Jupiter | Pisces | 8 | Revati 3 | Own sign |
| Venus | Virgo | 2 | Uttara Phalguni 2 | Debilitated |
| Saturn | Capricorn | 6 | Dhanishtha 1 | Own sign |
| Rahu | Gemini | 11 | Punarvasu 2 | (house convention) |
| Ketu | Sagittarius | 5 | Purva Ashadha 4 | (house convention) |

**D9 (navamsa)** — sign-level result is robust; the D9 *house numbers* are not,
because the Ascendant sits within ~1° of a navamsa boundary.

| Planet | D9 rashi | vs D1 |
|---|---|---|
| Sun | Sagittarius | differs |
| Moon | Aquarius | differs |
| Mars | Sagittarius | differs |
| Mercury | Pisces | exalted → **debilitated** |
| Jupiter | Aquarius | own → neutral |
| Venus | Capricorn | debilitated → neutral |
| Saturn | Leo | own → enemy sign |
| Rahu | Taurus | differs |
| Ketu | Scorpio | differs |

### Scoreboard — the nine rules against this chart

| # | Test | Verdict | Why |
|---|---|---|---|
| 1 | 2/9/10/11 lords linked to Lagna lord | Partial | 2nd+11th lord Mercury, 10th lord Venus and Lagna lord Sun share Uttara Phalguni; Mercury & Venus sit in the 2nd — but 9th lord Mars is isolated in Swati/H3. Three of four converge; luck is the one that doesn't. |
| 2 | 9/10/11 filled from the **Moon** | Fail | 9th from Moon = Pisces (Jupiter ✓); 10th = Aries (empty); 11th = Taurus (empty). |
| 3 | Money through a door | Fail | 7th lord Saturn sits in H6; only the 11th lord is in the 2nd. None of the three doors closes. |
| 4 | Indu Lagna holds a benefic | Fail | The Indu Lagna lands on Mars — a malefic — in H3. |
| 5 | Any Vargottama at all | None | All nine planets change sign between D1 and D9. |
| 6 | Weak planet rescued? | Strong hit | Venus (10th lord) debilitated at 2.46° Virgo in the 2nd — rescued by its exalted dispositor Mercury conjunct it, **and** by Jupiter's aspect on the 2nd. Both halves of the classic template are present. |
| 7 | Is one great planet enough? | Confirms the warning | Sun own, Mercury exalted, Saturn own, Jupiter own — yet the 9th and 10th are empty and Jupiter, however strong, sits in the 8th. |
| 8 | Find the leak | Cushioned, not open | The 8th lord is not conjunct the 2nd lord, but it aspects it. Per the rule's own guard ("first see if a benefic aspects it"), the leak is cushioned — though an 8th-lord aspect on the 2nd usually reads as 8th-house *kinds* of income. |
| 9 | No single rule decides | Exactly | Clears one rule cleanly (6) and half of one more (1). |

**The one finding worth acting on.** The whole wealth structure rests on a single
planet — Mercury, which rules both the 2nd and the 11th, sits exalted in the 2nd
conjunct the 10th lord Venus (a genuine 2–10–11 cluster). But Mercury's **D9 sign
is Pisces, its debilitation**. In Sundara Rajan's language: the D1 promise is
loud, the D9 holding is weak. The shape is "earned, not inherited; capability
outruns luck" — the *struggling-but-capable* archetype the study itself describes.

## The corpus test — nine rules across a small chart set

Running the same nine tests across our in-house corpus (20 charts) produced a
pass/fail matrix. We report only the **aggregate** here — the per-person roster is
private and is deliberately **not** published.

| Test | Pass | Note |
|---|---|---|
| T1 · 2/9/10/11 lords all linked to Lagna lord | 0 / 20 | ceiling 3/4 |
| T2 · 9th, 10th, 11th all filled from the Moon | 0 / 20 | ceiling 2/3 |
| T3 · money through a door | 0 / 20 | not one chart |
| T4 · Indu Lagna holds a benefic | 3 / 20 | arithmetic rule |
| T5 · 2L / 9L / 10L Vargottama | 7 / 20 | plausible base rate |
| T6 · every debilitated wealth lord rescued | 19 / 20 | passes by default |
| T7 · ≥2 wealth lords dignified / in wealth houses | 10 / 20 | coin flip |
| T8 · no raw 2L–8L leak | 19 / 20 | passes by default |
| T9 · mixed verdict (no single rule decides) | 20 / 20 | tautological |

Read naively, this looks damning: three rules pass **0 / 20**. That is the trap.

## The null-model check — rare is not the same as true

Instead of asking "does this rule *predict* wealth" (which needs labelled
outcomes we do not have), we asked a question that needs no labels:
**"is this rule rare or common?"** Each rule was scored on 200,000 synthetic
charts under two nulls — one purely geometric (uniform longitudes) and one a
permutation null that keeps real planetary clustering but breaks the true
Ascendant–planet coupling. If a rule carries signal, it should sit clearly
above the permutation null. None does.

| Rule | Observed (n=20) | Permutation null | Reading |
|---|---|---|---|
| T1 | 0.0% | 0.3% | geometrically rare — untestable at n=20 |
| T2 | 0.0% | 0.0% | rare: a property of how planets cluster, not of wealth |
| T3 | 0.0% | 6.7% | rare, no signal |
| T4 | 15.0% | 23.2% | below the null |
| T5 | 35.0% | 29.4% | at the null |
| T6 | 95.0% | 91.8% | trivial |
| T7 | 50.0% | 46.3% | coin flip at the null |
| T8 | 95.0% | 92.4% | trivial |
| T9 | 100% | 100% | tautology |

## What this actually means

1. **The three 0/20 rules are uninformative, not refuted.** A rule that passes
   ~0.3% of the time under the null is *expected* to appear ~0 times in 20
   charts. Zero observed is exactly what randomness predicts. This is a
   zero-power problem, not a verdict against the rule.
2. **The 95% rules carry almost no discriminating power.** T6 and T8 pass by
   default (most charts simply have no debilitated wealth lord, or no 2L–8L
   conjunction). A test that passes almost everyone separates no one.
3. **"Usable spread" ≠ validity.** T7 has the widest split — and sits dead on
   the null. Entropy is not evidence. Spread and significance are different
   things.
4. **The right instrument is outcome-conditional:** P(wealth | rule passes) vs
   P(wealth | rule fails). That needs labelled outcomes and a much larger
   sample. Pass-rate analysis is simply the wrong tool, and we said so rather
   than dress it up.

Sundara Rajan's instinct survives all of this — *"seven charts can't prove a
rule, but they can teach us how to look."* Our small corpus taught us the same,
more bluntly: most of these rules don't fail on *some* charts, they fail on
*nearly all* of them, which is a statement about **statistical power**, not about
the classical texts.

## Privacy note

This article is served from a public bundle, so it contains **no seed-bank birth
data**. The worked example reproduces only the *derived* chart of our own founder
(and with the raw date, time, place and coordinates withheld); the corpus is
shown **in aggregate only**, with no names or individual charts. Any rule in the
app can be run against this same null-model harness as a rarity gate before it
reaches users — no personal data required.
`,
  },
];

export function getArticleBySlug(slug: string): ExpertArticle | undefined {
  return EXPERT_ARTICLES.find((a) => a.slug === slug);
}

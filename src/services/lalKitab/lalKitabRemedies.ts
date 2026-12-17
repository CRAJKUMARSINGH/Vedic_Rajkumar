import { REMEDIES, type Remedy, type RemedyKind } from './remedies1952';
import { GRAHAS, type Graha, type LalKitabHouse } from './lalKitabChart';

/**
 * Accessors over the remedies1952 transcription.
 *
 * Every lookup is kind-scoped and pending-scoped: `pending` rows are staged
 * for review and must never reach a rendered plan.
 */

/**
 * Execution protocol. Every plan carries it; a remedy without it is a
 * shopping list, not an instruction. 1952 golden rules.
 */
export const PROTOCOL = {
  daylightOnly: { en: 'Between sunrise and sunset only.', hi: 'केवल सूर्योदय से सूर्यास्त तक।' },
  duration: { en: '40 to 43 days with no break. Miss a day, restart.', hi: '40 से 43 दिन बिना नागा। एक दिन छूटा तो फिर से।' },
  oneAtATime: { en: 'One planet at a time.', hi: 'एक समय पर एक ग्रह।' },
  relative: { en: 'A blood relative may perform it for you.', hi: 'रक्त-संबंधी आपके लिए कर सकता है।' },
  abstain: { en: 'While it runs: no lying, alcohol, meat, and do not hurt your parents.', hi: 'अवधि में झूठ, नशा, मांस नहीं; माता-पिता को न दुखाएं।' },
  noStrongDonation: { en: 'Do not donate a strong planet\'s items.', hi: 'मजबूत ग्रह की वस्तु दान न करें।' },
  noFreeWeakItems: { en: 'Do not accept free items of a weak planet.', hi: 'कमजोर ग्रह की वस्तु मुफ्त में न लें।' },
} as const;

/**
 * Exact-house rows first, then General rows. Never another house's rows —
 * that is the classic mistake (copying someone else's remedy).
 */
export function remediesFor(graha: Graha, house: LalKitabHouse): Remedy[] {
  const live = REMEDIES.filter((x) => x.graha === graha && x.kind === 'remedy' && !x.pending);
  return [...live.filter((x) => x.house === house), ...live.filter((x) => x.house === 'general')];
}

export const successFor = (graha: Graha): Remedy[] =>
  REMEDIES.filter((x) => x.graha === graha && x.kind === 'success' && !x.pending);

export const dosFor = (graha: Graha): Remedy[] =>
  REMEDIES.filter((x) => x.graha === graha && x.kind === 'do' && !x.pending);

/**
 * Placement-aware success and do lines.
 *
 * House-matched rows first, then graha-general ones — the same precedence as
 * `remediesFor`. `successFor`/`dosFor` stay for graha-level callers, but the
 * chain must use this or a house-specific outcome leaks onto the wrong house.
 */
export function extrasFor(
  graha: Graha,
  house: LalKitabHouse,
): { success: Remedy[]; doLines: Remedy[] } {
  const pick = (kind: RemedyKind): Remedy[] => {
    const live = REMEDIES.filter((x) => x.graha === graha && x.kind === kind && !x.pending);
    return [...live.filter((x) => x.house === house), ...live.filter((x) => x.house === 'general')];
  };
  return { success: pick('success'), doLines: pick('do') };
}

/** Houses carrying at least one live house-specific remedy row for this graha. */
export function treatedHouses(graha: Graha): LalKitabHouse[] {
  const set = new Set<LalKitabHouse>();
  for (const row of REMEDIES) {
    if (row.graha === graha && row.house !== 'general' && row.kind === 'remedy' && !row.pending) {
      set.add(row.house);
    }
  }
  return [...set].sort((a, b) => a - b);
}

/** Counted slots only. Pending rows do not raise this. */
export const TREATED_TOTAL: number = GRAHAS.reduce((n, g) => n + treatedHouses(g).length, 0);

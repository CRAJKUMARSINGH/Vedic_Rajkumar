// SPDX-License-Identifier: MIT
/**
 * arudhaRules.ts — bilingual, typed, deny-by-default interpretation rules
 * for the Arudha Lagna (AL) system.
 *
 * Every rule carries `verified: false` until a pandit signs off in
 * `docs/PRASNA_GATE.md`. Nothing here ships as `verified: true` without
 * that sign-off. See: docs/adr/ADR-015-arudha-pada-convention.md
 *
 * Coverage (required by Req 4.2):
 *   - 7 planet-in-AL entries
 *   - 7 planet-in-11th-from-AL entries
 *   - 1 retention-test entry
 *   - 1 Moon-Rahu-in-AL warning
 *   - 3 dhan-yoga checks
 */

export interface ArudhaRule {
  id: string;
  planet: string;
  /** Which house from AL the rule applies to: 1 = AL itself, 11 = 11th from AL, 12 = 12th from AL */
  houseFromAl: 1 | 11 | 12;
  text: { en: string; hi: string };
  citation: string;
  verified: boolean;
}

export const ARUDHA_RULES: readonly ArudhaRule[] = [
  // ── Planet in AL (7 planets) ───────────────────────────────────────────────
  {
    id: 'al.occupant.sun',
    planet: 'Sun',
    houseFromAl: 1,
    text: {
      en: 'Sun in the AL: the native\'s public image is authoritative and commanding. Recognition through leadership, government connections, or the father\'s status.',
      hi: 'आरूढ लग्न में सूर्य: जातक की सार्वजनिक छवि अधिकारपूर्ण है। नेतृत्व, सरकारी संपर्क या पिता की प्रतिष्ठा से पहचान।',
    },
    citation: 'BPHS 29.4-5; Jaimini Sutras 1.1.30-32',
    verified: false,
  },
  {
    id: 'al.occupant.moon',
    planet: 'Moon',
    houseFromAl: 1,
    text: {
      en: 'Moon in the AL: the native is seen as nurturing, emotional, or changeable. Public image shifts with circumstances; popularity through the masses.',
      hi: 'आरूढ लग्न में चंद्र: जातक पालनपोषण करने वाला, भावुक या परिवर्तनशील दिखता है। जन-साधारण के बीच प्रसिद्धि।',
    },
    citation: 'BPHS 29.4-5',
    verified: false,
  },
  {
    id: 'al.occupant.mars',
    planet: 'Mars',
    houseFromAl: 1,
    text: {
      en: 'Mars in the AL: the native projects courage, aggression, or physicality. Seen as a fighter, athlete, or military figure.',
      hi: 'आरूढ लग्न में मंगल: जातक साहसी, आक्रामक या शारीरिक दिखता है। योद्धा, खिलाड़ी या सैनिक की छवि।',
    },
    citation: 'BPHS 29.4-5',
    verified: false,
  },
  {
    id: 'al.occupant.mercury',
    planet: 'Mercury',
    houseFromAl: 1,
    text: {
      en: 'Mercury in the AL: the native is seen as intelligent, communicative, or youthful. Image built through writing, trade, or expertise.',
      hi: 'आरूढ लग्न में बुध: जातक बुद्धिमान, वाक्पटु या युवा दिखता है। लेखन, व्यापार या विशेषज्ञता से छवि।',
    },
    citation: 'BPHS 29.4-5',
    verified: false,
  },
  {
    id: 'al.occupant.jupiter',
    planet: 'Jupiter',
    houseFromAl: 1,
    text: {
      en: 'Jupiter in the AL: the native is perceived as wise, learned, or spiritually elevated. Public image of a guru, teacher, or benefactor.',
      hi: 'आरूढ लग्न में बृहस्पति: जातक ज्ञानी, विद्वान या आध्यात्मिक दिखता है। गुरु, शिक्षक या उपकारी की छवि।',
    },
    citation: 'BPHS 29.4-5',
    verified: false,
  },
  {
    id: 'al.occupant.venus',
    planet: 'Venus',
    houseFromAl: 1,
    text: {
      en: 'Venus in the AL: the native projects beauty, luxury, or artistic talent. Image of an artist, wealthy person, or romantic figure.',
      hi: 'आरूढ लग्न में शुक्र: जातक सुंदर, विलासी या कलात्मक दिखता है। कलाकार, धनाढ्य या प्रेमी की छवि।',
    },
    citation: 'BPHS 29.4-5',
    verified: false,
  },
  {
    id: 'al.occupant.saturn',
    planet: 'Saturn',
    houseFromAl: 1,
    text: {
      en: 'Saturn in the AL: the native is seen as disciplined, austere, or burdened. Image of a worker, ascetic, or one who has overcome hardship.',
      hi: 'आरूढ लग्न में शनि: जातक अनुशासित, कठोर या भारग्रस्त दिखता है। श्रमिक, तपस्वी या संघर्ष से उभरे व्यक्ति की छवि।',
    },
    citation: 'BPHS 29.4-5',
    verified: false,
  },

  // ── Planet in 11th from AL (7 planets) ────────────────────────────────────
  {
    id: 'al.11th.sun',
    planet: 'Sun',
    houseFromAl: 11,
    text: {
      en: 'Sun in the 11th from AL: income and gains flow through authority figures, government, or the father\'s network. Public image supported by powerful alliances.',
      hi: '11वें से सूर्य: अधिकारियों, सरकार या पिता के नेटवर्क से आय। शक्तिशाली गठबंधन से छवि समर्थित।',
    },
    citation: 'BPHS 29.4-5; retention principle',
    verified: false,
  },
  {
    id: 'al.11th.moon',
    planet: 'Moon',
    houseFromAl: 11,
    text: {
      en: 'Moon in the 11th from AL: gains through the public, women, or liquid resources. Fluctuating but ultimately positive inflow to the public image.',
      hi: '11वें से चंद्र: जनसाधारण, महिलाओं या तरल संपदा से लाभ। उतार-चढ़ाव के साथ सकारात्मक आवक।',
    },
    citation: 'BPHS 29.4-5; retention principle',
    verified: false,
  },
  {
    id: 'al.11th.mars',
    planet: 'Mars',
    houseFromAl: 11,
    text: {
      en: 'Mars in the 11th from AL: gains through courage, competition, or landed property. The native\'s public reputation benefits from active effort.',
      hi: '11वें से मंगल: साहस, प्रतिस्पर्धा या भूमि से लाभ। सक्रिय प्रयास से सार्वजनिक प्रतिष्ठा में वृद्धि।',
    },
    citation: 'BPHS 29.4-5; retention principle',
    verified: false,
  },
  {
    id: 'al.11th.mercury',
    planet: 'Mercury',
    houseFromAl: 11,
    text: {
      en: 'Mercury in the 11th from AL: gains through trade, communication, or networks. Public image supported by commercial activity and social connections.',
      hi: '11वें से बुध: व्यापार, संचार या नेटवर्क से लाभ। वाणिज्यिक गतिविधि से छवि समर्थित।',
    },
    citation: 'BPHS 29.4-5; retention principle',
    verified: false,
  },
  {
    id: 'al.11th.jupiter',
    planet: 'Jupiter',
    houseFromAl: 11,
    text: {
      en: 'Jupiter in the 11th from AL: strong gains through dharmic activity, teaching, or progeny. The native\'s public image grows through wisdom and generosity.',
      hi: '11वें से बृहस्पति: धार्मिक कार्य, शिक्षण या संतान से प्रबल लाभ। ज्ञान और उदारता से छवि में वृद्धि।',
    },
    citation: 'BPHS 29.4-5; retention principle',
    verified: false,
  },
  {
    id: 'al.11th.venus',
    planet: 'Venus',
    houseFromAl: 11,
    text: {
      en: 'Venus in the 11th from AL: gains through luxury goods, arts, or partnerships. Public image enriched by material prosperity and social grace.',
      hi: '11वें से शुक्र: विलासिता, कला या साझेदारी से लाभ। भौतिक समृद्धि से छवि समृद्ध।',
    },
    citation: 'BPHS 29.4-5; retention principle',
    verified: false,
  },
  {
    id: 'al.11th.saturn',
    planet: 'Saturn',
    houseFromAl: 11,
    text: {
      en: 'Saturn in the 11th from AL: steady long-term gains through persistent effort, service, or the masses. Slow but reliable accumulation supporting the public image.',
      hi: '11वें से शनि: निरंतर प्रयास, सेवा या जनसाधारण से धीमे लेकिन स्थिर दीर्घकालिक लाभ।',
    },
    citation: 'BPHS 29.4-5; retention principle',
    verified: false,
  },

  // ── Retention test (12th from AL) ─────────────────────────────────────────
  {
    id: 'al.retention.test',
    planet: 'any',
    houseFromAl: 12,
    text: {
      en: 'More planets in the 12th from AL than the 11th: the public image suffers outflow — wealth, reputation, or resources are spent faster than they accumulate. Remedies focus on strengthening the 11th.',
      hi: '12वें में 11वें से अधिक ग्रह: सार्वजनिक छवि में बहिर्वाह — संपत्ति, प्रतिष्ठा या संसाधन संचय से तेज़ खर्च। उपाय 11वें को मजबूत करने पर केंद्रित।',
    },
    citation: 'Classical retention principle; retention heuristic per ADR-015',
    verified: false,
  },

  // ── Moon-Rahu in AL warning ────────────────────────────────────────────────
  {
    id: 'al.warning.moon-rahu',
    planet: 'Moon',
    houseFromAl: 1,
    text: {
      en: 'Moon and Rahu both in the AL: the public image carries a shadowy or deceptive quality. The native may be seen as manipulative or may attract false accusations. Exercise caution with public statements.',
      hi: 'चंद्र और राहु दोनों आरूढ लग्न में: सार्वजनिक छवि में छाया या भ्रामकता। जातक पर मिथ्या आरोप का जोखिम। सार्वजनिक वक्तव्य में सावधानी।',
    },
    citation: 'BPHS 29.4-5; classical Jaimini warning on AL affliction',
    verified: false,
  },

  // ── Dhan-yoga checks (minimum 3) ──────────────────────────────────────────
  {
    id: 'al.dhan.jupiter-11th',
    planet: 'Jupiter',
    houseFromAl: 11,
    text: {
      en: 'Jupiter in the 11th from AL with the AL lord strong: a classic dhan-yoga indicator. The native accumulates wealth through righteous means and their reputation grows with prosperity.',
      hi: '11वें में बृहस्पति और आरूढेश बलवान: शास्त्रीय धन-योग। जातक धर्मसम्मत उपायों से संपत्ति संचय करता है।',
    },
    citation: 'Classical dhan-yoga: 11th from AL with Jupiter; BPHS 29.4-5',
    verified: false,
  },
  {
    id: 'al.dhan.venus-al',
    planet: 'Venus',
    houseFromAl: 1,
    text: {
      en: 'Venus in the AL: strong dhan-yoga. The native acquires wealth and luxury goods through their public image. Financial success is visible and attracts further prosperity.',
      hi: 'आरूढ लग्न में शुक्र: प्रबल धन-योग। जातक अपनी छवि के माध्यम से संपत्ति प्राप्त करता है।',
    },
    citation: 'Venus as karak for wealth in AL; BPHS 29.4-5',
    verified: false,
  },
  {
    id: 'al.dhan.jupiter-al',
    planet: 'Jupiter',
    houseFromAl: 1,
    text: {
      en: 'Jupiter in the AL: dharmic wealth yoga. The native accumulates resources through teaching, advising, or spiritual service. Wealth is public and respected.',
      hi: 'आरूढ लग्न में बृहस्पति: धार्मिक धन-योग। शिक्षण, परामर्श या आध्यात्मिक सेवा से संपत्ति। धन सार्वजनिक और सम्मानित।',
    },
    citation: 'Jupiter in AL as wealth-dharma indicator; BPHS 29.4-5',
    verified: false,
  },
];

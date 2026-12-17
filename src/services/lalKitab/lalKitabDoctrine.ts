import type { Graha } from './lalKitabChart';

/**
 * Doctrine around the remedies: what to reach for by goal, what voids a plan,
 * where the book comes from.
 *
 * Tagging: the goal/special/mistake/history blocks carry no per-row provenance
 * in the source. Everything here is `tradition` except the §7 verse, which is
 * quoted from the 1952 Mars chapter and is tagged 1952 verbatim. Do not
 * promote a row to 1952 without the page.
 *
 * Goals hold remedy ids, never act text, so a corrected row propagates.
 */

export interface LifeGoal {
  readonly id: string;
  readonly goal: { readonly en: string; readonly hi: string };
  readonly note: { readonly en: string; readonly hi: string };
  readonly refs: readonly string[];
}

/** Remedies by life goal. */
export const LIFE_GOALS: readonly LifeGoal[] = [
  {
    id: 'wealth',
    goal: { en: 'Wealth', hi: 'धन' },
    note: {
      en: 'Sweetness given is the Mangal route to wealth; chana dal or haldi is the Guru route.',
      hi: 'मिठाई बांटना मंगल का धन-मार्ग है; चने की दाल या हल्दी गुरु का मार्ग है।',
    },
    refs: ['mars-12-1', 'mars-12-2', 'mars-12-3', 'jup-gen-1'],
  },
  {
    id: 'career',
    goal: { en: 'Career and business', hi: 'करियर व व्यापार' },
    note: {
      en: 'Sweet and water before work; for business, surma buried and ten labourers fed together.',
      hi: 'काम से पहले मीठा और पानी; व्यापार हेतु सुरमा दबाना और दस मजदूरों को साथ खिलाना।',
    },
    refs: ['sun-7-1', 'sat-1-2', 'sat-1-3'],
  },
  {
    id: 'name',
    goal: { en: 'Name and recognition', hi: 'नाम व प्रतिष्ठा' },
    note: {
      en: 'Respect father and seniors; keep copper with you.',
      hi: 'पिता और वरिष्ठों का सम्मान; तांबा पास रखें।',
    },
    refs: ['sun-do-1', 'sun-gen-1'],
  },
  {
    id: 'marriage',
    goal: { en: 'Marriage', hi: 'विवाह' },
    note: {
      en: 'Copper or a flower into a drain, jowar donated; after marriage the Ketu blanket.',
      hi: 'नाले में तांबा या फूल, ज्वार दान; विवाह के बाद केतु का कंबल।',
    },
    refs: ['ven-8-1', 'ven-8-2', 'ketu-8-1'],
  },
  {
    id: 'children',
    goal: { en: 'Children', hi: 'संतान' },
    note: {
      en: 'No temple inside the house; feed dogs.',
      hi: 'घर में मंदिर न रखें; कुत्तों को खिलाएं।',
    },
    refs: ['jup-7-1', 'ketu-gen-1'],
  },
  {
    id: 'home',
    goal: { en: 'Home', hi: 'घर' },
    note: {
      en: 'An empty 4th is a blessing. No milk at night.',
      hi: 'खाली चौथा भाव वरदान है। रात में दूध नहीं।',
    },
    refs: ['sat-4-1'],
  },
  {
    id: 'enemies',
    goal: { en: 'Enemies', hi: 'शत्रु' },
    note: {
      en: 'Rahu is exalted in the 6th; Chandra makes fighting planets shake hands.',
      hi: 'राहु छठे में उच्च है; चंद्र लड़ते ग्रहों को हाथ मिलवाता है।',
    },
    refs: ['rahu-succ-1', 'moon-succ-1'],
  },
];

/** Remedies outside the single-planet frame. */
export interface SpecialRemedy {
  readonly id: string;
  readonly act: { readonly en: string; readonly hi: string };
}

export const SPECIAL_REMEDIES: readonly SpecialRemedy[] = [
  {
    id: 'rin',
    act: {
      en: 'Rin (ancestral debt) is settled jointly: every family member contributes and the remedy is done together.',
      hi: 'ऋण सामूहिक रूप से तय होता है: परिवार का हर सदस्य योगदान दे, उपाय साथ किया जाए।',
    },
  },
  {
    id: 'family',
    act: {
      en: 'Family remedy: sweet rotis to dogs and crows every month; a hollow yellow pumpkin at a place of worship every 3, 6 or 12 months.',
      hi: 'पारिवारिक उपाय: हर माह कुत्तों-कौओं को मीठी रोटी; 3, 6 या 12 माह में पूजा-स्थान पर खोखला पीला कद्दू।',
    },
  },
  {
    id: 'water',
    act: {
      en: 'Flowing water: Rahu (barley, coconut), Shani (iron, oil).',
      hi: 'बहता जल: राहु (जौ, नारियल), शनि (लोहा, तेल)।',
    },
  },
  {
    id: 'feeding',
    act: {
      en: 'Feeding: cows (Venus), dogs (Ketu), crows and fish (Saturn), birds (Mercury).',
      hi: 'भोजन: गाय (शुक्र), कुत्ते (केतु), कौए-मछलियां (शनि), पक्षी (बुध)।',
    },
  },
];

/** Mistakes that void a plan. */
export interface Mistake {
  readonly id: string;
  readonly act: { readonly en: string; readonly hi: string };
}

export const MISTAKES: readonly Mistake[] = [
  {
    id: 'wrong-chart',
    act: {
      en: 'Reading a Vedic kundali and applying Lal Kitab remedies to it. Aries is house 1 for everyone.',
      hi: 'वैदिक कुंडली पढ़कर उस पर लाल किताब के उपाय लगाना। हर किसी के लिए मेष प्रथम भाव है।',
    },
  },
  {
    id: 'copied',
    act: {
      en: "Copying someone else's remedy: same planet, different house, different remedy.",
      hi: 'किसी और का उपाय नकल करना: वही ग्रह, दूसरा भाव, दूसरा उपाय।',
    },
  },
  {
    id: 'viral',
    act: {
      en: 'Viral remedies absent from the 1952 transcription: barley washed in milk for Rahu, 400 g surma in water, silver on the big toes, a blue flower buried at sunset. Check your edition.',
      hi: '1952 प्रति में न मिलने वाले वायरल उपाय: राहु हेतु दूध में धुला जौ, पानी में 400 ग्राम सुरमा, अंगूठों में चांदी, सूर्यास्त पर नीला फूल दबाना। अपना संस्करण जांचें।',
    },
  },
  {
    id: 'too-many',
    act: {
      en: 'Too many at once. One planet at a time.',
      hi: 'एक साथ बहुत सारे। एक समय पर एक ग्रह।',
    },
  },
];

/** The way of life. The verse is Mars's own 1952 couplet. */
export const WAY_OF_LIFE = {
  verse: {
    en: 'Charity, good work and kindness make Mangal Dev good by himself.',
    hi: 'दान, करम, भलाई दुनिया में — मंगल नेक खुद ही होता है।',
    source: '1952',
    verbatim: true,
  },
  closing: {
    en: 'Serve the person. The planet works for you.',
    hi: 'व्यक्ति की सेवा करें। ग्रह आपके लिए काम करता है।',
  },
} as const;

/** Where the book comes from. */
export interface HistoryLine {
  readonly en: string;
  readonly hi: string;
}

export const HISTORY: readonly HistoryLine[] = [
  {
    en: 'Five Urdu volumes, 1939 to 1952: Farmaan, Armaan, Gutka, Farmaan Tarmeem Shuda, and the 1,173-page Lal Kitab of 1952.',
    hi: 'पांच उर्दू खंड, 1939 से 1952: फरमान, अरमान, गुटका, फरमान तरमीम शुदा, और 1952 की 1173 पृष्ठ की लाल किताब।',
  },
  {
    en: 'Written by Pandit Roop Chand Joshi (1898-1982) of Pharwala, Jalandhar. The books named no author and carried Sharma Girdhari Lal as publisher.',
    hi: 'फरवाला, जालंधर के पंडित रूपचंद जोशी (1898-1982) द्वारा। पुस्तकों पर लेखक नहीं, प्रकाशक शर्मा गिरधारी लाल थे।',
  },
  {
    en: 'A copy of the 1939 volume is kept in the Lahore Museum.',
    hi: '1939 खंड की एक प्रति लाहौर संग्रहालय में है।',
  },
  {
    en: 'Red was the colour of account books. Lal Kitab calls itself a worldly account, and makes no claim to be God.',
    hi: 'लाल रंग बहीखाते का रंग था। लाल किताब स्वयं को दुनियावी हिसाब कहती है, ईश्वर होने का दावा नहीं करती।',
  },
  {
    en: 'Its pages carry Sufi and Persian couplets beside Jyotish rules: the language of pre-partition Punjab.',
    hi: 'इसके पन्नों पर ज्योतिष नियमों के साथ सूफी और फारसी शेर हैं: बंटवारे से पहले के पंजाब की भाषा।',
  },
];

/**
 * Trouble domains that call for a remedy, per graha — the "needs a remedy
 * when" line of each chapter. Placement still decides which rows apply.
 */
export const NEEDS_REMEDY: Readonly<Record<Graha, { readonly en: string; readonly hi: string }>> = {
  Sun: {
    en: 'Trouble in father, government, name and status.',
    hi: 'पिता, सरकार, नाम और प्रतिष्ठा में परेशानी।',
  },
  Moon: {
    en: 'Trouble in mother, peace of mind, milk and water.',
    hi: 'माता, मानसिक शांति, दूध और जल में परेशानी।',
  },
  Mars: {
    en: 'Trouble in brothers, courage, blood and land.',
    hi: 'भाइयों, साहस, रक्त और भूमि में परेशानी।',
  },
  Mercury: {
    en: 'Trouble in sister, daughter, bua, speech and business.',
    hi: 'बहन, बेटी, बुआ, वाणी और व्यापार में परेशानी।',
  },
  Jupiter: {
    en: 'Trouble in father, grandfather, guru, gold and wisdom.',
    hi: 'पिता, दादा, गुरु, स्वर्ण और बुद्धि में परेशानी।',
  },
  Venus: {
    en: 'Trouble in wife, home comforts, cows and beauty.',
    hi: 'पत्नी, घर का सुख, गायें और सौंदर्य में परेशानी।',
  },
  Saturn: {
    en: 'Trouble in uncles, workers, labour and justice.',
    hi: 'चाचा, मजदूर, श्रम और न्याय में परेशानी।',
  },
  Rahu: {
    en: "Trouble in in-laws, sudden events, the mind's restlessness.",
    hi: 'ससुराल, आकस्मिक घटनाओं और मन की बेचैनी में परेशानी।',
  },
  Ketu: {
    en: 'Trouble in son, maternal uncle, dogs and travel.',
    hi: 'पुत्र, मामा, कुत्तों और यात्रा में परेशानी।',
  },
};

/**
 * What each graha is in Lal Kitab — the portrait each chapter draws before
 * its remedies. Prose doctrine, not a remedy row; untagged like HISTORY.
 */
export const WHO_IS: Readonly<Record<Graha, readonly { readonly en: string; readonly hi: string }[]>> = {
  Sun: [
    { en: 'Never weak on his own — the planets sitting with him decide the result.', hi: 'स्वयं कभी कमजोर नहीं — साथ बैठे ग्रह परिणाम तय करते हैं।' },
    { en: 'Brihaspati Dev is his father, Shani Dev is his son.', hi: 'बृहस्पति देव उसके पिता, शनि देव उसका पुत्र है।' },
    { en: 'Mangal Dev in the 6th and Ketu in the 1st make him give exalted results.', hi: 'छठे में मंगल और प्रथम में केतु उसे उच्च फल दिलाते हैं।' },
    { en: 'He and Shani Dev never fight; if they do, Shukra Dev pays the price.', hi: 'वह और शनि देव कभी नहीं लड़ते; लड़ें तो शुक्र देव बलि चढ़ता है।' },
  ],
  Moon: [
    { en: "An empty 4th house is a blessing: it gives good and noble results.", hi: 'खाली चौथा भाव वरदान है: अच्छे और महान परिणाम देता है।' },
    { en: "Even when weak outside his house, he still 'gives milk' (support) to the home.", hi: "घर से बाहर कमजोर होने पर भी वह घर को 'दूध' (सहारा) देता रहता है।" },
    { en: 'Among planets that fight, Chandra Dev makes them friends.', hi: 'लड़ते ग्रहों में चंद्र देव उन्हें मित्र बना देता है।' },
    { en: "Rahu-Ketu in Chandra Dev's house make even Shani Dev and Budh Dev do good.", hi: "चंद्र के भाव में राहु-केतु शनि और बुध को भी अच्छा कराते हैं।" },
    { en: "The older the 'rice of the Moon' kept in the house, the greater its value in old age.", hi: "घर में रखे 'चंद्र के चावल' जितने पुराने, वृद्धावस्था में उतने मूल्यवान।" },
  ],
  Mars: [
    { en: 'Rahu is his elephant, forever fighting Ketu.', hi: 'राहु उसका हाथी है, जो केतु से सदैव लड़ता है।' },
    { en: 'When Chandra Dev and Surya Dev help him, he does not stay bad.', hi: 'चंद्र और सूर्य देव की मदद मिलने पर वह बुरा नहीं रहता।' },
    { en: 'With an enemy or sinful planet beside him, he still does not turn bad.', hi: 'पास में शत्रु या पापी ग्रह होने पर भी वह बुरा नहीं होता।' },
    { en: 'A good Mangal in the 8th guards the 3rd house road against sudden mishaps.', hi: 'अष्टम में अच्छा मंगल तृतीय भाव के मार्ग को आकस्मिक दुर्घटनाओं से बचाता है।' },
  ],
  Mercury: [
    { en: "Alone, Budh Dev is the sky's dome: neutral and fair.", hi: 'अकेला बुध आकाश का गुंबद है: तटस्थ और निष्पक्ष।' },
    { en: 'In 3 to 8 he helps Surya Dev; in 9 to 12 he strengthens Shani Dev.', hi: '3 से 8 में वह सूर्य की, 9 से 12 में शनि की मदद करता है।' },
    { en: "In the 7th he is a 'paras' (philosopher's stone) that lifts the planet with him.", hi: 'सप्तम में वह \'परस\' (दर्शन-पाषाण) है जो साथी ग्रह को उठाता है।' },
    { en: 'In 1 and 9 he is a wandering king; in the 5th he gives wealth and children.', hi: '1 और 9 में वह पर्यटित राजा; 5 में धन और संतान देता है।' },
    { en: 'When Budh Dev is weak or asleep, the results of both Shani Dev and Guru Dev fade.', hi: 'बुध कमजोर या निद्रित हो तो शनि और गुरु दोनों के फल मंद हो जाते हैं।' },
  ],
  Jupiter: [
    { en: 'Lal Kitab calls him the Creator, the universal Guru, Brahma ji.', hi: 'लाल किताब उसे सृष्टिकर्ता, सर्वगुरु, ब्रह्मा जी कहती है।' },
    { en: 'In houses 1 to 5 or the 12th he helps Shani Dev and Surya Dev; in 6 to 11 he helps only Shani Dev.', hi: '1 से 5 या 12 में वह शनि और सूर्य दोनों की, 6 से 11 में केवल शनि की मदद करता है।' },
    { en: "When he enters an enemy's house, he ends the enmity.", hi: 'शत्रु के भाव में प्रवेश करते ही वह वैर समाप्त कर देता है।' },
    { en: 'Alone, he helps everyone, even when no one else does.', hi: 'अकेला वह सबकी मदद करता है, भले और कोई न करे।' },
    { en: 'In his Mahadasha, he does not give bad results in the first eight years.', hi: 'अपने महादशा के पहले आठ वर्षों में वह बुरे फल नहीं देता।' },
    { en: 'Joined with sinful planets or Budh Dev, he becomes molten gold.', hi: 'पापी ग्रहों या बुध के साथ मिलकर वह पिघला सोना बन जाता है।' },
  ],
  Venus: [
    { en: 'Alone, Shukra Dev never does harm, in whichever house he sits.', hi: 'अकेला शुक्र किसी भी भाव में बैठकर कभी हानि नहीं करता।' },
    { en: 'He gets his eye from Shani Dev, so he sees all four directions.', hi: 'उसे दृष्टि शनि देव से मिलती है, इसलिए वह चारों दिशाएं देखता है।' },
    { en: 'When Shani Dev is in trouble, Shukra Dev becomes the offering (bali).', hi: "शनि देव के संकट में शुक्र देव बलि (चढ़ौवा) बन जाता है।" },
    { en: 'Houses 12 and 2 are his best; in the 3rd he turns bold, like a man.', hi: '12 और 2 उसके सर्वोत्तम भाव; 3 में वह पुरुष की भांति साहसी हो जाता है।' },
    { en: 'With another planet, he is ruled by that planet.', hi: 'किसी अन्य ग्रह के साथ होने पर वह उस ग्रह के अधीन होता है।' },
  ],
  Saturn: [
    { en: "Lal Kitab calls him 'Ichchhadhari': he can harm and he can bless, as he wills.", hi: "लाल किताब उसे 'इच्छाधारी' कहती है: मन चाहे तो हानि कर सकता है, आशीर्वाद भी दे सकता है।" },
    { en: 'When he sets out to help, he helps fully and brightens life.', hi: 'मदद करने निकले तो वह पूरा मदद करता है और जीवन प्रकाशित करता है।' },
    { en: 'He never harms Shukra Dev or a child.', hi: 'वह शुक्र देव या किसी बच्चे को कभी हानि नहीं करता।' },
    { en: 'In the 2nd he serves Guru Dev; the 8th is his headquarters.', hi: 'द्वितीय में वह गुरु की सेवा करता है; अष्टम उसका मुख्यालय है।' },
    { en: "Heavy in the 1st, less in the 3rd, least in the 6th — 'but not bad always'.", hi: 'प्रथम में भारी, तृतीय में कम, षष्ठ में न्यूनतम — परंतु सदा बुरा नहीं।' },
  ],
  Rahu: [
    { en: 'His colour is dark blue. His work is to flash.', hi: 'उसका रंग गहरा नीला है। उसका काम चमकना है।' },
    { en: 'He grows hotter with Surya Dev and cools down with Chandra Dev.', hi: 'सूर्य देव से वह अधिक तपता है और चंद्र से ठंडा होता है।' },
    { en: 'Exalted in the 6th. In the 8th, even the 12th trembles.', hi: 'षष्ठ में उच्च। अष्टम में बारहवां भाव भी काँपता है।' },
    { en: 'Mangal Dev in the 12th makes Rahu a zero.', hi: 'बारहवें में मंगल देव राहु को शून्य कर देता है।' },
    { en: "Always Shukra Dev's enemy, yet Ketu's master.", hi: 'सदैव शुक्र का शत्रु, फिर भी केतु का स्वामी।' },
  ],
  Ketu: [
    { en: 'With Guru Dev, Ketu is at his best. With Chandra Dev (the mother), he himself turns weak.', hi: 'गुरु के साथ केतु सर्वोत्तम है। चंद्र (माता) के साथ वह स्वयं कमजोर हो जाता है।' },
    { en: 'In the 12th he climbs to the sky and rises above the world.', hi: 'बारहवें में वह आकाश में चढ़कर संसार से ऊंचा हो जाता है।' },
    { en: 'With Shani Dev or Mangal Dev, Ketu is not so bad. A third planet joining makes all three weak.', hi: 'शनि या मंगल के साथ केतु अधिक बुरा नहीं। तीसरा ग्रह जुड़ते ही तीनों कमजोर।' },
    { en: "The 6th is his permanent house, and also where he is low. Lal Kitab says both.", hi: 'षष्ठ उसका पक्का घर है और निम्न स्थान भी। लाल किताब दोनों कहती है।' },
    { en: 'Ketu in the early houses makes Guru Dev weak. Even one child keeps the family line going.', hi: 'आरंभिक भावों में केतु गुरु को कमजोर करता है। एक संतान भी वंश चलाती है।' },
  ],
};

/** Grahas that own at least one goal, for cross-checking against the frame. */
export const GOAL_GRAHAS: readonly Graha[] = [...new Set(
  LIFE_GOALS.flatMap((goal) => goal.refs.map((ref) => ref.split('-')[0]!)),
)].map((prefix) => {
  const map: Record<string, Graha> = {
    sun: 'Sun', moon: 'Moon', mars: 'Mars', mer: 'Mercury', jup: 'Jupiter',
    ven: 'Venus', sat: 'Saturn', rahu: 'Rahu', ketu: 'Ketu',
  };
  return map[prefix]!;
});

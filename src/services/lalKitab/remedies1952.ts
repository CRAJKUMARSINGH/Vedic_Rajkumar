import type { Graha, LalKitabHouse } from './lalKitabChart';

/**
 * Transcription of the published Lal Kitab remedy dossier.
 *
 * Provenance is per row and is the contract:
 *   1952      = checked against a Hindi transcription of the 1952 volume
 *               for the house named
 *   tradition = taught by practitioners, absent from the 1952 text
 * Never re-tag a row without the source page in hand.
 *
 * Mercury is the only graha whose 1952 rows are house-less: the source heads
 * them "General" and gives no khana.
 *
 * `pending` rows are staged, not live: every lookup filters them out until a
 * reviewer clears them against the source page. A pending row must carry the
 * `chapter` it was staged from.
 */

export type RemedySource = '1952' | 'tradition';
export type RemedyKind = 'remedy' | 'success' | 'do';

export interface Remedy {
  readonly id: string;
  readonly graha: Graha;
  readonly house: LalKitabHouse | 'general';
  readonly kind: RemedyKind;
  readonly act: { readonly en: string; readonly hi: string };
  readonly source: RemedySource;
  readonly verbatim?: true;
  /** Staged for review; invisible to every lookup until cleared. */
  readonly pending?: true;
  /** Source chapter. Required on pending rows. */
  readonly chapter?: string;
}

const r = (
  id: string, graha: Graha, house: LalKitabHouse | 'general', kind: RemedyKind,
  en: string, hi: string, source: RemedySource, verbatim?: true,
): Remedy => ({ id, graha, house, kind, act: { en, hi }, source, ...(verbatim ? { verbatim } : {}) });

export const REMEDIES: readonly Remedy[] = [
  r('sun-7-1', 'Sun', 7, 'remedy', 'Put a little sweet in your mouth, sip water, then leave for work.', 'मुंह में थोड़ी मिठाई रखें, पानी पिएं, फिर काम पर जाएं।', '1952'),
  r('sun-7-2', 'Sun', 7, 'remedy', 'After the evening meal, put out the chulha fire with milk.', 'रात के खाने के बाद चूल्हे की आग दूध से बुझाएं।', '1952'),
  r('sun-7-3', 'Sun', 7, 'remedy', 'Before eating, offer the first morsel of food to the fire.', 'खाने से पहले पहला ग्रास आग को अर्पित करें।', '1952'),
  r('sun-7-4', 'Sun', 7, 'remedy', 'Bury a piece of copper in the ground.', 'तांबे का टुकड़ा जमीन में दबाएं।', 'tradition'),
  r('sun-gen-1', 'Sun', 'general', 'remedy', 'Keep copper with you or at home.', 'तांबा अपने पास या घर में रखें।', 'tradition'),
  r('sun-succ-1', 'Sun', 'general', 'success', 'Before any important meeting, interview or deal: something sweet, a sip of water, then go.', 'किसी भी महत्वपूर्ण बैठक, इंटरव्यू या सौदे से पहले: कुछ मीठा, एक घूंट पानी, फिर चलें।', '1952'),
  r('sun-do-1', 'Sun', 'general', 'do', 'Respect your father and senior officers. Fix the planets sitting with Surya Dev — they decide his result.', 'पिता और वरिष्ठ अधिकारियों का सम्मान करें। सूर्य के साथ बैठे ग्रह ठीक करें — वही परिणाम तय करते हैं।', '1952'),
  r('moon-6-1', 'Moon', 6, 'remedy', 'Get a well or drinking-water point built at a hospital or mortuary.', 'अस्पताल या मुर्दाघर में कुआं या पेयजल-स्थान बनवाएं।', '1952'),
  r('moon-6-2', 'Moon', 6, 'remedy', 'Drink milk only in the daytime, never at night.', 'दूध केवल दिन में पिएं, रात में कभी नहीं।', '1952'),
  r('moon-6-3', 'Moon', 6, 'remedy', 'Give Surya, Mangal or Guru items at a place of worship.', 'पूजा-स्थान पर सूर्य, मंगल या गुरु की वस्तु दें।', '1952'),
  r('moon-6-4', 'Moon', 6, 'remedy', 'Never donate milk here. It works against you.', 'यहां दूध दान न करें, उलटा असर करता है।', 'tradition'),
  r('moon-gen-1', 'Moon', 'general', 'remedy', 'Offer rice or milk at a place of worship. Keep silver.', 'पूजा-स्थान पर चावल या दूध चढ़ाएं। चांदी रखें।', 'tradition'),
  r('moon-succ-1', 'Moon', 'general', 'success', 'Chandra looking at Guru brings daulat zyada: serve your mother, respect your teachers.', 'चंद्र की दृष्टि गुरु पर धन बढ़ाती है: माता की सेवा करें, गुरुजनों का आदर करें।', '1952', true),
  r('moon-do-1', 'Moon', 'general', 'do', 'Touch your mother\'s feet. Keep home, mother and water matters clean and peaceful.', 'माता के चरण छुएं। घर, माता और जल के मामले शांत रखें।', '1952'),
  r('mars-12-1', 'Mars', 12, 'remedy', 'Add sugar to the water you offer to Surya Dev.', 'सूर्य देव को दिए जल में शक्कर मिलाएं।', '1952'),
  r('mars-12-2', 'Mars', 12, 'remedy', 'Feed sweet roti to dogs and fakirs.', 'कुत्तों और फकीरों को मीठी रोटी खिलाएं।', '1952'),
  r('mars-12-3', 'Mars', 12, 'remedy', 'Offer batashe at a place of worship.', 'पूजा-स्थान पर बताशे चढ़ाएं।', '1952'),
  r('mars-4-1', 'Mars', 4, 'remedy', 'Fill a clay pot with honey and bury it at a lonely place.', 'मिट्टी के बर्तन में शहद भरकर सुनसान जगह दबाएं।', 'tradition'),
  r('mars-12-4', 'Mars', 12, 'remedy', 'Start the morning with honey.', 'सुबह शहद से शुरू करें।', 'tradition'),
  r('mars-succ-1', 'Mars', 12, 'success', 'Gave sweetness, fed people sweets; no lack of gold or wealth.', 'दिया मीठा लोगों को, कमी जर न दौलत।', '1952', true),
  r('mars-do-1', 'Mars', 'general', 'do', 'Keep good relations with your brothers. Pick one stand and keep it — Mangal hates double-dealing.', 'भाइयों से अच्छे संबंध रखें। एक रुख चुनें और निभाएं — मंगल दो-रंगी नहीं सहता।', '1952'),
  r('mars-gen-1', 'Mars', 'general', 'remedy', 'Charity, good work and kindness make Mangal Dev good by himself: give daan, do good work, be kind.', 'दान, करम, भलाई दुनिया में — मंगल नेक खुद ही होता है: दान दें, अच्छे कर्म करें, भलाई करें।', '1952', true),
  r('mer-gen-1', 'Mercury', 'general', 'remedy', 'Weak Budh Dev? Pierce the nose and wear silver in it.', 'बुध कमजोर? नाक छिदवाकर उसमें चांदी पहनें।', '1952'),
  r('mer-gen-2', 'Mercury', 'general', 'remedy', 'Clean your teeth with alum (phitkari).', 'दांत फिटकरी से साफ करें।', '1952'),
  r('mer-gen-3', 'Mercury', 'general', 'remedy', 'Many in the family with weak Budh Dev? Serve or donate a goat.', 'परिवार में कई बुध कमजोर? बकरी की सेवा या दान करें।', '1952'),
  r('mer-9-1', 'Mercury', 9, 'remedy', 'Nose piercing, or worship of Maa Durga.', 'नाक छिदवाना, या मां दुर्गा की उपासना।', 'tradition'),
  r('mer-12-1', 'Mercury', 12, 'remedy', 'Nose piercing, or worship of Maa Durga.', 'नाक छिदवाना, या मां दुर्गा की उपासना।', 'tradition'),
  r('mer-gen-4', 'Mercury', 'general', 'remedy', 'Feed green moong to birds.', 'पक्षियों को हरा मूंग खिलाएं।', 'tradition'),
  r('mer-succ-1', 'Mercury', 'general', 'success', 'Budh is the switch for Shani, Guru and the 11th house of gains. Fix Budh and two big planets work for your income.', 'बुध शनि, गुरु और लाभ भाव की कुंजी है। बुध ठीक करें तो दो बड़े ग्रह आय के लिए काम करते हैं।', '1952'),
  r('mer-do-1', 'Mercury', 'general', 'do', 'Respect your sisters, daughters and bua. Watch your words — Budh is speech.', 'बहनों, बेटियों और बुआ का सम्मान करें। शब्द संभालें — बुध वाणी है।', '1952'),
  r('jup-7-1', 'Jupiter', 7, 'remedy', 'Do not keep a temple inside the house.', 'घर के भीतर मंदिर न रखें।', '1952'),
  r('jup-7-2', 'Jupiter', 7, 'remedy', 'Keep Mangal items (red rattis) wrapped in yellow cloth or with gold.', 'मंगल की वस्तुएं (लाल रत्ती) पीले कपड़े में या सोने के साथ रखें।', '1952'),
  r('jup-7-3', 'Jupiter', 7, 'remedy', 'When Guru Dev is weak here, do the Chandra remedy.', 'यहां गुरु कमजोर हो तो चंद्र का उपाय करें।', '1952'),
  r('jup-7-4', 'Jupiter', 7, 'remedy', 'Never donate new clothes.', 'नए कपड़े कभी दान न करें।', 'tradition'),
  r('jup-gen-1', 'Jupiter', 'general', 'remedy', 'Offer chana dal or haldi at a place of worship. Keep or wear gold.', 'पूजा-स्थान पर चने की दाल या हल्दी चढ़ाएं। सोना रखें या पहनें।', 'tradition'),
  r('jup-succ-1', 'Jupiter', 'general', 'success', 'Ilaaj graha saathi ka: if Guru is not giving, remedy the planet sitting with him first.', 'इलाज ग्रह साथी का होवे: गुरु न दे तो पहले उसके साथ बैठे ग्रह का उपाय करें।', '1952', true),
  r('jup-do-1', 'Jupiter', 'general', 'do', 'Serve your father, grandfather and teachers. Remedy the companion planet first.', 'पिता, दादा और गुरुजनों की सेवा करें। पहले साथी ग्रह का उपाय करें।', '1952'),
  r('ven-8-1', 'Venus', 8, 'remedy', 'Keep dropping a copper coin or a flower into a dirty drain.', 'गंदे नाले में तांबे का सिक्का या फूल डालते रहें।', '1952'),
  r('ven-8-2', 'Venus', 8, 'remedy', 'Donate jowar (chari), or bury it in the earth.', 'ज्वार दान करें, या मिट्टी में दबाएं।', '1952'),
  r('ven-8-3', 'Venus', 8, 'remedy', 'Keep bowing your head at a place of worship.', 'पूजा-स्थान पर सिर झुकाते रहें।', '1952'),
  r('ven-9-1', 'Venus', 9, 'remedy', 'Avoid keeping a white cow.', 'सफेद गाय न पालें।', 'tradition'),
  r('ven-gen-1', 'Venus', 'general', 'remedy', 'Feed cows.', 'गायों को खिलाएं।', 'tradition'),
  r('ven-succ-1', 'Venus', 'general', 'success', 'Shukra is happiest in 12 and 2. Since Shani trouble lands on Shukra, keep Shani content to protect home comforts.', 'शुक्र 12 और 2 में सर्वाधिक प्रसन्न है। शनि की मार शुक्र पर पड़ती है, इसलिए सुख बचाने को शनि संतुष्ट रखें।', '1952'),
  r('ven-do-1', 'Venus', 'general', 'do', 'Respect your wife. Serve cows.', 'पत्नी का सम्मान करें। गायों की सेवा करें।', '1952'),
  r('sat-1-1', 'Saturn', 1, 'remedy', 'For health: pour milk with jaggery at banyan roots; apply the wet soil as tilak.', 'स्वास्थ्य हेतु: बरगद की जड़ में गुड़ वाला दूध डालें; गीली मिट्टी तिलक करें।', '1952'),
  r('sat-1-2', 'Saturn', 1, 'remedy', 'For business: bury surma in the ground.', 'व्यापार हेतु: सुरमा जमीन में दबाएं।', '1952'),
  r('sat-1-3', 'Saturn', 1, 'remedy', 'Feed ten labourers a full meal, all at the same time.', 'दस मजदूरों को एक साथ पेट भर भोजन कराएं।', '1952'),
  r('sat-4-1', 'Saturn', 4, 'remedy', 'Never drink milk at night.', 'रात में दूध कभी न पिएं।', 'tradition'),
  r('sat-gen-1', 'Saturn', 'general', 'remedy', 'Flow iron or oil in running water. Feed crows or fish.', 'बहते पानी में लोहा या तेल बहाएं। कौओं या मछलियों को खिलाएं।', 'tradition'),
  r('sat-succ-1', 'Saturn', 'general', 'success', 'For business the farmaan is direct: surma buried in the ground. For everyone: feed workers. Shani rewards service.', 'व्यापार का फरमान सीधा है: सुरमा जमीन में। सबके लिए: कर्मचारियों को खिलाएं। शनि सेवा का फल देता है।', '1952', true),
  r('sat-do-1', 'Saturn', 'general', 'do', 'Treat workers, drivers and helpers well. No alcohol, no meat, no lying while a Shani remedy runs.', 'मजदूरों, चालकों और सहायकों से अच्छा व्यवहार करें। उपाय के दौरान नशा, मांस, झूठ नहीं।', '1952'),
  r('rahu-1-1', 'Rahu', 1, 'remedy', 'Keep a cat\'s placenta (jer) wrapped in Sun-coloured cloth.', 'बिल्ली की जेर को सूर्य-रंग के कपड़े में लपेटकर रखें।', '1952'),
  r('rahu-1-2', 'Rahu', 1, 'remedy', 'Donate Surya items. It helps in good and bad times.', 'सूर्य की वस्तुएं दान करें; अच्छे-बुरे दोनों समय काम आता है।', '1952'),
  r('rahu-1-3', 'Rahu', 1, 'remedy', 'Do the Chandra remedy too.', 'चंद्र का उपाय भी करें।', '1952'),
  r('rahu-12-1', 'Rahu', 12, 'remedy', 'Keep saunf (fennel) under the pillow.', 'तकिये के नीचे सौंफ रखें।', 'tradition'),
  r('rahu-gen-1', 'Rahu', 'general', 'remedy', 'Flow barley or coconut in running water.', 'बहते पानी में जौ या नारियल बहाएं।', 'tradition'),
  r('rahu-succ-1', 'Rahu', 'general', 'success', 'Rahu is exalted in the 6th: victory over rivals. Bring in Surya and Chandra, the two planets that heat and cool him.', 'राहु छठे में उच्च है: विरोधियों पर विजय। सूर्य और चंद्र को साथ लाएं — वही उसे तपाते और ठंडा करते हैं।', '1952'),
  r('rahu-do-1', 'Rahu', 'general', 'do', 'Keep good ties with your in-laws. Keep electrical and blue things in order at home.', 'ससुराल से अच्छे संबंध रखें। घर में बिजली की वस्तुएं और नीला रंग ठीक रखें।', 'tradition'),
  r('ketu-8-1', 'Ketu', 8, 'remedy', 'After marriage, give a black-and-white blanket at a place of worship.', 'विवाह के बाद पूजा-स्थान पर काला-सफेद कंबल दें।', '1952'),
  r('ketu-8-2', 'Ketu', 8, 'remedy', 'Pierce the ear and wear gold in it.', 'कान छिदवाकर उसमें सोना पहनें।', '1952'),
  r('ketu-8-3', 'Ketu', 8, 'remedy', 'Tie the companion planet\'s item and bury it at a lonely place.', 'साथी ग्रह की वस्तु बांधकर सुनसान जगह दबाएं।', '1952'),
  r('ketu-3-1', 'Ketu', 3, 'remedy', 'Feed dogs.', 'कुत्तों को खिलाएं।', 'tradition'),
  r('ketu-4-1', 'Ketu', 4, 'remedy', 'Feed dogs.', 'कुत्तों को खिलाएं।', 'tradition'),
  r('ketu-5-1', 'Ketu', 5, 'remedy', 'Feed dogs.', 'कुत्तों को खिलाएं।', 'tradition'),
  r('ketu-gen-1', 'Ketu', 'general', 'remedy', 'Give bread to dogs.', 'कुत्तों को रोटी दें।', 'tradition'),
  r('ketu-succ-1', 'Ketu', 'general', 'success', 'Ketu does best with Guru Dev. Gold and Guru items are the natural friends of a struggling Ketu.', 'केतु गुरु के साथ सर्वोत्तम है। सोना और गुरु की वस्तुएं संघर्षरत केतु की स्वाभाविक मित्र हैं।', '1952'),
  r('ketu-do-1', 'Ketu', 'general', 'do', 'Care for a dog. Feed it with your own hands. Respect your maternal uncle (mama).', 'कुत्ते की सेवा करें, अपने हाथों से खिलाएं। मामा का सम्मान करें।', '1952'),

  // — pending tranche (staged, filtered from every lookup until reviewed) —
  { id: 'ketu-9-1', graha: 'Ketu', house: 9, kind: 'remedy',
    act: { en: 'Feed dogs at a temple step on Saturdays.', hi: 'शनिवार को मंदिर की सीढ़ी पर कुत्तों को खिलाएं।' },
    source: '1952', pending: true, chapter: 'ch 15' },
  { id: 'jup-6-1', graha: 'Jupiter', house: 6, kind: 'remedy',
    act: { en: 'Keep a little turmeric at the head of the bed.', hi: 'बिस्तर के सिरहाने थोड़ी हल्दी रखें।' },
    source: '1952', pending: true, chapter: 'ch 13' },
];

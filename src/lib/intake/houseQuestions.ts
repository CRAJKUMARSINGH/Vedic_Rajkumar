import { toRomanHindi } from '@/lib/hinglish';

type Bilingual = { en: string; hi: string };

interface HouseQuestions {
  house: number;
  title: Bilingual;
  distinction: Bilingual;
  prompts: readonly Bilingual[];
}

export const HOUSE_QUESTIONS: readonly HouseQuestions[] = [
  { house: 1, title: { en: 'Self and vitality', hi: 'स्वयं और जीवनशक्ति' },
    distinction: { en: 'Separate personal direction and baseline vitality from a specific illness or its treatment.', hi: 'व्यक्तिगत दिशा और सामान्य जीवनशक्ति को किसी विशेष रोग या उसके उपचार से अलग देखें।' },
    prompts: [{ en: 'What supports a fresh personal start?', hi: 'नई व्यक्तिगत शुरुआत के लिए क्या संकेत हैं?' }, { en: 'What affects my overall energy and resilience?', hi: 'मेरी सामान्य ऊर्जा और सहनशक्ति को क्या प्रभावित करता है?' }] },
  { house: 2, title: { en: 'Savings, family resources and speech', hi: 'बचत, पारिवारिक संसाधन और वाणी' },
    distinction: { en: 'Distinguish money retained and family obligations from income earned or gains received.', hi: 'संचित धन और पारिवारिक दायित्वों को कमाई या प्राप्त लाभ से अलग देखें।' },
    prompts: [{ en: 'Can I build lasting savings this year?', hi: 'क्या इस वर्ष मेरी बचत टिकाऊ ढंग से बढ़ेगी?' }, { en: 'What should I consider before pooling family resources?', hi: 'पारिवारिक संसाधन साझा करने से पहले किन बातों पर विचार करूँ?' }] },
  { house: 3, title: { en: 'Initiative, siblings and short trips', hi: 'पहल, भाई-बहन और छोटी यात्राएँ' },
    distinction: { en: 'Consider personal effort and communication separately from long-distance travel or formal study.', hi: 'अपने प्रयास और संवाद को लंबी यात्रा या औपचारिक अध्ययन से अलग देखें।' },
    prompts: [{ en: 'Is this a good time to start a writing project?', hi: 'क्या लेखन परियोजना शुरू करने का समय अनुकूल है?' }, { en: 'Will plans for a short trip with my sibling move forward?', hi: 'क्या भाई या बहन के साथ छोटी यात्रा की योजना आगे बढ़ेगी?' }] },
  { house: 4, title: { en: 'Home, property and roots', hi: 'घर, संपत्ति और जड़ें' },
    distinction: { en: 'Distinguish acquiring a home or vehicle from how it is financed and whether relocation follows.', hi: 'घर या वाहन लेने के प्रश्न को उसके वित्तपोषण और स्थान परिवर्तन से अलग देखें।' },
    prompts: [{ en: 'What could support or delay a home purchase?', hi: 'घर खरीदने में कौन से संकेत सहायक हैं या देरी दिखाते हैं?' }, { en: 'Is this a suitable time to buy a vehicle?', hi: 'क्या वाहन खरीदने का समय अनुकूल है?' }] },
  { house: 5, title: { en: 'Children, learning and creativity', hi: 'संतान, सीखना और सृजन' },
    distinction: { en: 'Treat children, creative learning, romance and speculation as distinct topics even when they share this house.', hi: 'एक ही भाव से जुड़े होने पर भी संतान, रचनात्मक अध्ययन, प्रेम और सट्टे को अलग विषय मानें।' },
    prompts: [{ en: 'What supports progress in my creative studies?', hi: 'मेरे रचनात्मक अध्ययन में प्रगति के क्या संकेत हैं?' }, { en: 'What should I consider when planning for children?', hi: 'संतान की योजना बनाते समय किन पहलुओं पर विचार करूँ?' }] },
  { house: 6, title: { en: 'Service, debts and disputes', hi: 'सेवा, ऋण और विवाद' },
    distinction: { en: 'Separate workplace challenges, competition and debt repayment from advancement or money saved.', hi: 'कार्यस्थल की चुनौतियों, प्रतिस्पर्धा और ऋण चुकाने को पदोन्नति या बचत से अलग देखें।' },
    prompts: [{ en: 'What might help me manage a workplace dispute?', hi: 'कार्यस्थल के विवाद को सँभालने में क्या सहायक हो सकता है?' }, { en: 'Is there support for paying down my debts?', hi: 'क्या ऋण कम करने के लिए अनुकूल संकेत हैं?' }] },
  { house: 7, title: { en: 'Marriage and partnerships', hi: 'विवाह और साझेदारी' },
    distinction: { en: 'Assess forming a partnership, sustaining it and ending it as separate questions.', hi: 'साझेदारी बनने, निभने और समाप्त होने के प्रश्नों को अलग-अलग देखें।' },
    prompts: [{ en: 'What supports or complicates a marriage commitment?', hi: 'विवाह की प्रतिबद्धता में क्या सहायक है और क्या बाधा बन सकता है?' }, { en: 'What should I weigh before entering a business partnership?', hi: 'व्यावसायिक साझेदारी करने से पहले किन पहलुओं को तौलूँ?' }] },
  { house: 8, title: { en: 'Shared assets and major transitions', hi: 'साझा संपत्ति और बड़े परिवर्तन' },
    distinction: { en: 'Distinguish inheritance and shared liabilities from routine savings and debts. Avoid categorical lifespan claims.', hi: 'विरासत और साझा देनदारियों को सामान्य बचत और ऋण से अलग देखें। आयु पर निश्चित दावे न करें।' },
    prompts: [{ en: 'What could help or delay an inheritance settlement?', hi: 'विरासत के निपटारे में क्या सहायक हो सकता है या देरी दिखाता है?' }, { en: 'What should I consider before taking on shared financial obligations?', hi: 'साझा वित्तीय दायित्व लेने से पहले किन बातों पर विचार करूँ?' }] },
  { house: 9, title: { en: 'Higher study, mentors and long journeys', hi: 'उच्च शिक्षा, गुरु और लंबी यात्राएँ' },
    distinction: { en: 'Separate long-distance travel for learning or pilgrimage from visas, extended residence and settlement abroad.', hi: 'शिक्षा या तीर्थ के लिए लंबी यात्रा को वीज़ा, लंबे प्रवास और विदेश में बसने से अलग देखें।' },
    prompts: [{ en: 'What supports pursuing higher education?', hi: 'उच्च शिक्षा के लिए कौन से संकेत सहायक हैं?' }, { en: 'Is this a good period for a long pilgrimage?', hi: 'क्या लंबी तीर्थयात्रा के लिए यह समय अनुकूल है?' }] },
  { house: 10, title: { en: 'Career, responsibility and standing', hi: 'करियर, जिम्मेदारी और प्रतिष्ठा' },
    distinction: { en: 'Separate a change of role, authority or recognition from pay, work disputes and profits.', hi: 'भूमिका, अधिकार या प्रतिष्ठा में बदलाव को वेतन, कार्यस्थल विवाद और लाभ से अलग देखें।' },
    prompts: [{ en: 'What supports a promotion or greater responsibility?', hi: 'पदोन्नति या अधिक जिम्मेदारी के लिए क्या संकेत हैं?' }, { en: 'What supports changing my professional direction?', hi: 'पेशे की दिशा बदलने के लिए कौन से संकेत सहायक हैं?' }] },
  { house: 11, title: { en: 'Gains, networks and goals', hi: 'लाभ, संपर्क और लक्ष्य' },
    distinction: { en: 'Distinguish whether a gain comes through from whether it lasts or improves long-term savings.', hi: 'लाभ मिलने के प्रश्न को उसके टिकने या दीर्घकालीन बचत बढ़ाने से अलग देखें।' },
    prompts: [{ en: 'What supports realizing gains from my current work?', hi: 'वर्तमान काम से लाभ प्राप्त होने के क्या संकेत हैं?' }, { en: 'Could my professional network help me reach my goal?', hi: 'क्या पेशेवर संपर्क मेरा लक्ष्य पाने में सहायक हो सकते हैं?' }] },
  { house: 12, title: { en: 'Foreign affairs, expenditure and retreat', hi: 'विदेश, व्यय और एकांत' },
    distinction: { en: 'Evaluate visas, travel, permanent settlement and expenses separately. Support for one does not establish the others.', hi: 'वीज़ा, यात्रा, स्थायी बसावट और खर्च को अलग-अलग परखें। एक के अनुकूल संकेत बाकी को सिद्ध नहीं करते।' },
    prompts: [
      { en: 'Will I travel abroad this year?', hi: 'क्या इस साल मेरी विदेश यात्रा होगी?' },
      { en: 'Will my visa application be approved?', hi: 'क्या मेरा वीज़ा आवेदन मंज़ूर होगा?' },
      { en: 'Are there indications of settling abroad?', hi: 'क्या मेरे विदेश में बसने के संकेत हैं?' },
      { en: 'What should I consider about the costs of living abroad?', hi: 'विदेश में रहने के खर्चों के बारे में किन बातों पर विचार करूँ?' },
    ] },
];

const normalizePrompt = (text: string) => text.normalize('NFC').trim().toLowerCase().replace(/[?.।]+$/u, '');

export function houseForQuestionPrompt(question: string): number | undefined {
  const normalized = normalizePrompt(question);
  return HOUSE_QUESTIONS.find(entry => entry.prompts.some(prompt =>
    normalizePrompt(prompt.en) === normalized || normalizePrompt(prompt.hi) === normalized ||
    normalizePrompt(toRomanHindi(prompt.hi)) === normalized,
  ))?.house;
}

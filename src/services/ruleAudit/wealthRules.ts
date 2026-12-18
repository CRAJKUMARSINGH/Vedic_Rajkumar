import { RASHIS, vDignity, vRashiIdx } from '@/services/vedicAstroEngine';
import { GRAHAS, BENEFICS, SIGN_LORDS, type AuditChart, type Rule, type RuleId, type RuleResult } from './types';
import { aspectsEachOther, beneficAspects, d9Of, dignityOf, houseOf, lordOfHouse, nakOf, rashiOf, signLord, wealthLords } from './geometry';

const r = (id: RuleId, pass: boolean, value: number, detail: string): RuleResult => ({ id, pass, value, detail });

export const T1: Rule = { id:'T1', title:'2/9/10/11 lords linked to the Lagna lord', note:'same house, mutual aspect or shared nakshatra', evaluate: (c) => {
  const lagna = lordOfHouse(c, 1);
  const lords = [2,9,10,11].map((h) => lordOfHouse(c, h));
  const linked = lords.filter((l) => houseOf(c,l) === houseOf(c,lagna) || aspectsEachOther(c,l,lagna) || nakOf(c,l) === nakOf(c,lagna));
  return r('T1', linked.length === 4, linked.length / 4, `${linked.length}/4 linked`);
}};

export const T2: Rule = { id:'T2', title:'9/10/11 from the Moon all occupied', note:'the Nadi double-count', evaluate: (c) => {
  const moon = vRashiIdx(c.planets.Moon);
  const signs = [9,10,11].map((h) => (moon + h - 1) % 12);
  const filled = signs.filter((s) => GRAHAS.some((g) => vRashiIdx(c.planets[g]) === s));
  return r('T2', filled.length === 3, filled.length / 3, `${filled.length}/3 filled from Moon`);
}};

export const T3: Rule = { id:'T3', title:'money through a door', note:'spouse / father / self-made co-location', evaluate: (c) => {
  const spouse = houseOf(c, lordOfHouse(c,7)) === 2 && houseOf(c, lordOfHouse(c,11)) === 2;
  const father = d9Of(c, lordOfHouse(c,9)) === d9Of(c, lordOfHouse(c,11));
  const self = houseOf(c, lordOfHouse(c,1)) === 11 && houseOf(c, lordOfHouse(c,10)) === 11;
  const hits = [spouse, father, self].filter(Boolean).length;
  return r('T3', hits > 0, hits, spouse ? 'spouse door' : father ? 'father door' : self ? 'self-made door' : 'no door');
}};

export const T4: Rule = { id:'T4', title:'Indu Lagna holds a benefic', note:'Uttara Kalamrita arithmetic', evaluate: (c) => {
  const moon = vRashiIdx(c.planets.Moon);
  const h1 = houseOf(c, lordOfHouse(c, 9));
  const h2 = houseOf(c, SIGN_LORDS[RASHIS[(moon + 8) % 12]]);
  const n = ((h1 + h2 - 1) % 12) + 1;
  const target = (moon + n - 1) % 12;
  const held = BENEFICS.filter((g) => vRashiIdx(c.planets[g]) === target);
  return r('T4', held.length > 0, n, `indu ${RASHIS[target]}; ${held.length} benefic`);
}};

export const T5: Rule = { id:'T5', title:'2L/9L/10L vargottama', note:'D1 sign holds in D9', evaluate: (c) => {
  const vg = [2,9,10].map((h) => lordOfHouse(c,h)).filter((l) => rashiOf(c,l) === d9Of(c,l));
  return r('T5', vg.length > 0, vg.length, `${vg.length} vargottama`);
}};

export const T6: Rule = { id:'T6', title:'every debilitated wealth lord rescued', note:'R1 dispositor dignified, R2 benefic on the house', evaluate: (c) => {
  const deb = wealthLords(c).filter((l) => dignityOf(c,l) === 'Debilitated');
  if (deb.length === 0) return r('T6', true, 0, 'no debilitated wealth lord');
  const bad = deb.filter((l) => {
    const debSign = RASHIS.find((s) => vDignity(l, s) === 'Debilitated');
    const disp = debSign ? signLord(debSign) : null;
    const r1 = disp !== null && ['Exalted','Own Sign'].includes(dignityOf(c, disp));
    return !(r1 || beneficAspects(c, houseOf(c, l)));
  });
  return r('T6', bad.length === 0, bad.length, bad.length ? `${bad.length} unrescued` : 'all rescued');
}};

export const T7: Rule = { id:'T7', title:'≥2 wealth lords dignified or in a wealth house', note:'breadth, not depth', evaluate: (c) => {
  const lords = wealthLords(c);
  const strong = lords.filter((l) => ['Exalted','Own Sign'].includes(dignityOf(c,l)) || [2,9,10,11].includes(houseOf(c,l)));
  return r('T7', strong.length >= 2, strong.length, `${strong.length}/${lords.length} supported`);
}};

export const T8: Rule = { id:'T8', title:'no raw 2L–8L leak', note:'conjunction unless a benefic aspects the 2nd', evaluate: (c) => {
  const conj = houseOf(c, lordOfHouse(c,2)) === houseOf(c, lordOfHouse(c,8));
  if (!conj) return r('T8', true, 2, 'no 2L–8L conjunction');
  const cushioned = beneficAspects(c, 2);
  return r('T8', cushioned, cushioned ? 1 : 0, cushioned ? 'leak cushioned' : 'open leak');
}};

export const BASE_RULES: readonly Rule[] = [T1,T2,T3,T4,T5,T6,T7,T8];

export const T9: Rule = { id:'T9', title:'mixed verdict', note:'tautology once eight binary rules exist', evaluate: (c) => {
  const v = BASE_RULES.map((x) => x.evaluate(c).pass);
  const pass = v.some(Boolean) && v.some((x) => !x);
  return r('T9', pass, v.filter(Boolean).length, `${v.filter(Boolean).length} pass`);
}};

export const ALL_RULES: readonly Rule[] = [...BASE_RULES, T9];
export const evaluateAll = (c: AuditChart): RuleResult[] => ALL_RULES.map((x) => x.evaluate(c));

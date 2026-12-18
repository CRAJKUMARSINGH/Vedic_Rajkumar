import { RASHIS, vDignity, vHouse, vNakIdx, vRashiIdx, d9Sign } from '@/services/vedicAstroEngine';
import { ASPECT_OFFSETS, BENEFICS, GRAHAS, SIGN_LORDS, type AuditChart, type Graha, type Rashi } from './types';

export const rashiOf = (c: AuditChart, g: Graha): Rashi => RASHIS[vRashiIdx(c.planets[g])];
export const houseOf = (c: AuditChart, g: Graha): number => vHouse(vRashiIdx(c.planets[g]), vRashiIdx(c.ascendant));
export const signInHouse = (c: AuditChart, h: number): Rashi => RASHIS[(vRashiIdx(c.ascendant) + h - 1) % 12];
export const lordOfHouse = (c: AuditChart, h: number): Graha => SIGN_LORDS[signInHouse(c, h)];
export const signLord = (r: Rashi): Graha => SIGN_LORDS[r];
export const dignityOf = (c: AuditChart, g: Graha): string => vDignity(g, rashiOf(c, g));
export const d9Of = (c: AuditChart, g: Graha): Rashi => d9Sign(c.planets[g]);
export const nakOf = (c: AuditChart, g: Graha): number => vNakIdx(c.planets[g]);
export const occupants = (c: AuditChart, h: number): Graha[] => GRAHAS.filter((g) => houseOf(c, g) === h);

export function aspectedHouses(c: AuditChart, g: Graha): number[] {
  const from = houseOf(c, g);
  return ASPECT_OFFSETS[g].map((o) => ((from - 1 + o - 1) % 12) + 1);
}
export const aspectsHouse = (c: AuditChart, g: Graha, h: number): boolean => aspectedHouses(c, g).includes(h);
export const aspectsEachOther = (c: AuditChart, a: Graha, b: Graha): boolean => aspectsHouse(c, a, houseOf(c, b));
export const beneficAspects = (c: AuditChart, h: number): boolean => BENEFICS.some((g) => aspectsHouse(c, g, h));
/** Unique lords of 2, 9, 10, 11 — 2L and 11L often collapse to one graha. */
export const wealthLords = (c: AuditChart): Graha[] => [...new Set([2,9,10,11].map((h) => lordOfHouse(c, h)))];

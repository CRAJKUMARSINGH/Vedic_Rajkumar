import { RASHIS } from '@/services/vedicAstroEngine';

export type Rashi = (typeof RASHIS)[number];
export const GRAHAS = ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'] as const;
export type Graha = (typeof GRAHAS)[number];

export const SIGN_LORDS: Readonly<Record<Rashi, Graha>> = {
  Aries:'Mars', Taurus:'Venus', Gemini:'Mercury', Cancer:'Moon', Leo:'Sun', Virgo:'Mercury',
  Libra:'Venus', Scorpio:'Mars', Sagittarius:'Jupiter', Capricorn:'Saturn', Aquarius:'Saturn', Pisces:'Jupiter',
};
export const BENEFICS: readonly Graha[] = ['Jupiter','Venus','Mercury','Moon'];
export const ASPECT_OFFSETS: Readonly<Record<Graha, readonly number[]>> = {
  Sun:[7], Moon:[7], Mars:[4,7,8], Mercury:[7], Jupiter:[5,7,9], Venus:[7], Saturn:[3,7,10], Rahu:[5,7,9], Ketu:[5,7,9],
};

/** Raw sidereal longitudes only — safe to commit, never leaks seed data. */
export interface AuditChart {
  readonly label: string;
  readonly ascendant: number;
  readonly planets: Readonly<Record<Graha, number>>;
}

export const RULE_IDS = ['T1','T2','T3','T4','T5','T6','T7','T8','T9'] as const;
export type RuleId = (typeof RULE_IDS)[number];

export interface RuleResult { readonly id: RuleId; readonly pass: boolean; readonly value: number; readonly detail: string; }
export interface Rule { readonly id: RuleId; readonly title: string; readonly note: string; readonly evaluate: (chart: AuditChart) => RuleResult; }

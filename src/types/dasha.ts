// SPDX-License-Identifier: MIT
export type DashaSystem = 'vimshottari' | 'yogini' | 'ashtottari' | 'kalachakra';
export type DashaLevel  = 'maha' | 'antar' | 'pratyantar';
export interface DashaPeriod { system: DashaSystem; lord: string; level: DashaLevel; start: string; end: string; }
export interface DashaResult { system: DashaSystem; birthDate: string; periods: DashaPeriod[]; }

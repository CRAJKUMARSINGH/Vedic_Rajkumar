// SPDX-License-Identifier: MIT
// yoginiDashaService.ts - Yogini Dasha (36-year cycle, 8 yoginis).
// Pure service - no I/O, no Supabase imports.
import type { DashaResult, DashaPeriod } from '@/types/dasha';
const SEQ=[{n:'Mangala',y:1},{n:'Pingala',y:2},{n:'Dhanya',y:3},{n:'Bhramari',y:4},{n:'Bhadrika',y:5},{n:'Ulka',y:6},{n:'Siddha',y:7},{n:'Sankata',y:8}];
const DPY=365.25, NW=360/27;
function nki(ml:number){return Math.floor(ml/NW);}
function nkf(ml:number){return(ml%NW)/NW;}
export function calculateYoginiDasha(moonLongitude:number,birthDate:Date):DashaResult{
  const ni=nki(moonLongitude),fr=nkf(moonLongitude),si=ni%8;
  const ps:DashaPeriod[]=[];let c=new Date(birthDate);
  const f=SEQ[si];const fe=new Date(c.getTime()+(1-fr)*f.y*DPY*86400000);
  ps.push({system:'yogini',lord:f.n,level:'maha',start:c.toISOString(),end:fe.toISOString()});c=fe;
  const cut=new Date(birthDate.getTime()+100*DPY*86400000);let seq=(si+1)%8;
  while(c<cut){const y=SEQ[seq];const e=new Date(c.getTime()+y.y*DPY*86400000);
    ps.push({system:'yogini',lord:y.n,level:'maha',start:c.toISOString(),end:e.toISOString()});c=e;seq=(seq+1)%8;}
  return{system:'yogini',birthDate:birthDate.toISOString(),periods:ps};}

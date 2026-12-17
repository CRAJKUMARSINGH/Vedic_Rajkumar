import { describe, it } from 'vitest';
import { rectifyBirthTime } from '@/services/birthTimeRectificationService';

describe('probe', () => {
  it('case1', () => {
    const r = rectifyBirthTime(
      '1985-06-15',
      '10:30',
      { lat: 19.076, lon: 72.8777, tz: 'Asia/Kolkata' },
      [
        { date: '2012-03-01', eventType: 'marriage' },
        { date: '2008-07-01', eventType: 'firstJob' },
      ],
    );
    console.log('CASE1', JSON.stringify(r.topCandidates.map(c => ({ t: c.birthTime, s: c.score, c: c.confidenceLevel }))));
  });

  it('case2', () => {
    const r = rectifyBirthTime(
      '1975-11-02',
      '04:15',
      { lat: 26.9124, lon: 75.7873, tz: 'Asia/Kolkata' },
      [
        { date: '2003-09-10', eventType: 'childBirth' },
        { date: '2010-01-20', eventType: 'foreignTravel' },
        { date: '2015-05-05', eventType: 'accident' },
      ],
    );
    console.log('CASE2', JSON.stringify(r.topCandidates.map(c => ({ t: c.birthTime, s: c.score, c: c.confidenceLevel }))));
  });
});

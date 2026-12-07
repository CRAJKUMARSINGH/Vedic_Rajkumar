// SPDX-License-Identifier: MIT
/**
 * arudhaReference.mjs — independent oracle for Arudha Pada calculation.
 *
 * Authority: BPHS 29.4-5, Jaimini Sutras 1.1.30-32
 * Convention: jaimini-arudha-v3-four-distance
 *
 * Zero src/ imports. Derived independently from the classical texts so the
 * differential harness can falsify the production engine.
 *
 * Truth table (asc=0, house=1, target=0):
 *   dist 1  lord in Aries(0)      pada 9  Capricorn  10th from source (exception)
 *   dist 2  lord in Taurus(1)     pada 2  Gemini
 *   dist 3  lord in Gemini(2)     pada 4  Leo
 *   dist 4  lord in Cancer(3)     pada 3  Cancer      4th from source (exception)
 *   dist 5  lord in Leo(4)        pada 8  Sagittarius
 *   dist 6  lord in Virgo(5)      pada 10 Aquarius
 *   dist 7  lord in Libra(6)      pada 3  Cancer      4th from source (exception)
 *   dist 8  lord in Scorpio(7)    pada 2  Gemini
 *   dist 9  lord in Sag(8)        pada 4  Leo
 *   dist 10 lord in Cap(9)        pada 3  Cancer      4th from source (exception)
 *   dist 11 lord in Aqua(10)      pada 8  Sagittarius
 *   dist 12 lord in Pisces(11)    pada 10 Aquarius
 */

/** Rashi sign-lord mapping (single-lord convention, different names from production). */
const SIGN_LORDS = {
  0: 'Mars', 1: 'Venus', 2: 'Mercury', 3: 'Moon', 4: 'Sun', 5: 'Mercury',
  6: 'Venus', 7: 'Mars', 8: 'Jupiter', 9: 'Saturn', 10: 'Saturn', 11: 'Jupiter',
};

/**
 * Four-distance exception offsets — BPHS 29.4-5.
 * When lord distance is 1, 4, 7, or 10 the raw pada lands on the forbidden
 * 1st or 7th from the bhava. The correction is applied from targetRashi.
 *   dist 1  raw=target(1st)         +9  10th from target
 *   dist 4  raw=target+6(7th)       +3   4th from target
 *   dist 7  raw=target(1st via 7th) +3   4th from target
 *   dist 10 raw=target+6(7th)       +3   4th from target
 */
const AXIS_CORRECTIONS = { 1: 9, 4: 3, 7: 3, 10: 3 };

/**
 * Compute the Arudha Pada rashiIndex for the given bhava.
 * @param {number} houseNumber  1..12
 * @param {number} ascRashi     0..11
 * @param {number} lordSign     0..11 — the lord's current sign
 * @returns {number} rashiIndex of the computed pada (0..11)
 */
export function arudhaReference(houseNumber, ascRashi, lordSign) {
  const target = (ascRashi + houseNumber - 1) % 12;
  const dist = ((lordSign - target + 12) % 12) + 1;
  const raw = (target + 2 * (dist - 1)) % 12;
  const correction = AXIS_CORRECTIONS[dist];
  return correction !== undefined ? (target + correction) % 12 : raw;
}

export const rate = (k: number, n: number): number => (n === 0 ? 0 : k / n);

/** Shannon discrimination of a binary split. 1.00 = perfect 50/50, 0.00 = never varies. */
export const bits = (p: number): number => (p <= 0 || p >= 1 ? 0 : -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p)));

/** Two-sided exact binomial p, capped at 1. k = observed successes under the null rate p. */
export function binomP(k: number, n: number, p: number): number {
  if (n === 0) return 1;
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  const pmf = (i: number): number => {
    let logp = 0;
    for (let j = 0; j < i; j += 1) logp += Math.log((n - j) / (j + 1));
    return Math.exp(logp + i * Math.log(p) + (n - i) * Math.log(1 - p));
  };
  let lower = 0;
  let upper = 0;
  for (let i = 0; i <= n; i += 1) {
    const v = pmf(i);
    if (i <= k) lower += v;
    if (i >= k) upper += v;
  }
  return Math.min(1, 2 * Math.min(lower, upper));
}

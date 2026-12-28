// Repeatable randomness. Charts never call Math.random(): the same inputs always give the same
// drawing, so the preview, the exports and every video frame agree.

/** Small seeded generator (mulberry32, public domain): returns 0..1. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fixed 0..1 value for a pair of whole numbers (mark number, purpose). */
export function noise(i: number, salt = 0): number {
  return mulberry32(Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(salt + 7, 0x85ebca6b))();
}

/** The same, centred on zero: -1..1. */
export const wiggle = (i: number, salt = 0): number => noise(i, salt) * 2 - 1;

/** A normally distributed value (mean 0, spread 1) for a pair of whole numbers. */
export function bell(i: number, salt = 0): number {
  const u = Math.max(1e-9, noise(i, salt)), v = noise(i, salt + 101);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

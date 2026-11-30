// Seeded randomness: the same seed always draws the same archipelago, the same wind and the same
// enemies, so a screenshot is reproducible and a run can be replayed.

/** A small deterministic generator (mulberry32): uniform numbers from one 32-bit seed. */
export function makeRng(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** A number in [min, max). */
    range: (min, max) => min + next() * (max - min),
    /** A whole number in [min, max]. */
    int: (min, max) => Math.floor(min + next() * (max - min + 1)),
    /** One of a list. */
    pick: (list) => list[Math.floor(next() * list.length)],
    /** True with probability p. */
    chance: (p) => next() < p,
  };
}

/** Smooth value noise over a lattice, for coastlines and sea-floor shading. */
export function makeNoise(seed) {
  const rng = makeRng(seed);
  const table = new Float32Array(256 * 256);
  for (let i = 0; i < table.length; i += 1) table[i] = rng.next();
  const at = (x, y) => table[((y & 255) << 8) | (x & 255)];
  const fade = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = fade(x - x0);
    const fy = fade(y - y0);
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx;
    const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx;
    return a + (b - a) * fy;
  };
}

/** Fractal noise: four octaves, so a coast has big bays and small inlets. */
export function fractal(noise, x, y, octaves = 4) {
  let sum = 0;
  let amplitude = 1;
  let total = 0;
  for (let i = 0; i < octaves; i += 1) {
    sum += noise(x, y) * amplitude;
    total += amplitude;
    amplitude *= 0.5;
    x *= 2.03;
    y *= 2.03;
  }
  return sum / total;
}

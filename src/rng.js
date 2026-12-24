// Deterministic randomness. The same seed always grows the same island.
// Each part of the world draws from its own named stream, so changing how one
// part works does not reshuffle every other part.

export function hashSeed(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}

export function makeRng(seed) {
  const s = hashSeed(String(seed));
  let a = s(), b = s(), c = s(), d = s();
  const next = () => {
    a |= 0; b |= 0; c |= 0; d |= 0;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 12; i++) next();
  const r = {
    next,
    chance: (p) => next() < p,
    range: (lo, hi) => lo + (hi - lo) * next(),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    gauss: () => {
      let u = 0;
      for (let i = 0; i < 6; i++) u += next();
      return (u - 3) / 0.7071;
    },
    // items: [[value, weight], ...]
    weighted: (items) => {
      let sum = 0;
      for (const it of items) sum += it[1];
      if (!(sum > 0)) return undefined;
      let x = next() * sum;
      for (const it of items) if ((x -= it[1]) <= 0) return it[0];
      return items[items.length - 1][0];
    },
    shuffle: (arr) => {
      const out = arr.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
  return r;
}

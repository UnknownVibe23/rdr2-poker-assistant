export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickN(pool, n, rng) {
  if (!Number.isInteger(n) || n < 0 || n > pool.length) {
    throw new RangeError(`cannot pick ${n} from pool of ${pool.length}`);
  }
  const rest = pool.slice();
  const picked = [];
  for (let i = 0; i < n; i++) {
    const j = Math.floor(rng() * rest.length);
    picked.push(rest[j]);
    rest.splice(j, 1);
  }
  return { picked, rest };
}

export function shuffled(array, rng) {
  const copy = array.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

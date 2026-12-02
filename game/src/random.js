// A tiny seeded random source so a run can be replayed from one number.
// mulberry32 is small, fast and good enough for spawn patterns and drift.
export function makeRng(seed) {
  let a = seed >>> 0;
  return {
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    range(low, high) {
      return low + this.next() * (high - low);
    },
    int(low, high) {
      return Math.floor(this.range(low, high + 1));
    },
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
    chance(p) {
      return this.next() < p;
    },
  };
}

// The run's shared source. Seeded from the clock unless a ?seed= is given,
// which is how the screenshot pass reproduces the same field twice.
export function seedFromLocation() {
  try {
    const q = new URLSearchParams(window.location.search);
    const s = Number(q.get('seed'));
    if (Number.isFinite(s) && s !== 0) return s >>> 0;
  } catch {
    // No window or no query: fall through to the clock.
  }
  return (Date.now() % 2147483647) >>> 0;
}

export const rng = makeRng(seedFromLocation());

// Small, allocation-free math helpers shared by sim and render.
export const TAU = Math.PI * 2;
export const G0 = 9.80665; // standard gravity, used for Isp conversions

export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Wrap an angle to (-PI, PI]. */
export function wrapAngle(a) {
  a = (a + Math.PI) % TAU;
  if (a < 0) a += TAU;
  return a - Math.PI;
}

/** Wrap an angle to [0, TAU). */
export function wrapPositive(a) {
  a %= TAU;
  return a < 0 ? a + TAU : a;
}

/** Deterministic 32-bit hash -> [0, 1). Used for procedural detail. */
export function hash1(n) {
  let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/** Seeded PRNG (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Format distance in meters to a readable string. */
export function fmtDist(m) {
  const a = Math.abs(m);
  if (!isFinite(m)) return '∞';
  const sign = m < 0 ? '−' : '';
  const n = (x, d) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  if (a < 10_000) return `${sign}${n(a, 0)} m`;
  if (a < 10_000_000) return `${sign}${n(a / 1000, a < 100_000 ? 2 : 1)} km`;
  if (a < 1e10) return `${sign}${n(a / 1e6, 2)} Mm`;
  return `${sign}${n(a / 1e9, 2)} Gm`;
}

export function fmtSpeed(v) {
  const sign = v < 0 ? '−' : '';
  const a = Math.abs(v);
  return a < 10_000 ? `${sign}${a.toLocaleString('en-US', { maximumFractionDigits: 0 })} m/s` : `${sign}${(a / 1000).toFixed(2)} km/s`;
}

/** Format seconds as compact duration: 1:05, 1:02:03, 3d 04:00:00. */
export function fmtTime(s, { signed = false } = {}) {
  if (!isFinite(s)) return '–';
  const neg = s < 0;
  s = Math.abs(s);
  const d = Math.floor(s / 86400);
  s -= d * 86400;
  const h = Math.floor(s / 3600);
  s -= h * 3600;
  const m = Math.floor(s / 60);
  const sec = Math.floor(s - m * 60);
  const pad = (n) => String(n).padStart(2, '0');
  let out = h > 0 || d > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
  if (d > 0) out = `${d}d ${pad(h)}:${pad(m)}:${pad(sec)}`;
  return (neg ? '−' : signed ? '+' : '') + out;
}

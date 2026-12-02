// Seeded 2D value noise + fBm. Shared by the terrain model (sim) and the
// planet texture (render) so the ground you land on matches what you see.
import { rng } from './math.js';

export function makeNoise2D(seed) {
  const r = rng(seed);
  const perm = new Uint16Array(512);
  const vals = new Float32Array(256);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  for (let i = 0; i < 256; i++) vals[i] = r();

  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  function noise(x, y) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const X = xi & 255;
    const Y = yi & 255;
    const v00 = vals[perm[X + perm[Y]]];
    const v10 = vals[perm[X + 1 + perm[Y]]];
    const v01 = vals[perm[X + perm[Y + 1]]];
    const v11 = vals[perm[X + 1 + perm[Y + 1]]];
    const u = fade(xf);
    const v = fade(yf);
    return (v00 + (v10 - v00) * u) * (1 - v) + (v01 + (v11 - v01) * u) * v;
  }

  function fbm(x, y, octaves = 5, lac = 2.03, gain = 0.5) {
    let a = 0.5;
    let f = 1;
    let s = 0;
    let n = 0;
    for (let i = 0; i < octaves; i++) {
      s += a * noise(x * f + i * 17.3, y * f - i * 9.1);
      n += a;
      a *= gain;
      f *= lac;
    }
    return s / n;
  }

  return { noise, fbm };
}

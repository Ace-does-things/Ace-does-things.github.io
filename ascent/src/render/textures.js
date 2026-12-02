// Procedural textures generated once at startup: planet surfaces, cloud layers,
// starfield and soft particle sprites. Generation is chunked so the loading
// screen can show progress instead of freezing the tab.
import { Terrain, SEA_LEVEL } from '../sim/terrain.js';
import { makeNoise2D } from '../core/noise.js';
import { rng, clamp } from '../core/math.js';

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export function makeCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Generator that paints a planet disk texture row by row.
 * Yields progress 0..1 and returns { surface, clouds, terrain } when done.
 */
export function* planetTextureJob(body, size = 1024) {
  const look = body.look;
  const terrain = new Terrain(body);
  const C = {
    deep: hex(look.oceanDeep), ocean: hex(look.ocean), shallows: hex(look.shallows),
    beach: hex(look.beach), land: hex(look.land), dry: hex(look.landDry),
    high: hex(look.highland), snow: hex(look.snow),
  };
  const detail = makeNoise2D((body.surface?.seed ?? 1) + 99);
  const surf = makeCanvas(size, size);
  const sctx = surf.getContext('2d');
  const img = sctx.createImageData(size, size);
  const d = img.data;
  const half = size / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5 - half) / half;
      const v = -(y + 0.5 - half) / half; // texture up = world +y
      const r = Math.hypot(u, v);
      const i = (y * size + x) * 4;
      if (r > 1) {
        d[i + 3] = 0;
        continue;
      }
      const h = terrain.field(u, v);
      const fine = detail.fbm(u * 40, v * 40, 3) - 0.5;
      let col;
      if (h < SEA_LEVEL) {
        const t = clamp((SEA_LEVEL - h) / 0.12, 0, 1);
        col = t < 0.15 ? mix(C.shallows, C.ocean, t / 0.15) : mix(C.ocean, C.deep, (t - 0.15) / 0.85);
        col = mix(col, C.deep, clamp(fine * 0.3 + 0.05, 0, 1) * 0.3);
      } else {
        const a = h - SEA_LEVEL;
        if (a < 0.012) col = C.beach;
        else if (a < 0.1) col = mix(C.land, C.dry, clamp((a - 0.03) / 0.07 + fine * 0.8, 0, 1));
        else if (a < 0.18) col = mix(C.dry, C.high, clamp((a - 0.1) / 0.08 + fine, 0, 1));
        else col = mix(C.high, C.snow, clamp((a - 0.18) / 0.05 + fine, 0, 1));
        const k = 1 + fine * 0.35;
        col = [col[0] * k, col[1] * k, col[2] * k];
      }
      d[i] = col[0];
      d[i + 1] = col[1];
      d[i + 2] = col[2];
      // Soft anti-aliased rim
      d[i + 3] = 255 * clamp((1 - r) * half, 0, 1);
    }
    if (y % 24 === 0) yield (y / size) * 0.75;
  }
  sctx.putImageData(img, 0, 0);

  // Cloud layer
  const cs = size >> 1;
  const clouds = makeCanvas(cs, cs);
  const cctx = clouds.getContext('2d');
  const cimg = cctx.createImageData(cs, cs);
  const cd = cimg.data;
  const cn = makeNoise2D((body.surface?.seed ?? 1) + 7);
  const ch = cs / 2;
  for (let y = 0; y < cs; y++) {
    for (let x = 0; x < cs; x++) {
      const u = (x + 0.5 - ch) / ch;
      const v = -(y + 0.5 - ch) / ch;
      const r = Math.hypot(u, v);
      const i = (y * cs + x) * 4;
      if (r > 1) continue;
      // Stretch clouds along latitude bands for a weather-system look.
      const n = cn.fbm(u * 5 + 3, v * 9, 5);
      const a = clamp((n - 0.52) / 0.16, 0, 1);
      cd[i] = 255;
      cd[i + 1] = 255;
      cd[i + 2] = 255;
      cd[i + 3] = a * 200 * clamp((1 - r) * ch, 0, 1);
    }
    if (y % 24 === 0) yield 0.75 + (y / cs) * 0.25;
  }
  cctx.putImageData(cimg, 0, 0);
  return { surface: surf, clouds, terrain };
}

/** A tileable starfield. Stars are fixed in inertial space. */
export function makeStarfield(size = 1024, seed = 4242) {
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const r = rng(seed);
  const tints = ['#ffffff', '#cfe0ff', '#fff1d6', '#ffd9c4', '#d9e6ff'];
  for (let i = 0; i < 1400; i++) {
    const x = r() * size;
    const y = r() * size;
    const m = r() ** 7; // few bright stars, many faint
    const rad = 0.3 + m * 1.2;
    ctx.globalAlpha = 0.2 + m * 0.8;
    ctx.fillStyle = tints[(r() * tints.length) | 0];
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
    if (m > 0.7) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad * 3.5);
      g.addColorStop(0, 'rgba(200,220,255,0.22)');
      g.addColorStop(1, 'rgba(200,220,255,0)');
      ctx.fillStyle = g;
      ctx.globalAlpha = 1;
      ctx.fillRect(x - rad * 3.5, y - rad * 3.5, rad * 7, rad * 7);
    }
  }
  // A faint band of galactic dust
  const n = makeNoise2D(seed);
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const band = Math.exp(-(((y - size * 0.5 - (x - size * 0.5) * 0.35) / (size * 0.16)) ** 2));
      const f = n.fbm((x / size) * 6, (y / size) * 6, 4);
      const a = band * clamp((f - 0.46) * 1.8, 0, 1) * 20;
      const i = (y * size + x) * 4;
      d[i] = Math.min(255, d[i] + a * 0.8);
      d[i + 1] = Math.min(255, d[i + 1] + a * 0.85);
      d[i + 2] = Math.min(255, d[i + 2] + a);
      d[i + 3] = Math.min(255, d[i + 3] + a);
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Soft round sprite in a given color, for particles and glows. */
export function makeSprite(color, size = 64, hardness = 0) {
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  const [r, gg, b] = hex(color);
  g.addColorStop(0, `rgba(${r},${gg},${b},1)`);
  g.addColorStop(clamp(hardness, 0, 0.9), `rgba(${r},${gg},${b},0.8)`);
  g.addColorStop(0.65, `rgba(${r},${gg},${b},0.25)`);
  g.addColorStop(1, `rgba(${r},${gg},${b},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}

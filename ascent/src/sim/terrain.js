// Planet surface model. v1 surfaces are a perfect sphere (sea level) for physics;
// this module decides what is ocean vs land and what the land looks like.
// Renderer and sim both call it so a splashdown happens where the water is drawn.
import { makeNoise2D } from '../core/noise.js';
import { wrapAngle } from '../core/math.js';

const CONTINENT_SCALE = 2.6;
export const SEA_LEVEL = 0.5;

export class Terrain {
  constructor(body) {
    this.body = body;
    const s = body.surface ?? { seed: 1 };
    this.n = makeNoise2D(s.seed);
    this.bias = s.oceanBias ?? 0;
    this.pads = body.launchpads ?? [];
  }

  /** Raw terrain field at a point in the unit disk (u, v). ~[0, 1]. */
  field(u, v) {
    const k = CONTINENT_SCALE;
    let h = this.n.fbm(u * k + 11.7, v * k - 3.2, 6) - this.bias;
    // Raise land around launch sites so pads never sit in the sea.
    const r = Math.hypot(u, v);
    if (r > 0.6) {
      const lon = Math.atan2(v, u);
      for (const p of this.pads) {
        // Pull the land around a pad toward green lowland (never sea, never mountains).
        const d = wrapAngle(lon - p.lon);
        const w = Math.exp(-((d / 0.08) ** 2)) * ((r - 0.6) / 0.4);
        h += (SEA_LEVEL + 0.05 - h) * w * 0.9;
      }
    }
    return h;
  }

  /** Field value on the surface at body-fixed longitude. */
  surface(lon) {
    return this.field(Math.cos(lon), Math.sin(lon));
  }

  isOcean(lon) {
    return this.surface(lon) < SEA_LEVEL;
  }

  /** Biome name for a field value (used for ground colors). */
  static biome(h) {
    if (h < SEA_LEVEL - 0.08) return 'oceanDeep';
    if (h < SEA_LEVEL) return 'ocean';
    if (h < SEA_LEVEL + 0.015) return 'beach';
    if (h < SEA_LEVEL + 0.1) return 'land';
    if (h < SEA_LEVEL + 0.16) return 'landDry';
    if (h < SEA_LEVEL + 0.22) return 'highland';
    return 'snow';
  }
}

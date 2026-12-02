// Fixed-size particle pool (struct-of-arrays, zero allocation per frame).
// Positions are doubles relative to one body's center so they stay precise.
import { makeSprite } from './textures.js';

export const P = { SMOKE: 0, FIRE: 1, SPARK: 2, STEAM: 3 };

export class Particles {
  constructor(max = 5000) {
    this.max = max;
    this.n = 0;
    this.x = new Float64Array(max);
    this.y = new Float64Array(max);
    this.vx = new Float32Array(max);
    this.vy = new Float32Array(max);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.size = new Float32Array(max);
    this.grow = new Float32Array(max);
    this.drag = new Float32Array(max);
    this.kind = new Uint8Array(max);
    this.shade = new Float32Array(max);
    this.frame = null; // body the coordinates are relative to
    this.sprites = {
      smoke: makeSprite('#d9d6d0', 64),
      smokeDark: makeSprite('#6d6a66', 64),
      fire: makeSprite('#ff8a2a', 64, 0.2),
      hot: makeSprite('#fff0c0', 64, 0.3),
      steam: makeSprite('#ffffff', 64),
    };
  }

  setFrame(body) {
    if (this.frame !== body) {
      this.n = 0;
      this.frame = body;
    }
  }

  emit(kind, x, y, vx, vy, life, size, grow, drag, shade = 1) {
    let i = this.n;
    if (i >= this.max) {
      // Overwrite a random old particle rather than dropping the new one.
      i = (Math.random() * this.max) | 0;
    } else this.n++;
    this.kind[i] = kind;
    this.x[i] = x;
    this.y[i] = y;
    this.vx[i] = vx;
    this.vy[i] = vy;
    this.life[i] = life;
    this.maxLife[i] = life;
    this.size[i] = size;
    this.grow[i] = grow;
    this.drag[i] = drag;
    this.shade[i] = shade;
  }

  /** Advance by dt game-seconds. Air moves with the planet (omega). */
  update(dt, omega, densityAt) {
    const n = this.n;
    const { x, y, vx, vy, life, size, grow, drag } = this;
    let w = 0;
    for (let i = 0; i < n; i++) {
      life[i] -= dt;
      if (life[i] <= 0) continue;
      // Relax toward the co-rotating air velocity
      const ax = -omega * y[i];
      const ay = omega * x[i];
      const k = 1 - Math.exp(-drag[i] * dt);
      vx[i] += (ax - vx[i]) * k;
      vy[i] += (ay - vy[i]) * k;
      x[i] += vx[i] * dt;
      y[i] += vy[i] * dt;
      size[i] += grow[i] * dt;
      if (w !== i) this.copy(i, w);
      w++;
    }
    this.n = w;
  }

  copy(from, to) {
    this.x[to] = this.x[from];
    this.y[to] = this.y[from];
    this.vx[to] = this.vx[from];
    this.vy[to] = this.vy[from];
    this.life[to] = this.life[from];
    this.maxLife[to] = this.maxLife[from];
    this.size[to] = this.size[from];
    this.grow[to] = this.grow[from];
    this.drag[to] = this.drag[from];
    this.kind[to] = this.kind[from];
    this.shade[to] = this.shade[from];
  }

  /**
   * Draw all particles. Smoke and steam go into `buf`, a half-resolution canvas,
   * and are scaled up onto the main canvas: soft smoke looks the same and costs
   * a quarter of the fill. Fire and sparks are small and drawn at full resolution.
   * light: 0..1 ambient light for smoke shading.
   */
  draw(ctx, dpr, cam, originX, originY, light, buf) {
    const n = this.n;
    if (!n) return;
    const s = { x: 0, y: 0 };
    const z = cam.zoom;
    const W = cam.w;
    const H = cam.h;
    const { smoke, smokeDark, fire, hot, steam } = this.sprites;

    let sctx = ctx;
    if (buf) {
      sctx = buf.ctx;
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      if (buf.dirty) sctx.clearRect(0, 0, buf.canvas.width, buf.canvas.height);
      const sc = buf.canvas.width / W;
      sctx.setTransform(sc, 0, 0, sc, 0, 0);
    } else sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sctx.globalCompositeOperation = 'source-over';
    let drew = 0;
    for (let i = 0; i < n; i++) {
      const k = this.kind[i];
      if (k !== P.SMOKE && k !== P.STEAM) continue;
      cam.toScreen(originX + this.x[i], originY + this.y[i], s);
      // Cap on-screen size: giant translucent sprites cost a lot of fill and add little.
      const r = Math.min(this.size[i] * z, 260);
      if (r < 0.4 || s.x < -r || s.y < -r || s.x > W + r || s.y > H + r) continue;
      const t = this.life[i] / this.maxLife[i];
      const a = k === P.STEAM ? t * 0.5 : Math.min(1, t * 1.6) * 0.55;
      if (a < 0.02) continue;
      sctx.globalAlpha = a * (0.35 + 0.65 * light);
      const spr = k === P.STEAM ? steam : this.shade[i] < 0.5 ? smokeDark : smoke;
      sctx.drawImage(spr, s.x - r, s.y - r, r * 2, r * 2);
      drew++;
    }
    sctx.globalAlpha = 1;
    if (buf) {
      buf.dirty = drew > 0;
      if (drew) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(buf.canvas, 0, 0, ctx.canvas.width, ctx.canvas.height);
      }
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const k = this.kind[i];
      if (k !== P.FIRE && k !== P.SPARK) continue;
      cam.toScreen(originX + this.x[i], originY + this.y[i], s);
      let r = this.size[i] * z;
      if (k === P.SPARK) r = Math.max(r, 1.2);
      if (r < 0.3 || s.x < -r || s.y < -r || s.x > W + r || s.y > H + r) continue;
      const t = this.life[i] / this.maxLife[i];
      ctx.globalAlpha = k === P.SPARK ? t : t * t * 0.9;
      ctx.drawImage(t > 0.6 ? hot : fire, s.x - r, s.y - r, r * 2, r * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }
}

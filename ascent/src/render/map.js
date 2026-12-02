// Map view: bodies, their orbits, and the active vessel's predicted trajectory
// (patched conics), with apoapsis / periapsis / impact / escape markers.
import { elementsFromState, stateAtTrue, trueAt, trueAtRadius, timeToTrue, stateAt } from '../core/orbit.js';
import { fmtDist, fmtTime, TAU, clamp } from '../core/math.js';

// Phosphor navigation screen palette
const ACCENT = '#9bff7a'; // trajectory (EL green)
const NAV = '#ffb03a'; // apsis markers (amber)
const INK = 'rgba(205,255,190,0.95)';
const INK2 = 'rgba(155,255,122,0.62)';
const GRID = 'rgba(155,255,122,0.07)';

export class MapRenderer {
  constructor(ctx, scene) {
    this.ctx = ctx;
    this.scene = scene;
    this._s = { x: 0, y: 0 };
    this._st = {};
    this.labels = [];
  }

  draw(world, cam) {
    const { ctx } = this;
    const dpr = this.scene.dpr;
    const W = cam.w;
    const H = cam.h;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    const bg = ctx.createRadialGradient(cam.cx, cam.cy, 0, cam.cx, cam.cy, Math.hypot(W, H) * 0.6);
    bg.addColorStop(0, '#04100a');
    bg.addColorStop(1, '#010302');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    this.scene.drawStars(cam, W, H, 0.4);
    this.labels.length = 0;
    if (world.active) this.drawGrid(world.active.frame, cam);

    const sys = world.system;
    // Orbits of bodies
    for (const b of sys.bodies) {
      if (!b.parentBody) continue;
      this.drawBodyOrbit(b, cam, world.t);
    }
    // Star
    this.drawStar(sys.root, cam);
    // Planets (reuse the flight renderer's textured disks)
    for (const b of sys.bodies) {
      if (b.type === 'star') continue;
      const R = b.radius * cam.zoom;
      if (R > 3) {
        this.scene.env.A = 0;
        this.scene.env.D = 1;
        this.scene.env.sunVis = 1;
        this.scene.drawBody(world, b, cam, world.t, 0);
      } else {
        const s = cam.toScreen(b.x, b.y, this._s);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = b.look?.land ?? '#8aa';
        ctx.beginPath();
        ctx.arc(s.x, s.y, 3.5, 0, TAU);
        ctx.fill();
      }
      const s = cam.toScreen(b.x, b.y, this._s);
      this.labels.push({ x: s.x + Math.max(R, 4) * 0.72 + 8, y: s.y - Math.max(R, 4) * 0.72 - 4, text: b.name, color: INK2, size: 13 });
    }

    const v = world.active;
    if (v) {
      const f = v.frame;
      // Reference rings for the craft's current body
      if (f.atmosphere) this.ring(f, f.radius + f.atmosphere.height, cam, 'rgba(127,194,255,0.22)', []);
      if (f.parentBody) this.ring(f, f.soi, cam, 'rgba(155,255,122,0.22)', [6, 6]);
      if (v.state === 'flying') this.drawTrajectory(world, v, cam);
      this.drawVesselMarker(world, v, cam);
    }

    this.drawScanlines(cam);

    // Labels last so they sit on top; nudge overlapping ones apart.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textBaseline = 'middle';
    const placed = [];
    for (const l of this.labels) {
      ctx.font = `${l.weight ?? 600} ${l.size ?? 12}px Archivo, system-ui, sans-serif`;
      const w = ctx.measureText(l.text).width;
      const h = l.sub ? 30 : 16;
      let guard = 0;
      while (guard++ < 12 && placed.some((p) => l.x < p.x + p.w && l.x + w > p.x && l.y - 8 < p.y + p.h - 8 && l.y - 8 + h > p.y - 8)) l.y += 16;
      placed.push({ x: l.x, y: l.y, w, h });
    }
    for (const l of this.labels) {
      ctx.font = `${l.weight ?? 650} ${l.size ?? 12}px Archivo, system-ui, sans-serif`;
      if ('fontStretch' in ctx) ctx.fontStretch = 'semi-condensed';
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0.06em';
      const text = l.text.toUpperCase();
      ctx.fillStyle = 'rgba(1,4,2,0.8)';
      ctx.fillText(text, l.x + 1, l.y + 1);
      ctx.shadowColor = l.color;
      ctx.shadowBlur = 6;
      ctx.fillStyle = l.color;
      ctx.fillText(text, l.x, l.y);
      ctx.shadowBlur = 0;
      if (l.sub) {
        ctx.font = `500 11px Archivo, system-ui, sans-serif`;
        ctx.fillStyle = INK2;
        ctx.fillText(l.sub.toUpperCase(), l.x, l.y + 15);
      }
    }
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    if ('fontStretch' in ctx) ctx.fontStretch = 'normal';
  }

  /** Polar range grid around a body: rings at round distances, spokes every 30°. */
  drawGrid(body, cam) {
    const { ctx } = this;
    const dpr = this.scene.dpr;
    const s = cam.toScreen(body.x, body.y, { x: 0, y: 0 });
    const span = Math.hypot(cam.w, cam.h) / cam.zoom;
    const step = Math.pow(10, Math.floor(Math.log10(span / 4)));
    const nice = span / step > 20 ? step * 5 : span / step > 8 ? step * 2 : step;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = GRID;
    ctx.lineWidth = 1;
    const far = Math.hypot(cam.x - body.x, cam.y - body.y) + span;
    let n = 0;
    for (let r = nice; r < far && n < 60; r += nice, n++) {
      const rp = r * cam.zoom;
      if (rp > 2e6) break;
      ctx.beginPath();
      ctx.arc(s.x, s.y, rp, 0, TAU);
      ctx.stroke();
    }
    const R = Math.min(far * cam.zoom, 2e6);
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + Math.cos(a) * R, s.y + Math.sin(a) * R);
    }
    ctx.stroke();
    this.labels.push({ x: 14, y: cam.h - this.consoleInset(cam) - 14, text: `Grid ${fmtDist(nice)}`, color: INK2, size: 11 });
  }

  consoleInset(cam) {
    return cam.h - cam.cy * 2;
  }

  drawScanlines(cam) {
    const { ctx } = this;
    const dpr = this.scene.dpr;
    if (!this.scan) {
      const c = document.createElement('canvas');
      c.width = 4;
      c.height = 3;
      const g = c.getContext('2d');
      g.fillStyle = 'rgba(0,0,0,0.32)';
      g.fillRect(0, 2, 4, 1);
      this.scan = ctx.createPattern(c, 'repeat');
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = this.scan;
    ctx.fillRect(0, 0, cam.w * dpr, cam.h * dpr);
    if (this.scene.vignette) ctx.drawImage(this.scene.vignette, 0, 0);
  }

  ring(body, radius, cam, color, dash) {
    const { ctx } = this;
    const dpr = this.scene.dpr;
    const s = cam.toScreen(body.x, body.y, this._s);
    const r = radius * cam.zoom;
    if (r < 2 || r > 2e6) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.arc(s.x, s.y, r, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawStar(star, cam) {
    const { ctx } = this;
    const dpr = this.scene.dpr;
    const s = cam.toScreen(star.x, star.y, this._s);
    const R = Math.max(star.radius * cam.zoom, 5);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    const gr = R * 4 + 40;
    const g = ctx.createRadialGradient(s.x, s.y, R * 0.6, s.x, s.y, gr);
    g.addColorStop(0, 'rgba(255,210,140,0.7)');
    g.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = g;
    ctx.fillRect(s.x - gr, s.y - gr, gr * 2, gr * 2);
    ctx.globalCompositeOperation = 'source-over';
    const g2 = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, R);
    g2.addColorStop(0, '#fffdf4');
    g2.addColorStop(0.8, star.look.core);
    g2.addColorStop(1, star.look.glow);
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, R, 0, TAU);
    ctx.fill();
    this.labels.push({ x: s.x + R * 0.72 + 10, y: s.y - R * 0.72 - 6, text: star.name, color: INK2, size: 13 });
  }

  drawBodyOrbit(b, cam, t) {
    const { ctx } = this;
    const dpr = this.scene.dpr;
    const el = b.el;
    const p = b.parentBody;
    const span = el.a * cam.zoom;
    if (span < 4 || span > Math.max(cam.w, cam.h) * 40) return; // too small, or a straight line through the view
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = 'rgba(155,255,122,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const st = this._st;
    const s = this._s;
    const N = 360;
    for (let i = 0; i <= N; i++) {
      stateAtTrue(el, (i / N) * TAU, st);
      cam.toScreen(p.x + st.x, p.y + st.y, s);
      if (i === 0) ctx.moveTo(s.x, s.y);
      else ctx.lineTo(s.x, s.y);
    }
    ctx.stroke();
  }

  /**
   * Draw the predicted path from now until impact, SOI exit, or one full orbit.
   * If the craft will leave the SOI, continue the path in the parent frame.
   */
  drawTrajectory(world, v, cam) {
    const f = v.frame;
    const el = elementsFromState(f.mu, v.x, v.y, v.vx, v.vy, world.t);
    if (!el) return;
    const nu0 = trueAt(el, world.t);
    let nuEnd;
    let endKind = 'loop';
    const soi = f.parentBody ? f.soi : Infinity;
    if (el.e < 1) nuEnd = nu0 + TAU;
    else nuEnd = Math.min(Math.acos(-1 / el.e) * 0.995, trueAtRadius(el, Math.min(soi, f.radius * 400)) || Math.acos(-1 / el.e) * 0.99);

    // Impact
    if (el.rp < f.radius) {
      const ni = trueAtRadius(el, f.radius);
      if (!isNaN(ni)) {
        let impact = nu0 <= -ni ? -ni : TAU - ni;
        if (el.e >= 1) impact = -ni > nu0 ? -ni : NaN;
        if (!isNaN(impact) && impact < nuEnd) {
          nuEnd = impact;
          endKind = 'impact';
        }
      }
    }
    // SOI exit
    if (isFinite(soi) && (el.e >= 1 || el.ra > soi)) {
      const ns = trueAtRadius(el, soi);
      if (!isNaN(ns)) {
        const exit = nu0 < ns ? ns : TAU + ns;
        if (exit < nuEnd) {
          nuEnd = exit;
          endKind = 'escape';
        }
      }
    }

    const { ctx } = this;
    const dpr = this.scene.dpr;
    const st = this._st;
    const s = this._s;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = ACCENT;
    ctx.shadowColor = 'rgba(155,255,122,0.8)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    const N = 400;
    for (let i = 0; i <= N; i++) {
      const nu = nu0 + ((nuEnd - nu0) * i) / N;
      stateAtTrue(el, nu, st);
      cam.toScreen(f.x + st.x, f.y + st.y, s);
      if (i === 0) ctx.moveTo(s.x, s.y);
      else ctx.lineTo(s.x, s.y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Apsis markers
    const ahead = (nu) => {
      let n = nu;
      while (n < nu0) n += TAU;
      return n <= nuEnd;
    };
    if (el.e < 1 && ahead(Math.PI)) {
      stateAtTrue(el, Math.PI, st);
      this.marker(f.x + st.x, f.y + st.y, cam, NAV, 'Ap', fmtDist(el.ra - f.radius), `in ${fmtTime(timeToTrue(el, world.t, Math.PI))}`);
    }
    if (el.rp > f.radius && ahead(0)) {
      stateAtTrue(el, 0, st);
      this.marker(f.x + st.x, f.y + st.y, cam, NAV, 'Pe', fmtDist(el.rp - f.radius), `in ${fmtTime(timeToTrue(el, world.t, 0))}`);
    }
    if (endKind === 'impact') {
      stateAtTrue(el, nuEnd, st);
      this.marker(f.x + st.x, f.y + st.y, cam, '#ff4d3d', 'Impact', '', `in ${fmtTime(timeToTrue(el, world.t, nuEnd % TAU))}`, true);
    }
    if (endKind === 'escape') {
      stateAtTrue(el, nuEnd, st);
      const ex = st.x;
      const ey = st.y;
      const evx = st.vx;
      const evy = st.vy;
      const tExit = world.t + timeToTrue(el, world.t, nuEnd > Math.PI ? nuEnd - TAU : nuEnd);
      this.marker(f.x + ex, f.y + ey, cam, NAV, `Leaves ${f.name}`, '', `in ${fmtTime(tExit - world.t)}`);
      // Continue in the parent's frame (dashed)
      const p = f.parentBody;
      const bs = stateAt(f.el, tExit, {});
      const pel = elementsFromState(p.mu, bs.x + ex, bs.y + ey, bs.vx + evx, bs.vy + evy, tExit);
      if (pel) {
        const pn0 = trueAt(pel, tExit);
        const pEnd = pel.e < 1 ? pn0 + TAU : Math.acos(-1 / pel.e) * 0.98;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(155,255,122,0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i <= 360; i++) {
          stateAtTrue(pel, pn0 + ((pEnd - pn0) * i) / 360, st);
          cam.toScreen(p.x + st.x, p.y + st.y, s);
          if (i === 0) ctx.moveTo(s.x, s.y);
          else ctx.lineTo(s.x, s.y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  marker(wx, wy, cam, color, label, value, sub, cross = false) {
    const { ctx } = this;
    const dpr = this.scene.dpr;
    const s = cam.toScreen(wx, wy, this._s);
    if (s.x < -50 || s.y < -50 || s.x > cam.w + 50 || s.y > cam.h + 50) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = color;
    ctx.fillStyle = '#010302';
    ctx.lineWidth = 2;
    if (cross) {
      ctx.beginPath();
      ctx.moveTo(s.x - 5, s.y - 5);
      ctx.lineTo(s.x + 5, s.y + 5);
      ctx.moveTo(s.x + 5, s.y - 5);
      ctx.lineTo(s.x - 5, s.y + 5);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(s.x, s.y, 5, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    this.labels.push({ x: s.x + 10, y: s.y - 2, text: value ? `${label}  ${value}` : label, color, size: 12, sub });
  }

  drawVesselMarker(world, v, cam) {
    const { ctx } = this;
    const dpr = this.scene.dpr;
    const s = cam.toScreen(v.frame.x + v.x, v.frame.y + v.y, this._s);
    const a = -(v.angle + cam.rot); // screen rotation for a world angle (y-down canvas)
    ctx.setTransform(dpr, 0, 0, dpr, s.x * dpr, s.y * dpr);
    ctx.rotate(a);
    ctx.fillStyle = '#f0731c';
    ctx.strokeStyle = '#d8ffd0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-6, -6);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    this.labels.push({ x: s.x + 12, y: s.y + 14, text: v.name, color: INK, size: 12 });
  }
}

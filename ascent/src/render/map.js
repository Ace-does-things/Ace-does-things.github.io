// Map view: bodies, their orbits, and the active vessel's predicted trajectory
// (patched conics), with apoapsis / periapsis / impact / escape markers.
import { elementsFromState, stateAtTrue, trueAt, trueAtRadius, timeToTrue, stateAt } from '../core/orbit.js';
import { fmtDist, fmtTime, TAU, clamp } from '../core/math.js';

const ACCENT = '#ff5a1f';
const NAV = '#8fd3ff';
const INK = 'rgba(238,242,245,0.92)';
const INK2 = 'rgba(169,180,190,0.9)';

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
    ctx.fillStyle = '#04060d';
    ctx.fillRect(0, 0, W, H);
    this.scene.drawStars(cam, W, H, 0.7);
    this.labels.length = 0;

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
      if (f.parentBody) this.ring(f, f.soi, cam, 'rgba(238,242,245,0.16)', [6, 6]);
      if (v.state === 'flying') this.drawTrajectory(world, v, cam);
      this.drawVesselMarker(world, v, cam);
    }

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
      ctx.font = `${l.weight ?? 600} ${l.size ?? 12}px Archivo, system-ui, sans-serif`;
      ctx.fillStyle = 'rgba(4,6,13,0.75)';
      ctx.fillText(l.text, l.x + 1, l.y + 1);
      ctx.fillStyle = l.color;
      ctx.fillText(l.text, l.x, l.y);
      if (l.sub) {
        ctx.font = `500 11px Archivo, system-ui, sans-serif`;
        ctx.fillStyle = INK2;
        ctx.fillText(l.sub, l.x, l.y + 15);
      }
    }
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
    ctx.strokeStyle = 'rgba(238,242,245,0.2)';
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
        ctx.strokeStyle = 'rgba(255,90,31,0.7)';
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
    ctx.fillStyle = '#04060d';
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
    ctx.fillStyle = ACCENT;
    ctx.strokeStyle = '#fff';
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

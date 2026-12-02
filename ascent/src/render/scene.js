// Flight view renderer: sky, stars, star glare, planets (disk + close-up surface),
// the launch complex, vessels, engine plumes, reentry plasma and particles.
import { clamp, smoothstep, lerp, hash1, wrapAngle, TAU } from '../core/math.js';
import { Terrain } from '../sim/terrain.js';
import { drawVessel, bottomEngine } from './rocket.js';
import { drawLaunchpad } from './launchpad.js';
import { Particles, P } from './particles.js';
import { makeStarfield, planetTextureJob, makeCanvas } from './textures.js';
import { makeNoise2D } from '../core/noise.js';
import { TEX } from './assets.js';
import { PAD_DECK } from '../sim/world.js';

const hexRGB = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixRGB = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const SPACE = [3, 5, 12];
const NIGHT = [10, 18, 40];

export class SceneRenderer {
  constructor(ctx) {
    this.ctx = ctx;
    this.dpr = 1;
    this.tex = new Map(); // body id -> { surface, clouds, terrain }
    this.stars = null;
    this.particles = new Particles(5000);
    this.heat = new Map(); // vessel id -> engine heat 0..1
    this.flash = 0;
    this.armRetract = 0;
    this._s = { x: 0, y: 0 };
    this._s2 = { x: 0, y: 0 };
    this.vignette = null;
    this.shake = 0;
    this.env = { A: 0, D: 1, light: 1, sunset: 0, pr: 0 };
  }

  /** Generate textures; calls onProgress(0..1). Yields to the browser between chunks. */
  async init(world, onProgress) {
    this.stars = makeStarfield(1024);
    const planets = world.system.bodies.filter((b) => b.type !== 'star');
    let done = 0;
    for (const b of planets) {
      const job = planetTextureJob(b, 1024);
      let r;
      let last = performance.now();
      while (!(r = job.next()).done) {
        onProgress((done + r.value) / planets.length);
        if (performance.now() - last > 30) {
          await new Promise((res) => requestAnimationFrame(res));
          last = performance.now();
        }
      }
      this.tex.set(b.id, r.value);
      done++;
    }
    onProgress(1);
  }

  resize(w, h, dpr) {
    this.dpr = dpr;
    const c = makeCanvas(Math.max(1, (w * dpr) | 0), Math.max(1, (h * dpr) | 0));
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(c.width / 2, c.height / 2, Math.min(c.width, c.height) * 0.35, c.width / 2, c.height / 2, Math.hypot(c.width, c.height) * 0.62);
    rg.addColorStop(0, 'rgba(0,0,0,0)');
    rg.addColorStop(1, 'rgba(0,0,0,0.42)');
    g.fillStyle = rg;
    g.fillRect(0, 0, c.width, c.height);
    this.vignette = c;
    // Half-resolution buffer for smoke (see Particles.draw)
    const pb = makeCanvas(Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(h / 2)));
    this.smokeBuf = { canvas: pb, ctx: pb.getContext('2d'), dirty: true };
  }

  // ------------------------------------------------------------ effects input

  handleEvents(world, events) {
    for (const e of events) {
      if (e.type === 'crash') this.explode(e.frame, e.x, e.y, e.vessel, e.water);
      else if (e.type === 'stage') this.separation(e);
      else if (e.type === 'ignite' && e.vessel.state === 'landed') this.flash = Math.max(this.flash, 0.25);
    }
  }

  explode(frame, x, y, v, water) {
    const p = this.particles;
    p.setFrame(frame);
    const om = frame.omega;
    const ax = -om * y;
    const ay = om * x;
    const n = Math.min(1, v.mass / 8000);
    for (let i = 0; i < 70 + 90 * n; i++) {
      const a = Math.random() * TAU;
      const s = 6 + Math.random() * 40;
      p.emit(P.FIRE, x, y, ax + Math.cos(a) * s, ay + Math.sin(a) * s, 0.6 + Math.random() * 1.4, 1.5 + Math.random() * 3, 5 + 6 * n, 1.2);
    }
    for (let i = 0; i < 80; i++) {
      const a = Math.random() * TAU;
      const s = 20 + Math.random() * 120;
      p.emit(P.SPARK, x, y, ax + Math.cos(a) * s, ay + Math.sin(a) * s, 0.8 + Math.random() * 1.5, 0.12, 0, 0.4);
    }
    for (let i = 0; i < 60; i++) {
      const a = Math.random() * TAU;
      const s = 3 + Math.random() * 14;
      p.emit(water ? P.STEAM : P.SMOKE, x, y, ax + Math.cos(a) * s, ay + Math.sin(a) * s, 6 + Math.random() * 8, 3 + Math.random() * 4, 2.5 + Math.random() * 2, 0.6, 0.3);
    }
    this.flash = 1;
    this.shake = 1;
  }

  separation(e) {
    const p = this.particles;
    p.setFrame(e.frame);
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * TAU;
      const s = 4 + Math.random() * 14;
      p.emit(P.SPARK, e.x, e.y, e.vessel.vx + Math.cos(a) * s, e.vessel.vy + Math.sin(a) * s, 0.3 + Math.random() * 0.5, 0.08, 0, 0.2);
    }
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * TAU;
      const s = 1 + Math.random() * 4;
      p.emit(P.STEAM, e.x, e.y, e.vessel.vx + Math.cos(a) * s, e.vessel.vy + Math.sin(a) * s, 1.2 + Math.random(), 0.6, 1.8, 0.05);
    }
  }

  /** Spawn exhaust smoke/fire for thrusting vessels. dt in game seconds. */
  emitExhaust(world, dt, realDt) {
    const p = this.particles;
    const v = world.active;
    if (!v) return;
    p.setFrame(v.frame);
    for (const o of world.vessels) {
      const heat = this.heat.get(o.id) ?? 0;
      const target = o.thrusting ? 0.55 + 0.45 * o.throttle : 0;
      this.heat.set(o.id, heat + (target - heat) * (1 - Math.exp(-realDt * (o.thrusting ? 2.5 : 0.35))));
      if (dt <= 0 || !o.thrusting || o.frame !== p.frame || o.state === 'destroyed') continue;
      const b = o.frame;
      const alt = world.altitude(o);
      const pr = b.pressureRatio(alt);
      const cx = Math.cos(o.angle);
      const cy = Math.sin(o.angle);
      const nx = o.x - cx * (o.comToBottom + 0.2);
      const ny = o.y - cy * (o.comToBottom + 0.2);
      const t = o.throttle;
      const eng = bottomEngine(o);
      const scale = eng ? eng.bellWidth : 1;
      const steps = Math.min(dt, 0.05);
      if (pr > 0.002) {
        const rate = 260 * t * Math.min(1, pr * 3 + 0.1) * scale;
        const n = Math.min(80, rate * steps + Math.random());
        for (let i = 0; i < n; i++) {
          const f = Math.random();
          const ex = 40 + 120 * Math.random();
          const jx = (Math.random() - 0.5) * 10;
          const jy = (Math.random() - 0.5) * 10;
          const px = nx - cx * f * o.vx * steps * 0 - cx * Math.random() * 2;
          const py = ny - cy * Math.random() * 2;
          p.emit(P.SMOKE, px, py, o.vx - cx * ex + jx, o.vy - cy * ex + jy, (4 + Math.random() * 7) * (0.4 + pr), 1.1 * scale, 2.6 + 4 * (1 - pr), 1.2 + 2 * pr, 0.6 + Math.random() * 0.4);
        }
        const nf = Math.min(30, 60 * t * steps * 8 + Math.random());
        for (let i = 0; i < nf; i++) {
          const ex = 150 + 250 * Math.random();
          p.emit(P.FIRE, nx, ny, o.vx - cx * ex + (Math.random() - 0.5) * 18, o.vy - cy * ex + (Math.random() - 0.5) * 18, 0.12 + Math.random() * 0.18, 0.5 * scale, 4, 3);
        }
        // Ground billows when the exhaust hits the pad
        const ga = alt - o.comToBottom;
        if (ga < 70) {
          const k = 1 - ga / 70;
          const up = Math.atan2(o.y, o.x);
          const ux = Math.cos(up);
          const uy = Math.sin(up);
          const r = b.radius + 1;
          const gx = ux * r;
          const gy = uy * r;
          const om = b.omega;
          const nb = Math.min(24, 80 * t * k * steps + Math.random());
          for (let i = 0; i < nb; i++) {
            const side = Math.random() < 0.5 ? -1 : 1;
            const sp = (25 + Math.random() * 70) * k * side;
            const kind = o.onPad || ga < 25 ? (Math.random() < 0.6 ? P.STEAM : P.SMOKE) : P.SMOKE;
            p.emit(kind, gx + -uy * side * 3, gy + ux * side * 3, -om * gy + -uy * sp + ux * (2 + Math.random() * 6), om * gx + ux * sp + uy * (2 + Math.random() * 6), 4 + Math.random() * 5, 2.5 + Math.random() * 2, 1.6 + Math.random() * 1.2, 0.5, 0.9);
          }
          this.shake = Math.max(this.shake ?? 0, 0.25 * k * t);
        }
      }
    }
  }

  // ------------------------------------------------------------ main draw

  draw(world, cam, realDt, gameDt) {
    const { ctx } = this;
    const dpr = this.dpr;
    const W = cam.w;
    const H = cam.h;
    const t = world.t;
    const v = world.active;
    const ref = v ? v.frame : world.system.root;
    const star = world.system.root;

    // Advance existing particles first, then emit, so fresh smoke starts at the nozzle.
    if (v && this.particles.frame) this.particles.update(gameDt > 0 ? Math.min(gameDt, 0.25) : 0, this.particles.frame.omega);
    this.emitExhaust(world, gameDt, realDt);
    if (v && !v.onPad && v.state !== 'landed') this.armRetract = Math.min(1, this.armRetract + realDt * 0.6);
    else if (v && v.onPad) this.armRetract = Math.max(0, this.armRetract - realDt * 0.6);

    // ---- environment at the camera
    const env = this.env;
    let sunAng = Math.atan2(star.y - cam.y, star.x - cam.x);
    env.A = 0;
    env.D = 1;
    env.sunset = 0;
    if (ref.atmosphere) {
      const dx = cam.x - ref.x;
      const dy = cam.y - ref.y;
      const alt = Math.hypot(dx, dy) - ref.radius;
      const up = Math.atan2(dy, dx);
      const cosSun = Math.cos(sunAng - up);
      env.A = alt < ref.atmosphere.height ? clamp(Math.exp(-Math.max(0, alt) / (ref.atmosphere.scaleHeight * 1.5)), 0, 1) : 0;
      env.D = smoothstep(-0.2, 0.22, cosSun);
      env.sunset = Math.exp(-(((cosSun - 0.04) / 0.18) ** 2));
      env.cosSun = cosSun;
    }
    const sunVis = this.sunVisibility(world, cam.x, cam.y, sunAng);
    env.sunVis = sunVis;

    // ---- sky
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    let groundY = H * 2;
    if (ref.type !== 'star') {
      const alt = Math.hypot(cam.x - ref.x, cam.y - ref.y) - ref.radius;
      groundY = cam.cy + alt * cam.zoom;
    }
    this.drawSky(ref, W, H, groundY);

    // ---- stars
    const starAlpha = clamp(1 - env.A * env.D * 2.4 - env.A * 0.25, 0, 1);
    if (starAlpha > 0.01) this.drawStars(cam, W, H, starAlpha);

    // ---- the star (sky-box glare)
    this.drawSunGlare(cam, W, H, sunAng, sunVis, world);

    // ---- bodies
    for (const b of world.system.bodies) {
      if (b.type === 'star') continue;
      this.drawBody(world, b, cam, t, sunAng);
    }

    // ---- launch pads
    for (const b of world.system.bodies) {
      if (!b.launchpads) continue;
      for (const pad of b.launchpads) this.drawPad(world, b, pad, cam, t);
    }

    // ---- particles (behind vessels)
    if (this.particles.frame) {
      const f = this.particles.frame;
      this.particles.draw(ctx, dpr, cam, f.x, f.y, clamp(0.25 + 0.75 * env.D * sunVis, 0, 1), this.smokeBuf);
    }

    // ---- vessels
    for (const o of world.vessels) this.drawVesselFull(world, o, cam, t, star);

    // ---- flash, vignette
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (this.flash > 0.01) {
      ctx.fillStyle = `rgba(255,210,160,${this.flash * 0.35})`;
      ctx.fillRect(0, 0, W * dpr, H * dpr);
      this.flash *= Math.exp(-realDt * 4);
    }
    if (this.vignette) ctx.drawImage(this.vignette, 0, 0);
  }

  /** 1 if the star is visible from (x, y), 0 if a planet blocks it, smooth at the limb. */
  sunVisibility(world, x, y, sunAng) {
    const dx = Math.cos(sunAng);
    const dy = Math.sin(sunAng);
    let vis = 1;
    for (const b of world.system.bodies) {
      if (b.type === 'star') continue;
      const ox = x - b.x;
      const oy = y - b.y;
      const along = ox * dx + oy * dy; // >0: body is behind us relative to the star
      if (along > 0) continue;
      const perp = Math.abs(ox * dy - oy * dx);
      const R = b.radius;
      const soft = b.atmosphere ? b.atmosphere.height * 0.5 : R * 0.004;
      vis = Math.min(vis, smoothstep(R - soft * 0.2, R + soft, perp));
    }
    return vis;
  }

  drawSky(ref, W, H, groundY) {
    const { ctx } = this;
    const env = this.env;
    if (!ref.atmosphere || env.A <= 0.001) {
      ctx.fillStyle = css(SPACE);
      ctx.fillRect(0, 0, W, H);
      return;
    }
    const L = ref.look;
    const zen = hexRGB(L.skyZenith);
    const day = hexRGB(L.skyDay);
    const sunset = hexRGB(L.skySunset);
    const a = env.A;
    const d = env.D;
    let top = mixRGB(SPACE, zen, a * d * 0.95);
    top = mixRGB(top, NIGHT, a * (1 - d) * 0.5);
    let hor = mixRGB(SPACE, day, Math.min(1, a * 1.3) * d);
    hor = mixRGB(hor, NIGHT, a * (1 - d) * 0.7);
    hor = mixRGB(hor, sunset, clamp(env.sunset * a * 0.85, 0, 1));
    const g = ctx.createLinearGradient(0, 0, 0, Math.max(H * 0.5, Math.min(groundY, H * 4)));
    g.addColorStop(0, css(top));
    g.addColorStop(0.55, css(mixRGB(top, hor, 0.55)));
    g.addColorStop(1, css(hor));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  drawStars(cam, W, H, alpha) {
    const { ctx, dpr } = this;
    const S = this.stars.width;
    const c = Math.cos(cam.rot);
    const s = Math.sin(cam.rot);
    // Stars rotate with the camera so they stay fixed in inertial space.
    ctx.setTransform(c * dpr, -s * dpr, s * dpr, c * dpr, (W / 2) * dpr, (H / 2) * dpr);
    ctx.globalAlpha = alpha;
    const R = Math.hypot(W, H) / 2;
    const n = Math.ceil(R / S) + 1;
    for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) ctx.drawImage(this.stars, i * S, j * S);
    ctx.globalAlpha = 1;
  }

  drawSunGlare(cam, W, H, sunAng, vis, world) {
    if (vis <= 0.001) return;
    const { ctx, dpr } = this;
    const env = this.env;
    const a = sunAng + cam.rot;
    const r = Math.min(W, cam.cy * 2) * 0.42;
    const x = cam.cx + Math.cos(a) * r;
    const y = cam.cy - Math.sin(a) * r;
    const look = world.system.root.look;
    const scatter = env.A;
    const red = clamp(env.sunset * scatter, 0, 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    // Wide atmospheric glow
    const gr = 160 + 340 * scatter;
    const g = ctx.createRadialGradient(x, y, 0, x, y, gr);
    const gc = red > 0.2 ? [255, 150, 80] : [255, 230, 190];
    g.addColorStop(0, css(gc, 0.55 * vis));
    g.addColorStop(0.25, css(gc, 0.18 * vis));
    g.addColorStop(1, css(gc, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - gr, y - gr, gr * 2, gr * 2);
    // Corona + disk
    const cr = 26;
    const g2 = ctx.createRadialGradient(x, y, 0, x, y, cr * 2.2);
    g2.addColorStop(0, `rgba(255,255,250,${vis})`);
    g2.addColorStop(0.35, `rgba(255,244,220,${vis})`);
    g2.addColorStop(0.45, css(hexRGB(look.glow), 0.55 * vis));
    g2.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(x - cr * 2.2, y - cr * 2.2, cr * 4.4, cr * 4.4);
    // Faint lens streak toward screen center
    if (scatter < 0.6) {
      ctx.globalAlpha = 0.12 * vis * (1 - scatter);
      const cx = W / 2;
      const cy = H / 2;
      for (const k of [0.35, 0.62, 1.25]) {
        const fx = x + (cx - x) * k * 2;
        const fy = y + (cy - y) * k * 2;
        const fr = 14 + 30 * k;
        const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, fr);
        fg.addColorStop(0, 'rgba(140,200,255,0.9)');
        fg.addColorStop(1, 'rgba(140,200,255,0)');
        ctx.fillStyle = fg;
        ctx.fillRect(fx - fr, fy - fr, fr * 2, fr * 2);
      }
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  drawBody(world, b, cam, t, sunAng) {
    const { ctx, dpr } = this;
    const s = cam.toScreen(b.x, b.y, this._s);
    const R = b.radius * cam.zoom;
    const atmoR = (b.radius + (b.atmosphere ? b.atmosphere.height * 1.15 : 0)) * cam.zoom;
    const W = cam.w;
    const H = cam.h;
    // Off-screen?
    if (s.x + atmoR < -50 || s.x - atmoR > W + 50 || s.y + atmoR < -50 || s.y - atmoR > H + 50) return;
    const tex = this.tex.get(b.id);
    const rot = b.rotationAt(t);
    // Sun direction on screen (math angle, y up)
    const sa = Math.atan2(world.system.root.y - b.y, world.system.root.x - b.x) + cam.rot;
    const camAlt = Math.hypot(cam.x - b.x, cam.y - b.y) - b.radius;
    const inAtmo = b.atmosphere && camAlt < b.atmosphere.height;

    if (R < 9000) {
      ctx.setTransform(dpr, 0, 0, dpr, s.x * dpr, s.y * dpr);
      // Atmosphere halo
      if (b.atmosphere && !inAtmo) {
        const g = ctx.createRadialGradient(0, 0, R * 0.98, 0, 0, atmoR);
        const c = hexRGB(b.look.atmosphereRim);
        g.addColorStop(0, css(c, 0.55));
        g.addColorStop(0.35, css(c, 0.22));
        g.addColorStop(1, css(c, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, atmoR, 0, TAU);
        ctx.fill();
      }
      if (tex) {
        ctx.save();
        ctx.rotate(-(rot + cam.rot) + Math.PI / 2 - Math.PI / 2);
        ctx.drawImage(tex.surface, -R, -R, R * 2, R * 2);
        ctx.rotate(-(t * 0.000012));
        ctx.globalAlpha = 0.85;
        ctx.drawImage(tex.clouds, -R * 1.004, -R * 1.004, R * 2.008, R * 2.008);
        ctx.globalAlpha = 1;
        ctx.restore();
      } else {
        ctx.fillStyle = '#335';
        ctx.beginPath();
        ctx.arc(0, 0, R, 0, TAU);
        ctx.fill();
      }
      // Day/night terminator
      const dx = Math.cos(sa);
      const dy = -Math.sin(sa);
      const tg = ctx.createLinearGradient(dx * R, dy * R, -dx * R, -dy * R);
      tg.addColorStop(0, 'rgba(2,4,12,0)');
      tg.addColorStop(0.42, 'rgba(2,4,12,0.05)');
      tg.addColorStop(0.55, 'rgba(2,4,12,0.78)');
      tg.addColorStop(1, 'rgba(2,4,12,0.9)');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(R, inAtmo ? R : atmoR), 0, TAU);
      ctx.fill();
      // Lit limb: thin bright atmosphere edge on the day side
      if (b.atmosphere && R > 6 && !inAtmo) {
        ctx.globalCompositeOperation = 'lighter';
        const lg = ctx.createLinearGradient(dx * R, dy * R, -dx * R, -dy * R);
        lg.addColorStop(0, 'rgba(140,200,255,0.5)');
        lg.addColorStop(0.5, 'rgba(140,200,255,0)');
        ctx.strokeStyle = lg;
        ctx.lineWidth = Math.max(1, b.atmosphere.height * 0.12 * cam.zoom);
        ctx.beginPath();
        ctx.arc(0, 0, R + ctx.lineWidth / 2, 0, TAU);
        ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    if (R > 1500) {
      this.drawHills(b, cam, t);
      this.drawSurface(world, b, cam, t, tex);
    }
  }

  /** Distant ridgelines on the horizon at low altitude: cheap parallax depth. */
  drawHills(b, cam, t) {
    if (!b.atmosphere) return;
    const { ctx, dpr } = this;
    const env = this.env;
    const dx = cam.x - b.x;
    const dy = cam.y - b.y;
    const alt = Math.hypot(dx, dy) - b.radius;
    const gy = cam.cy + alt * cam.zoom;
    if (gy < 0 || gy > cam.h + 400 || alt > 12_000) return;
    if (!this.hillNoise) this.hillNoise = makeNoise2D(77);
    const n = this.hillNoise;
    const lon = Math.atan2(dy, dx) - b.rotationAt(t);
    const light = clamp(0.12 + 0.88 * env.D * (0.35 + 0.65 * env.sunVis), 0, 1);
    const L = b.look;
    const hor = mixRGB(mixRGB(hexRGB(L.skyDay), NIGHT, 1 - env.D), hexRGB(L.skySunset), env.sunset * 0.6);
    const scale = clamp(Math.pow(cam.zoom / 11, 0.22), 0.45, 1.4);
    const layers = [
      { p: 0.015, h: 150, base: [70, 98, 92], haze: 0.68, seed: 0, f: 0.0045 },
      { p: 0.04, h: 105, base: [60, 88, 64], haze: 0.45, seed: 40, f: 0.007 },
      { p: 0.09, h: 62, base: [56, 80, 50], haze: 0.22, seed: 90, f: 0.011 },
    ];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const ly of layers) {
      const c = mixRGB(ly.base, hor, ly.haze).map((x, i) => x * (0.35 + 0.65 * light) + hor[i] * 0);
      ctx.fillStyle = css(c);
      ctx.beginPath();
      ctx.moveTo(-10, gy + 4);
      const off = lon * b.radius * ly.p;
      for (let x = -10; x <= cam.w + 10; x += 6) {
        const u = (x - cam.cx) * ly.f + off * 0.02;
        const ridge = n.fbm(u + ly.seed, ly.seed * 0.37, 4);
        const sharp = 1 - Math.abs(n.noise(u * 2.3 + ly.seed, 5.1) * 2 - 1);
        const hpx = (ridge * 0.8 + sharp * 0.25 - 0.3) * ly.h * scale;
        ctx.lineTo(x, gy - Math.max(4, hpx));
      }
      ctx.lineTo(cam.w + 10, gy + 4);
      ctx.closePath();
      ctx.fill();
    }
  }

  /** Close-up ground: a polygon along the visible arc, colored by biome. */
  drawSurface(world, b, cam, t, tex) {
    const { ctx, dpr } = this;
    const env = this.env;
    const terrain = tex?.terrain ?? world.terrains.get(b.id);
    const rot = b.rotationAt(t);
    const dx = cam.x - b.x;
    const dy = cam.y - b.y;
    const d = Math.hypot(dx, dy);
    const a0 = Math.atan2(dy, dx);
    const diagM = Math.hypot(cam.w, cam.h) / cam.zoom;
    const horizon = d > b.radius ? Math.acos(Math.min(1, b.radius / d)) : 0.01;
    const half = Math.min(Math.PI, Math.min(horizon * 1.1 + 0.002, diagM / b.radius) + 0.0005);
    const N = 160;
    const depth = Math.min(b.radius * 0.98, diagM * 1.2);
    const s = this._s;
    const xs = new Float64Array(N + 1);
    const ys = new Float64Array(N + 1);
    const biomes = new Array(N + 1);
    const L = b.look;
    for (let i = 0; i <= N; i++) {
      const a = a0 - half + (2 * half * i) / N;
      cam.toScreen(b.x + Math.cos(a) * b.radius, b.y + Math.sin(a) * b.radius, s);
      xs[i] = s.x;
      ys[i] = s.y;
      biomes[i] = Terrain.biome(terrain.surface(a - rot));
    }
    // Light on the ground: sun elevation at the camera, darker at night
    const light = clamp(0.12 + 0.88 * env.D * (0.35 + 0.65 * env.sunVis), 0, 1);
    const sunsetTint = env.sunset * env.A;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const z = cam.zoom;
    const closeUp = z > 0.3;
    const gyC = cam.cy + (d - b.radius) * z;
    const soil = hexRGB(L.soil);
    const rock = hexRGB(L.rock);
    // Draw runs of the same biome
    let i0 = 0;
    const inner = this._s2;
    for (let i = 1; i <= N + 1; i++) {
      if (i <= N && biomes[i] === biomes[i0]) continue;
      const i1 = Math.min(i, N);
      const biome = biomes[i0];
      let col = hexRGB(L[biome] ?? L.land);
      if (biome === 'oceanDeep') col = hexRGB(L.ocean);
      col = mixRGB(col, [255, 150, 90], sunsetTint * 0.18);
      const isWater = biome === 'ocean' || biome === 'oceanDeep';
      if (closeUp && !isWater) {
        // Cross-section: topsoil, then soil, then rock
        const g = ctx.createLinearGradient(0, gyC, 0, gyC + 60 * z);
        const lit = (c) => css(c.map((x) => x * light));
        g.addColorStop(0, lit(col));
        g.addColorStop(0.012, lit(mixRGB(col, soil, 0.55)));
        g.addColorStop(0.06, lit(soil));
        g.addColorStop(1, lit(rock));
        ctx.fillStyle = g;
      } else if (closeUp && isWater) {
        const g = ctx.createLinearGradient(0, gyC, 0, gyC + 30 * z);
        g.addColorStop(0, css(mixRGB(col, [180, 220, 240], 0.25).map((x) => x * light)));
        g.addColorStop(1, css(hexRGB(L.oceanDeep).map((x) => x * light * 0.7)));
        ctx.fillStyle = g;
      } else ctx.fillStyle = css(col.map((c) => c * light));
      ctx.beginPath();
      ctx.moveTo(xs[i0], ys[i0]);
      for (let k = i0 + 1; k <= i1; k++) ctx.lineTo(xs[k], ys[k]);
      for (let k = i1; k >= i0; k -= Math.max(1, ((i1 - i0) / 4) | 0)) {
        const a = a0 - half + (2 * half * k) / N;
        cam.toScreen(b.x + Math.cos(a) * (b.radius - depth), b.y + Math.sin(a) * (b.radius - depth), inner);
        ctx.lineTo(inner.x, inner.y);
      }
      const a = a0 - half + (2 * half * i0) / N;
      cam.toScreen(b.x + Math.cos(a) * (b.radius - depth), b.y + Math.sin(a) * (b.radius - depth), inner);
      ctx.lineTo(inner.x, inner.y);
      ctx.closePath();
      ctx.fill();
      // Soil texture detail, pinned to the planet's surface so it scrolls with it
      if (closeUp && !isWater && TEX.soilGrain) {
        if (!this.patSoil) this.patSoil = ctx.createPattern(TEX.soilGrain, 'repeat');
        const T = 7; // meters per texture tile
        const k = (z * T) / TEX.soilGrain.width;
        const sCam = (a0 - rot) * b.radius;
        const A = cam.cx + (((sCam % T) + T) % T) * z;
        this.patSoil.setTransform(new DOMMatrix([-k, 0, 0, k, A, gyC]));
        ctx.save();
        ctx.clip();
        ctx.globalAlpha = clamp((z - 0.3) / 1.5, 0, 1) * 0.55 * (0.4 + 0.6 * light);
        ctx.fillStyle = this.patSoil;
        ctx.fillRect(0, Math.max(0, gyC - 40), cam.w, cam.h);
        ctx.restore();
      }
      i0 = i1;
    }

    // Crisp surface highlight line
    if (z > 0.05) {
      ctx.lineWidth = Math.max(1, Math.min(3, 0.25 * z));
      ctx.strokeStyle = `rgba(255,255,240,${0.06 + 0.12 * light})`;
      ctx.beginPath();
      ctx.moveTo(xs[0], ys[0]);
      for (let k = 1; k <= N; k++) ctx.lineTo(xs[k], ys[k]);
      ctx.stroke();
    }

    // Vegetation and rocks when close enough to see them
    if (z > 1.2) this.drawFlora(b, cam, terrain, rot, a0, light);
  }

  drawFlora(b, cam, terrain, rot, a0, light) {
    const { ctx, dpr } = this;
    const spacing = 9; // meters between candidate spots
    const halfW = (cam.w / cam.zoom) * 0.7 + 30;
    const lonCam = a0 - rot;
    const i0 = Math.floor((lonCam * b.radius - halfW) / spacing);
    const i1 = Math.ceil((lonCam * b.radius + halfW) / spacing);
    const s = this._s;
    const k = light;
    const pads = b.launchpads ?? [];
    for (let i = i0; i <= i1; i++) {
      const h = hash1(i * 7919 + 13);
      if (h < 0.42) continue;
      const lon = (i * spacing + hash1(i * 31) * spacing) / b.radius;
      let nearPad = false;
      for (const p of pads) if (Math.abs(wrapAngle(lon - p.lon)) * b.radius < 70) nearPad = true;
      if (nearPad) continue;
      const biome = Terrain.biome(terrain.surface(lon));
      if (biome !== 'land' && biome !== 'landDry') continue;
      const a = lon + rot;
      const wx = b.x + Math.cos(a) * b.radius;
      const wy = b.y + Math.sin(a) * b.radius;
      cam.applyLocal(ctx, dpr, wx, wy, a, s);
      if (s.x < -200 || s.x > cam.w + 200) continue;
      const kind = hash1(i * 911);
      if (biome === 'land' && kind < 0.72) {
        // Conifer
        const th = 7 + hash1(i * 17) * 9;
        const tw = th * 0.32;
        ctx.fillStyle = `rgb(${(48 * k) | 0},${(38 * k) | 0},${(28 * k) | 0})`;
        ctx.fillRect(-0.18, -th * 0.2, 0.36, th * 0.2 + 0.2);
        const g = (28 + hash1(i * 3) * 20) * k;
        ctx.fillStyle = `rgb(${(g * 0.75) | 0},${(g * 1.55) | 0},${(g * 0.95) | 0})`;
        ctx.beginPath();
        for (let l = 0; l < 3; l++) {
          const y0 = -th * (0.15 + l * 0.27);
          const w = tw * (1 - l * 0.22);
          ctx.moveTo(-w / 2, y0);
          ctx.lineTo(0, y0 - th * 0.42);
          ctx.lineTo(w / 2, y0);
        }
        ctx.fill();
      } else {
        // Rock / shrub
        const rw = 0.8 + hash1(i * 5) * 2.2;
        const rh = rw * (0.45 + hash1(i * 9) * 0.3);
        const c = biome === 'landDry' ? [120, 108, 86] : [92, 98, 80];
        ctx.fillStyle = `rgb(${(c[0] * k) | 0},${(c[1] * k) | 0},${(c[2] * k) | 0})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, rw / 2, rh, 0, Math.PI, 0);
        ctx.fill();
      }
    }
  }

  drawPad(world, b, pad, cam, t) {
    const { ctx, dpr } = this;
    const a = pad.lon + b.rotationAt(t);
    const wx = b.x + Math.cos(a) * b.radius;
    const wy = b.y + Math.sin(a) * b.radius;
    const s = cam.toScreen(wx, wy, this._s);
    const r = 60 * cam.zoom;
    if (r < 2 || s.x < -r || s.x > cam.w + r || s.y < -r || s.y > cam.h + r) return;
    cam.applyLocal(ctx, dpr, wx, wy, a, s);
    const env = this.env;
    const light = clamp(0.1 + 0.9 * env.D * (0.4 + 0.6 * env.sunVis), 0, 1);
    const sunAng = Math.atan2(world.system.root.y - wy, world.system.root.x - wx);
    const lx = -Math.sin(sunAng - a);
    if (TEX.concreteGrain && !this.patConcrete) {
      this.patConcrete = ctx.createPattern(TEX.concreteGrain, 'repeat');
      this.patConcrete.setTransform(new DOMMatrix([1 / 64, 0, 0, 1 / 64, 0, 0])); // 256 px = 4 m
    }
    drawLaunchpad(ctx, PAD_DECK, light, performance.now() / 1000, this.armRetract, lx, this.patConcrete);
  }

  drawVesselFull(world, v, cam, t, star) {
    const { ctx, dpr } = this;
    const wx = v.frame.x + v.x;
    const wy = v.frame.y + v.y;
    const s = cam.toScreen(wx, wy, this._s);
    const sizePx = v.length * cam.zoom;
    const margin = sizePx * 4 + 400;
    if (s.x < -margin || s.x > cam.w + margin || s.y < -margin || s.y > cam.h + margin) return;
    if (v.state === 'destroyed') return;

    // Lighting from the star, with planet shadow
    const sunAng = Math.atan2(star.y - wy, star.x - wx);
    const vis = this.sunVisibility(world, wx, wy, sunAng);
    const env = this.env;
    const ambient = 0.06 + 0.25 * env.A * env.D;
    const L = { k: clamp(vis * (0.75 + 0.25 * (1 - env.sunset * env.A)) + ambient, 0, 1.1), lx: -Math.sin(sunAng - v.angle), ppm: cam.zoom };

    if (sizePx < 4) {
      // Too small to draw: a marker dot
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = v === world.active ? '#ff5a1f' : 'rgba(230,236,240,0.6)';
      ctx.beginPath();
      ctx.arc(s.x, s.y, v === world.active ? 3 : 2, 0, TAU);
      ctx.fill();
      if (v.thrusting) this.drawPlume(world, v, cam, true);
      return;
    }

    this.drawReentry(world, v, cam);
    if (v.thrusting) this.drawPlume(world, v, cam, false);
    cam.applyLocal(ctx, dpr, wx, wy, v.angle, s);
    drawVessel(ctx, v, L, this.heat.get(v.id) ?? 0);
  }

  drawPlume(world, v, cam, tiny) {
    const { ctx, dpr } = this;
    const eng = bottomEngine(v);
    if (!eng) return;
    const b = v.frame;
    const pr = b.pressureRatio(world.altitude(v));
    const thr = v.throttle;
    const bw = eng.bellWidth;
    const wx = b.x + v.x;
    const wy = b.y + v.y;
    const s = this._s;
    cam.applyLocal(ctx, dpr, wx, wy, v.angle, s);
    const y0 = v.length - v.com - 0.05;
    const flick = 0.94 + Math.random() * 0.12;
    if (tiny) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'lighter';
      const r = 6 + 8 * thr;
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
      g.addColorStop(0, 'rgba(255,230,180,0.9)');
      g.addColorStop(1, 'rgba(255,140,40,0)');
      ctx.fillStyle = g;
      ctx.fillRect(s.x - r, s.y - r, r * 2, r * 2);
      ctx.globalCompositeOperation = 'source-over';
      return;
    }
    const vac = 1 - Math.min(1, pr * 1.6);
    // Nozzle glow lights up the surroundings
    ctx.globalCompositeOperation = 'lighter';
    const gr = bw * (3 + 3 * thr);
    const gg = ctx.createRadialGradient(0, y0 + bw * 0.6, 0, 0, y0 + bw * 0.6, gr);
    gg.addColorStop(0, `rgba(255,170,90,${0.35 * thr})`);
    gg.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = gg;
    ctx.fillRect(-gr, y0 + bw * 0.6 - gr, gr * 2, gr * 2);

    // Outer flame: opaque and tight in thick air, wide and faint in vacuum
    ctx.globalCompositeOperation = vac > 0.6 ? 'lighter' : 'source-over';
    const len = bw * (5 + 7 * thr) * (1 + vac * 1.8) * flick;
    const bulge = bw * (0.62 + vac * 2.2);
    const a0 = lerp(0.92, 0.38, vac);
    const og = ctx.createLinearGradient(0, y0, 0, y0 + len);
    og.addColorStop(0, `rgba(255,246,214,${a0})`);
    og.addColorStop(0.12, `rgba(255,214,128,${a0 * 0.95})`);
    og.addColorStop(0.45, `rgba(255,140,52,${a0 * 0.75})`);
    og.addColorStop(0.8, `rgba(240,90,30,${a0 * 0.25})`);
    og.addColorStop(1, 'rgba(220,70,20,0)');
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.moveTo(-bw * 0.47, y0);
    ctx.bezierCurveTo(-bulge, y0 + len * 0.22, -bulge * 0.55, y0 + len * 0.7, 0, y0 + len);
    ctx.bezierCurveTo(bulge * 0.55, y0 + len * 0.7, bulge, y0 + len * 0.22, bw * 0.47, y0);
    ctx.closePath();
    ctx.fill();

    // White-hot core
    const clen = bw * (1.8 + 2.4 * thr) * flick * (1 + vac * 0.5);
    const cg = ctx.createLinearGradient(0, y0, 0, y0 + clen);
    cg.addColorStop(0, 'rgba(255,255,252,1)');
    cg.addColorStop(0.5, 'rgba(255,248,215,0.85)');
    cg.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(-bw * 0.4, y0);
    ctx.quadraticCurveTo(-bw * 0.34, y0 + clen * 0.55, 0, y0 + clen);
    ctx.quadraticCurveTo(bw * 0.34, y0 + clen * 0.55, bw * 0.4, y0);
    ctx.closePath();
    ctx.fill();

    // Shock diamonds in dense air
    ctx.globalCompositeOperation = 'lighter';
    if (pr > 0.2) {
      const k = clamp((pr - 0.2) * 1.5, 0, 1) * thr;
      for (let i = 1; i <= 4; i++) {
        const yy = y0 + bw * (0.85 + i * 1.0) * flick;
        const r = bw * (0.3 - i * 0.035);
        const dg = ctx.createRadialGradient(0, yy, 0, 0, yy, r * 1.8);
        dg.addColorStop(0, `rgba(255,255,240,${(0.9 * k) / i})`);
        dg.addColorStop(1, 'rgba(255,210,140,0)');
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.ellipse(0, yy, r * 1.5, r, 0, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  drawReentry(world, v, cam) {
    const b = v.frame;
    const alt = world.altitude(v);
    const rho = b.density(alt);
    if (rho <= 0) return;
    const avx = v.vx + b.omega * v.y;
    const avy = v.vy - b.omega * v.x;
    const spd = Math.hypot(avx, avy);
    if (spd < 1400) return;
    const I = clamp(((spd - 1400) / 1600) * Math.min(1, Math.sqrt(rho / 0.004)), 0, 1);
    if (I < 0.02) return;
    const { ctx, dpr } = this;
    const flow = Math.atan2(avy, avx);
    const s = this._s;
    cam.applyLocal(ctx, dpr, b.x + v.x, b.y + v.y, flow, s);
    ctx.globalCompositeOperation = 'lighter';
    const L = v.length;
    const w = v.maxWidth;
    // Bow shock cap ahead of the craft
    const capY = -L * 0.55;
    const g = ctx.createRadialGradient(0, capY, 0, 0, capY, w * 2.2);
    g.addColorStop(0, `rgba(255,240,220,${0.9 * I})`);
    g.addColorStop(0.4, `rgba(255,140,90,${0.6 * I})`);
    g.addColorStop(1, 'rgba(255,60,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, capY, w * 2.2, w * 1.4, 0, 0, TAU);
    ctx.fill();
    // Plasma trail
    const tl = L * (2 + 4 * I);
    const tg = ctx.createLinearGradient(0, capY, 0, capY + tl);
    tg.addColorStop(0, `rgba(255,120,80,${0.55 * I})`);
    tg.addColorStop(1, 'rgba(255,40,120,0)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(-w * 1.6, capY);
    ctx.quadraticCurveTo(-w * 1.2, capY + tl * 0.5, 0, capY + tl);
    ctx.quadraticCurveTo(w * 1.2, capY + tl * 0.5, w * 1.6, capY);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
}

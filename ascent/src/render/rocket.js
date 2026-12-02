// Draws vessels part by part in Ascent's illustrated style (see Corin's reference
// sheet): dark outlines, painted shading, panel seams, rivets, orange / black /
// checker bands, light grime, ribbed engine bells with exposed plumbing.
//
// Local units are meters, origin at the vessel's center of mass, -y toward the nose.
// L = { k: sun 0..1, lx: sun side -1..1 across the hull, ppm: pixels per meter }
// To add a new part kind: add a function to DRAW.
import { makeCanvas } from './textures.js';
import { rng } from '../core/math.js';

export const PALETTE = {
  outline: '#17181b',
  hull: '#e8e6e0',
  dark: '#2a2c30',
  accent: '#f0731c',
  metal: '#7a7f86',
  gunmetal: '#3b3f45',
  bell: '#34373c',
  glass: '#1d2a35',
};

const rgbCache = new Map();
function rgb(h) {
  let v = rgbCache.get(h);
  if (!v) {
    v = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    rgbCache.set(h, v);
  }
  return v;
}
const col = (h) => PALETTE[h] ?? h;

/** Painted-cylinder shading across [-w/2, w/2]. */
function cylGrad(ctx, w, color, L) {
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  const [r, gg, b] = rgb(col(color));
  const amb = 0.3 + 0.1 * L.k;
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const xn = t * 2 - 1;
    const nz = Math.sqrt(Math.max(0, 1 - xn * xn));
    let k = amb + L.k * (0.5 * nz + 0.32 * Math.max(0, xn * L.lx) + 0.12);
    const spec = L.k * Math.pow(Math.max(0, 1 - Math.abs(xn - L.lx * 0.4) * 2.6), 4) * 0.16;
    k = Math.min(1.12, k);
    g.addColorStop(t, `rgb(${Math.min(255, r * k + 255 * spec) | 0},${Math.min(255, gg * k + 255 * spec) | 0},${Math.min(255, b * k + 255 * spec) | 0})`);
  }
  return g;
}

let grime = null;
function grimePattern(ctx) {
  if (grime) return grime;
  const S = 256;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  const r = rng(91);
  const wrap = (fn) => {
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) fn(ox, oy);
  };
  for (let i = 0; i < 1100; i++) {
    const x = r() * S;
    const y = r() * S;
    const s = r() * 1.8 + 0.4;
    const a = 0.03 + r() * 0.09;
    wrap((ox, oy) => {
      g.fillStyle = `rgba(48,40,32,${a})`;
      g.fillRect(x + ox, y + oy, s, s);
    });
  }
  for (let i = 0; i < 46; i++) {
    const x = r() * S;
    const y = r() * S;
    const l = 14 + r() * 60;
    const w = 1 + r() * 2.5;
    wrap((ox, oy) => {
      const gr = g.createLinearGradient(0, y + oy, 0, y + oy + l);
      gr.addColorStop(0, 'rgba(60,48,36,0.09)');
      gr.addColorStop(1, 'rgba(60,48,36,0)');
      g.fillStyle = gr;
      g.fillRect(x + ox, y + oy, w, l);
    });
  }
  for (let i = 0; i < 34; i++) {
    const x = r() * S;
    const y = r() * S;
    const a = r() * Math.PI;
    const l = 4 + r() * 16;
    const al = 0.06 + r() * 0.1;
    wrap((ox, oy) => {
      g.strokeStyle = `rgba(255,255,255,${al})`;
      g.lineWidth = 0.7;
      g.beginPath();
      g.moveTo(x + ox, y + oy);
      g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l);
      g.stroke();
    });
  }
  grime = ctx.createPattern(c, 'repeat');
  if (grime.setTransform && typeof DOMMatrix !== 'undefined') grime.setTransform(new DOMMatrix([1 / 80, 0, 0, 1 / 80, 0, 0]));
  return grime;
}

/**
 * Fill the current path with weathering, clipped to it. Call with the path still set.
 * box = [x, y, w, h] bounds of the part, so only its own pixels are filled.
 */
function weather(ctx, L, alpha, box) {
  if (L.ppm < 3) return;
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = alpha * Math.min(1, (L.ppm - 3) / 6);
  ctx.fillStyle = grimePattern(ctx);
  ctx.fillRect(box[0], box[1], box[2], box[3]);
  ctx.restore();
}

function outline(ctx, L, path) {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = PALETTE.outline;
  ctx.lineWidth = Math.max(0.05, 1.3 / L.ppm);
  if (path) path();
  ctx.stroke();
}

function seam(ctx, L, x0, y0, x1, y1) {
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
}

function rivets(ctx, L, x0, x1, y, step = 0.22) {
  if (L.ppm < 9) return;
  const r = Math.max(0.018, 0.7 / L.ppm);
  for (let x = x0 + step / 2; x < x1; x += step) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A horizontal band across a cylinder: solid color or checker. */
function band(ctx, L, w, y, h, fill) {
  if (fill === 'checker') {
    const n = 8;
    const cw = w / n;
    const rows = 2;
    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = (i + r) % 2 === 0 ? cylGrad(ctx, w, 'dark', L) : cylGrad(ctx, w, 'hull', L);
        ctx.fillRect(-w / 2 + i * cw, y + (r * h) / rows, cw + 0.002, h / rows + 0.002);
      }
    }
  } else {
    ctx.fillStyle = cylGrad(ctx, w, fill, L);
    ctx.fillRect(-w / 2, y, w, h);
  }
  if (L.ppm > 4) {
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = Math.max(0.015, 0.8 / L.ppm);
    ctx.beginPath();
    seam(ctx, L, -w / 2, y, w / 2, y);
    seam(ctx, L, -w / 2, y + h, w / 2, y + h);
    ctx.stroke();
  }
}

const DRAW = {
  capsule(ctx, d, y0, y1, L) {
    const h = y1 - y0;
    const wb = d.width;
    const wt = d.topWidth;
    const skirt = 0.34;
    const shape = () => {
      ctx.beginPath();
      ctx.moveTo(-wt / 2, y0 + 0.12);
      ctx.quadraticCurveTo(0, y0 + 0.02, wt / 2, y0 + 0.12);
      ctx.lineTo(wb / 2, y1 - skirt);
      ctx.lineTo(wb / 2, y1);
      ctx.lineTo(-wb / 2, y1);
      ctx.lineTo(-wb / 2, y1 - skirt);
      ctx.closePath();
    };
    // Docking collar
    const dw = wt * 0.78;
    ctx.fillStyle = cylGrad(ctx, dw, 'dark', L);
    ctx.beginPath();
    ctx.rect(-dw / 2, y0 - 0.06, dw, 0.2);
    ctx.fill();
    outline(ctx, L);

    shape();
    ctx.fillStyle = cylGrad(ctx, wb, 'hull', L);
    ctx.fill();
    shape();
    weather(ctx, L, 1, [-wb / 2, y0, wb, h]);
    // Dark heat-shield skirt
    ctx.save();
    shape();
    ctx.clip();
    ctx.fillStyle = cylGrad(ctx, wb, 'dark', L);
    ctx.fillRect(-wb / 2, y1 - skirt, wb, skirt);
    ctx.fillStyle = cylGrad(ctx, wb, 'accent', L);
    ctx.fillRect(-wb / 2, y1 - skirt - 0.07, wb, 0.07);
    // Panel seams
    if (L.ppm > 4) {
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = Math.max(0.012, 0.8 / L.ppm);
      ctx.beginPath();
      for (const t of [0.36, 0.6]) {
        const w = wt + (wb - wt) * t;
        seam(ctx, L, -w / 2, y0 + h * t, w / 2, y0 + h * t);
      }
      seam(ctx, L, -wt * 0.18, y0 + 0.14, -wb * 0.2, y1 - skirt);
      ctx.stroke();
      const w36 = wt + (wb - wt) * 0.36;
      const w60 = wt + (wb - wt) * 0.6;
      rivets(ctx, L, -w36 / 2, w36 / 2, y0 + h * 0.36 + 0.05, 0.16);
      rivets(ctx, L, -w60 / 2, w60 / 2, y0 + h * 0.6 + 0.05, 0.16);
    }
    ctx.restore();
    // Window: orange frame, dark glass, glint
    const wy = y0 + h * 0.47;
    const ww = 0.34;
    const wh = 0.28;
    ctx.fillStyle = cylGrad(ctx, wb * 0.7, 'accent', L);
    roundRect(ctx, 0.06 - ww / 2 - 0.05, wy - wh / 2 - 0.05, ww + 0.1, wh + 0.1, 0.07);
    ctx.fill();
    outline(ctx, L);
    const gl = ctx.createLinearGradient(-0.1, wy - wh / 2, 0.2, wy + wh / 2);
    gl.addColorStop(0, `rgba(150,200,235,${0.35 + 0.45 * L.k})`);
    gl.addColorStop(0.45, PALETTE.glass);
    gl.addColorStop(1, '#0c1218');
    ctx.fillStyle = gl;
    roundRect(ctx, 0.06 - ww / 2, wy - wh / 2, ww, wh, 0.045);
    ctx.fill();
    // RCS ports
    if (L.ppm > 6) {
      ctx.fillStyle = PALETTE.dark;
      const rw = wt + (wb - wt) * 0.78;
      ctx.fillRect(-rw / 2 + 0.06, y0 + h * 0.74, 0.07, 0.07);
      ctx.fillRect(rw / 2 - 0.13, y0 + h * 0.74, 0.07, 0.07);
    }
    shape();
    outline(ctx, L);
  },

  tank(ctx, d, y0, y1, L) {
    const w = d.width;
    const h = y1 - y0;
    const rim = 0.13;
    const body = () => {
      ctx.beginPath();
      ctx.rect(-w / 2, y0, w, h);
    };
    body();
    ctx.fillStyle = cylGrad(ctx, w, d.look.base ?? 'hull', L);
    ctx.fill();
    for (const b of d.look.bands ?? []) band(ctx, L, w, y0 + h * b.at, b.h, b.fill);
    body();
    weather(ctx, L, 1, [-w / 2, y0, w, h]);
    // Seams and rivets
    if (L.ppm > 4) {
      ctx.strokeStyle = 'rgba(0,0,0,0.2)';
      ctx.lineWidth = Math.max(0.012, 0.8 / L.ppm);
      ctx.beginPath();
      const rings = Math.max(1, Math.round(h / 1.25));
      for (let i = 1; i < rings; i++) seam(ctx, L, -w / 2, y0 + (h * i) / rings, w / 2, y0 + (h * i) / rings);
      seam(ctx, L, w * 0.2, y0 + rim, w * 0.2, y1 - rim);
      ctx.stroke();
      for (let i = 1; i < rings; i++) rivets(ctx, L, -w / 2, w / 2, y0 + (h * i) / rings + 0.05, 0.2);
    }
    if (d.look.hatch && L.ppm > 5) {
      ctx.fillStyle = cylGrad(ctx, w, 'dark', L);
      ctx.fillRect(-w * 0.34, y0 + h * 0.4, 0.16, 0.2);
    }
    // Dark end rims
    for (const y of [y0, y1 - rim]) {
      ctx.fillStyle = cylGrad(ctx, w + 0.04, 'dark', L);
      ctx.fillRect(-w / 2 - 0.02, y, w + 0.04, rim);
    }
    body();
    outline(ctx, L);
  },

  engine(ctx, d, y0, y1, L, heat) {
    const h = y1 - y0;
    const w = d.width;
    const bw = d.bellWidth;
    const plate = 0.14;
    const throatY = y0 + h * 0.4;
    const tw = bw * 0.3;
    // Thrust structure (behind)
    ctx.strokeStyle = cylGrad(ctx, w, 'gunmetal', L);
    ctx.lineWidth = 0.07;
    ctx.beginPath();
    ctx.moveTo(-w * 0.42, y0 + plate);
    ctx.lineTo(-tw * 0.6, throatY);
    ctx.moveTo(w * 0.42, y0 + plate);
    ctx.lineTo(tw * 0.6, throatY);
    ctx.moveTo(-w * 0.42, y0 + plate);
    ctx.lineTo(tw * 0.6, throatY - 0.05);
    ctx.moveTo(w * 0.42, y0 + plate);
    ctx.lineTo(-tw * 0.6, throatY - 0.05);
    ctx.stroke();
    // Combustion chamber
    const cw = tw * 1.35;
    ctx.fillStyle = cylGrad(ctx, cw, 'metal', L);
    roundRect(ctx, -cw / 2, y0 + plate * 0.6, cw, throatY - y0 - plate * 0.4, 0.06);
    ctx.fill();
    outline(ctx, L);
    // Turbopump + plumbing
    const px = w * 0.3;
    ctx.fillStyle = cylGrad(ctx, 0.2, 'metal', L);
    roundRect(ctx, px - 0.09, y0 + plate + 0.02, 0.18, h * 0.22, 0.05);
    ctx.fill();
    outline(ctx, L);
    ctx.lineCap = 'round';
    for (const [lw, c] of [[0.085, PALETTE.outline], [0.05, '#9aa0a6']]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(px, y0 + plate + h * 0.22);
      ctx.quadraticCurveTo(px, throatY - 0.02, cw / 2, throatY - 0.12);
      ctx.moveTo(-w * 0.34, y0 + plate + 0.04);
      ctx.bezierCurveTo(-w * 0.46, y0 + h * 0.25, -cw * 0.9, throatY - 0.05, -cw / 2, throatY - 0.16);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    // Mount plate
    ctx.fillStyle = cylGrad(ctx, w, 'gunmetal', L);
    ctx.beginPath();
    ctx.rect(-w / 2, y0, w, plate);
    ctx.fill();
    outline(ctx, L);
    if (L.ppm > 8) rivets(ctx, L, -w / 2, w / 2, y0 + plate / 2, 0.18);

    // Bell
    const bell = () => {
      ctx.beginPath();
      ctx.moveTo(-tw / 2, throatY);
      ctx.bezierCurveTo(-tw / 2, throatY + (y1 - throatY) * 0.42, -bw / 2, y1 - (y1 - throatY) * 0.32, -bw / 2, y1);
      ctx.lineTo(bw / 2, y1);
      ctx.bezierCurveTo(bw / 2, y1 - (y1 - throatY) * 0.32, tw / 2, throatY + (y1 - throatY) * 0.42, tw / 2, throatY);
      ctx.closePath();
    };
    bell();
    ctx.fillStyle = cylGrad(ctx, bw, 'bell', L);
    ctx.fill();
    // Cooling ribs
    if (L.ppm > 4) {
      ctx.save();
      bell();
      ctx.clip();
      ctx.lineWidth = Math.max(0.018, 0.9 / L.ppm);
      const n = 7;
      for (let i = 1; i < n; i++) {
        const y = throatY + ((y1 - throatY) * i) / n;
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.moveTo(-bw, y);
        ctx.lineTo(bw, y);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,255,${0.06 + 0.1 * L.k})`;
        ctx.beginPath();
        ctx.moveTo(-bw, y + 0.03);
        ctx.lineTo(bw, y + 0.03);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (d.look.lip) {
      ctx.fillStyle = cylGrad(ctx, bw, d.look.lip, L);
      ctx.fillRect(-bw / 2, y1 - 0.09, bw, 0.09);
    }
    // Heat glow after firing
    if (heat > 0.01) {
      const g = ctx.createLinearGradient(0, throatY, 0, y1);
      g.addColorStop(0, `rgba(255,120,40,${0.75 * heat})`);
      g.addColorStop(0.5, `rgba(255,70,20,${0.45 * heat})`);
      g.addColorStop(1, `rgba(200,40,10,${0.12 * heat})`);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = g;
      bell();
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    bell();
    outline(ctx, L);
  },

  decoupler(ctx, d, y0, y1, L) {
    const w = d.width + 0.06;
    const body = () => {
      ctx.beginPath();
      ctx.rect(-w / 2, y0, w, y1 - y0);
    };
    body();
    ctx.fillStyle = cylGrad(ctx, w, 'dark', L);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.rect(-w / 2, y0 + 0.07, w, y1 - y0 - 0.14);
    ctx.clip();
    ctx.fillStyle = cylGrad(ctx, w, 'accent', L);
    for (let x = -w; x < w; x += 0.26) {
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.lineTo(x + 0.13, y1);
      ctx.lineTo(x + 0.26, y0);
      ctx.lineTo(x + 0.13, y0);
      ctx.fill();
    }
    ctx.restore();
    body();
    outline(ctx, L);
  },
};

/** Radial parts drawn on both sides of their host, behind it. */
const RADIAL = {
  fins(ctx, d, host, y0, y1, L) {
    const hw = host.width / 2 - 0.02;
    const span = d.span;
    const root = d.height;
    const shape = () => {
      ctx.beginPath();
      ctx.moveTo(hw, y1 - root);
      ctx.lineTo(hw + span, y1 - 0.25);
      ctx.lineTo(hw + span, y1 + d.overhang);
      ctx.lineTo(hw, y1 + d.overhang * 0.4);
      ctx.closePath();
    };
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      const sideL = { ...L, lx: L.lx * side };
      shape();
      const g = ctx.createLinearGradient(hw, 0, hw + span, 0);
      const k = 0.55 + 0.4 * sideL.k * (0.6 + 0.4 * Math.max(0, sideL.lx));
      const [r, gg, b] = rgb(PALETTE.hull);
      g.addColorStop(0, `rgb(${(r * k) | 0},${(gg * k) | 0},${(b * k) | 0})`);
      g.addColorStop(1, `rgb(${(r * k * 0.86) | 0},${(gg * k * 0.86) | 0},${(b * k * 0.86) | 0})`);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.save();
      shape();
      ctx.clip();
      // Orange stripe and dark trailing edge, as on the reference fins
      const [ar, ag, ab] = rgb(PALETTE.accent);
      ctx.fillStyle = `rgb(${(ar * k) | 0},${(ag * k) | 0},${(ab * k) | 0})`;
      ctx.beginPath();
      ctx.moveTo(hw, y1 - root * 0.5);
      ctx.lineTo(hw + span, y1 - 0.25 + 0.1);
      ctx.lineTo(hw + span, y1 + 0.1);
      ctx.lineTo(hw, y1 - root * 0.5 + 0.35);
      ctx.fill();
      ctx.fillStyle = PALETTE.dark;
      ctx.fillRect(hw, y1 + d.overhang * 0.4 - 0.16, span + 0.1, 0.4);
      ctx.restore();
      shape();
      weather(ctx, sideL, 0.8, [hw, y1 - root, span, root + d.overhang]);
      shape();
      outline(ctx, L);
      ctx.restore();
    }
  },
};

/**
 * Draw a vessel. Caller has set the canvas transform to vessel-local meters.
 */
export function drawVessel(ctx, v, light, heat = 0) {
  // Radial parts first so they sit behind the stack
  for (const p of v.parts) {
    if (!p.radial) continue;
    const y0 = p.s - v.com;
    const fn = RADIAL[p.radial.kind];
    if (fn) fn(ctx, p.radial, p.def, y0, y0 + p.def.height, light);
  }
  for (const p of v.parts) {
    const d = p.def;
    const y0 = p.s - v.com;
    const y1 = y0 + d.height;
    const fn = DRAW[d.kind];
    if (fn) fn(ctx, d, y0, y1, light, d.kind === 'engine' ? heat : 0);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Distance from CoM to the nozzle exit of the bottom engine (meters, +y). */
export function nozzleOffset(v) {
  return v.length - v.com;
}

export function bottomEngine(v) {
  const sec = v.bottomSection;
  for (let i = sec.length - 1; i >= 0; i--) if (sec[i].def.kind === 'engine') return sec[i].def;
  return null;
}

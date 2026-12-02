// Draws vessels part by part, lit by the star. Local units are meters with the
// origin at the vessel's center of mass and -y pointing toward the nose.
// To add a new part kind: add a draw function to DRAW below.

const shadeCache = new Map();

/** Cylinder shading: returns a gradient across [-w/2, w/2] for a base color. */
function cylGrad(ctx, w, color, lx, light) {
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  const [r, gg, b] = rgb(color);
  // lx: -1 lit from the left, +1 from the right.
  const amb = 0.28 + 0.12 * light;
  const stops = 7;
  for (let i = 0; i < stops; i++) {
    const t = i / (stops - 1);
    const xn = t * 2 - 1; // -1..1 across the hull
    const nz = Math.sqrt(Math.max(0, 1 - xn * xn)); // facing the viewer
    let k = amb + light * (0.55 * nz + 0.55 * Math.max(0, xn * lx));
    const spec = light * Math.pow(Math.max(0, 1 - Math.abs(xn - lx * 0.45) * 2.2), 6) * 0.35;
    k = Math.min(1.25, k);
    g.addColorStop(t, `rgb(${Math.min(255, r * k + 255 * spec) | 0},${Math.min(255, gg * k + 255 * spec) | 0},${Math.min(255, b * k + 255 * spec) | 0})`);
  }
  return g;
}

function rgb(h) {
  let v = shadeCache.get(h);
  if (!v) {
    v = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    shadeCache.set(h, v);
  }
  return v;
}

const DRAW = {
  capsule(ctx, d, y0, y1, L) {
    const h = y1 - y0;
    const wb = d.width;
    const wt = d.topWidth;
    ctx.fillStyle = cylGrad(ctx, wb, d.look.hull, L.lx, L.k);
    ctx.beginPath();
    ctx.moveTo(-wt / 2, y0 + 0.12);
    ctx.quadraticCurveTo(0, y0 - 0.05, wt / 2, y0 + 0.12);
    ctx.lineTo(wb / 2, y1 - 0.12);
    ctx.lineTo(wb / 2, y1);
    ctx.lineTo(-wb / 2, y1);
    ctx.lineTo(-wb / 2, y1 - 0.12);
    ctx.closePath();
    ctx.fill();
    // Docking ring
    ctx.fillStyle = cylGrad(ctx, wt * 0.8, d.look.trim, L.lx, L.k);
    ctx.fillRect(-wt * 0.4, y0 - 0.1, wt * 0.8, 0.16);
    // Panel lines
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 0.025;
    ctx.beginPath();
    for (const t of [0.35, 0.62]) {
      const w = wt + (wb - wt) * t;
      ctx.moveTo(-w / 2, y0 + h * t);
      ctx.lineTo(w / 2, y0 + h * t);
    }
    ctx.stroke();
    // Window
    const wy = y0 + h * 0.42;
    ctx.fillStyle = d.look.trim;
    ctx.beginPath();
    ctx.ellipse(0.08, wy, 0.17, 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    const wg = ctx.createLinearGradient(-0.1, wy - 0.12, 0.2, wy + 0.1);
    wg.addColorStop(0, `rgba(190,230,255,${0.35 + 0.5 * L.k})`);
    wg.addColorStop(1, 'rgba(20,40,70,0.9)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.ellipse(0.08, wy, 0.12, 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    // Heat shield lip
    ctx.fillStyle = cylGrad(ctx, wb, d.look.heatshield, L.lx, L.k);
    ctx.fillRect(-wb / 2, y1 - 0.12, wb, 0.12);
  },

  tank(ctx, d, y0, y1, L) {
    const w = d.width;
    const h = y1 - y0;
    ctx.fillStyle = cylGrad(ctx, w, d.look.hull, L.lx, L.k);
    ctx.fillRect(-w / 2, y0, w, h);
    if (d.look.roll) {
      // Roll pattern: alternating dark quarters, classic test-flight livery.
      ctx.fillStyle = cylGrad(ctx, w, d.look.band, L.lx, L.k);
      const seg = h / 4;
      for (let i = 0; i < 4; i++) {
        const x = i % 2 === 0 ? -w / 2 : 0;
        ctx.fillRect(x, y0 + seg * i + 0.25, w / 2, seg - 0.5);
      }
    } else {
      ctx.fillStyle = cylGrad(ctx, w, d.look.band, L.lx, L.k);
      ctx.fillRect(-w / 2, y0 + 0.18, w, 0.22);
      ctx.fillRect(-w / 2, y1 - 0.4, w, 0.22);
    }
    // Weld seams + stringers
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 0.02;
    ctx.beginPath();
    ctx.moveTo(-w / 2, y0 + 0.04);
    ctx.lineTo(w / 2, y0 + 0.04);
    ctx.moveTo(-w / 2, y1 - 0.04);
    ctx.lineTo(w / 2, y1 - 0.04);
    for (const x of [-0.3, 0.3]) {
      ctx.moveTo(x * w, y0 + 0.5);
      ctx.lineTo(x * w, y1 - 0.5);
    }
    ctx.stroke();
  },

  engine(ctx, d, y0, y1, L, heat) {
    const h = y1 - y0;
    const w = d.width;
    const bw = d.bellWidth;
    const hh = h * 0.38; // housing height
    // Thrust structure
    ctx.fillStyle = cylGrad(ctx, w, d.look.housing, L.lx, L.k);
    ctx.beginPath();
    ctx.moveTo(-w / 2, y0);
    ctx.lineTo(w / 2, y0);
    ctx.lineTo(w * 0.34, y0 + hh);
    ctx.lineTo(-w * 0.34, y0 + hh);
    ctx.closePath();
    ctx.fill();
    // Turbopump plumbing
    ctx.strokeStyle = `rgba(150,150,150,${0.3 + 0.4 * L.k})`;
    ctx.lineWidth = 0.05;
    ctx.beginPath();
    ctx.moveTo(-w * 0.3, y0 + 0.06);
    ctx.quadraticCurveTo(-w * 0.42, y0 + hh * 0.6, -w * 0.18, y0 + hh + 0.05);
    ctx.stroke();
    // Throat + bell
    const ty = y0 + hh;
    const tw = bw * 0.28;
    const bell = (inset) => {
      ctx.beginPath();
      ctx.moveTo(-tw / 2 + inset, ty);
      ctx.bezierCurveTo(-tw / 2 + inset, ty + (y1 - ty) * 0.45, -bw / 2 + inset * 2, y1 - (y1 - ty) * 0.3, -bw / 2 + inset * 1.5, y1);
      ctx.lineTo(bw / 2 - inset * 1.5, y1);
      ctx.bezierCurveTo(bw / 2 - inset * 2, y1 - (y1 - ty) * 0.3, tw / 2 - inset, ty + (y1 - ty) * 0.45, tw / 2 - inset, ty);
      ctx.closePath();
    };
    ctx.fillStyle = cylGrad(ctx, bw, d.look.bell, L.lx, L.k);
    bell(0);
    ctx.fill();
    // Regenerative cooling tube lines
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 0.015;
    ctx.beginPath();
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      ctx.moveTo(-tw / 2 + tw * t, ty);
      ctx.lineTo(-bw / 2 + bw * t, y1);
    }
    ctx.stroke();
    // Heat glow on the bell after firing
    if (heat > 0.01) {
      const g = ctx.createLinearGradient(0, ty, 0, y1);
      g.addColorStop(0, `rgba(255,120,40,${0.75 * heat})`);
      g.addColorStop(0.5, `rgba(255,70,20,${0.45 * heat})`);
      g.addColorStop(1, `rgba(200,40,10,${0.1 * heat})`);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = g;
      bell(0);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    // Bell mouth (dark interior)
    ctx.fillStyle = d.look.bellInner;
    ctx.fillRect(-bw / 2 + 0.04, y1 - 0.05, bw - 0.08, 0.05);
  },

  decoupler(ctx, d, y0, y1, L) {
    const w = d.width;
    ctx.fillStyle = cylGrad(ctx, w, d.look.body, L.lx, L.k);
    ctx.fillRect(-w / 2 - 0.03, y0, w + 0.06, y1 - y0);
    // Hazard stripes mark the separation plane
    ctx.save();
    ctx.beginPath();
    ctx.rect(-w / 2 - 0.03, y0 + 0.08, w + 0.06, y1 - y0 - 0.16);
    ctx.clip();
    ctx.fillStyle = d.look.stripe;
    ctx.globalAlpha = 0.5 + 0.5 * L.k;
    for (let x = -w; x < w; x += 0.24) {
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.lineTo(x + 0.12, y1);
      ctx.lineTo(x + 0.24, y0);
      ctx.lineTo(x + 0.12, y0);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  },
};

/**
 * Draw a vessel. Caller has set the canvas transform to vessel-local meters.
 * light: { k: 0..1 sun intensity, lx: -1..1 sun side across the hull }
 */
export function drawVessel(ctx, v, light, heat = 0) {
  for (const p of v.parts) {
    const d = p.def;
    const y0 = p.s - v.com;
    const y1 = y0 + d.height;
    const fn = DRAW[d.kind];
    if (fn) fn(ctx, d, y0, y1, light, d.kind === 'engine' ? heat : 0);
  }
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

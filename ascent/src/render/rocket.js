// Draws vessels part by part in Ascent's illustrated style, matched to Corin's
// reference sheet: heavy outlines, painted cylinder shading, staggered panel seams
// with bevels and rivets, dark rounded end caps, orange / black / checker bands,
// grime that collects low, metallic engines with looping plumbing and ribbed bells.
//
// Local units are meters, origin at the vessel's center of mass, -y toward the nose.
// L = { k: sun 0..1, lx: sun side -1..1 across the hull, ppm: pixels per meter }
// LOD: fine details (rivets, seams, grime) only draw when ppm is high enough.
// To add a new part kind: add a function to DRAW (stack parts) or RADIAL.
import { makeCanvas } from './textures.js';
import { rng } from '../core/math.js';
import { dockGeometry } from '../data/docking.js';

export const PALETTE = {
  outline: '#141518',
  hull: '#dfdcd4',
  dark: '#2b2d31',
  accent: '#ef7419',
  metal: '#8a9097',
  steel: '#5f656c',
  gunmetal: '#3a3e44',
  bell: '#3a3d43',
  glass: '#1b2835',
};

const rgbCache = new Map();
function rgb(h) {
  h = PALETTE[h] ?? h;
  let v = rgbCache.get(h);
  if (!v) {
    v = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    rgbCache.set(h, v);
  }
  return v;
}
const rgbStr = (c, k, add = 0) => `rgb(${Math.min(255, c[0] * k + add) | 0},${Math.min(255, c[1] * k + add) | 0},${Math.min(255, c[2] * k + add) | 0})`;

/**
 * Shading across a cylinder of width w. Lambert with wrap from a light that sits
 * partly toward the viewer, plus a soft painted highlight; metal gets a sharper
 * specular and darker edges.
 */
function shade(ctx, w, color, L, metal = false, x0 = -w / 2) {
  const g = ctx.createLinearGradient(x0, 0, x0 + w, 0);
  const c = rgb(color);
  const lx = L.lx * 0.85;
  const lz = 0.62;
  const ln = Math.hypot(lx, lz);
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const xn = t * 2 - 1;
    const nz = Math.sqrt(Math.max(0, 1 - xn * xn));
    const lam = Math.max(0, (xn * lx + nz * lz) / ln);
    const wrap = (lam + 0.18) / 1.18;
    const amb = metal ? 0.32 : 0.34;
    let k = amb + L.k * (metal ? 0.74 : 0.7) * wrap;
    // Highlight: half-vector between light and viewer
    const hx = lx;
    const hz = lz + 1;
    const hn = Math.hypot(hx, hz);
    const spec = Math.pow(Math.max(0, (xn * hx + nz * hz) / hn), metal ? 30 : 12) * L.k * (metal ? 0.55 : 0.18);
    k *= 0.55 + 0.45 * Math.pow(nz, 0.35); // form shadow at the silhouette
    g.addColorStop(t, rgbStr(c, Math.min(1.15, k), 255 * spec));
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
  // soft smudges
  for (let i = 0; i < 26; i++) {
    const x = r() * S;
    const y = r() * S;
    const rad = 8 + r() * 26;
    const a = 0.03 + r() * 0.05;
    wrap((ox, oy) => {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      gr.addColorStop(0, `rgba(70,58,44,${a})`);
      gr.addColorStop(1, 'rgba(70,58,44,0)');
      g.fillStyle = gr;
      g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    });
  }
  for (let i = 0; i < 900; i++) {
    const x = r() * S;
    const y = r() * S;
    const s = r() * 1.6 + 0.4;
    const a = 0.03 + r() * 0.08;
    wrap((ox, oy) => {
      g.fillStyle = `rgba(48,40,32,${a})`;
      g.fillRect(x + ox, y + oy, s, s);
    });
  }
  for (let i = 0; i < 40; i++) {
    const x = r() * S;
    const y = r() * S;
    const l = 14 + r() * 60;
    const w = 1 + r() * 2.5;
    wrap((ox, oy) => {
      const gr = g.createLinearGradient(0, y + oy, 0, y + oy + l);
      gr.addColorStop(0, 'rgba(60,48,36,0.08)');
      gr.addColorStop(1, 'rgba(60,48,36,0)');
      g.fillStyle = gr;
      g.fillRect(x + ox, y + oy, w, l);
    });
  }
  for (let i = 0; i < 40; i++) {
    const x = r() * S;
    const y = r() * S;
    const a = r() * Math.PI;
    const l = 4 + r() * 16;
    const al = 0.07 + r() * 0.1;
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
  if (grime.setTransform && typeof DOMMatrix !== 'undefined') grime.setTransform(new DOMMatrix([1 / 90, 0, 0, 1 / 90, 0, 0]));
  return grime;
}

const px = (L, n) => n / L.ppm; // n screen pixels in meters

/**
 * Weathering inside the current path: grime pattern plus soot that gathers toward
 * the bottom. box = [x, y, w, h] of the part.
 */
function weather(ctx, L, box, soot = 0.22) {
  if (L.ppm < 3) return;
  const fade = Math.min(1, (L.ppm - 3) / 6);
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = fade;
  ctx.fillStyle = grimePattern(ctx);
  ctx.fillRect(box[0], box[1], box[2], box[3]);
  if (soot > 0) {
    const g = ctx.createLinearGradient(0, box[1] + box[3] * 0.55, 0, box[1] + box[3]);
    g.addColorStop(0, 'rgba(40,32,24,0)');
    g.addColorStop(1, `rgba(40,32,24,${soot})`);
    ctx.fillStyle = g;
    ctx.fillRect(box[0], box[1], box[2], box[3]);
  }
  ctx.restore();
}

function outline(ctx, L) {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = PALETTE.outline;
  // ~0.034 m, but never thinner than 1.3 px or heavier than 4.5 px on screen
  ctx.lineWidth = Math.min(Math.max(px(L, 1.3), 0.034), px(L, 4.5));
  ctx.stroke();
}

/** A stamped seam: dark groove with a light lip below it. */
function seamLine(ctx, L, x0, y0, x1, y1, alpha = 1) {
  if (L.ppm < 4) return;
  const lw = Math.max(px(L, 0.9), 0.012);
  ctx.lineWidth = lw;
  ctx.strokeStyle = `rgba(0,0,0,${0.32 * alpha})`;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.strokeStyle = `rgba(255,255,255,${0.32 * alpha * (0.4 + 0.6 * L.k)})`;
  ctx.beginPath();
  ctx.moveTo(x0 + lw * 0.6, y0 + lw * 1.1);
  ctx.lineTo(x1 + lw * 0.6, y1 + lw * 1.1);
  ctx.stroke();
}

function rivet(ctx, L, x, y) {
  const r = Math.max(px(L, 0.8), 0.017);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.arc(x + r * 0.3, y + r * 0.3, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.3 * L.k})`;
  ctx.beginPath();
  ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
}

function rivetRow(ctx, L, x0, x1, y, step = 0.16) {
  if (L.ppm < 10) return;
  for (let x = x0 + step / 2; x < x1 - step / 4; x += step) rivet(ctx, L, x, y);
}

function rivetCol(ctx, L, x, y0, y1, step = 0.16) {
  if (L.ppm < 10) return;
  for (let y = y0 + step / 2; y < y1 - step / 4; y += step) rivet(ctx, L, x, y);
}

function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A band across a cylinder: solid color or checker, with a bevel at both edges. */
function band(ctx, L, w, y, h, fill) {
  if (fill === 'checker') {
    const n = 8;
    const cw = w / n;
    const dark = shade(ctx, w, 'dark', L);
    const light = shade(ctx, w, 'hull', L);
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = (i + r) % 2 === 0 ? dark : light;
        ctx.fillRect(-w / 2 + i * cw, y + (r * h) / 2, cw + 0.002, h / 2 + 0.002);
      }
    }
  } else {
    ctx.fillStyle = shade(ctx, w, fill, L);
    ctx.fillRect(-w / 2, y, w, h);
  }
  seamLine(ctx, L, -w / 2, y, w / 2, y, 0.8);
  seamLine(ctx, L, -w / 2, y + h, w / 2, y + h, 0.8);
}

/** A metal pipe: outline, body and a highlight, so it reads as round. */
function pipe(ctx, L, d, path) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = PALETTE.outline;
  ctx.lineWidth = d + Math.max(px(L, 2), 0.05);
  path();
  ctx.stroke();
  ctx.strokeStyle = rgbStr(rgb('steel'), 0.5 + 0.5 * L.k);
  ctx.lineWidth = d;
  path();
  ctx.stroke();
  ctx.strokeStyle = `rgba(255,255,255,${0.15 + 0.4 * L.k})`;
  ctx.lineWidth = d * 0.3;
  ctx.save();
  ctx.translate(L.lx * d * 0.2 - 0.004, -d * 0.18);
  path();
  ctx.stroke();
  ctx.restore();
  ctx.lineCap = 'butt';
}


// ---------------------------------------------------------------------------
// Slight top-down viewpoint for round parts: a ring of radius r at height y shows
// as an ellipse with vertical radius r * VIEW_TILT; its front half curves down.
const VIEW_TILT = 0.14;

/**
 * Surface of revolution with radius function r(y). Points are given by azimuth
 * phi (0 = facing us, +/- PI/2 = the silhouette edges) and height y.
 */
function surface(r) {
  const p = (phi, y) => ({ x: r(y) * Math.sin(phi), y: y + VIEW_TILT * r(y) * Math.cos(phi) });
  const api = {
    p,
    /** Append an arc of the ring at height y (from phi0 to phi1) to the current path. */
    arc(ctx, y, phi0, phi1, ccw, n = 24) {
      for (let i = 0; i <= n; i++) {
        const phi = phi0 + ((phi1 - phi0) * i) / n;
        const q = p(phi, y);
        ctx.lineTo(q.x, q.y);
      }
    },
    seamRing(ctx, L, y, alpha = 1) {
      const lw = Math.max(px(L, 0.9), 0.012);
      for (const [dy, col] of [[0, `rgba(0,0,0,${0.32 * alpha})`], [lw * 1.2, `rgba(255,255,255,${0.3 * alpha * (0.4 + 0.6 * L.k)})`]]) {
        ctx.lineWidth = lw;
        ctx.strokeStyle = col;
        ctx.beginPath();
        for (let i = 0; i <= 28; i++) {
          const q = p(-1.5 + (3 * i) / 28, y);
          if (i === 0) ctx.moveTo(q.x, q.y + dy);
          else ctx.lineTo(q.x, q.y + dy);
        }
        ctx.stroke();
      }
    },
    seamMeridian(ctx, L, phi, ya, yb, alpha = 1) {
      const lw = Math.max(px(L, 0.9), 0.012);
      for (const [dx, col] of [[0, `rgba(0,0,0,${0.3 * alpha})`], [lw * 1.1, `rgba(255,255,255,${0.28 * alpha * (0.4 + 0.6 * L.k)})`]]) {
        ctx.lineWidth = lw;
        ctx.strokeStyle = col;
        ctx.beginPath();
        for (let i = 0; i <= 10; i++) {
          const q = p(phi, ya + ((yb - ya) * i) / 10);
          if (i === 0) ctx.moveTo(q.x + dx, q.y);
          else ctx.lineTo(q.x + dx, q.y);
        }
        ctx.stroke();
      }
    },
    rivetRing(ctx, L, y, step) {
      for (let phi = -1.45; phi <= 1.45 + 1e-6; phi += step) {
        const q = p(phi, y);
        rivet(ctx, L, q.x, q.y);
      }
    },
    /**
     * Path of a rounded patch of surface (a window or hatch) between heights ya..yb.
     * top / bot are [phiLeft, phiRight] at each height; the sides run straight
     * between them, so a narrower top makes a tapered window. round = corner
     * rounding as a fraction of each edge.
     */
    patch(ctx, top, bot, ya, yb, round = 0.2) {
      const side = (pa, pb, t) => p(pa + (pb - pa) * t, ya + (yb - ya) * t);
      const edges = [
        (t) => p(top[0] + (top[1] - top[0]) * t, ya), // top, left to right
        (t) => side(top[1], bot[1], t), // right side, down
        (t) => p(bot[1] - (bot[1] - bot[0]) * t, yb), // bottom, right to left
        (t) => side(top[0], bot[0], 1 - t), // left side, up
      ];
      ctx.beginPath();
      const start = edges[0](round);
      ctx.moveTo(start.x, start.y);
      for (let e = 0; e < 4; e++) {
        for (let i = 1; i <= 8; i++) {
          const q = edges[e](round + ((1 - 2 * round) * i) / 8);
          ctx.lineTo(q.x, q.y);
        }
        const corner = edges[e](1);
        const next = edges[(e + 1) % 4](round);
        ctx.quadraticCurveTo(corner.x, corner.y, next.x, next.y);
      }
      ctx.closePath();
    },
  };
  return api;
}


// ---------------------------------------------------------------------------
// Lit surfaces of revolution. Shading follows the real surface: each thin strip
// round the part is lit by its own normal, which tilts up where the wall flares
// (a bell's shoulder catches light from above) and turns away at the edges. The
// highlight therefore runs down the surface along its curve, not as a straight
// vertical streak.
const LIGHT_Y = -0.45; // light comes a little from above

function litColor(c, L, nx, ny, nz, metal) {
  const lx = L.lx * 0.85;
  const lz = 0.62;
  const ln = Math.hypot(lx, LIGHT_Y, lz);
  const lam = Math.max(0, (nx * lx + ny * LIGHT_Y + nz * lz) / ln);
  const wrap = (lam + 0.18) / 1.18;
  let k = (metal ? 0.3 : 0.34) + L.k * (metal ? 0.78 : 0.7) * wrap;
  const hx = lx / ln;
  const hy = LIGHT_Y / ln;
  const hz = lz / ln + 1;
  const hn = Math.hypot(hx, hy, hz);
  const spec = Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / hn), metal ? 26 : 12) * L.k * (metal ? 0.5 : 0.18);
  k *= 0.55 + 0.45 * Math.pow(Math.max(0, nz), 0.35); // form shadow at the silhouette
  return rgbStr(c, Math.min(1.15, k), 255 * spec);
}

/** Flat top face (normal pointing up), lit from above. */
function capColor(c, L, metal) {
  const lx = L.lx * 0.85;
  const ln = Math.hypot(lx, LIGHT_Y, 0.62);
  const lam = Math.max(0, -LIGHT_Y / ln);
  const k = (metal ? 0.3 : 0.34) + L.k * (metal ? 0.78 : 0.7) * ((lam + 0.18) / 1.18);
  return rgbStr(c, Math.min(1.15, k * 1.05));
}

/**
 * Fill a surface of revolution r(y) between ya and yb (around x = 0; translate to
 * move it). It is painted in thin bands that follow the ring curvature; each band
 * gets a smooth gradient across, from the normals at its height. Returns a
 * function that rebuilds its outline path.
 *   o.metal     metal (sharper highlight)          default true
 *   o.top       'back' (we see its top face), 'front' (a band on a larger
 *               surface), or 'flat' (straight top edge, sits under the part above)
 *   o.ao(y)     extra darkening 0..1 by height, e.g. under an overhang
 */
function revolve(ctx, L, r, ya, yb, color, o = {}) {
  const metal = o.metal ?? true;
  const top = o.top ?? 'back';
  const rc = (y) => r(Math.min(yb, Math.max(ya, y)));
  const S = surface(rc);
  const M = 16;
  const ys = [];
  for (let i = 0; i <= M; i++) ys.push(ya + ((yb - ya) * i) / M);
  let rMax = 0;
  for (const y of ys) rMax = Math.max(rMax, rc(y));
  const path = () => {
    ctx.beginPath();
    if (top === 'flat') ctx.moveTo(-rc(ya), ya);
    for (const y of ys) ctx.lineTo(-rc(y), y);
    S.arc(ctx, yb, -Math.PI / 2, Math.PI / 2, false, 24);
    for (let i = M; i >= 0; i--) ctx.lineTo(rc(ys[i]), ys[i]);
    if (top === 'back') S.arc(ctx, ya, Math.PI / 2, (Math.PI * 3) / 2, false, 24);
    else if (top === 'front') S.arc(ctx, ya, Math.PI / 2, -Math.PI / 2, false, 24);
    ctx.closePath();
  };
  const c = rgb(color);
  const pxR = rMax * L.ppm;
  if (pxR < 4) {
    path();
    ctx.fillStyle = shade(ctx, rMax * 2, color, L, metal);
    ctx.fill();
    return path;
  }
  const slope = (y) => {
    const a = Math.max(ya, y - 0.004);
    const b = Math.min(yb, y + 0.004);
    return (r(b) - r(a)) / (b - a || 1);
  };
  const J = 20; // gradient stops across
  const B = Math.max(3, Math.min(70, Math.round(((yb - ya) * L.ppm) / 4.5)));
  const far = rMax + 0.2;
  ctx.save();
  path();
  ctx.clip();
  if (top === 'back') {
    ctx.fillStyle = capColor(c, L, metal);
    ctx.fillRect(-far, ya - far * VIEW_TILT - 0.05, far * 2, far * VIEW_TILT * 2 + 0.1);
  }
  for (let i = 0; i < B; i++) {
    const yA = ya + ((yb - ya) * i) / B;
    const yZ = i === B - 1 ? yb + 0.2 : ya + ((yb - ya) * (i + 1.7)) / B;
    const ym = ya + ((yb - ya) * (i + 0.5)) / B;
    const rm = rc(ym);
    const sl = slope(ym);
    const nn = Math.hypot(1, sl);
    const f = o.ao ? o.ao(ym) : 0;
    const cc = f > 0 ? c.map((v) => v * (1 - f)) : c;
    ctx.beginPath();
    if (i === 0 && top === 'flat') {
      ctx.moveTo(-far, ya - 0.1);
      ctx.lineTo(far, ya - 0.1);
    } else {
      ctx.moveTo(-far, yA);
      S.arc(ctx, yA, -Math.PI / 2, Math.PI / 2, false, 20);
      ctx.lineTo(far, yA);
    }
    ctx.lineTo(far, yZ);
    S.arc(ctx, Math.min(yb, yZ), Math.PI / 2, -Math.PI / 2, false, 20);
    ctx.lineTo(-far, yZ);
    ctx.closePath();
    const g = ctx.createLinearGradient(-rm, 0, rm, 0);
    for (let j = 0; j <= J; j++) {
      const phi = -Math.PI / 2 + (Math.PI * j) / J;
      const sa = Math.sin(phi);
      const ca = Math.cos(phi);
      g.addColorStop((sa + 1) / 2, litColor(cc, L, sa / nn, -sl / nn, ca / nn, metal));
    }
    ctx.fillStyle = g;
    ctx.fill();
  }
  ctx.restore();
  return path;
}

/** Thin outline for small hardware (pipes, valves, actuators). */
function fineLine(L) {
  return Math.min(Math.max(px(L, 1.1), 0.02), px(L, 3));
}

/** Path through pts with rounded bends of radius rad (like bent tube). */
function routePath(ctx, pts, rad) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const [cx, cy] = pts[i + 1];
    const rr = Math.min(rad, Math.hypot(bx - ax, by - ay) * 0.5, Math.hypot(cx - bx, cy - by) * 0.5);
    ctx.arcTo(bx, by, cx, cy, rr);
  }
  const e = pts[pts.length - 1];
  ctx.lineTo(e[0], e[1]);
}

/** A flange: a short collar across the pipe at (x, y), pipe running along (ux, uy). */
function flange(ctx, L, x, y, ux, uy, d) {
  const ang = Math.atan2(uy, ux);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  const t = Math.max(d * 0.42, 0.014);
  const w = d * 1.65;
  ctx.fillStyle = shade(ctx, w, 'metal', L, true);
  // shade() runs across x; here the collar runs across local y, so rotate once more
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = shade(ctx, w, 'metal', L, true);
  roundRect(ctx, -w / 2, -t / 2, w, t, t * 0.3);
  ctx.fill();
  ctx.lineWidth = fineLine(L);
  ctx.strokeStyle = PALETTE.outline;
  ctx.stroke();
  ctx.restore();
}

/** A strap clamp round a tube, with its bolt tab. */
function clamp(ctx, L, x, y, ux, uy, d) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(uy, ux) + Math.PI / 2);
  const w = d * 1.3;
  const t = Math.max(d * 0.3, 0.01);
  ctx.fillStyle = shade(ctx, w, 'gunmetal', L, true);
  roundRect(ctx, -w / 2, -t / 2, w, t, t * 0.3);
  ctx.fill();
  ctx.lineWidth = fineLine(L);
  ctx.strokeStyle = PALETTE.outline;
  ctx.stroke();
  roundRect(ctx, w / 2 - t * 0.2, -t * 0.7, t * 1.1, t * 1.4, t * 0.3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Thin instrumentation lead: cable from a connector to a small sensor. */
function lead(ctx, L, pts, sensorAt = true) {
  if (L.ppm < 14) return;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const d = 0.012;
  routePath(ctx, pts, 0.04);
  ctx.strokeStyle = PALETTE.outline;
  ctx.lineWidth = d + fineLine(L) * 1.4;
  ctx.stroke();
  routePath(ctx, pts, 0.04);
  ctx.strokeStyle = '#4a4438';
  ctx.lineWidth = d;
  ctx.stroke();
  ctx.lineCap = 'butt';
  if (sensorAt) {
    const [x, y] = pts[pts.length - 1];
    ctx.fillStyle = shade(ctx, 0.03, 'metal', L, true, x - 0.015);
    roundRect(ctx, x - 0.016, y - 0.012, 0.032, 0.024, 0.006);
    ctx.fill();
    ctx.lineWidth = fineLine(L);
    ctx.strokeStyle = PALETTE.outline;
    ctx.stroke();
  }
}

/**
 * A metal tube along a route of points. o.flanges: indices of route points that
 * get a flange (default: both ends). o.bellows: [segment index, t0, t1] for a
 * corrugated flex joint (lets the engine gimbal). o.color: base metal.
 */
function tube(ctx, L, d, pts, o = {}) {
  const rad = o.bend ?? d * 1.8;
  const color = o.color ?? 'steel';
  const draw = () => routePath(ctx, pts, rad);
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = PALETTE.outline;
  ctx.lineWidth = d + fineLine(L) * 2;
  draw();
  ctx.stroke();
  const c = rgb(color);
  ctx.strokeStyle = rgbStr(c, 0.62 + 0.45 * L.k);
  ctx.lineWidth = d;
  draw();
  ctx.stroke();
  if (d * L.ppm > 3) {
    // shadow side and highlight, offset across the tube toward / away from the light
    const ox = L.lx * 0.22 * d;
    const oy = -0.22 * d;
    ctx.save();
    ctx.translate(-ox, -oy);
    ctx.strokeStyle = rgbStr(c, 0.38 + 0.2 * L.k);
    ctx.lineWidth = d * 0.42;
    draw();
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(ox, oy);
    ctx.strokeStyle = `rgba(255,255,255,${0.12 + 0.38 * L.k})`;
    ctx.lineWidth = d * 0.26;
    draw();
    ctx.stroke();
    ctx.restore();
  }
  if (o.bellows && d * L.ppm > 4) {
    const [si, t0, t1] = o.bellows;
    const [ax, ay] = pts[si];
    const [bx, by] = pts[si + 1];
    const len = Math.hypot(bx - ax, by - ay);
    const ux = (bx - ax) / len;
    const uy = (by - ay) / len;
    const n = Math.max(3, Math.round((len * (t1 - t0)) / (d * 0.32)));
    ctx.lineWidth = Math.max(px(L, 0.8), d * 0.12);
    for (let i = 0; i <= n; i++) {
      const t = t0 + ((t1 - t0) * i) / n;
      const cx = ax + (bx - ax) * t;
      const cy = ay + (by - ay) * t;
      ctx.strokeStyle = i % 2 ? `rgba(255,255,255,${0.15 + 0.3 * L.k})` : 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.moveTo(cx - uy * d * 0.55, cy + ux * d * 0.55);
      ctx.lineTo(cx + uy * d * 0.55, cy - ux * d * 0.55);
      ctx.stroke();
    }
  }
  if (o.clamps && d * L.ppm > 4) {
    for (const [si, t] of o.clamps) {
      const [ax, ay] = pts[si];
      const [bx, by] = pts[si + 1];
      const len = Math.hypot(bx - ax, by - ay) || 1;
      clamp(ctx, L, ax + (bx - ax) * t, ay + (by - ay) * t, (bx - ax) / len, (by - ay) / len, d);
    }
  }
  if (L.ppm * d > 2.5) {
    const fl = o.flanges ?? [0, pts.length - 1];
    for (const i of fl) {
      const j = i === 0 ? 1 : i - 1;
      const [x, y] = pts[i];
      const ux = i === 0 ? pts[j][0] - x : x - pts[j][0];
      const uy = i === 0 ? pts[j][1] - y : y - pts[j][1];
      const n = Math.hypot(ux, uy) || 1;
      flange(ctx, L, x, y, ux / n, uy / n, d);
    }
  }
}

/** Small valve body on a line, with its actuator knob. */
function valve(ctx, L, x, y, s, accent = false) {
  ctx.fillStyle = shade(ctx, s, 'gunmetal', L, true, x - s / 2);
  roundRect(ctx, x - s / 2, y - s * 0.42, s, s * 0.84, s * 0.14);
  ctx.fill();
  ctx.lineWidth = fineLine(L);
  ctx.strokeStyle = PALETTE.outline;
  ctx.stroke();
  const k = s * 0.5;
  ctx.fillStyle = shade(ctx, k, accent ? 'accent' : 'metal', L, !accent, x - k / 2);
  roundRect(ctx, x - k / 2, y - s * 0.42 - k * 0.55, k, k * 0.6, k * 0.15);
  ctx.fill();
  ctx.stroke();
}

/**
 * Hydraulic gimbal actuator from (ax, ay) on the thrust structure to (bx, by) on
 * the engine: clevis eyes at both ends, cylinder body above, chrome rod below.
 */
function actuator(ctx, L, ax, ay, bx, by, dia) {
  const len = Math.hypot(bx - ax, by - ay);
  const ang = Math.atan2(by - ay, bx - ax) - Math.PI / 2;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(ang);
  const lw = fineLine(L);
  ctx.strokeStyle = PALETTE.outline;
  ctx.lineWidth = lw;
  const e = dia * 0.62;
  // rod
  const rw = dia * 0.42;
  ctx.fillStyle = shade(ctx, rw, 'metal', L, true);
  ctx.fillRect(-rw / 2, len * 0.5, rw, len * 0.5 - e * 0.5);
  ctx.strokeRect(-rw / 2, len * 0.5, rw, len * 0.5 - e * 0.5);
  // body
  ctx.fillStyle = shade(ctx, dia, 'gunmetal', L, true);
  roundRect(ctx, -dia / 2, e * 0.55, dia, len * 0.58 - e * 0.55, dia * 0.22);
  ctx.fill();
  ctx.stroke();
  // gland nut where the rod leaves the body
  const gw = dia * 1.12;
  ctx.fillStyle = shade(ctx, gw, 'steel', L, true);
  roundRect(ctx, -gw / 2, len * 0.55, gw, dia * 0.34, dia * 0.08);
  ctx.fill();
  ctx.stroke();
  if (L.ppm * dia > 5) seamLine(ctx, L, -dia / 2, len * 0.22, dia / 2, len * 0.22, 0.7);
  // clevis eyes with pins
  for (const ey of [0, len]) {
    ctx.fillStyle = shade(ctx, e * 2, 'gunmetal', L, true, -e);
    ctx.beginPath();
    ctx.arc(0, ey, e, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = rgbStr(rgb('metal'), 0.7 + 0.5 * L.k);
    ctx.beginPath();
    ctx.arc(0, ey, e * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** Where everything sits on an engine (shared by the drawing and its heat glow). */
function engineGeometry(d, y0, y1) {
    const h = y1 - y0;
    const W = d.width / 2;
    const k = W / 0.625; // scale for hardware sizes (1 on the Heron)
    const re = d.bellWidth / 2;
    const vac = !!d.look.vacuum;
    const gg = d.look.cycle === 'gg';
    const plateH = 0.1;
    const yP = y0 + plateH; // underside of the thrust plate
    const rc = re * (vac ? 0.32 : 0.38); // chamber radius
    // From slightly above, the plate's front rim hides what sits right under its
    // middle, so the gimbal bearing is tall enough to show below the rim.
    const yDome = yP + VIEW_TILT * W + 0.035; // top of the injector dome
    const yCh = yDome + 0.07; // chamber top
    const throatY = y0 + h * (vac ? 0.41 : 0.44);
    const conv = Math.min(0.13, (throatY - yCh) * 0.45);
    const rth = rc * 0.66;
    const ycA = throatY - 0.03; // manifold ring hides the throat
    const ycB = throatY + 0.05;
    const rcol = rc * 0.9;
    const yb0 = ycB - 0.012; // bell starts under the ring
    const rTop = rcol * 0.96;

    // Bell profile: flares fast under the throat, walls straighten toward the exit
    const bellR = (y) => {
      const t = Math.min(1, Math.max(0, (y - yb0) / (y1 - yb0)));
      // wall angle ~35 degrees at the top easing to ~10 at the exit, like a Rao bell
      const f = vac ? 0.56 * (1 - (1 - t) * (1 - t)) + 0.44 * t : 0.6 * (1 - (1 - t) * (1 - t)) + 0.4 * t;
      return rTop + (re - rTop) * f;
    };
    return { h, W, k, re, vac, gg, plateH, yP, rc, yDome, yCh, throatY, conv, rth, ycA, ycB, rcol, yb0, rTop, bellR };
}

/** Engine heat glow: drawn every frame over the (possibly cached) engine. */
function engineGlow(ctx, d, y0, y1, heat) {
  const { yb0, bellR } = engineGeometry(d, y0, y1);
  const S = surface(bellR);
  const g = ctx.createLinearGradient(0, yb0, 0, y1);
  g.addColorStop(0, `rgba(255,130,50,${0.8 * heat})`);
  g.addColorStop(0.5, `rgba(255,70,20,${0.5 * heat})`);
  g.addColorStop(1, `rgba(200,40,10,${0.15 * heat})`);
  ctx.beginPath();
  for (let i = 0; i <= 16; i++) {
    const y = yb0 + ((y1 - yb0) * i) / 16;
    ctx.lineTo(-bellR(y), y);
  }
  S.arc(ctx, y1, -Math.PI / 2, Math.PI / 2, false);
  for (let i = 16; i >= 0; i--) {
    const y = yb0 + ((y1 - yb0) * i) / 16;
    ctx.lineTo(bellR(y), y);
  }
  ctx.closePath();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}

/**
 * The one docking port design, at any standard size (data/docking.js). yFace is
 * the mating face (top), yBottom where the ring meets whatever carries it.
 * Slim gunmetal ring, a lit mating collar, the face seen from slightly above with
 * the open tunnel in it. Bolts appear when it is drawn large enough to read.
 */
export function drawDockingPort(ctx, L, size, yFace, yBottom) {
  const g = dockGeometry(size);
  const R = g.R;
  const S = surface(() => R);
  const ring = () => {
    ctx.beginPath();
    ctx.moveTo(-R, yFace);
    ctx.lineTo(-R, yBottom);
    S.arc(ctx, yBottom, -Math.PI / 2, Math.PI / 2, false);
    ctx.lineTo(R, yFace);
    S.arc(ctx, yFace, Math.PI / 2, (Math.PI * 3) / 2, false);
    ctx.closePath();
  };
  ring();
  ctx.fillStyle = shade(ctx, R * 2, 'gunmetal', L, true);
  ctx.fill();
  // Mating collar: the top slice of the ring, bare steel
  ctx.save();
  ring();
  ctx.clip();
  const yc = yFace + g.collar;
  ctx.beginPath();
  ctx.moveTo(-R - 0.05, yc);
  S.arc(ctx, yc, -Math.PI / 2, Math.PI / 2, false);
  ctx.lineTo(R + 0.05, yc);
  ctx.lineTo(R + 0.05, yFace - R);
  ctx.lineTo(-R - 0.05, yFace - R);
  ctx.closePath();
  ctx.fillStyle = shade(ctx, R * 2, 'metal', L, true);
  ctx.fill();
  if (R * L.ppm > 14) S.seamRing(ctx, L, yc, 0.8);
  if (R * L.ppm > 45) S.rivetRing(ctx, L, yc + (yBottom - yc) * 0.5, 0.36);
  ctx.restore();
  ring();
  outline(ctx, L);
  // Mating face, lit from above
  ctx.beginPath();
  ctx.ellipse(0, yFace, R, R * VIEW_TILT, 0, 0, Math.PI * 2);
  ctx.fillStyle = rgbStr(rgb('metal'), 0.7 + 0.45 * L.k);
  ctx.fill();
  outline(ctx, L);
  // Tunnel: the far inside wall shows as a crescent above the dark opening
  const hr = g.hole;
  const hv = hr * VIEW_TILT;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, yFace, hr, hv, 0, 0, Math.PI * 2);
  ctx.fillStyle = rgbStr(rgb('gunmetal'), 0.55 + 0.35 * L.k);
  ctx.fill();
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(0, yFace + hv * 0.75, hr, hv, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#0a0b0d';
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(0, yFace, hr, hv, 0, 0, Math.PI * 2);
  ctx.lineWidth = Math.min(Math.max(px(L, 0.9), 0.016), px(L, 2.5));
  ctx.strokeStyle = PALETTE.outline;
  ctx.stroke();
}

// ---------------------------------------------------------------------------
const DRAW = {
  capsule(ctx, d, y0, y1, L) {
    // Everything here is placed on the real cone and projected from a viewpoint
    // slightly above (VIEW_TILT), so rings curve into smiles, the hatch is an
    // ellipse, and windows follow the cone's taper.
    const h = y1 - y0;
    const lipH = 0.09;
    const port = dockGeometry(d.dock ?? 'D0');
    const yTop = y0 + port.h - 0.004; // top ring of the cone, tucked under the port
    const yBase = y1 - lipH; // bottom ring of the cone
    const rt = d.topWidth / 2;
    const rb = d.width / 2;
    const shoulder = 0.08; // the last stretch below the port rounds in to meet it
    const r = (y) => {
      const t = Math.min(1, Math.max(0, (y - yTop) / (yBase - yTop)));
      const line = rt + (rb - rt) * t * (1.12 - 0.12 * t); // slightly convex flanks
      const u = (y - yTop) / shoulder;
      if (u >= 1) return line;
      return port.R + (line - port.R) * Math.sin((Math.max(0, u) * Math.PI) / 2);
    };
    const S = surface(r);
    const darkH = h * 0.3;
    const dTop = yBase - darkH;
    // Profile samples, packed toward the top where the shoulder curves
    const N = 30;
    const ys = Array.from({ length: N + 1 }, (_, i) => yTop + (yBase - yTop) * Math.pow(i / N, 1.7));

    const silhouette = () => {
      ctx.beginPath();
      ctx.moveTo(-r(yTop), yTop);
      for (let i = 1; i <= N; i++) ctx.lineTo(-r(ys[i]), ys[i]);
      S.arc(ctx, yBase, -Math.PI / 2, Math.PI / 2, false);
      for (let i = N - 1; i >= 0; i--) ctx.lineTo(r(ys[i]), ys[i]);
      S.arc(ctx, yTop, Math.PI / 2, (Math.PI * 3) / 2, false); // back of the top ring
      ctx.closePath();
    };
    /** Region of the cone below a ring (its top edge is the ring's front arc). */
    const below = (y) => {
      ctx.beginPath();
      ctx.moveTo(-rb - 0.2, y);
      S.arc(ctx, y, -Math.PI / 2, Math.PI / 2, false);
      ctx.lineTo(rb + 0.2, y);
      ctx.lineTo(rb + 0.2, y1 + 0.4);
      ctx.lineTo(-rb - 0.2, y1 + 0.4);
      ctx.closePath();
    };

    // Base lip: a short cylinder drawn first, so the cone stands on its top face
    const rl = rb + 0.025;
    const lipS = surface(() => rl);
    ctx.beginPath();
    ctx.moveTo(-rl, yBase);
    ctx.lineTo(-rl, y1);
    lipS.arc(ctx, y1, -Math.PI / 2, Math.PI / 2, false);
    ctx.lineTo(rl, yBase);
    lipS.arc(ctx, yBase, Math.PI / 2, (Math.PI * 3) / 2, false);
    ctx.closePath();
    ctx.fillStyle = shade(ctx, rl * 2, 'dark', L, true);
    ctx.fill();
    outline(ctx, L);

    // Body
    silhouette();
    ctx.fillStyle = shade(ctx, rb * 2, 'hull', L);
    ctx.fill();
    ctx.save();
    silhouette();
    ctx.clip();
    below(dTop - 0.06);
    ctx.fillStyle = shade(ctx, rb * 2, 'accent', L);
    ctx.fill();
    below(dTop);
    ctx.fillStyle = shade(ctx, rb * 2, 'dark', L);
    ctx.fill();
    if (L.ppm > 4) {
      // Ring seams follow the curvature; meridian seams run up the cone
      S.seamRing(ctx, L, y0 + h * 0.28, 1);
      S.seamRing(ctx, L, dTop + darkH * 0.5, 0.6);
      for (const phi of [-0.75, 0.75]) S.seamMeridian(ctx, L, phi, yTop + 0.03, dTop - 0.07, 0.7);
      if (L.ppm >= 10) {
        S.rivetRing(ctx, L, y0 + h * 0.28 + 0.035, 0.24);
        S.rivetRing(ctx, L, dTop + 0.05, 0.3);
      }
    }
    ctx.restore();
    silhouette();
    weather(ctx, L, [-rb, y0, rb * 2, h], 0.12);

    // Main window: a patch of the cone surface, so it narrows toward the top
    const wyT = y0 + h * 0.36;
    const wyB = y0 + h * 0.55;
    const phiT = 0.24; // half-width (as an angle round the cone) at the top...
    const phiB = 0.38; // ...and at the bottom: the window tapers upward
    const fr = 0.075; // frame thickness, as an angle
    S.patch(ctx, [-phiT - fr, phiT + fr], [-phiB - fr, phiB + fr], wyT - 0.05, wyB + 0.05, 0.22);
    ctx.fillStyle = shade(ctx, rb * 2, 'accent', L);
    ctx.fill();
    outline(ctx, L);
    S.patch(ctx, [-phiT, phiT], [-phiB, phiB], wyT, wyB, 0.22);
    const top = S.p(0, wyT);
    const bot = S.p(0, wyB);
    const gl = ctx.createLinearGradient(-0.2, top.y, 0.2, bot.y);
    gl.addColorStop(0, `rgba(150,200,235,${0.3 + 0.45 * L.k})`);
    gl.addColorStop(0.5, PALETTE.glass);
    gl.addColorStop(1, '#0a1016');
    ctx.fillStyle = gl;
    ctx.fill();
    ctx.strokeStyle = `rgba(255,255,255,${0.18 + 0.35 * L.k})`;
    ctx.lineWidth = Math.max(px(L, 1), 0.015);
    const g0 = S.p(-phiB * 0.5, wyB - 0.05);
    const g1 = S.p(-phiT * 0.1, wyT + 0.05);
    ctx.beginPath();
    ctx.moveTo(g0.x, g0.y);
    ctx.lineTo(g1.x, g1.y);
    ctx.stroke();

    // Side slits: same surface patches, far round the cone so they foreshorten
    if (L.ppm > 6) {
      for (const sgn of [-1, 1]) {
        const a = sgn > 0 ? [1.05, 1.2] : [-1.2, -1.05];
        S.patch(ctx, a, a, wyT + 0.03, wyB - 0.02, 0.4);
        ctx.fillStyle = PALETTE.glass;
        ctx.fill();
        outline(ctx, L);
      }
    }
    // Round port in the dark band, sitting on the surface
    if (L.ppm > 6) {
      const pc = S.p(0, dTop + darkH * 0.42);
      ctx.fillStyle = shade(ctx, 0.2, 'metal', L, true, -0.1);
      ctx.beginPath();
      ctx.ellipse(pc.x, pc.y, 0.075, 0.068, 0, 0, Math.PI * 2);
      ctx.fill();
      outline(ctx, L);
      ctx.fillStyle = '#0d0e10';
      ctx.beginPath();
      ctx.ellipse(pc.x, pc.y, 0.034, 0.03, 0, 0, Math.PI * 2);
      ctx.fill();
      // RCS blocks at the flanks
      for (const sgn of [-1, 1]) {
        const q = S.p(sgn * 1.42, dTop + 0.04);
        ctx.fillStyle = shade(ctx, 0.1, 'gunmetal', L, true, q.x - 0.05);
        roundRect(ctx, q.x - 0.045 + sgn * 0.03, q.y, 0.075, 0.1, 0.015);
        ctx.fill();
        outline(ctx, L);
      }
    }
    silhouette();
    outline(ctx, L);

    // Standard docking port on top (see data/docking.js)
    drawDockingPort(ctx, L, d.dock ?? 'D0', y0, y0 + port.h);
  },

  tank(ctx, d, y0, y1, L) {
    const w = d.width;
    const h = y1 - y0;
    const cap = 0.15;
    const foot = 0.07;
    const top = y0 + cap;
    const bot = y1 - cap - foot;
    const body = () => {
      ctx.beginPath();
      ctx.rect(-w / 2, top - 0.01, w, bot - top + 0.02);
    };
    body();
    ctx.fillStyle = shade(ctx, w, d.look.base ?? 'hull', L);
    ctx.fill();
    for (const b of d.look.bands ?? []) {
      const by = Math.min(bot - b.h, Math.max(top, y0 + h * b.at));
      band(ctx, L, w, by, b.h, b.fill);
    }
    // Staggered panel seams, like brickwork
    if (L.ppm > 4) {
      ctx.save();
      body();
      ctx.clip();
      const rows = Math.max(1, Math.round((bot - top) / 1.15));
      const rh = (bot - top) / rows;
      for (let i = 0; i < rows; i++) {
        const ya = top + i * rh;
        if (i > 0) seamLine(ctx, L, -w / 2, ya, w / 2, ya);
        const sx = (i % 2 === 0 ? -0.17 : 0.21) * w;
        seamLine(ctx, L, sx, ya + 0.02, sx, ya + rh - 0.02, 0.75);
        if (i > 0) rivetRow(ctx, L, -w / 2, w / 2, ya + 0.05);
        rivetCol(ctx, L, sx + 0.05, ya + 0.05, ya + rh - 0.05, 0.2);
      }
      if (d.look.hatch && L.ppm > 6) {
        const hy = top + (bot - top) * 0.38;
        ctx.fillStyle = shade(ctx, 0.2, 'dark', L, false, -w * 0.38);
        roundRect(ctx, -w * 0.38, hy, 0.17, 0.22, 0.02);
        ctx.fill();
        outline(ctx, L);
        rivet(ctx, L, -w * 0.38 + 0.04, hy + 0.04);
        rivet(ctx, L, -w * 0.38 + 0.13, hy + 0.18);
      }
      ctx.restore();
    }
    body();
    weather(ctx, L, [-w / 2, top, w, bot - top]);
    body();
    outline(ctx, L);

    // Dark rounded end cap on top: the domed bulkhead seen from the side
    const capShape = () => {
      ctx.beginPath();
      ctx.moveTo(-w / 2 - 0.015, top + 0.01);
      ctx.lineTo(-w / 2 - 0.015, y0 + 0.06);
      ctx.quadraticCurveTo(-w / 2 - 0.015, y0, -w / 2 + 0.06, y0);
      ctx.lineTo(w / 2 - 0.06, y0);
      ctx.quadraticCurveTo(w / 2 + 0.015, y0, w / 2 + 0.015, y0 + 0.06);
      ctx.lineTo(w / 2 + 0.015, top + 0.01);
      ctx.closePath();
    };
    capShape();
    ctx.fillStyle = shade(ctx, w + 0.03, 'dark', L, true);
    ctx.fill();
    if (L.ppm > 5) {
      ctx.strokeStyle = `rgba(255,255,255,${0.18 + 0.3 * L.k})`;
      ctx.lineWidth = Math.max(px(L, 1), 0.014);
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 0.06, y0 + 0.035);
      ctx.lineTo(w / 2 - 0.06, y0 + 0.035);
      ctx.stroke();
    }
    capShape();
    outline(ctx, L);
    // Bottom: dark ring, then a slightly narrower foot
    ctx.fillStyle = shade(ctx, w + 0.03, 'dark', L, true);
    ctx.beginPath();
    ctx.rect(-w / 2 - 0.015, bot - 0.01, w + 0.03, cap + 0.01);
    ctx.fill();
    outline(ctx, L);
    const fw = w - 0.12;
    ctx.fillStyle = shade(ctx, fw, 'gunmetal', L, true);
    ctx.beginPath();
    ctx.rect(-fw / 2, y1 - foot, fw, foot);
    ctx.fill();
    outline(ctx, L);
    if (L.ppm > 8) rivetRow(ctx, L, -w / 2, w / 2, bot + cap * 0.5, 0.14);
  },

  engine(ctx, d, y0, y1, L) {
    // Layout, top to bottom: thrust plate, gimbal bearing, injector dome, combustion
    // chamber narrowing to the throat, coolant manifold ring, then the bell. The
    // turbopump hangs on the left; valves and the fuel line to the manifold on the
    // right. Lines that cross over run behind the chamber.
    const G = engineGeometry(d, y0, y1);
    const { h, W, k, re, vac, gg, plateH, yP, rc, yDome, yCh, throatY, conv, rth, ycA, ycB, rcol, yb0, bellR } = G;
    const fine = L.ppm > 6;

    const chamberR = (y) => {
      const u = (y - (throatY - conv)) / conv;
      if (u <= 0) return rc;
      return rth + (rc - rth) * (0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, u)));
    };
    const domeR = (y) => {
      const t = Math.min(1, Math.max(0, (y - yDome) / (yCh - yDome)));
      return rc * (0.5 + 0.5 * Math.sqrt(1 - (1 - t) * (1 - t)));
    };

    // Hardware positions
    const pumpX = -W * 0.73;
    const rp = W * 0.105;
    const yPu0 = yP + 0.1; // pump top (inlet)
    const hp = (throatY - yP) * 0.4;
    const yPu1 = yPu0 + hp; // pump / turbine joint
    const rT = rp * 1.3;
    const yT1 = yPu1 + hp * 0.3; // turbine bottom
    const valveX = W * 0.6;
    const valveY = yCh + (ycA - yCh) * 0.5;
    const ggX = W * 0.75;
    const ggR = W * 0.07;
    const ggY0 = yP + 0.07;
    const ggY1 = ggY0 + 0.14 * k;
    const actTop = W * 0.47;
    const actBot = rcol + 0.012;
    const outY = yPu0 + hp * 0.62; // pump outlet height

    // 1. Lines behind the chamber
    if (fine) {
      // pump discharge to the main fuel valve
      tube(ctx, L, 0.05 * k, [[pumpX + rp * 0.8, outY], [valveX, outY], [valveX, valveY - 0.04]], { flanges: [2] });
      if (gg) {
        // gas generator exhaust to the turbine
        tube(ctx, L, 0.04 * k, [[ggX, ggY1], [ggX, yPu1 + hp * 0.16], [pumpX + rT * 0.9, yPu1 + hp * 0.16]], { flanges: [0, 2] });
      } else {
        // expander: heated fuel from the jacket drives the turbine, then feeds the injector
        tube(ctx, L, 0.04 * k, [[pumpX + rT * 0.9, yPu1 + hp * 0.16], [W * 0.78, yPu1 + hp * 0.16], [W * 0.78, yCh + 0.02]], { flanges: [0] });
      }
    }

    // 2. Bell
    const bell = revolve(ctx, L, bellR, yb0, y1, 'bell', {
      ao: (y) => Math.max(0, 1 - (y - yb0) / 0.12) * 0.35, // shadow under the ring
    });
    bell();
    weather(ctx, L, [-re, yb0, re * 2, y1 - yb0], 0);
    if (d.look.lip) {
      revolve(ctx, L, bellR, y1 - 0.07, y1, d.look.lip, { metal: false, top: 'front' });
      // outline only the lip's top edge
      const lS = surface(bellR);
      ctx.beginPath();
      ctx.moveTo(-bellR(y1 - 0.07), y1 - 0.07);
      lS.arc(ctx, y1 - 0.07, -Math.PI / 2, Math.PI / 2, false);
      ctx.lineWidth = fineLine(L);
      ctx.strokeStyle = PALETTE.outline;
      ctx.stroke();
    }
    bell();
    outline(ctx, L);

    // 3. Turbine exhaust duct down the side of the bell (gas generator engines)
    if (gg && fine) {
      const dd = 0.075 * k;
      const off = dd / 2 + 0.012;
      const pts = [];
      const soft = (a, b) => Math.log(Math.exp(40 * a) + Math.exp(40 * b)) / 40;
      const yEnd = yb0 + (y1 - yb0) * 0.5;
      for (let i = 0; i <= 18; i++) {
        const y = yT1 + ((yEnd - yT1) * i) / 18;
        pts.push([-soft(-pumpX, y > yb0 ? bellR(y) + off : 0), y]);
      }
      tube(ctx, L, dd, pts, { flanges: [0], bend: 0.001, color: 'gunmetal', clamps: [[12, 0.5]] });
      // flared outlet
      const [ex, ey] = pts[pts.length - 1];
      ctx.beginPath();
      ctx.moveTo(ex - dd * 0.55, ey - 0.005);
      ctx.lineTo(ex - dd * 0.8, ey + 0.07);
      ctx.lineTo(ex + dd * 0.8, ey + 0.07);
      ctx.lineTo(ex + dd * 0.55, ey - 0.005);
      ctx.closePath();
      ctx.fillStyle = shade(ctx, dd * 1.6, 'gunmetal', L, true, ex - dd * 0.8);
      ctx.fill();
      ctx.lineWidth = fineLine(L);
      ctx.strokeStyle = PALETTE.outline;
      ctx.stroke();
    }

    // 4. Combustion chamber, manifold ring, injector dome, gimbal bearing
    const ch = revolve(ctx, L, chamberR, yCh - 0.01, ycA + 0.01, 'metal', { top: 'front' });
    ch();
    outline(ctx, L);
    if (fine) {
      const cS = surface(chamberR);
      cS.seamRing(ctx, L, yCh + (throatY - conv - yCh) * 0.45, 0.7);
    }
    const ringR = (y) => rcol * (1 + 0.07 * Math.sin((Math.PI * (y - ycA)) / (ycB - ycA)));
    const ring = revolve(ctx, L, ringR, ycA, ycB, 'metal', { top: 'back' });
    ring();
    outline(ctx, L);
    const dome = revolve(ctx, L, domeR, yDome, yCh + 0.005, 'steel', { top: 'back' });
    dome();
    outline(ctx, L);
    if (L.ppm > 14) {
      surface(() => rc * 1.0).rivetRing(ctx, L, yCh - 0.012, 0.3);
      surface(ringR).rivetRing(ctx, L, (ycA + ycB) / 2, 0.3);
    }
    const gb = revolve(ctx, L, () => rc * 0.42, yP - 0.01, yDome + 0.012, 'gunmetal', { top: 'flat' });
    gb();
    outline(ctx, L);
    if (fine) {
      // gimbal pin ends
      for (const sx of [-1, 1]) {
        ctx.fillStyle = shade(ctx, 0.05, 'metal', L, true, sx * rc * 0.42 - 0.025);
        ctx.beginPath();
        ctx.arc(sx * rc * 0.42, (yP + yDome) / 2, 0.022 * k, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = fineLine(L);
        ctx.strokeStyle = PALETTE.outline;
        ctx.stroke();
      }
    }

    // 5. Gimbal actuators (pitch and yaw), plate to the manifold ring
    if (fine && d.gimbal > 0) {
      for (const sx of [-1, 1]) {
        // lug on the ring
        ctx.fillStyle = shade(ctx, 0.06, 'steel', L, true, sx * actBot - 0.03);
        roundRect(ctx, sx * actBot - 0.03 * k, ycA - 0.025, 0.06 * k, 0.05, 0.01);
        ctx.fill();
        ctx.lineWidth = fineLine(L);
        ctx.strokeStyle = PALETTE.outline;
        ctx.stroke();
        actuator(ctx, L, sx * actTop, yP + 0.025, sx * actBot, ycA, 0.065 * k);
        // hydraulic hose from the actuator to the plate
        tube(ctx, L, 0.018 * k, [[sx * (actTop + 0.02), yP + 0.12 * k], [sx * (actTop + 0.06 * k), yP + 0.1 * k], [sx * (actTop + 0.07 * k), yP + 0.004]], {
          color: 'gunmetal',
          flanges: [],
          bend: 0.03,
        });
      }
    }

    // 6. Turbopump: pump on top (with its volute), bolted flange, turbine below
    if (fine) {
      ctx.save();
      ctx.translate(pumpX, 0);
      const volute = (y) => rp * (1 + 0.22 * Math.exp(-Math.pow((y - (yPu0 + hp * 0.62)) / (hp * 0.18), 2)));
      revolve(ctx, L, volute, yPu0, yPu1, 'metal', { top: 'back' })();
      outline(ctx, L);
      // inducer housing where the feed line comes in
      const ih = (y) => rp * (0.62 + 0.38 * Math.min(1, (y - (yPu0 - 0.045)) / 0.045));
      revolve(ctx, L, ih, yPu0 - 0.045, yPu0 + 0.008, 'steel', { top: 'back' })();
      outline(ctx, L);
      if (L.ppm > 14) surface(volute).seamRing(ctx, L, yPu0 + hp * 0.3, 0.7);
      revolve(ctx, L, () => rT * 1.04, yPu1 - 0.012, yPu1 + 0.02, 'steel', { top: 'back' })();
      outline(ctx, L);
      revolve(ctx, L, (y) => rT * (1 - 0.25 * Math.max(0, (y - (yT1 - 0.03)) / 0.03)), yPu1 + 0.02, yT1, 'gunmetal', { top: 'front' })();
      outline(ctx, L);
      if (L.ppm > 14) surface(() => rT * 1.04).rivetRing(ctx, L, yPu1 + 0.004, 0.5);
      ctx.restore();
    } else {
      ctx.fillStyle = shade(ctx, rp * 2, 'metal', L, true, pumpX - rp);
      roundRect(ctx, pumpX - rp, yPu0, rp * 2, yT1 - yPu0, rp * 0.5);
      ctx.fill();
      outline(ctx, L);
    }
    if (gg && fine) {
      ctx.save();
      ctx.translate(ggX, 0);
      revolve(ctx, L, () => ggR, ggY0 + 0.02, ggY1, 'steel', { top: 'back' })();
      outline(ctx, L);
      const capR = (y) => ggR * (0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - Math.pow((ggY0 + 0.025 - y) / 0.03, 2))));
      revolve(ctx, L, capR, ggY0 - 0.005, ggY0 + 0.025, 'metal', { top: 'back' })();
      outline(ctx, L);
      ctx.restore();
    }

    // 7. Lines in front
    if (fine) {
      // propellant feeds from the plate into the pump, with flex bellows for gimbaling
      tube(ctx, L, 0.07 * k, [[pumpX, yP + 0.008], [pumpX, yPu0 - 0.04]], { bellows: [0, 0.35, 0.85] });
      const fx = pumpX - rp - 0.05 * k;
      tube(ctx, L, 0.055 * k, [[fx, yP + 0.008], [fx, outY - 0.06], [pumpX - rp * 0.7, outY - 0.06]], { bellows: [0, 0.15, 0.45] });
      // pump discharge to the injector dome, through the main oxidizer valve
      const lox = [[pumpX + rp * 0.75, yPu0 + 0.035], [-(rc + 0.05 * k), yPu0 + 0.035], [-(rc + 0.05 * k), (yDome + yCh) / 2], [-rc * 0.8, (yDome + yCh) / 2]];
      tube(ctx, L, 0.05 * k, lox);
      valve(ctx, L, (lox[0][0] + lox[1][0]) / 2, lox[0][1], 0.075 * k, !!d.look.lip);
      // main fuel valve, then down to the coolant manifold ring
      const fy = ycA + 0.045;
      tube(ctx, L, 0.045 * k, [[valveX, valveY + 0.03], [valveX, fy], [ringR(ycA + 0.045) * 0.98, fy]], { clamps: [[0, 0.55]] });
      // chamber pressure and turbine temperature sensors
      lead(ctx, L, [[rc * 0.55, yP + VIEW_TILT * W * 0.8], [rc * 0.55, yCh + 0.03], [rc * 0.7, yCh + 0.09]]);
      lead(ctx, L, [[pumpX - rp * 0.4, yP + 0.03], [pumpX - rT - 0.02, yPu1 - 0.02], [pumpX - rT * 0.85, yPu1 + 0.03]]);
      valve(ctx, L, valveX, valveY, 0.085 * k, !!d.look.lip);
      if (gg) {
        // gas generator propellant taps and valves
        for (const [dx, yy] of [[-0.028, 0.6], [0.03, 0.35]]) {
          const x = ggX + dx * k;
          tube(ctx, L, 0.024 * k, [[x, yP + 0.006], [x, ggY0 + 0.005]], { flanges: [0] });
          valve(ctx, L, x, yP + (ggY0 - yP) * yy, 0.04 * k);
        }
      } else {
        // turbine exhaust into the injector
        tube(ctx, L, 0.04 * k, [[W * 0.78, yCh + 0.02], [W * 0.78, (yDome + yCh) / 2], [rc * 0.8, (yDome + yCh) / 2]], { flanges: [2] });
        valve(ctx, L, W * 0.78, yCh + 0.045, 0.06 * k, !!d.look.lip);
      }
    }

    // 8. Thrust plate on top, bolt tabs at the ends
    const plate = revolve(ctx, L, () => W, y0, yP, 'gunmetal', { top: 'back' });
    plate();
    outline(ctx, L);
    const pS = surface(() => W);
    if (d.look.lip) {
      revolve(ctx, L, () => W, yP - 0.036, yP - 0.008, 'accent', { metal: false, top: 'front' });
    }
    for (const sx of [-1, 1]) {
      ctx.fillStyle = shade(ctx, 0.09, 'steel', L, true, sx * (W + 0.005) - 0.045);
      roundRect(ctx, sx * (W + 0.005) - 0.045, y0 + 0.018, 0.09, plateH - 0.03, 0.02);
      ctx.fill();
      outline(ctx, L);
    }
    if (L.ppm > 10) pS.rivetRing(ctx, L, y0 + plateH * 0.38, 0.22);
  },

  /** Standalone docking port: the standard port on a slightly wider mounting flange. */
  dock(ctx, d, y0, y1, L) {
    const g = dockGeometry(d.dock);
    const fh = y1 - y0 - g.h; // flange height
    const rf = d.width / 2;
    const fS = surface(() => rf);
    ctx.beginPath();
    ctx.moveTo(-rf, y1 - fh);
    ctx.lineTo(-rf, y1);
    fS.arc(ctx, y1, -Math.PI / 2, Math.PI / 2, false);
    ctx.lineTo(rf, y1 - fh);
    fS.arc(ctx, y1 - fh, Math.PI / 2, (Math.PI * 3) / 2, false);
    ctx.closePath();
    ctx.fillStyle = shade(ctx, rf * 2, 'dark', L, true);
    ctx.fill();
    outline(ctx, L);
    if (g.R * L.ppm > 30) fS.rivetRing(ctx, L, y1 - fh * 0.45, 0.42);
    drawDockingPort(ctx, L, d.dock, y0, y1 - fh + 0.004);
  },

  decoupler(ctx, d, y0, y1, L) {
    const w = d.width + 0.05;
    const hh = y1 - y0;
    const body = () => {
      ctx.beginPath();
      ctx.rect(-w / 2, y0, w, hh);
    };
    body();
    ctx.fillStyle = shade(ctx, w, 'dark', L, true);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.rect(-w / 2, y0 + 0.07, w, hh - 0.14);
    ctx.clip();
    ctx.fillStyle = shade(ctx, w, 'accent', L);
    for (let x = -w; x < w; x += 0.24) {
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.lineTo(x + 0.12, y1);
      ctx.lineTo(x + 0.24, y0);
      ctx.lineTo(x + 0.12, y0);
      ctx.fill();
    }
    ctx.restore();
    seamLine(ctx, L, -w / 2, y0 + 0.07, w / 2, y0 + 0.07, 0.9);
    seamLine(ctx, L, -w / 2, y1 - 0.07, w / 2, y1 - 0.07, 0.9);
    if (L.ppm > 9) {
      for (let x = -w / 2 + 0.08; x < w / 2 - 0.04; x += 0.2) {
        rivet(ctx, L, x, y0 + 0.035);
        rivet(ctx, L, x, y1 - 0.035);
      }
    }
    body();
    outline(ctx, L);
  },
};

/** Radial parts drawn on both sides of their host, behind it. */
const RADIAL = {
  fins(ctx, d, host, y0, y1, L) {
    const hw = host.width / 2;
    const span = d.span;
    const root = d.height;
    const rail = 0.1;
    const yTop = y1 - root;
    const yBot = y1 + d.overhang;
    const tipTop = yBot - root * 0.3; // short tip chord: a swept, clipped delta
    const tipBot = yBot - 0.06;
    const panel = () => {
      ctx.beginPath();
      ctx.moveTo(hw + rail, yTop + 0.05);
      ctx.lineTo(hw + span, tipTop);
      ctx.lineTo(hw + span, tipBot);
      ctx.quadraticCurveTo(hw + span, yBot, hw + span - 0.06, yBot);
      ctx.lineTo(hw + rail, yBot);
      ctx.closePath();
    };
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      // Flat panel: lit evenly, brighter on the sun side
      const k = 0.5 + 0.48 * L.k * (0.55 + 0.45 * Math.max(0, L.lx * side));
      const g = ctx.createLinearGradient(hw, yTop, hw + span, yBot);
      g.addColorStop(0, rgbStr(rgb('hull'), k * 1.03));
      g.addColorStop(1, rgbStr(rgb('hull'), k * 0.86));
      panel();
      ctx.fillStyle = g;
      ctx.fill();
      ctx.save();
      panel();
      ctx.clip();
      // Orange band across the fin, dark trailing edge
      ctx.fillStyle = rgbStr(rgb('accent'), k);
      const by = yBot - root * 0.55;
      ctx.fillRect(hw, by, span + 0.1, 0.24);
      ctx.fillStyle = rgbStr(rgb('dark'), 0.9 + 0.2 * k);
      ctx.fillRect(hw, yBot - 0.13, span + 0.1, 0.2);
      if (L.ppm > 5) {
        ctx.lineWidth = Math.max(px(L, 0.9), 0.012);
        ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.moveTo(hw + rail + (span - rail) * 0.5, by + 0.24);
        ctx.lineTo(hw + rail + (span - rail) * 0.5, yBot - 0.16);
        ctx.stroke();
        rivetCol(ctx, L, hw + rail + 0.05, yTop + 0.2, yBot - 0.2, 0.18);
      }
      ctx.restore();
      panel();
      weather(ctx, { ...L, lx: L.lx * side }, [hw, yTop, span, yBot - yTop], 0.1);
      panel();
      outline(ctx, L);
      // Root rail where the fin bolts to the hull
      ctx.fillStyle = rgbStr(rgb('dark'), 0.8 + 0.3 * L.k);
      roundRect(ctx, hw - 0.01, yTop, rail + 0.01, yBot - yTop, 0.02);
      ctx.fill();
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
  // Bottom-up so each part's top cap overlaps the part below's join
  for (let i = v.parts.length - 1; i >= 0; i--) {
    const p = v.parts[i];
    const d = p.def;
    const y0 = p.s - v.com;
    const y1 = y0 + d.height;
    if (d.kind === 'engine') {
      drawCached(ctx, d, y0, y1, light);
      // only the engines that have been firing (the bottom section) glow
      if (heat > 0.01 && v.bottomSection.includes(p)) engineGlow(ctx, d, y0, y1, heat);
      continue;
    }
    const fn = DRAW[d.kind];
    if (fn) fn(ctx, d, y0, y1, light);
  }
}

// Engines are the most detailed parts, so they are drawn once into an offscreen
// sprite per (part, resolution step, lighting step) and reused until the zoom or
// the light changes enough to need a new one.
const spriteCache = new Map();
const SPRITE_STEP = 1.12; // resolution steps: at most ~6% scaling between them
function drawCached(ctx, d, y0, y1, L) {
  const m = ctx.getTransform();
  const s = Math.hypot(m.a, m.b); // device pixels per meter
  const h = y1 - y0;
  const halfW = Math.max(d.width, d.bellWidth ?? d.width) / 2 + 0.1;
  const top = -VIEW_TILT * (d.width / 2) - 0.08;
  const bottom = h + VIEW_TILT * ((d.bellWidth ?? d.width) / 2) + 0.08;
  const sb = Math.pow(SPRITE_STEP, Math.round(Math.log(Math.max(1, s)) / Math.log(SPRITE_STEP)));
  const cw = Math.ceil(halfW * 2 * sb);
  const chh = Math.ceil((bottom - top) * sb);
  if (cw > 3000 || chh > 3000 || cw < 2 || chh < 2) {
    DRAW[d.kind](ctx, d, y0, y1, L);
    return;
  }
  const lx = Math.round(L.lx * 20) / 20;
  const k = Math.round(L.k * 20) / 20;
  const key = `${d.id}|${sb.toFixed(3)}|${lx}|${k}`;
  let c = spriteCache.get(key);
  if (c) {
    spriteCache.delete(key);
  } else {
    c = makeCanvas(cw, chh);
    const g = c.getContext('2d');
    g.setTransform(sb, 0, 0, sb, halfW * sb, -top * sb);
    DRAW[d.kind](g, d, 0, h, { k, lx, ppm: (L.ppm * sb) / s });
    if (spriteCache.size >= 24) spriteCache.delete(spriteCache.keys().next().value);
  }
  spriteCache.set(key, c);
  ctx.drawImage(c, -halfW, y0 + top, halfW * 2, bottom - top);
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

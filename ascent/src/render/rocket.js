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
  bell: '#33363b',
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
    const shoulder = 0.16; // the last stretch below the port rounds in to meet it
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

  engine(ctx, d, y0, y1, L, heat) {
    const h = y1 - y0;
    const w = d.width;
    const bw = d.bellWidth;
    const vac = d.look.vacuum;
    const plate = 0.13;
    const throatY = y0 + h * (vac ? 0.34 : 0.42);
    const collarH = 0.08;
    const bellTop = throatY + collarH;
    const tw = bw * (vac ? 0.3 : 0.36);
    const cw = tw * 1.3;

    // Combustion chamber + injector dome
    ctx.fillStyle = shade(ctx, cw, 'metal', L, true);
    roundRect(ctx, -cw / 2, y0 + plate - 0.02, cw, throatY - y0 - plate + 0.03, 0.05);
    ctx.fill();
    outline(ctx, L);
    const domeW = cw * 1.18;
    ctx.fillStyle = shade(ctx, domeW, 'steel', L, true);
    roundRect(ctx, -domeW / 2, y0 + plate - 0.01, domeW, 0.1, 0.03);
    ctx.fill();
    outline(ctx, L);
    if (L.ppm > 8) seamLine(ctx, L, -cw / 2, (y0 + plate + throatY) / 2 + 0.03, cw / 2, (y0 + plate + throatY) / 2 + 0.03, 0.8);

    // Turbopumps on both sides (one on the vacuum engine)
    const pumps = vac ? [1] : [-1, 1];
    const pumpX = w * 0.32;
    const pumpH = (throatY - y0 - plate) * 0.62;
    for (const s of pumps) {
      ctx.fillStyle = shade(ctx, 0.16, 'steel', L, true, s * pumpX - 0.08);
      roundRect(ctx, s * pumpX - 0.08, y0 + plate + 0.03, 0.16, pumpH, 0.05);
      ctx.fill();
      outline(ctx, L);
      if (L.ppm > 8) seamLine(ctx, L, s * pumpX - 0.08, y0 + plate + 0.03 + pumpH * 0.4, s * pumpX + 0.08, y0 + plate + 0.03 + pumpH * 0.4, 0.8);
    }
    // Plumbing: loops from the mount plate down to the chamber
    const pd = vac ? 0.05 : 0.065;
    for (const s of [-1, 1]) {
      pipe(ctx, L, pd, () => {
        ctx.beginPath();
        ctx.moveTo(s * w * 0.44, y0 + plate);
        ctx.bezierCurveTo(s * w * 0.56, y0 + plate + 0.18, s * w * 0.5, throatY - 0.04, s * cw * 0.5, throatY - 0.1);
      });
      if (!vac || s === 1) {
        pipe(ctx, L, pd * 0.8, () => {
          ctx.beginPath();
          ctx.moveTo(s * pumpX, y0 + plate + 0.03 + pumpH);
          ctx.quadraticCurveTo(s * pumpX * 1.02, throatY + 0.02, s * tw * 0.62, throatY + 0.03);
        });
      }
    }
    // Valve blocks on the main lines
    if (L.ppm > 6) {
      for (const s of [-1, 1]) {
        const vx = s * w * 0.5;
        const vy = y0 + plate + 0.16;
        ctx.fillStyle = shade(ctx, 0.1, 'gunmetal', L, true, vx - 0.05);
        roundRect(ctx, vx - 0.05, vy, 0.1, 0.08, 0.015);
        ctx.fill();
        outline(ctx, L);
        if (d.look.lip) {
          ctx.fillStyle = shade(ctx, 0.1, 'accent', L, false, vx - 0.05);
          ctx.fillRect(vx - 0.05, vy, 0.1, 0.025);
        }
      }
    }

    // Mount plate with bolt bumps at the ends
    ctx.fillStyle = shade(ctx, w, 'gunmetal', L, true);
    roundRect(ctx, -w / 2, y0, w, plate, 0.025);
    ctx.fill();
    outline(ctx, L);
    if (d.look.lip) {
      ctx.fillStyle = shade(ctx, w, 'accent', L);
      ctx.fillRect(-w / 2 + 0.01, y0 + plate - 0.035, w - 0.02, 0.03);
    }
    for (const s of [-1, 1]) {
      ctx.fillStyle = shade(ctx, 0.09, 'steel', L, true, s * (w / 2 + 0.01) - 0.045);
      roundRect(ctx, s * (w / 2 + 0.005) - 0.045, y0 + 0.02, 0.09, plate - 0.04, 0.02);
      ctx.fill();
      outline(ctx, L);
    }
    if (L.ppm > 10) rivetRow(ctx, L, -w / 2 + 0.08, w / 2 - 0.08, y0 + plate * 0.42, 0.13);

    // Throat collar (light metal ring)
    ctx.fillStyle = shade(ctx, tw * 1.25, 'metal', L, true);
    roundRect(ctx, -tw * 0.62, throatY, tw * 1.24, collarH, 0.02);
    ctx.fill();
    outline(ctx, L);

    // Bell
    const bell = () => {
      ctx.beginPath();
      ctx.moveTo(-tw / 2, bellTop);
      ctx.bezierCurveTo(-tw / 2, bellTop + (y1 - bellTop) * 0.4, -bw / 2, y1 - (y1 - bellTop) * 0.36, -bw / 2, y1);
      ctx.lineTo(bw / 2, y1);
      ctx.bezierCurveTo(bw / 2, y1 - (y1 - bellTop) * 0.36, tw / 2, bellTop + (y1 - bellTop) * 0.4, tw / 2, bellTop);
      ctx.closePath();
    };
    const bellWidthAt = (y) => {
      const t = (y - bellTop) / (y1 - bellTop);
      // matches the bezier closely enough for rib placement
      const e = t * t * (3 - 2 * t);
      return tw + (bw - tw) * (0.15 * t + 0.85 * e);
    };
    bell();
    ctx.fillStyle = shade(ctx, bw, 'bell', L, true);
    ctx.fill();
    if (L.ppm > 4) {
      ctx.save();
      bell();
      ctx.clip();
      const n = vac ? 11 : 8;
      for (let i = 1; i < n; i++) {
        const y = bellTop + ((y1 - bellTop) * i) / n;
        const bwy = bellWidthAt(y);
        const sag = 0.025 + 0.02 * (i / n);
        ctx.lineWidth = Math.max(px(L, 1), 0.014);
        ctx.strokeStyle = 'rgba(0,0,0,0.5)';
        ctx.beginPath();
        ctx.moveTo(-bwy / 2 - 0.05, y);
        ctx.quadraticCurveTo(0, y + sag, bwy / 2 + 0.05, y);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,255,${0.08 + 0.16 * L.k})`;
        ctx.beginPath();
        ctx.moveTo(-bwy / 2 - 0.05, y + ctx.lineWidth * 1.3);
        ctx.quadraticCurveTo(0, y + sag + ctx.lineWidth * 1.3, bwy / 2 + 0.05, y + ctx.lineWidth * 1.3);
        ctx.stroke();
      }
      ctx.restore();
    }
    bell();
    weather(ctx, L, [-bw / 2, bellTop, bw, y1 - bellTop], 0);
    if (d.look.lip) {
      ctx.fillStyle = shade(ctx, bw, d.look.lip, L);
      ctx.beginPath();
      ctx.rect(-bw / 2, y1 - 0.08, bw, 0.08);
      ctx.fill();
      outline(ctx, L);
    }
    // Heat glow after firing
    if (heat > 0.01) {
      const g = ctx.createLinearGradient(0, bellTop, 0, y1);
      g.addColorStop(0, `rgba(255,130,50,${0.8 * heat})`);
      g.addColorStop(0.5, `rgba(255,70,20,${0.5 * heat})`);
      g.addColorStop(1, `rgba(200,40,10,${0.15 * heat})`);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = g;
      bell();
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    bell();
    outline(ctx, L);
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

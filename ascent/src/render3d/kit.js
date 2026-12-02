// Shared kit for 3D parts: the light rig, the paint and metal materials, surface
// detail maps (panel seams, rivets, ribs) and helpers for building round parts.
// Every 3D part is built from these so they all share one look.
//
// Units are meters. y is up. A part's front faces the camera (+z). The camera
// looks down slightly (VIEW_TILT), matching the 2D art's ring curvature.
import * as THREE from 'three';

export const VIEW_TILT = Math.asin(0.14);

// ---------------------------------------------------------------------------
// Materials. Colors are the 2D palette; roughness and metalness set the finish.
export const FINISH = {
  hull: { color: '#e8e8e5', roughness: 0.55, metalness: 0 }, // matte white paint
  blanket: { color: '#e2e1db', roughness: 0.78, metalness: 0 }, // quilted insulation blanket
  ablator: { color: '#3a312b', roughness: 0.92, metalness: 0 }, // heat shield, dark brown
  hazard: { color: '#e3b52a', roughness: 0.5, metalness: 0 }, // hazard / handle yellow
  dark: { color: '#2c2e33', roughness: 0.48, metalness: 0.12 }, // black paint
  accent: { color: '#ef7419', roughness: 0.52, metalness: 0 }, // international orange
  steel: { color: '#a7adb4', roughness: 0.3, metalness: 0.9 }, // bare machined steel
  gunmetal: { color: '#4a4e55', roughness: 0.4, metalness: 0.75 }, // dark anodized metal
  void: { color: '#08090b', roughness: 0.9, metalness: 0 }, // openings and tunnels
};

const matCache = new Map();
export function material(name, extra = {}) {
  const key = name + JSON.stringify(Object.keys(extra).length ? extra : '');
  if (!Object.keys(extra).length && matCache.has(key)) return matCache.get(key);
  const f = FINISH[name];
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(f.color), roughness: f.roughness, metalness: f.metalness, ...extra });
  if (!Object.keys(extra).length) matCache.set(key, m);
  return m;
}

export function glassMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#13202b'),
    roughness: 0.3,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.26,
    envMapIntensity: 0.55,
  });
}

// ---------------------------------------------------------------------------
// Round parts. A profile is a list of [radius, y] from bottom to top.

/** Surface of revolution. Texture u runs round the part (u = 0.5 faces the camera), v runs bottom to top. */
export function lathe(profile, mat, segments = 128) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r), y));
  const g = new THREE.LatheGeometry(pts, segments, Math.PI, Math.PI * 2);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Sample a radius function r(y) into a profile between y0 (bottom) and y1 (top). */
export function profileOf(r, y0, y1, n = 48, bias = 1) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = Math.pow(i / n, bias);
    const y = y0 + (y1 - y0) * t;
    out.push([r(y), y]);
  }
  return out;
}

/** Point and outward normal on a surface of revolution r(y) at azimuth phi (0 = facing the camera). */
export function onSurface(r, phi, y, offset = 0) {
  const e = 0.002;
  const slope = (r(y + e) - r(y - e)) / (2 * e); // dr/dy
  const n = new THREE.Vector3(Math.sin(phi), -slope, Math.cos(phi)).normalize();
  const rr = r(y);
  const p = new THREE.Vector3(rr * Math.sin(phi), y, rr * Math.cos(phi)).addScaledVector(n, offset);
  return { p, n };
}

/**
 * Sit an object on a round part: local +y along the surface normal n, local -z
 * pointing down the surface (so boxes and handles stand upright), then spin.
 */
export function placeOnSurface(obj, p, n, spin = 0) {
  placeOnNormal(obj, p, n);
  const down = new THREE.Vector3(0, -1, 0).projectOnPlane(n).normalize();
  const zNow = new THREE.Vector3(0, 0, -1).applyQuaternion(obj.quaternion);
  obj.rotateY(Math.atan2(new THREE.Vector3().crossVectors(zNow, down).dot(n), zNow.dot(down)) + spin);
  return obj;
}

/** Orient an object so its local +y points along n, sitting at p. */
export function placeOnNormal(obj, p, n, spin = 0) {
  obj.position.copy(p);
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
  if (spin) obj.rotateY(spin);
  return obj;
}

/**
 * Rounded trapezoid outline in surface coordinates: [phi, y] points, clockwise from
 * the top left. top / bot are half-widths as angles; round is the corner fraction.
 */
export function roundedPatch(top, bot, yTop, yBot, round = 0.22, perEdge = 10) {
  const corners = [
    [-top, yTop],
    [top, yTop],
    [bot, yBot],
    [-bot, yBot],
  ];
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const out = [];
  for (let e = 0; e < 4; e++) {
    const a = corners[e];
    const b = corners[(e + 1) % 4];
    const c = corners[(e + 2) % 4];
    for (let i = 0; i < perEdge; i++) out.push(lerp(a, b, round + ((1 - 2 * round) * i) / perEdge));
    // corner: quadratic from (b - round) through b to (b + round toward c)
    const p0 = lerp(a, b, 1 - round);
    const p2 = lerp(b, c, round);
    for (let i = 0; i < 5; i++) {
      const t = i / 5;
      out.push([
        (1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * b[0] + t * t * p2[0],
        (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * b[1] + t * t * p2[1],
      ]);
    }
  }
  return out;
}

/**
 * A raised frame with a pane inside it, conforming to the surface r(y): a window or
 * hatch. outer / inner are outlines from roundedPatch with the same point count.
 */
export function framedPane(r, outer, inner, frameMat, paneMat, frameH = 0.014, paneH = 0.006) {
  const group = new THREE.Group();
  const pos = [];
  const nor = [];
  const S = (q, off) => onSurface(r, q[0], q[1], off);
  // smooth faces take the surface normal at each corner; walls get their own
  // quads are given clockwise as seen from outside; emit them counter-clockwise
  const smoothQuad = (a, b, c, d) => {
    for (const q of [a, d, c, a, c, b]) {
      pos.push(...q.p.toArray());
      nor.push(...q.n.toArray());
    }
  };
  const flatQuad = (a, b, c, d) => {
    const n = new THREE.Vector3().subVectors(d.p, a.p).cross(new THREE.Vector3().subVectors(b.p, a.p)).normalize();
    for (const q of [a, d, c, a, c, b]) {
      pos.push(...q.p.toArray());
      nor.push(...n.toArray());
    }
  };
  const n = outer.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    smoothQuad(S(outer[i], frameH), S(outer[j], frameH), S(inner[j], frameH), S(inner[i], frameH));
    flatQuad(S(outer[i], -0.002), S(outer[j], -0.002), S(outer[j], frameH), S(outer[i], frameH));
    flatQuad(S(inner[i], frameH), S(inner[j], frameH), S(inner[j], paneH), S(inner[i], paneH));
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  fg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const fm = frameMat.clone();
  fm.side = THREE.FrontSide;
  const frame = new THREE.Mesh(fg, fm);
  frame.castShadow = true;
  frame.receiveShadow = true;
  group.add(frame);
  // pane: concentric rings from the centroid out to the frame, each point placed on
  // the curved surface so the glass follows the hull (a flat fan would sag under it)
  const cx = inner.reduce((a, q) => a + q[0], 0) / n;
  const cy = inner.reduce((a, q) => a + q[1], 0) / n;
  const K = 6;
  const ring = (k) => inner.map((q) => S([cx + (q[0] - cx) * (k / K), cy + (q[1] - cy) * (k / K)], paneH));
  const pp = [];
  const pn = [];
  const push = (...qs) => {
    for (const q of qs) {
      pp.push(...q.p.toArray());
      pn.push(...q.n.toArray());
    }
  };
  let prev = ring(0);
  for (let k = 1; k <= K; k++) {
    const cur = ring(k);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (k === 1) push(prev[0], cur[j], cur[i]);
      else push(prev[i], cur[j], cur[i], prev[i], prev[j], cur[j]);
    }
    prev = cur;
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
  pg.setAttribute('normal', new THREE.Float32BufferAttribute(pn, 3));
  const pane = new THREE.Mesh(pg, paneMat);
  pane.receiveShadow = true;
  group.add(pane);
  return group;
}

// ---------------------------------------------------------------------------
// Surface detail maps. A detail map is described in physical units (meters) so
// seams and rivets keep the same size wherever they are, then baked into a
// normal map (the bumps) and a color map (darkening in seams, like soft shadow).

/**
 * spec = {
 *   r(v) radius at height fraction v (0 bottom, 1 top), len: band length (m),
 *   seamsAround: [phi...]   vertical seams at these azimuths
 *   seamsAt: [v...]         ring seams at these heights
 *   rivetsAround: [{ v, step }]   rivet rows on rings
 *   rivetsUp: [{ phi, step, v0, v1 }] rivet columns on vertical seams
 *   ribs: n                 vertical ribs round the band (corrugated skin)
 * }
 */
export function detailMaps(spec, W = 2048, H = 1024) {
  const height = new Float32Array(W * H);
  const cavity = new Float32Array(W * H);
  const seamW = 0.008; // half width of a seam groove
  const seamD = 0.003; // groove depth
  const rivR = 0.0062; // rivet radius
  const rivH = 0.0022;
  const TAU = Math.PI * 2;
  const phiOf = (u) => TAU * (u - 0.5);
  for (let j = 0; j < H; j++) {
    const v = (j + 0.5) / H;
    const r = spec.r(v);
    const circ = TAU * r;
    const yPhys = v * spec.len;
    const rings = (spec.rivetsAround ?? []).map((ra) => ({ ...ra, n: Math.max(8, Math.round((TAU * spec.r(ra.v)) / ra.step)) }));
    for (let i = 0; i < W; i++) {
      const u = (i + 0.5) / W;
      const phi = phiOf(u);
      let h = 0;
      let cav = 0;
      if (spec.quilt) {
        for (const z of spec.quilt) {
          if (v < z.v0 || v > z.v1) continue;
          // pillow cells: a fixed count round the part, rows of fixed height
          const cu = u * z.around;
          const fu = cu - Math.floor(cu);
          const rowF = (yPhys - z.v0 * spec.len) / z.tall;
          const fv = rowF - Math.floor(rowF);
          const cellW = circ / z.around;
          const sx = Math.min(fu, 1 - fu) * cellW; // distance to the stitch, meters
          const sy = Math.min(fv, 1 - fv) * z.tall;
          const ds = Math.min(sx, sy);
          // pillow: rises over the first few cm from the stitch, flat-ish crown
          const px = Math.min(1, sx / 0.045);
          const py = Math.min(1, sy / 0.045);
          const pillow = (1 - (1 - px) * (1 - px)) * (1 - (1 - py) * (1 - py));
          h += 0.009 * pillow;
          if (ds < 0.003) cav += 0.35 * (1 - ds / 0.003);
          cav += 0.22 * (1 - pillow);
          // each panel its own shade and sheen, like real blanket panels
          const id = Math.floor(cu) * 131 + Math.floor(rowF) * 71 + 7;
          const rnd = Math.abs(Math.sin(id * 12.9898) * 43758.5453) % 1;
          cav += (rnd - 0.5) * 0.16;
          // soft wrinkles running across each panel
          const wr = Math.sin(fu * 9.0 + fv * 5.0 + rnd * 6.28) * Math.sin(fv * 7.0 - fu * 3.0 + rnd * 3.0);
          h += 0.0012 * wr * pillow;
        }
      }
      if (spec.ribs) {
        const t = Math.cos(TAU * spec.ribs * u);
        h += 0.0022 * Math.pow(Math.max(0, t), 0.7);
        cav += 0.14 * Math.max(0, -t);
      }
      for (const s of spec.seamsAround ?? []) {
        let d = Math.abs(phi - s);
        d = Math.min(d, TAU - d) * r;
        if (d < seamW) {
          const k = 1 - d / seamW;
          h -= seamD * k;
          cav += 0.9 * k * k;
        }
      }
      for (const sv of spec.seamsAt ?? []) {
        const d = Math.abs(yPhys - sv * spec.len);
        if (d < seamW) {
          const k = 1 - d / seamW;
          h -= seamD * k;
          cav += 0.9 * k * k;
        }
      }
      for (const ra of rings) {
        const dy = yPhys - ra.v * spec.len;
        if (Math.abs(dy) > rivR) continue;
        const uu = u * ra.n;
        const du = (uu - Math.round(uu - 0.5) - 0.5) / ra.n; // offset to nearest rivet in u
        const dx = du * circ;
        const d2 = (dx * dx + dy * dy) / (rivR * rivR);
        if (d2 < 1) {
          h += rivH * Math.sqrt(1 - d2);
          cav -= 0.12 * (1 - d2);
        } else if (d2 < 1.8) cav += 0.25 * (1.8 - d2);
      }
      for (const rc of spec.rivetsUp ?? []) {
        if (v < rc.v0 || v > rc.v1) continue;
        let dphi = Math.abs(phi - rc.phi);
        dphi = Math.min(dphi, TAU - dphi);
        const dx = dphi * r;
        if (dx > rivR * 1.4) continue;
        const k = (yPhys - rc.v0 * spec.len) / rc.step;
        const dy = (k - Math.round(k)) * rc.step;
        const d2 = (dx * dx + dy * dy) / (rivR * rivR);
        if (d2 < 1) {
          h += rivH * Math.sqrt(1 - d2);
          cav -= 0.12 * (1 - d2);
        } else if (d2 < 1.8) cav += 0.25 * (1.8 - d2);
      }
      height[j * W + i] = h;
      cavity[j * W + i] = cav;
    }
  }
  // normals from the height field, with each texel's real size
  const nrm = new Uint8Array(W * H * 4);
  const col = new Uint8Array(W * H * 4);
  const dv = spec.len / H;
  for (let j = 0; j < H; j++) {
    const v = (j + 0.5) / H;
    const du = (TAU * spec.r(v)) / W;
    const jn = Math.min(H - 1, j + 1);
    const jp = Math.max(0, j - 1);
    for (let i = 0; i < W; i++) {
      const ip = (i + 1) % W;
      const im = (i - 1 + W) % W;
      const dhx = (height[j * W + ip] - height[j * W + im]) / (2 * du);
      const dhy = (height[jn * W + i] - height[jp * W + i]) / ((jn - jp) * dv);
      const nx = -dhx;
      const ny = -dhy;
      const l = Math.hypot(nx, ny, 1);
      const o = (j * W + i) * 4;
      nrm[o] = Math.round(((nx / l) * 0.5 + 0.5) * 255);
      nrm[o + 1] = Math.round(((ny / l) * 0.5 + 0.5) * 255);
      nrm[o + 2] = Math.round(((1 / l) * 0.5 + 0.5) * 255);
      nrm[o + 3] = 255;
      const c = Math.round(255 * Math.max(0.4, Math.min(1, 1 - cavity[j * W + i] * 0.55)));
      col[o] = col[o + 1] = col[o + 2] = c;
      col[o + 3] = 255;
    }
  }
  const normalMap = new THREE.DataTexture(nrm, W, H, THREE.RGBAFormat);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.anisotropy = 8;
  normalMap.generateMipmaps = true;
  normalMap.minFilter = THREE.LinearMipmapLinearFilter;
  normalMap.needsUpdate = true;
  const map = new THREE.DataTexture(col, W, H, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 8;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return { normalMap, map };
}

// ---------------------------------------------------------------------------
// Hardware: the functional clutter that makes a part read as real.

/** A handrail: a tube along pts (points in 3D) with stand-off posts at each end. */
export function handrail(pts, mat, r = 0.009) {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => p.clone()), false, 'centripetal', 0.2);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, r, 10, false), mat);
  tube.castShadow = true;
  g.add(tube);
  for (const end of [pts[0], pts[pts.length - 1]]) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 1.6, 12, 8), mat);
    cap.position.copy(end);
    cap.castShadow = true;
    g.add(cap);
  }
  return g;
}

/** A ring of bolt heads round a surface of revolution r(y) at height y. */
export function boltRing(r, y, count, mat, size = 0.011, offset = 0) {
  const geo = new THREE.CylinderGeometry(size, size, size * 0.7, 6);
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const m = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const phi = (i / count) * Math.PI * 2 + offset;
    const { p, n } = onSurface(r, phi, y, size * 0.25);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    m.compose(p, q, new THREE.Vector3(1, 1, 1));
    inst.setMatrixAt(i, m);
  }
  inst.castShadow = true;
  inst.receiveShadow = true;
  return inst;
}

/** A structural band: a short raised ring hugging the surface between y0 and y1. */
export function strap(r, y0, y1, mat, raise = 0.008, segments = 160) {
  const b = Math.min(raise, (y1 - y0) * 0.3);
  return lathe(
    [
      [r(y0) - 0.002, y0],
      [r(y0) + raise - b * 0.4, y0],
      [r(y0 + b) + raise, y0 + b],
      [r(y1 - b) + raise, y1 - b],
      [r(y1) + raise - b * 0.4, y1],
      [r(y1) - 0.002, y1],
    ],
    mat,
    segments,
  );
}

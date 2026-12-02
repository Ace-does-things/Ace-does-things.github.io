// Mk1 capsule in 3D, in the house style (KSP-like design language): quilted
// insulation blanket over the crew cabin, bolted metal straps between zones, a
// ribbed black service skirt, an ablative heat shield lip, and the working
// hardware a crew capsule needs: hatch with handrails, windows in metal frames,
// RCS quads, antenna, avionics box and the standard docking port.
// Same outline and dimensions as the 2D part. Base at y = 0, docking face at y = height.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { dockGeometry } from '../data/docking.js';
import { lathe, profileOf, material, glassMaterial, detailMaps, roundedPatch, framedPane, onSurface, placeOnNormal, placeOnSurface, handrail, boltRing, strap } from './kit.js';
import { buildDockingPort } from './docking.js';

/** Lathe whose v coordinate runs evenly with height (so detail maps keep their size). */
function band(r, y0, y1, mat, n = 64, bias = 1) {
  const m = lathe(profileOf(r, y0, y1, n, bias), mat, 160);
  const pos = m.geometry.attributes.position;
  const uv = m.geometry.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setY(i, (pos.getY(i) - y0) / (y1 - y0));
  uv.needsUpdate = true;
  return m;
}

/** Bolt heads round an outline of [phi, y] points on the surface. */
function framedBolts(r, outline, every, mat, size = 0.008) {
  const pts = outline.filter((_, i) => i % every === 0);
  const geo = new THREE.CylinderGeometry(size, size, size * 0.8, 6);
  const inst = new THREE.InstancedMesh(geo, mat, pts.length);
  const m = new THREE.Matrix4();
  pts.forEach(([phi, y], i) => {
    const { p, n } = onSurface(r, phi, y, 0.017);
    m.compose(p, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n), new THREE.Vector3(1, 1, 1));
    inst.setMatrixAt(i, m);
  });
  inst.castShadow = true;
  return inst;
}

export function buildCapsule(d) {
  const g = new THREE.Group();
  const h = d.height;
  const lipH = 0.09;
  const port = dockGeometry(d.dock ?? 'D0');
  const rt = d.topWidth / 2;
  const rb = d.width / 2;
  const shoulder = 0.08;
  // Outline in the 2D art's coordinates (y down from the top), then flipped
  const y2Top = port.h - 0.004;
  const y2Base = h - lipH;
  const r2 = (y) => {
    const t = Math.min(1, Math.max(0, (y - y2Top) / (y2Base - y2Top)));
    const line = rt + (rb - rt) * t * (1.12 - 0.12 * t);
    const u = (y - y2Top) / shoulder;
    if (u >= 1) return line;
    return port.R + (line - port.R) * Math.sin((Math.max(0, u) * Math.PI) / 2);
  };
  const r = (y) => r2(h - y);
  const darkH = h * 0.3;
  const yBase = lipH;
  const yDark = h - (y2Base - darkH); // top of the black skirt
  const yOrange = yDark + 0.06; // top of the orange band
  const yTop = h - y2Top;
  const yStrap = h - h * 0.28; // strap round the middle of the cabin
  const met = material('gunmetal');

  // --- Cabin: quilted insulation blanket in gores (fewer, narrower up top)
  const cabLen = yTop - yOrange;
  const vOf = (y) => (y - yOrange) / cabLen;
  const quilt = detailMaps({
    r: (v) => r(yOrange + v * cabLen),
    len: cabLen,
    quilt: [
      { v0: 0, v1: vOf(yStrap), around: 18, tall: 0.18 },
      { v0: vOf(yStrap), v1: 1, around: 10, tall: 0.14 },
    ],
  });
  g.add(band(r, yOrange, yTop, material('blanket', { map: quilt.map, normalMap: quilt.normalMap, normalScale: new THREE.Vector2(1.2, 1.2) }), 90, 0.75));

  // --- Orange band and the black ribbed skirt
  g.add(band(r, yDark, yOrange, material('accent', { roughness: 0.7 }), 6));
  const skirtLen = yDark - yBase;
  const skirt = detailMaps(
    {
      r: (v) => r(yBase + v * skirtLen),
      len: skirtLen,
      ribs: 128,
      seamsAt: [0.48],
      rivetsAround: [{ v: 0.48 + 0.032 / skirtLen, step: 0.07 }],
    },
    2048,
    512,
  );
  g.add(band(r, yBase, yDark, material('dark', { map: skirt.map, normalMap: skirt.normalMap }), 24));

  // --- Bolted metal straps between the zones
  g.add(strap(r, yOrange - 0.004, yOrange + 0.026, met, 0.009));
  g.add(boltRing(r, yOrange + 0.011, 40, material('steel'), 0.0085, 0.05));
  g.add(strap(r, yStrap - 0.013, yStrap + 0.013, met, 0.007));
  g.add(boltRing(r, yStrap, 28, material('steel'), 0.0075, 0.08));
  g.add(strap(r, yBase + 0.004, yBase + 0.032, met, 0.008));
  g.add(boltRing(r, yBase + 0.018, 48, material('steel'), 0.009));
  g.add(strap(r, yTop - 0.03, yTop, met, 0.006)); // port flange

  // --- Heat shield lip, ablative
  const rl = rb + 0.025;
  g.add(
    lathe(
      [
        [rl - 0.012, 0],
        [rl, 0.012],
        [rl, yBase - 0.01],
        [rl - 0.01, yBase],
        [rb - 0.02, yBase],
      ],
      material('ablator'),
      160,
    ),
  );

  // --- Main window: chunky metal frame with bolts, tapering like the cone
  const wyT = h - h * 0.36;
  const wyB = h - h * 0.55;
  const outerW = roundedPatch(0.24 + 0.085, 0.38 + 0.085, wyT + 0.055, wyB - 0.055, 0.24);
  const innerW = roundedPatch(0.24, 0.38, wyT, wyB, 0.24);
  g.add(framedPane(r, outerW, innerW, met, glassMaterial(), 0.02, 0.006));
  g.add(framedBolts(r, roundedPatch(0.24 + 0.045, 0.38 + 0.045, wyT + 0.029, wyB - 0.029, 0.24), 4, material('steel')));

  // --- Crew hatch on the left: painted door in a metal frame, yellow handle, rails
  const hc = -1.02; // hatch center azimuth
  const hy0 = wyB - 0.02;
  const hy1 = wyT + 0.04;
  const shift = (pts, dphi) => pts.map(([p, y]) => [p + dphi, y]);
  const hw = (y) => 0.16 / r(y); // half width as an angle, so the door is 0.32 m wide
  const hatchO = shift(roundedPatch(hw(hy1) + 0.06, hw(hy0) + 0.05, hy1 + 0.035, hy0 - 0.035, 0.28), hc);
  const hatchI = shift(roundedPatch(hw(hy1), hw(hy0), hy1, hy0, 0.28), hc);
  g.add(framedPane(r, hatchO, hatchI, met, material('hull', { roughness: 0.5 }), 0.018, 0.01));
  {
    const mid = (hy0 + hy1) / 2;
    const { p, n } = onSurface(r, hc + hw(mid) * 0.55, mid, 0.018);
    const handle = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.022, 0.12, 2, 0.008), material('hazard'));
    placeOnSurface(handle, p, n);
    handle.castShadow = true;
    g.add(handle);
    for (const yy of [hy0 + 0.07, hy1 - 0.07]) {
      const q = onSurface(r, hc - hw(yy) - 0.02, yy, 0.014);
      const hinge = new THREE.Mesh(new RoundedBoxGeometry(0.045, 0.03, 0.06, 2, 0.008), met);
      placeOnSurface(hinge, q.p, q.n);
      hinge.castShadow = true;
      g.add(hinge);
    }
  }
  for (const side of [-1, 1]) {
    const phi = hc + side * (hw((hy0 + hy1) / 2) + 0.14);
    const pts = [
      onSurface(r, phi, hy0 + 0.02, 0.004).p,
      onSurface(r, phi, hy0 + 0.05, 0.04).p,
      onSurface(r, phi, hy1 - 0.05, 0.04).p,
      onSurface(r, phi, hy1 - 0.02, 0.004).p,
    ];
    g.add(handrail(pts, material('hazard', { roughness: 0.45 })));
  }

  // --- Porthole on the right
  {
    const pc = 1.08;
    const py = (wyT + wyB) / 2 + 0.03;
    const ar = (rad) => rad / r(py);
    g.add(framedPane(r, shift(roundedPatch(ar(0.095), ar(0.095), py + 0.095, py - 0.095, 0.5), pc), shift(roundedPatch(ar(0.06), ar(0.06), py + 0.06, py - 0.06, 0.5), pc), met, glassMaterial(), 0.018, 0.006));
  }

  // --- Antenna and avionics box, upper right
  {
    const { p, n } = onSurface(r, 0.78, yStrap + 0.17, 0);
    const ant = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.02, 16), met);
    base.position.y = 0.01;
    const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0055, 0.26, 8), material('steel'));
    whip.position.y = 0.15;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), material('dark'));
    tip.position.y = 0.28;
    for (const m of [base, whip, tip]) {
      m.castShadow = true;
      ant.add(m);
    }
    // lean the whip up and out
    const up = new THREE.Vector3(0, 1, 0).add(n.clone().multiplyScalar(0.7)).normalize();
    placeOnNormal(ant, p, up);
    g.add(ant);
    const q = onSurface(r, 0.4, yStrap + 0.11, 0.022);
    const box = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.045, 0.075, 2, 0.01), met);
    placeOnSurface(box, q.p, q.n, Math.PI / 2);
    box.castShadow = true;
    g.add(box);
  }

  // --- Round port in the skirt
  {
    const y = h - (y2Base - darkH + darkH * 0.42);
    const { p, n } = onSurface(r, 0, y, 0);
    const holder = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.024, 48), met);
    rim.castShadow = true;
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.009, 12, 48), material('steel'));
    bezel.rotation.x = Math.PI / 2;
    bezel.position.y = 0.013;
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 40), glassMaterial());
    holder.add(rim, bezel, glass);
    placeOnNormal(holder, p.clone().addScaledVector(n, 0.008), n);
    g.add(holder);
  }

  // --- RCS quads round the top of the skirt
  for (const phi of [-Math.PI / 4, Math.PI / 4, (-3 * Math.PI) / 4, (3 * Math.PI) / 4]) {
    const y = yDark - 0.08;
    const { p, n } = onSurface(r, phi, y, 0);
    const blk = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.05, 0.12, 3, 0.012), met);
    body.position.y = 0.022;
    body.castShadow = true;
    blk.add(body);
    for (const [ax, az] of [
      [1, 0],
      [-1, 0],
      [0, -1],
    ]) {
      const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.028, 20, 1, true), material('steel', { side: THREE.DoubleSide }));
      noz.castShadow = true;
      noz.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(ax, 0, az));
      noz.position.set(ax * 0.058, 0.022, az * 0.068);
      blk.add(noz);
    }
    placeOnSurface(blk, p, n);
    g.add(blk);
  }

  // --- Standard docking port on top
  const dp = buildDockingPort(d.dock ?? 'D0');
  dp.position.y = h;
  g.add(dp);
  return g;
}

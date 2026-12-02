// Mk1 capsule in 3D, built to the same dimensions and layout as the 2D art.
// The part sits with its base at y = 0 and its docking face at y = height.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { dockGeometry } from '../data/docking.js';
import { lathe, profileOf, material, glassMaterial, detailMaps, roundedPatch, framedPane, onSurface, placeOnNormal, FINISH } from './kit.js';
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

export function buildCapsule(d) {
  const g = new THREE.Group();
  const h = d.height;
  const lipH = 0.09;
  const port = dockGeometry(d.dock ?? 'D0');
  const rt = d.topWidth / 2;
  const rb = d.width / 2;
  const shoulder = 0.08;
  // Profile in the 2D art's coordinates (y down from the top), then flipped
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
  const yDark = h - (y2Base - darkH); // top of the black band
  const yOrange = yDark + 0.06; // top of the orange stripe
  const yTop = h - y2Top;

  // Upper hull: white panels with seams and rivets
  const upperLen = yTop - yOrange;
  const vOf = (y) => (y - yOrange) / upperLen;
  const ySeam = h - h * 0.28;
  const upper = detailMaps({
    r: (v) => r(yOrange + v * upperLen),
    len: upperLen,
    seamsAround: [-0.75, 0.75, -2.15, 2.15, Math.PI],
    seamsAt: [vOf(ySeam)],
    rivetsAround: [
      { v: vOf(ySeam) - 0.036 / upperLen, step: 0.056 },
      { v: 0.035 / upperLen, step: 0.06 },
    ],
    rivetsUp: [-0.75, 0.75, -2.15, 2.15].map((phi) => ({ phi: phi + 0.045, step: 0.075, v0: 0.09, v1: 0.93 })),
  });
  g.add(band(r, yOrange, yTop, material('hull', { map: upper.map, normalMap: upper.normalMap, normalScale: new THREE.Vector2(1, 1) }), 90, 0.75));

  // Orange stripe
  g.add(band(r, yDark, yOrange, material('accent'), 6));

  // Black band: ribbed skin, a mid seam with rivets, rivets along the top edge
  const darkLen = yDark - yBase;
  const lower = detailMaps(
    {
      r: (v) => r(yBase + v * darkLen),
      len: darkLen,
      ribs: 128,
      seamsAt: [0.48],
      rivetsAround: [
        { v: 0.48 + 0.032 / darkLen, step: 0.07 },
        { v: 1 - 0.03 / darkLen, step: 0.065 },
      ],
    },
    2048,
    512,
  );
  g.add(band(r, yBase, yDark, material('dark', { map: lower.map, normalMap: lower.normalMap }), 24));

  // Base lip with softened edges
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
      material('dark'),
      160,
    ),
  );

  // Main window: orange frame, tapering upward like the cone
  const wyT = h - h * 0.36;
  const wyB = h - h * 0.55;
  const phiT = 0.24;
  const phiB = 0.38;
  const outer = roundedPatch(phiT + 0.075, phiB + 0.075, wyT + 0.05, wyB - 0.05, 0.22);
  const inner = roundedPatch(phiT, phiB, wyT, wyB, 0.22);
  g.add(framedPane(r, outer, inner, material('accent', {}), glassMaterial(), 0.016, 0.006));

  // Side windows, round the cone
  for (const sgn of [-1, 1]) {
    const pc = sgn * 1.125;
    const shift = (pts) => pts.map(([p, y]) => [p + pc, y]);
    const o = shift(roundedPatch(0.12, 0.12, wyT - 0.03 + 0.035, wyB + 0.02 - 0.035, 0.4));
    const i = shift(roundedPatch(0.075, 0.075, wyT - 0.03, wyB + 0.02, 0.4));
    g.add(framedPane(r, o, i, material('gunmetal', {}), glassMaterial(), 0.012, 0.005));
  }

  // Round port in the black band
  {
    const y = h - (y2Base - darkH + darkH * 0.42);
    const { p, n } = onSurface(r, 0, y, 0);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.024, 48), material('gunmetal'));
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.009, 12, 48), material('steel'));
    bezel.rotation.x = Math.PI / 2;
    bezel.position.y = 0.013;
    bezel.castShadow = true;
    rim.castShadow = true;
    rim.receiveShadow = true;
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 40), glassMaterial());
    const holder = new THREE.Group();
    holder.add(rim, bezel, glass);
    placeOnNormal(holder, p.clone().addScaledVector(n, 0.008), n);
    g.add(holder);
  }

  // RCS thruster blocks, four round the top of the black band
  for (const phi of [-Math.PI / 4, Math.PI / 4, (-3 * Math.PI) / 4, (3 * Math.PI) / 4]) {
    const y = yDark - 0.07;
    const { p, n } = onSurface(r, phi, y, 0);
    const blk = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.05, 0.12, 3, 0.012), material('gunmetal'));
    body.position.y = 0.022;
    body.castShadow = true;
    body.receiveShadow = true;
    blk.add(body);
    for (const [ax, ay, az] of [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, -1],
    ]) {
      const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.028, 20, 1, true), material('steel', { side: THREE.DoubleSide }));
      noz.castShadow = true;
      const dir = new THREE.Vector3(ax, ay, az);
      noz.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
      noz.position.set(ax * 0.058, 0.022, az * 0.068);
      blk.add(noz);
    }
    // local +y is the surface normal; local -z points down the cone
    placeOnNormal(blk, p, n);
    const down = new THREE.Vector3(0, -1, 0).projectOnPlane(n).normalize();
    const zNow = new THREE.Vector3(0, 0, -1).applyQuaternion(blk.quaternion);
    const ang = Math.atan2(new THREE.Vector3().crossVectors(zNow, down).dot(n), zNow.dot(down));
    blk.rotateY(ang);
    g.add(blk);
  }

  // Standard docking port on top
  const dp = buildDockingPort(d.dock ?? 'D0');
  dp.position.y = h;
  g.add(dp);
  return g;
}

export { FINISH };

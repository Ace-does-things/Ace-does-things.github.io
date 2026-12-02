// The standard docking port in 3D (sizes and proportions from data/docking.js).
// Origin is the mating face; the ring hangs below it.
import * as THREE from 'three';
import { dockGeometry } from '../data/docking.js';
import { lathe, material } from './kit.js';

export function buildDockingPort(size) {
  const g = new THREE.Group();
  const p = dockGeometry(size);
  const R = p.R;
  const b = Math.min(0.006, R * 0.04); // edge softening
  // ring body
  g.add(
    lathe(
      [
        [R - b, -p.h],
        [R, -p.h + b],
        [R, -p.collar],
      ],
      material('gunmetal'),
      96,
    ),
  );
  // bare steel mating collar, rolling over onto the face
  g.add(
    lathe(
      [
        [R, -p.collar],
        [R, -b],
        [R - b, 0],
        [p.hole + b, 0],
        [p.hole, -b],
      ],
      material('steel'),
      96,
    ),
  );
  // tunnel wall and floor
  g.add(
    lathe(
      [
        [p.hole, -b],
        [p.hole, -p.h * 0.9],
        [0.0001, -p.h * 0.9],
      ].reverse(),
      material('void', { side: THREE.DoubleSide }),
      64,
    ),
  );
  return g;
}

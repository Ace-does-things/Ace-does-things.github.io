import { test } from 'node:test';
import assert from 'node:assert/strict';
import { elementsFromState, stateAt, timeToTrue } from '../src/core/orbit.js';

const MU = 3.5316e12;
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

for (const dir of [1, -1]) {
  test(`elliptic round trip and full period (dir ${dir})`, () => {
    const s0 = { x: 680_000, y: 0, vx: 0, vy: 2400 * dir };
    const el = elementsFromState(MU, s0.x, s0.y, s0.vx, s0.vy, 0);
    assert.ok(el.e < 1 && el.e > 0);
    const s = stateAt(el, 0);
    close(s.x, s0.x, 1e-3, 'x');
    close(s.vy, s0.vy, 1e-6, 'vy');
    const s1 = stateAt(el, el.period);
    close(s1.x, s0.x, 1e-2, 'x after period');
    close(s1.y, s0.y, 1e-2, 'y after period');
    // Energy conserved halfway around
    const h = stateAt(el, el.period / 2);
    const e0 = (s0.vx ** 2 + s0.vy ** 2) / 2 - MU / 680_000;
    const e1 = (h.vx ** 2 + h.vy ** 2) / 2 - MU / Math.hypot(h.x, h.y);
    close(e1, e0, 1e-6, 'energy');
    // Apoapsis is reached after half a period from periapsis
    close(timeToTrue(el, 0, Math.PI), el.period / 2, 1e-6, 'time to apoapsis');
    // Direction of travel matches dir
    const s2 = stateAt(el, 10);
    assert.equal(Math.sign(s2.y), dir);
  });
}

test('hyperbolic round trip', () => {
  const s0 = { x: 700_000, y: 100_000, vx: 400, vy: -4200 };
  const el = elementsFromState(MU, s0.x, s0.y, s0.vx, s0.vy, 50);
  assert.ok(el.e > 1);
  const s = stateAt(el, 50);
  close(s.x, s0.x, 1e-3, 'x');
  close(s.y, s0.y, 1e-3, 'y');
  close(s.vx, s0.vx, 1e-6, 'vx');
  const later = stateAt(el, 50 + 20_000);
  const e0 = (s0.vx ** 2 + s0.vy ** 2) / 2 - MU / Math.hypot(s0.x, s0.y);
  const e1 = (later.vx ** 2 + later.vy ** 2) / 2 - MU / Math.hypot(later.x, later.y);
  close(e1, e0, 1e-4, 'energy');
});

test('near-circular orbit stays circular', () => {
  const r = 700_000;
  const v = Math.sqrt(MU / r);
  const el = elementsFromState(MU, 0, r, -v, 0, 0);
  const s = stateAt(el, 1234.5);
  close(Math.hypot(s.x, s.y), r, 1e-3, 'radius');
});

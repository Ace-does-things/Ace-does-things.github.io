// End-to-end physics check: a simple autopilot flies the default rocket from the
// pad to a stable orbit. If a balance change makes orbit impossible, this fails.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js';
import { SYSTEM } from '../src/data/system.js';
import { DEFAULT_ROCKET } from '../src/data/rockets.js';
import { wrapAngle, clamp } from '../src/core/math.js';

export function flyToOrbit({ targetAp = 80_000, log = false } = {}) {
  const w = new World(SYSTEM);
  const v = w.spawnOnPad(DEFAULT_ROCKET, 'verda', 'lc1');
  const atmo = v.frame.atmosphereHeight;
  w.stage(); // ignite
  let phase = 'ascent';
  let steps = 0;
  const dt = 1 / 60;
  const notes = [];
  while (steps++ < 60 * 60 * 30) {
    const tel = w.telemetry(v);
    if (v.state === 'destroyed') return { w, v, ok: false, why: 'destroyed', notes };
    const up = Math.atan2(v.y, v.x);
    let target;
    if (phase === 'ascent') {
      // Gravity turn toward the east (clockwise from up on this planet).
      const tilt = clamp((tel.alt - 800) / 42_000, 0, 1) ** 0.55 * (Math.PI * 0.47);
      target = up - tilt;
      v.throttle = 1;
      if (v.state === 'flying' && tel.apAlt > targetAp) {
        v.throttle = 0;
        phase = 'coast';
        notes.push(`MECO t=${w.t.toFixed(0)} alt=${tel.alt.toFixed(0)}`);
      }
    } else if (phase === 'coast') {
      target = Math.atan2(v.vy, v.vx); // prograde
      v.throttle = 0;
      // keep apoapsis above target if drag eats it
      if (tel.alt < atmo && tel.apAlt < targetAp - 1000) v.throttle = 0.3;
      const ttAp = tel.el ? (() => {
        const el = tel.el;
        const M = ((el.M0 + el.n * (w.t - el.t0)) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
        return (Math.PI - M + (M > Math.PI ? 2 * Math.PI : 0)) / el.n;
      })() : 999;
      if (tel.alt > atmo && ttAp < 25) phase = 'circularize';
    } else {
      target = Math.atan2(v.vy, v.vx) + 0.0;
      v.throttle = 1;
      if (tel.peAlt > atmo + 5_000) {
        v.throttle = 0;
        notes.push(`Orbit t=${w.t.toFixed(0)} ap=${tel.apAlt.toFixed(0)} pe=${tel.peAlt.toFixed(0)} dv left=${v.totalDeltaV.toFixed(0)}`);
        // Let it coast a full orbit on rails to make sure it stays up.
        for (let i = 0; i < 600; i++) w.update(1 / 60);
        w.setWarp(6);
        for (let i = 0; i < 600; i++) w.update(1 / 60);
        const t2 = w.telemetry(v);
        return { w, v, ok: v.state === 'flying' && t2.peAlt > atmo, tel: t2, notes };
      }
    }
    // Simple proportional attitude control
    const err = wrapAngle(target - v.angle);
    w.controls.rotate = clamp(-err * 3, -1, 1);
    // Stage when the bottom section is dry
    if (v.ignited && v.stageFuel.fuel <= 0 && v.sections.length > 1) {
      notes.push(`Stage t=${w.t.toFixed(0)} alt=${tel.alt.toFixed(0)} v=${tel.orbSpeed.toFixed(0)}`);
      w.stage();
    }
    if (v.ignited && v.stageFuel.fuel <= 0 && v.sections.length === 1 && phase !== 'coast') {
      return { w, v, ok: false, why: `out of fuel in ${phase}`, tel, notes };
    }
    w.update(dt);
  }
  return { w, v, ok: false, why: 'timeout', notes };
}

test('default rocket reaches a stable orbit', () => {
  const r = flyToOrbit();
  console.log(r.notes.join('\n'));
  if (!r.ok) console.log('fail:', r.why, r.tel && { ap: r.tel.apAlt, pe: r.tel.peAlt });
  assert.ok(r.ok, `did not reach orbit: ${r.why}`);
  assert.ok(r.v.totalDeltaV > 300, 'should have some delta-v left after orbit');
});

test('launch from pad: rocket sits still until ignition', () => {
  const w = new World(SYSTEM);
  const v = w.spawnOnPad(DEFAULT_ROCKET, 'verda', 'lc1');
  const r0 = Math.hypot(v.x, v.y);
  for (let i = 0; i < 600; i++) w.update(1 / 60);
  assert.equal(v.state, 'landed');
  assert.ok(Math.abs(Math.hypot(v.x, v.y) - r0) < 1e-6);
  w.stage();
  for (let i = 0; i < 300; i++) w.update(1 / 60);
  assert.equal(v.state, 'flying');
  assert.ok(w.telemetry(v).alt > 50);
});

test('crash when hitting the ground fast', () => {
  const w = new World(SYSTEM);
  const v = w.spawnOnPad(DEFAULT_ROCKET, 'verda', 'lc1');
  w.stage();
  for (let i = 0; i < 60 * 12; i++) w.update(1 / 60);
  v.throttle = 0;
  let events = [];
  for (let i = 0; i < 60 * 200 && v.state === 'flying'; i++) {
    w.update(1 / 60);
    events.push(...w.events.splice(0));
  }
  assert.equal(v.state, 'destroyed');
  assert.ok(events.some((e) => e.type === 'crash'));
});

test('save round trip', () => {
  const w = new World(SYSTEM);
  const v = w.spawnOnPad(DEFAULT_ROCKET, 'verda', 'lc1');
  w.stage();
  for (let i = 0; i < 600; i++) w.update(1 / 60);
  const d = JSON.parse(JSON.stringify(w.serialize()));
  const w2 = World.deserialize(SYSTEM, d);
  assert.equal(w2.active.state, 'flying');
  assert.ok(Math.abs(w2.active.x - v.x) < 1e-6);
  assert.ok(Math.abs(w2.active.mass - v.mass) < 1e-6);
});

test('takes off again after landing, even with a slow throttle-up', () => {
  // Regression: thrust barely above weight used to re-trigger a landing on the
  // next step and zero the throttle, so the rocket could never leave the ground.
  for (const lonOffset of [0.3, 0.45]) {
    const w = new World(SYSTEM);
    const v = w.spawnOnPad(DEFAULT_ROCKET, 'verda', 'lc1');
    v.onPad = null;
    v.state = 'landed';
    v.landedLon = Math.PI / 2 + lonOffset;
    v.landedAlt = 0;
    v.ignited = true;
    v.throttle = 0;
    w.poseLanded(v);
    for (let i = 0; i < 60 * 12; i++) {
      v.throttle = Math.min(1, v.throttle + 0.9 / 60);
      w.update(1 / 60);
    }
    assert.equal(v.state, 'flying');
    assert.ok(w.altitude(v) - v.comToBottom > 20, 'should have climbed away from the ground');
  }
});

test('landing keeps the throttle setting', () => {
  const w = new World(SYSTEM);
  const v = w.spawnOnPad(DEFAULT_ROCKET, 'verda', 'lc1');
  v.onPad = null;
  v.landedLon = Math.PI / 2 + 0.3;
  v.landedAlt = 1; // hold it 1 m up, then let it drop
  v.ignited = true;
  w.poseLanded(v);
  const r = Math.hypot(v.x, v.y);
  v.vx -= (v.x / r) * 2; // 2 m/s down
  v.vy -= (v.y / r) * 2;
  v.state = 'flying';
  v.throttle = 0.3; // thrust well under weight
  let landed = false;
  for (let i = 0; i < 60 * 5 && !landed; i++) {
    w.update(1 / 60);
    for (const e of w.events.splice(0)) if (e.type === 'landed' || e.type === 'splashdown') landed = true;
  }
  assert.ok(landed, 'should touch down');
  assert.notEqual(v.state, 'destroyed');
  assert.ok(Math.abs(v.throttle - 0.3) < 1e-9, 'throttle should not be zeroed by landing');
});

test('a wreck stays put on the rotating surface', () => {
  // Regression: the wreck froze in inertial space while the planet turned under it,
  // so the camera appeared to pan away fast after every crash.
  const w = new World(SYSTEM);
  const v = w.spawnOnPad(DEFAULT_ROCKET, 'verda', 'lc1');
  w.stage();
  for (let i = 0; i < 60 * 10; i++) w.update(1 / 60);
  v.throttle = 0;
  for (let i = 0; i < 60 * 200 && v.state !== 'destroyed'; i++) w.update(1 / 60);
  assert.equal(v.state, 'destroyed');
  const b = v.frame;
  const lon0 = Math.atan2(v.y, v.x) - b.rotationAt(w.t);
  for (let i = 0; i < 60 * 10; i++) w.update(1 / 60);
  const lon1 = Math.atan2(v.y, v.x) - b.rotationAt(w.t);
  const driftMeters = Math.abs(lon1 - lon0) * b.radius;
  assert.ok(driftMeters < 0.01, `wreck drifted ${driftMeters.toFixed(1)} m across the ground`);
});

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

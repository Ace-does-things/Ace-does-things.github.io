// The simulation: time, warp, vessels, physics, staging, SOI changes.
// DOM-free on purpose so it runs in Node for tests and headless autopilots.
import { PHYSICS, WARP_LEVELS, PHYSICS_WARP_MAX } from '../config.js';
import { StarSystem } from './bodies.js';
import { Vessel, partSpec } from './vessel.js';
import { Terrain } from './terrain.js';
import { ROCKETS } from '../data/rockets.js';
import { elementsFromState, stateAt } from '../core/orbit.js';
import { clamp, wrapAngle } from '../core/math.js';

const PAD_DECK = 3.2; // meters: pad deck height above sea level

export class World {
  constructor(systemDef) {
    this.system = new StarSystem(systemDef);
    this.terrains = new Map(this.system.bodies.filter((b) => b.type !== 'star').map((b) => [b.id, new Terrain(b)]));
    this.t = 0;
    this.launchTime = null;
    this.vessels = [];
    this.active = null;
    this.warpIndex = 0;
    this.paused = false;
    this.events = [];
    this.controls = { rotate: 0 };
    this._acc = 0;
    this._tmp = {};
  }

  get warp() {
    return WARP_LEVELS[this.warpIndex];
  }

  get railsWarp() {
    return this.warpIndex > PHYSICS_WARP_MAX;
  }

  emit(type, data = {}) {
    this.events.push({ type, t: this.t, ...data });
  }

  /** Create a rocket from data and put it on a launch pad. */
  spawnOnPad(rocketId, bodyId, padId) {
    const def = ROCKETS[rocketId];
    const body = this.system.byId[bodyId];
    const pad = body.launchpads.find((p) => p.id === padId) ?? body.launchpads[0];
    const v = new Vessel(def.stack, { name: def.name });
    v.frame = body;
    v.state = 'landed';
    v.landedLon = pad.lon;
    v.landedAlt = PAD_DECK;
    v.onPad = pad;
    v.sas = true;
    this.vessels.push(v);
    this.active = v;
    this.poseLanded(v);
    return v;
  }

  /** Snap a landed vessel to the rotating surface. */
  poseLanded(v) {
    const b = v.frame;
    const a = v.landedLon + b.rotationAt(this.t);
    const r = b.radius + (v.landedAlt ?? 0) + v.comToBottom;
    v.x = r * Math.cos(a);
    v.y = r * Math.sin(a);
    v.vx = -b.omega * v.y;
    v.vy = b.omega * v.x;
    v.angle = a + (v.landedTilt ?? 0);
    v.angVel = b.omega;
  }

  altitude(v) {
    return Math.hypot(v.x, v.y) - v.frame.radius;
  }

  /** Can this vessel be propagated analytically right now? */
  railsEligible(v) {
    if (v.state !== 'flying') return false;
    if (v.thrusting) return false;
    const alt = this.altitude(v);
    return alt > v.frame.atmosphereHeight && alt > 0;
  }

  // ---------------------------------------------------------------- input

  stage() {
    const v = this.active;
    if (!v || v.state === 'destroyed') return;
    if (!v.ignited) {
      v.ignited = true;
      if (v.throttle === 0) v.throttle = 1;
      if (this.launchTime === null) this.launchTime = this.t;
      this.emit('ignite', { vessel: v });
      return;
    }
    if (v.sections.length < 2) {
      this.emit('message', { text: 'No stages left' });
      return;
    }
    if (v.state !== 'flying') {
      this.emit('message', { text: 'Lift off before staging' });
      return;
    }
    // Detach the bottom section as debris.
    const dropped = v.sections[v.sections.length - 1];
    const keep = v.parts.slice(0, v.parts.length - dropped.length);
    const debris = new Vessel(dropped.map(partSpec), { name: `${v.name} debris`, controllable: false });
    dropped.forEach((p, i) => (debris.parts[i].fuel = p.fuel));
    debris.updateMass();

    const ax = Math.cos(v.angle);
    const ay = Math.sin(v.angle);
    const oldCom = v.com;
    v.parts = keep;
    v.rebuild();
    // New centers of mass along the axis, measured from the old nose.
    const shiftUpper = oldCom - v.com; // upper section CoM is above the old one
    const debrisCom = v.length + debris.com;
    const shiftDebris = debrisCom - oldCom;

    debris.frame = v.frame;
    debris.x = v.x - ax * shiftDebris;
    debris.y = v.y - ay * shiftDebris;
    debris.vx = v.vx - ax * 1.5; // decoupler kick
    debris.vy = v.vy - ay * 1.5;
    debris.angle = v.angle;
    debris.angVel = v.angVel + (Math.random() - 0.5) * 0.15;
    debris.state = v.state === 'landed' ? 'landed' : 'flying';
    debris.landedLon = v.landedLon;
    debris.landedAlt = v.landedAlt;
    debris.ignited = false;

    v.x += ax * shiftUpper;
    v.y += ay * shiftUpper;
    v.vx += ax * 1.5;
    v.vy += ay * 1.5;
    v.orbit = null;
    v.ignited = true;
    this.vessels.push(debris);
    this.emit('stage', { vessel: v, debris, x: debris.x + ax * debris.comToNose, y: debris.y + ay * debris.comToNose, frame: v.frame });
  }

  setWarp(i) {
    i = clamp(i, 0, WARP_LEVELS.length - 1);
    if (i === this.warpIndex) return;
    const v = this.active;
    if (i > PHYSICS_WARP_MAX && v && v.state === 'flying' && !this.railsEligible(v)) {
      const why = v.thrusting ? 'Cut the throttle to warp faster' : 'Leave the atmosphere to warp faster';
      this.emit('message', { text: why });
      i = Math.min(i, PHYSICS_WARP_MAX);
      if (i === this.warpIndex) return;
    }
    this.warpIndex = i;
    this.emit('warp', { warp: this.warp });
  }

  // ---------------------------------------------------------------- update

  /** Advance by realDt seconds of wall-clock time. */
  update(realDt) {
    if (this.paused) return;
    realDt = Math.min(realDt, PHYSICS.maxFrameDt);
    if (this.railsWarp) {
      this.advanceRails(realDt * this.warp);
    } else {
      this._acc += realDt * this.warp;
      const dt = PHYSICS.dt;
      let n = 0;
      while (this._acc >= dt && n < 64) {
        this.physicsStep(dt);
        this._acc -= dt;
        n++;
      }
      if (n >= 64) this._acc = 0;
    }
  }

  physicsStep(dt) {
    this.t += dt;
    this.system.update(this.t);
    for (const v of this.vessels) this.stepVessel(v, dt);
    this.cleanup();
  }

  stepVessel(v, dt) {
    if (v.state === 'destroyed') {
      this.poseWreck(v);
      return;
    }
    const b = v.frame;
    const controlled = v === this.active && v.controllable;

    if (v.state === 'landed' || v.state === 'splashed') {
      // Check for liftoff: thrust beats weight.
      const out = v.engineOutput(b.pressureRatio(this.altitude(v)));
      v.thrusting = out.thrust > 0;
      v.lastThrust = out.thrust;
      if (out.thrust > 0) {
        this.burn(v, out, dt);
        const r = Math.hypot(v.x, v.y);
        const g = b.mu / (r * r);
        if (out.thrust > v.mass * g * 1.001) {
          v.state = 'flying';
          v.onPad = null;
          this.emit('liftoff', { vessel: v });
        }
      }
      if (v.state !== 'flying') {
        this.poseLanded(v);
        return;
      }
    }

    // --- flying
    const r0 = Math.hypot(v.x, v.y);
    const alt = r0 - b.radius;
    const pr = b.pressureRatio(alt);
    const out = v.engineOutput(pr);
    v.thrusting = out.thrust > 0;
    v.lastThrust = out.thrust;

    // Attitude (always integrated, even on rails)
    this.stepAttitude(v, dt, controlled, out.thrust, b, alt);

    if (!v.thrusting && alt > b.atmosphereHeight) {
      v.gForce = 0;
      v.q = 0;
      // On rails: exact Kepler propagation.
      if (!v.orbit) v.orbit = elementsFromState(b.mu, v.x, v.y, v.vx, v.vy, this.t - dt);
      if (v.orbit) {
        stateAt(v.orbit, this.t, this._tmp);
        v.x = this._tmp.x;
        v.y = this._tmp.y;
        v.vx = this._tmp.vx;
        v.vy = this._tmp.vy;
        v.onRails = true;
        this.checkSOI(v);
        return;
      }
    }
    v.orbit = null;
    v.onRails = false;

    let ax = 0;
    let ay = 0;
    if (v.thrusting) {
      this.burn(v, out, dt);
      ax += (out.thrust * Math.cos(v.angle)) / v.mass;
      ay += (out.thrust * Math.sin(v.angle)) / v.mass;
    }

    // Aerodynamic drag against the co-rotating atmosphere
    const rho = b.density(alt);
    v.q = 0;
    if (rho > 0) {
      const avx = v.vx + b.omega * v.y;
      const avy = v.vy - b.omega * v.x;
      const spd = Math.hypot(avx, avy);
      if (spd > 0.01) {
        const c = (avx * Math.cos(v.angle) + avy * Math.sin(v.angle)) / spd;
        const s2 = 1 - c * c;
        const cdA = v.dragSum * v.frontArea * c * c + 0.6 * v.sideArea * s2;
        const q = 0.5 * rho * spd * spd;
        v.q = q;
        v.maxQ = Math.max(v.maxQ, q);
        const f = (q * cdA) / v.mass / spd;
        ax -= f * avx;
        ay -= f * avy;
      }
    }

    // Felt acceleration (thrust + drag), in g
    v.gForce = Math.hypot(ax, ay) / 9.80665;

    // Gravity (semi-implicit Euler: v then x)
    const r3 = r0 * r0 * r0;
    ax -= (b.mu * v.x) / r3;
    ay -= (b.mu * v.y) / r3;
    v.vx += ax * dt;
    v.vy += ay * dt;
    v.x += v.vx * dt;
    v.y += v.vy * dt;

    this.checkGround(v);
    if (v.state === 'flying') this.checkSOI(v);
  }

  burn(v, out, dt) {
    const need = out.mdot * dt;
    const got = v.drainFuel(need);
    if (got < need * 0.999) {
      v.lastThrust = out.thrust * (got / need);
      if (v.stageFuel.fuel <= 0) this.emit('flameout', { vessel: v });
    }
    v.updateMass();
  }

  stepAttitude(v, dt, controlled, thrust, b, alt) {
    const engines = v.activeEngines;
    let gimbalTorque = 0;
    if (thrust > 0) {
      const g = engines.reduce((a, e) => Math.max(a, e.def.gimbal ?? 0), 0);
      gimbalTorque = thrust * Math.sin(g) * v.comToBottom;
    }
    const torque = (controlled ? v.torque : 0) + gimbalTorque * (controlled ? 1 : 0);
    const cap = Math.min(torque / v.inertia, PHYSICS.maxAngAccel);
    const input = controlled ? this.controls.rotate : 0;

    if (input !== 0) {
      // input: +1 = rotate right (clockwise), -1 = left
      const target = -input * PHYSICS.maxAngVel;
      const d = target - v.angVel;
      v.angVel += clamp(d, -cap * dt, cap * dt);
    } else if (controlled && v.sas) {
      v.angVel += clamp(-v.angVel * PHYSICS.sasDamping * dt, -cap * dt, cap * dt);
    }

    // Weathervane: in air, the rocket swings toward its airflow direction.
    const rho = b.density(alt);
    if (rho > 0) {
      const avx = v.vx + b.omega * v.y;
      const avy = v.vy - b.omega * v.x;
      const spd = Math.hypot(avx, avy);
      if (spd > 1) {
        const q = 0.5 * rho * spd * spd;
        const err = wrapAngle(v.angle - Math.atan2(avy, avx));
        const tau = -PHYSICS.aeroStability * (v.stability ?? 1) * q * v.frontArea * 0.6 * Math.sin(err);
        v.angVel += (tau / v.inertia) * dt;
        // light aerodynamic damping
        v.angVel *= 1 - Math.min(0.5, q * 2e-6) * dt * 10;
      }
    }
    v.angle += v.angVel * dt;
  }

  checkGround(v) {
    const b = v.frame;
    const cx = Math.cos(v.angle);
    const cy = Math.sin(v.angle);
    const bx = v.x - cx * v.comToBottom;
    const by = v.y - cy * v.comToBottom;
    const nx = v.x + cx * v.comToNose;
    const ny = v.y + cy * v.comToNose;
    const rb = Math.hypot(bx, by);
    const rn = Math.hypot(nx, ny);
    if (Math.min(rb, rn) > b.radius) return;

    const svx = v.vx + b.omega * v.y;
    const svy = v.vy - b.omega * v.x;
    const speed = Math.hypot(svx, svy);
    const up = Math.atan2(v.y, v.x);
    const tilt = Math.abs(wrapAngle(v.angle - up));
    const lon = up - b.rotationAt(this.t);
    const terrain = this.terrains.get(b.id);
    const water = terrain ? terrain.isOcean(lon) : false;
    const bottomDown = rb <= rn;
    const limit = Math.min(...v.bottomSection.map((p) => p.def.maxImpact ?? 8), PHYSICS.landingSpeed);

    if (bottomDown && speed < limit && tilt < PHYSICS.landingTilt) {
      // Surface-relative radial speed: > 0 means moving away from the ground.
      const r = Math.hypot(v.x, v.y);
      const vrad = (svx * v.x + svy * v.y) / r;
      if (v.thrusting && vrad > -0.5) {
        // Resting contact while the engine is pushing (e.g. just lifted off with
        // thrust barely above weight): hold the craft on the surface, stay flying.
        const push = b.radius - rb + 1e-4;
        v.x += (v.x / r) * push;
        v.y += (v.y / r) * push;
        if (vrad < 0) {
          v.vx -= (v.x / r) * vrad;
          v.vy -= (v.y / r) * vrad;
        }
        return;
      }
      // Touchdown. The throttle is left alone so you can take straight off again.
      v.state = water ? 'splashed' : 'landed';
      v.landedLon = lon;
      v.landedAlt = 0;
      v.landedTilt = 0;
      v.orbit = null;
      this.poseLanded(v);
      this.emit(water ? 'splashdown' : 'landed', { vessel: v, speed });
    } else {
      v.state = 'destroyed';
      v.throttle = 0;
      v.thrusting = false;
      // Pin the wreck to the rotating surface so it (and the camera) turn with the planet.
      v.wreckLon = Math.atan2(v.y, v.x) - b.rotationAt(this.t);
      v.wreckR = Math.max(b.radius, Math.hypot(v.x, v.y));
      this.emit('crash', { vessel: v, x: v.x, y: v.y, frame: b, speed, water });
    }
  }

  /** Keep a crashed vessel at its spot on the rotating surface. */
  poseWreck(v) {
    if (v.wreckLon === undefined) return;
    const b = v.frame;
    const a = v.wreckLon + b.rotationAt(this.t);
    v.x = v.wreckR * Math.cos(a);
    v.y = v.wreckR * Math.sin(a);
    v.vx = -b.omega * v.y;
    v.vy = b.omega * v.x;
  }

  checkSOI(v) {
    const b = v.frame;
    const r = Math.hypot(v.x, v.y);
    if (b.parentBody && r > b.soi) {
      v.x += b.rx;
      v.y += b.ry;
      v.vx += b.rvx;
      v.vy += b.rvy;
      v.frame = b.parentBody;
      v.orbit = null;
      this.emit('soi', { vessel: v, from: b, to: v.frame });
      return;
    }
    for (const c of b.children) {
      const dx = v.x - c.rx;
      const dy = v.y - c.ry;
      if (Math.hypot(dx, dy) < c.soi) {
        v.x = dx;
        v.y = dy;
        v.vx -= c.rvx;
        v.vy -= c.rvy;
        v.frame = c;
        v.orbit = null;
        this.emit('soi', { vessel: v, from: b, to: c });
        return;
      }
    }
  }

  /** High time warp: analytic propagation with adaptive sub-steps. */
  advanceRails(simDt) {
    const v = this.active;
    if (v && v.state !== 'destroyed' && v.engineOutput(0).thrust > 0) {
      // The player throttled up: drop out of warp and fly.
      this.warpIndex = 0;
      this.emit('warp', { warp: 1 });
      return;
    }
    let remaining = simDt;
    let guard = 0;
    while (remaining > 1e-9 && guard++ < 400) {
      let step = remaining;
      if (v && v.state === 'flying') step = Math.min(step, this.railsStepLimit(v));
      this.t += step;
      remaining -= step;
      this.system.update(this.t);
      for (const o of this.vessels) {
        if (o.state === 'landed' || o.state === 'splashed') {
          this.poseLanded(o);
          continue;
        }
        if (o.state === 'destroyed') {
          this.poseWreck(o);
          continue;
        }
        if (o.state !== 'flying') continue;
        if (!o.orbit) o.orbit = elementsFromState(o.frame.mu, o.x, o.y, o.vx, o.vy, this.t - step);
        if (!o.orbit) continue;
        stateAt(o.orbit, this.t, this._tmp);
        o.x = this._tmp.x;
        o.y = this._tmp.y;
        o.vx = this._tmp.vx;
        o.vy = this._tmp.vy;
        o.angle += o.angVel * step;
        o.onRails = true;
        this.checkSOI(o);
        if (o !== v && this.altitude(o) < o.frame.atmosphereHeight) o.state = 'destroyed'; // debris burns up off-screen
      }
      if (v && v.state === 'flying') {
        const alt = this.altitude(v);
        const floor = v.frame.atmosphereHeight;
        const vr = (v.x * v.vx + v.y * v.vy) / Math.hypot(v.x, v.y);
        if (vr < 0 && alt - floor < Math.max(2000, -vr * 2)) {
          this.warpIndex = 0;
          this.emit('warp', { warp: 1 });
          this.emit('message', { text: v.frame.atmosphere ? 'Approaching the atmosphere' : 'Approaching the surface' });
          break;
        }
      }
    }
    this.cleanup();
  }

  railsStepLimit(v) {
    const b = v.frame;
    const r = Math.hypot(v.x, v.y);
    const vr = (v.x * v.vx + v.y * v.vy) / r;
    let lim = Infinity;
    const floor = b.radius + b.atmosphereHeight;
    if (vr < 0) lim = Math.min(lim, Math.max(((r - floor) / -vr) * 0.4, 0.05));
    if (b.parentBody && vr > 0) lim = Math.min(lim, Math.max(((b.soi - r) / vr) * 0.5, 0.5));
    for (const c of b.children) {
      const d = Math.hypot(v.x - c.rx, v.y - c.ry);
      const rel = Math.hypot(v.vx - c.rvx, v.vy - c.rvy) || 1;
      lim = Math.min(lim, Math.max(((d - c.soi) / rel) * 0.5, 1));
    }
    return lim;
  }

  cleanup() {
    // Drop debris that crashed or wandered far from the active craft.
    for (let i = this.vessels.length - 1; i >= 0; i--) {
      const o = this.vessels[i];
      if (o === this.active) continue;
      if (o.state === 'destroyed') this.vessels.splice(i, 1);
    }
  }

  // ---------------------------------------------------------------- queries

  /** Absolute (root-frame) position of a vessel. */
  absPos(v, out = {}) {
    out.x = v.frame.x + v.x;
    out.y = v.frame.y + v.y;
    return out;
  }

  /** Orbit/flight readouts for the HUD. */
  telemetry(v) {
    const b = v.frame;
    const r = Math.hypot(v.x, v.y);
    const alt = r - b.radius;
    const svx = v.vx + b.omega * v.y;
    const svy = v.vy - b.omega * v.x;
    const surfSpeed = Math.hypot(svx, svy);
    const orbSpeed = Math.hypot(v.vx, v.vy);
    const vr = (v.x * v.vx + v.y * v.vy) / r;
    const el = v.state === 'flying' ? elementsFromState(b.mu, v.x, v.y, v.vx, v.vy, this.t) : null;
    const gLocal = b.mu / (r * r);
    const out = v.engineOutput(b.pressureRatio(alt));
    const thrustFull = (() => {
      const th = v.throttle;
      v.throttle = 1;
      const o = v.engineOutput(b.pressureRatio(alt));
      v.throttle = th;
      return o.thrust;
    })();
    let situation;
    const atmo = b.atmosphereHeight;
    if (v.state === 'destroyed') situation = 'Destroyed';
    else if (v.state === 'landed') situation = v.onPad ? `On the pad, ${v.onPad.name}` : `Landed on ${b.name}`;
    else if (v.state === 'splashed') situation = `Splashed down on ${b.name}`;
    else if (alt < atmo) situation = `Flying over ${b.name}`;
    else if (el && el.e < 1 && el.rp > b.radius + atmo && (!b.parentBody || el.ra < b.soi)) situation = `Orbiting ${b.name}`;
    else if (el && b.parentBody && (el.e >= 1 || el.ra > b.soi)) situation = `Escaping ${b.name}`;
    else if (!b.parentBody) situation = `Orbiting ${b.name}`;
    else situation = `Suborbital, ${b.name}`;

    // Short form for the 14-segment status display (20 characters max)
    const N = b.name.toUpperCase();
    let status;
    if (v.state === 'destroyed') status = 'VEHICLE LOST';
    else if (v.state === 'landed') status = v.onPad ? `ON PAD ${v.onPad.short ?? ''}` : `LANDED ${N}`;
    else if (v.state === 'splashed') status = `SPLASHDOWN ${N}`;
    else if (situation.startsWith('Flying')) status = `ATMO FLIGHT ${N}`;
    else if (situation.startsWith('Orbiting')) status = `ORBIT ${N}`;
    else if (situation.startsWith('Escaping')) status = `ESCAPE ${N}`;
    else status = `SUBORBITAL ${N}`;

    return {
      alt,
      r,
      surfSpeed,
      orbSpeed,
      vSpeed: vr,
      useSurface: v.state !== 'flying' || alt < atmo * 0.6,
      el,
      apAlt: el && el.e < 1 ? el.ra - b.radius : Infinity,
      peAlt: el ? el.rp - b.radius : -b.radius,
      twr: v.mass > 0 ? thrustFull / (v.mass * gLocal) : 0,
      thrust: out.thrust,
      mass: v.mass,
      situation,
      status,
      body: b,
      q: v.q ?? 0,
    };
  }

  // ---------------------------------------------------------------- saves

  serialize() {
    return {
      v: 1,
      t: this.t,
      launchTime: this.launchTime,
      active: this.active ? this.active.serialize() : null,
      onPad: this.active?.onPad?.id ?? null,
    };
  }

  static deserialize(systemDef, d) {
    const w = new World(systemDef);
    w.t = d.t;
    w.launchTime = d.launchTime;
    w.system.update(w.t);
    if (d.active) {
      const v = Vessel.deserialize(d.active, w.system);
      if (d.onPad) v.onPad = v.frame.launchpads.find((p) => p.id === d.onPad);
      if (v.state === 'landed') v.landedAlt = d.onPad ? PAD_DECK : 0;
      w.vessels.push(v);
      w.active = v;
      if (v.state === 'landed' || v.state === 'splashed') w.poseLanded(v);
    }
    return w;
  }
}

export { PAD_DECK };

// A vessel is a stack of parts with a physical state. Mass, center of mass,
// inertia and drag are derived from the parts, so new parts "just work".
import { PARTS } from '../data/parts.js';
import { G0 } from '../core/math.js';

let nextId = 1;

export class Vessel {
  /**
   * @param {(string|{part:string, radial?:string})[]} partIds  stack top -> bottom
   * @param {object} opts       { name, controllable }
   */
  constructor(partIds, opts = {}) {
    this.id = nextId++;
    this.name = opts.name ?? 'Vessel';
    this.controllable = opts.controllable ?? true;
    this.parts = partIds.map((spec) => {
      const id = typeof spec === 'string' ? spec : spec.part;
      const def = PARTS[id];
      if (!def) throw new Error(`Unknown part "${id}"`);
      const radialId = typeof spec === 'string' ? null : spec.radial;
      const radial = radialId ? PARTS[radialId] : null;
      if (radialId && !radial) throw new Error(`Unknown radial part "${radialId}"`);
      return { def, radial, fuel: def.fuel ?? 0 };
    });

    // Physical state, relative to `frame` body center, inertial axes.
    this.frame = null;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.angle = Math.PI / 2; // nose direction, world radians
    this.angVel = 0;

    this.throttle = 0;
    this.sas = true;
    this.ignited = false;
    this.state = 'flying'; // 'landed' | 'flying' | 'splashed' | 'destroyed'
    this.landedLon = 0; // body-fixed angle while landed
    this.onRails = false;
    this.orbit = null; // Kepler elements while on rails
    this.thrusting = false;
    this.lastThrust = 0; // N, for effects + HUD
    this.situationTime = 0;
    this.maxQ = 0;

    this.rebuild();
    this.stagesTotal = opts.stagesTotal ?? this.sections.length;
  }

  /** Recompute sections (split at decouplers) and geometry. Call after staging. */
  rebuild() {
    // Sections top -> bottom. A decoupler belongs to the section below it.
    this.sections = [];
    let cur = [];
    for (const p of this.parts) {
      if (p.def.kind === 'decoupler' && cur.length) {
        this.sections.push(cur);
        cur = [];
      }
      cur.push(p);
    }
    if (cur.length) this.sections.push(cur);

    // Axial layout: s measured from the nose tip, increasing downward.
    let s = 0;
    let maxW = 0;
    for (const p of this.parts) {
      p.s = s;
      s += p.def.height;
      maxW = Math.max(maxW, p.def.width);
    }
    this.length = s;
    this.maxWidth = maxW;
    this.frontArea = Math.PI * (maxW / 2) ** 2;
    this.sideArea = this.length * maxW;
    this.dragSum = this.parts.reduce((a, p) => a + (p.def.drag ?? 0.05) + (p.radial?.drag ?? 0), 0);
    this.stability = 1 + this.parts.reduce((a, p) => a + (p.radial?.stability ?? 0), 0);
    this.torque = this.parts.reduce((a, p) => a + (p.def.torque ?? 0), 0);
    this.updateMass();
  }

  get bottomSection() {
    return this.sections[this.sections.length - 1];
  }

  get activeEngines() {
    if (!this.ignited) return [];
    return this.bottomSection.filter((p) => p.def.kind === 'engine');
  }

  get stageFuel() {
    let f = 0;
    let cap = 0;
    for (const p of this.bottomSection) {
      if (p.def.kind === 'tank') {
        f += p.fuel;
        cap += p.def.fuel;
      }
    }
    return { fuel: f, capacity: cap };
  }

  /** Stages left to fire (ignite counts as one). */
  get stagesRemaining() {
    return this.sections.length - (this.ignited ? 1 : 0);
  }

  updateMass() {
    let m = 0;
    let ms = 0;
    for (const p of this.parts) {
      const pm = p.def.dryMass + p.fuel + (p.radial?.dryMass ?? 0);
      p.mass = pm;
      m += pm;
      ms += pm * (p.s + p.def.height / 2);
    }
    this.mass = m;
    this.com = ms / m; // distance from nose along the axis
    let I = 0;
    for (const p of this.parts) {
      const d = p.s + p.def.height / 2 - this.com;
      I += p.mass * (d * d + (p.def.height * p.def.height) / 12);
    }
    this.inertia = Math.max(I, 1);
    this.comToBottom = this.length - this.com;
    this.comToNose = this.com;
  }

  /**
   * Engine output for an ambient pressure ratio (0 vacuum .. 1 sea level).
   * Returns { thrust (N), mdot (kg/s) } at the current throttle, or zeros when dry.
   */
  engineOutput(pressureRatio) {
    const eng = this.activeEngines;
    if (!eng.length || this.throttle <= 0) return { thrust: 0, mdot: 0 };
    const { fuel } = this.stageFuel;
    if (fuel <= 0) return { thrust: 0, mdot: 0 };
    let thrust = 0;
    let mdot = 0;
    for (const e of eng) {
      const d = e.def;
      const md = (d.thrustVac / (d.ispVac * G0)) * this.throttle;
      const isp = d.ispVac + (d.ispSL - d.ispVac) * pressureRatio;
      thrust += md * isp * G0;
      mdot += md;
    }
    return { thrust, mdot };
  }

  /** Remove propellant from the active section's tanks. Returns kg actually drawn. */
  drainFuel(kg) {
    let need = kg;
    const tanks = this.bottomSection.filter((p) => p.def.kind === 'tank' && p.fuel > 0);
    // Drain proportionally so tanks empty together.
    const total = tanks.reduce((a, p) => a + p.fuel, 0);
    if (total <= 0) return 0;
    const take = Math.min(need, total);
    for (const p of tanks) p.fuel = Math.max(0, p.fuel - take * (p.fuel / total));
    return take;
  }

  /** Delta-v for each section, bottom first, using vacuum Isp. */
  deltaV() {
    const out = [];
    let massAbove = 0;
    for (let i = 0; i < this.sections.length; i++) {
      const sec = this.sections[i];
      let wet = 0;
      let fuel = 0;
      let isp = 0;
      let thr = 0;
      for (const p of sec) {
        wet += p.def.dryMass + p.fuel + (p.radial?.dryMass ?? 0);
        if (p.def.kind === 'tank') fuel += p.fuel;
        if (p.def.kind === 'engine') {
          isp += p.def.ispVac * p.def.thrustVac;
          thr += p.def.thrustVac;
        }
      }
      const m0 = wet + massAbove;
      const m1 = m0 - fuel;
      const ispAvg = thr > 0 ? isp / thr : 0;
      out.push({ dv: thr > 0 && fuel > 0 ? ispAvg * G0 * Math.log(m0 / m1) : 0, thrust: thr, m0 });
      massAbove += wet;
    }
    return out.reverse(); // bottom section first
  }

  get totalDeltaV() {
    return this.deltaV().reduce((a, s) => a + s.dv, 0);
  }

  serialize() {
    return {
      name: this.name,
      stagesTotal: this.stagesTotal,
      parts: this.parts.map((p) => ({ id: p.def.id, radial: p.radial?.id, fuel: p.fuel })),
      frame: this.frame?.id,
      x: this.x, y: this.y, vx: this.vx, vy: this.vy,
      angle: this.angle, angVel: this.angVel,
      throttle: this.throttle, sas: this.sas, ignited: this.ignited,
      state: this.state, landedLon: this.landedLon, maxQ: this.maxQ,
    };
  }

  static deserialize(d, system) {
    const v = new Vessel(d.parts.map((p) => (p.radial ? { part: p.id, radial: p.radial } : p.id)), { name: d.name, stagesTotal: d.stagesTotal });
    d.parts.forEach((p, i) => (v.parts[i].fuel = p.fuel));
    Object.assign(v, {
      frame: system.byId[d.frame], x: d.x, y: d.y, vx: d.vx, vy: d.vy,
      angle: d.angle, angVel: d.angVel, throttle: d.throttle, sas: d.sas,
      ignited: d.ignited, state: d.state, landedLon: d.landedLon, maxQ: d.maxQ ?? 0,
    });
    v.updateMass();
    return v;
  }
}

/** Stack spec for a vessel part (round-trips through new Vessel). */
export function partSpec(p) {
  return p.radial ? { part: p.def.id, radial: p.radial.id } : p.def.id;
}

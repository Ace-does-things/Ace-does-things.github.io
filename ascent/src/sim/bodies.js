// Celestial bodies on rails. Positions are analytic functions of time, so they
// cost nothing to evaluate at any warp.
import { TAU } from '../core/math.js';
import { elementsFromData, stateAt } from '../core/orbit.js';

export class Body {
  constructor(def) {
    Object.assign(this, def);
    this.def = def;
    this.parentBody = null;
    this.children = [];
    this.el = null; // orbit elements around parent
    this.soi = Infinity;
    // Absolute (root-frame) state, refreshed by System.update(t)
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    // State relative to parent
    this.rx = 0;
    this.ry = 0;
    this.rvx = 0;
    this.rvy = 0;
    this.omega = def.rotationPeriod ? ((def.rotationDir ?? 1) * TAU) / def.rotationPeriod : 0;
  }

  /** Body-fixed rotation angle at time t. */
  rotationAt(t) {
    return (this.rotationAtEpoch ?? 0) + this.omega * t;
  }

  /** Atmospheric density (kg/m^3) at altitude h above sea level. */
  density(h) {
    const a = this.atmosphere;
    if (!a || h >= a.height) return 0;
    // Exponential falloff, faded to exactly zero at the edge of the atmosphere.
    const edge = 1 - Math.max(0, h - a.height * 0.85) / (a.height * 0.15);
    return a.density * Math.exp(-Math.max(h, 0) / a.scaleHeight) * edge;
  }

  /** Pressure ratio (0..1) relative to sea level. */
  pressureRatio(h) {
    const a = this.atmosphere;
    if (!a || h >= a.height) return 0;
    return this.density(h) / a.density;
  }

  get atmosphereHeight() {
    return this.atmosphere ? this.atmosphere.height : 0;
  }
}

export class StarSystem {
  constructor(def) {
    this.def = def;
    this.bodies = def.bodies.map((b) => new Body(b));
    this.byId = Object.fromEntries(this.bodies.map((b) => [b.id, b]));
    for (const b of this.bodies) {
      if (b.parent) {
        b.parentBody = this.byId[b.parent];
        b.parentBody.children.push(b);
        b.el = elementsFromData(b.parentBody.mu, b.orbit);
        // Laplace sphere of influence
        b.soi = b.el.a * Math.pow(b.mu / b.parentBody.mu, 0.4);
      }
    }
    this.root = this.bodies.find((b) => !b.parent);
    // Topological order so parents update before children
    this.order = [];
    const visit = (b) => {
      this.order.push(b);
      b.children.forEach(visit);
    };
    visit(this.root);
    this._s = {};
    this.update(0);
  }

  update(t) {
    const s = this._s;
    for (const b of this.order) {
      if (!b.parentBody) {
        b.x = b.y = b.vx = b.vy = 0;
        continue;
      }
      stateAt(b.el, t, s);
      b.rx = s.x;
      b.ry = s.y;
      b.rvx = s.vx;
      b.rvy = s.vy;
      b.x = b.parentBody.x + s.x;
      b.y = b.parentBody.y + s.y;
      b.vx = b.parentBody.vx + s.vx;
      b.vy = b.parentBody.vy + s.vy;
    }
  }

  /** Relative state of body b to its parent at time t (without touching cached state). */
  relativeAt(b, t, out = {}) {
    return stateAt(b.el, t, out);
  }
}

// 2D Keplerian orbits (patched conics).
//
// Conventions
//   - Positions/velocities are relative to the parent body's center, in meters / m/s.
//   - Angles are radians, counter-clockwise from +x. World +y is "up".
//   - dir = +1 for counter-clockwise motion, -1 for clockwise.
//   - True anomaly nu is measured from periapsis in the direction of motion,
//     so the inertial angle of the craft is  argPe + dir * nu.
//
// Elliptic (e < 1) and hyperbolic (e > 1) orbits are both supported.
import { TAU, wrapAngle } from './math.js';

const EPS_E = 1e-9;

/**
 * Build orbital elements from a state vector at time t.
 * Returns null for degenerate (purely radial) trajectories; callers
 * should integrate numerically in that case.
 */
export function elementsFromState(mu, x, y, vx, vy, t) {
  const r = Math.hypot(x, y);
  const v2 = vx * vx + vy * vy;
  const h = x * vy - y * vx;
  const p = (h * h) / mu;
  if (p < 1 || r < 1) return null; // radial or at the center: no conic
  const dir = h >= 0 ? 1 : -1;
  const rv = x * vx + y * vy;
  const k = v2 - mu / r;
  let ex = (k * x - rv * vx) / mu;
  let ey = (k * y - rv * vy) / mu;
  let e = Math.hypot(ex, ey);
  const energy = v2 / 2 - mu / r;

  // Keep away from exactly parabolic, which has no finite semi-major axis.
  if (Math.abs(e - 1) < 1e-7) {
    e = energy < 0 ? 1 - 1e-7 : 1 + 1e-7;
  }
  const a = p / (1 - e * e);

  let argPe, nu;
  const phi = Math.atan2(y, x);
  if (e < EPS_E) {
    argPe = phi;
    nu = 0;
    e = 0;
  } else {
    argPe = Math.atan2(ey, ex);
    nu = wrapAngle(dir * (phi - argPe));
  }

  const el = { mu, a, e, p, argPe, dir, t0: t, M0: 0, n: 0, period: Infinity };
  if (e < 1) {
    el.n = Math.sqrt(mu / (a * a * a));
    el.period = TAU / el.n;
  } else {
    el.n = Math.sqrt(mu / (-a * -a * -a));
  }
  el.M0 = meanFromTrue(el, nu);
  el.rp = p / (1 + e); // periapsis radius
  el.ra = e < 1 ? p / (1 - e) : Infinity; // apoapsis radius
  return el;
}

/** Elements for a body on a fixed orbit, from data (a, e, argPe, meanAnomalyAtEpoch, dir). */
export function elementsFromData(mu, o) {
  const e = o.e ?? 0;
  const a = o.a;
  const el = {
    mu,
    a,
    e,
    p: a * (1 - e * e),
    argPe: o.argPe ?? 0,
    dir: o.dir ?? 1,
    t0: 0,
    M0: o.meanAnomalyAtEpoch ?? 0,
    n: Math.sqrt(mu / (a * a * a)),
  };
  el.period = TAU / el.n;
  el.rp = el.p / (1 + e);
  el.ra = el.p / (1 - e);
  return el;
}

export function meanFromTrue(el, nu) {
  const e = el.e;
  if (e < 1) {
    const E = 2 * Math.atan(Math.sqrt((1 - e) / (1 + e)) * Math.tan(nu / 2));
    return E - e * Math.sin(E);
  }
  const F = 2 * Math.atanh(Math.sqrt((e - 1) / (e + 1)) * Math.tan(nu / 2));
  return e * Math.sinh(F) - F;
}

export function trueFromMean(el, M) {
  const e = el.e;
  if (e < 1) {
    M = wrapAngle(M);
    let E = e < 0.8 ? M : Math.PI * Math.sign(M || 1);
    for (let i = 0; i < 50; i++) {
      const f = E - e * Math.sin(E) - M;
      const d = f / (1 - e * Math.cos(E));
      E -= d;
      if (Math.abs(d) < 1e-13) break;
    }
    return 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  }
  // Hyperbolic Kepler equation: e sinh F - F = M
  let F = Math.asinh(M / e);
  for (let i = 0; i < 80; i++) {
    const f = e * Math.sinh(F) - F - M;
    const d = f / (e * Math.cosh(F) - 1);
    F -= d;
    if (Math.abs(d) < 1e-13) break;
  }
  return 2 * Math.atan(Math.sqrt((e + 1) / (e - 1)) * Math.tanh(F / 2));
}

/** Mean anomaly at time t (unwrapped). */
export function meanAt(el, t) {
  return el.M0 + el.n * (t - el.t0);
}

/** Position and velocity at true anomaly nu. Writes into out {x,y,vx,vy,r,nu}. */
export function stateAtTrue(el, nu, out) {
  const { e, p, mu, argPe, dir } = el;
  const c = Math.cos(nu);
  const r = p / (1 + e * c);
  const phi = argPe + dir * nu;
  const cp = Math.cos(phi);
  const sp = Math.sin(phi);
  const k = Math.sqrt(mu / p);
  const vr = k * e * Math.sin(nu);
  const vt = k * (1 + e * c) * dir;
  out.x = r * cp;
  out.y = r * sp;
  out.vx = vr * cp - vt * sp;
  out.vy = vr * sp + vt * cp;
  out.r = r;
  out.nu = nu;
  return out;
}

/** State at time t. */
export function stateAt(el, t, out = {}) {
  return stateAtTrue(el, trueFromMean(el, meanAt(el, t)), out);
}

/** True anomaly (>= 0) where the orbit crosses radius r, or NaN if never. */
export function trueAtRadius(el, r) {
  if (r < el.rp - 1e-6) return NaN;
  if (el.e < 1 && r > el.ra + 1e-6) return NaN;
  if (el.e < 1e-12) return NaN;
  const c = (el.p / r - 1) / el.e;
  if (c > 1) return 0;
  if (c < -1) return Math.PI;
  return Math.acos(c);
}

/**
 * Seconds from time t until the craft reaches true anomaly nu (moving forward).
 * For ellipses this is always >= 0 (wraps a full period). For hyperbolas it can be
 * negative, meaning that point is in the past.
 */
export function timeToTrue(el, t, nu) {
  const Mnow = meanAt(el, t);
  const Mt = meanFromTrue(el, nu);
  if (el.e < 1) {
    let d = (Mt - wrapAngle(Mnow)) % TAU;
    if (d < 0) d += TAU;
    return d / el.n;
  }
  return (Mt - Mnow) / el.n;
}

/** Current true anomaly at time t. */
export function trueAt(el, t) {
  return trueFromMean(el, meanAt(el, t));
}

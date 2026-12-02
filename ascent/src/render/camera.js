// Camera with a floating origin. World coordinates are doubles in the root
// (star) frame; everything is drawn relative to the camera so precision holds
// from launch-pad bolts to interplanetary distances.
import { CAMERA } from '../config.js';
import { clamp, wrapAngle } from '../core/math.js';

export class Camera {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.angle = Math.PI / 2; // world direction that points to screen-up
    this.zoom = CAMERA.flightZoomDefault; // pixels per meter
    this.targetZoom = this.zoom;
    this.w = 1;
    this.h = 1;
    this.cx = 0;
    this.cy = 0;
    this._c = 0;
    this._s = 1;
    this.shake = 0;
  }

  /** insetBottom: pixels covered by the instrument console, so the view centers above it. */
  resize(w, h, insetBottom = 0) {
    this.w = w;
    this.h = h;
    this.cx = w / 2;
    this.cy = (h - insetBottom) / 2;
  }

  /** Screen point -> world point. */
  screenToWorld(sx, sy, out) {
    this.screenToWorldOffset(sx - this.cx, sy - this.cy, out);
    out.x += this.x;
    out.y += this.y;
    return out;
  }

  /** Call once per frame after setting x/y/angle/zoom. */
  prepare() {
    const rot = Math.PI / 2 - this.angle;
    this._c = Math.cos(rot);
    this._s = Math.sin(rot);
    this.rot = rot;
  }

  /** World -> screen. Writes into out {x, y}. */
  toScreen(wx, wy, out) {
    const dx = wx - this.x;
    const dy = wy - this.y;
    const rx = dx * this._c - dy * this._s;
    const ry = dx * this._s + dy * this._c;
    out.x = this.cx + rx * this.zoom;
    out.y = this.cy - ry * this.zoom;
    return out;
  }

  /** Screen -> world direction offset (meters) for a screen-space vector. */
  screenToWorldOffset(sx, sy, out) {
    const rx = sx / this.zoom;
    const ry = -sy / this.zoom;
    out.x = rx * this._c + ry * this._s;
    out.y = -rx * this._s + ry * this._c;
    return out;
  }

  /** Canvas rotation for drawing something whose local -y axis points along worldAngle. */
  axisRotation(worldAngle) {
    return this.angle - worldAngle;
  }

  /**
   * Set a canvas transform so local units are meters, local -y points along
   * worldAngle, origin at world point (wx, wy).
   */
  applyLocal(ctx, dpr, wx, wy, worldAngle, out) {
    this.toScreen(wx, wy, out);
    const b = this.axisRotation(worldAngle);
    const z = this.zoom * dpr;
    const c = Math.cos(b) * z;
    const s = Math.sin(b) * z;
    ctx.setTransform(c, s, -s, c, out.x * dpr, out.y * dpr);
  }

  /** Smoothly approach the target zoom (exponential in log space). */
  ease(dt, min = CAMERA.flightZoomMin, max = CAMERA.flightZoomMax) {
    this.targetZoom = clamp(this.targetZoom, min, max);
    const k = 1 - Math.exp(-dt * 12);
    this.zoom = Math.exp(Math.log(this.zoom) + (Math.log(this.targetZoom) - Math.log(this.zoom)) * k);
  }

  easeAngle(target, dt, rate = 6) {
    const d = wrapAngle(target - this.angle);
    this.angle += d * (1 - Math.exp(-dt * rate));
  }
}

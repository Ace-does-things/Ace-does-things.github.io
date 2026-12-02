// DOM heads-up display. Only writes to the DOM when a value actually changes.
import { KEYBINDS, KEY_NAMES, WARP_LEVELS, PHYSICS_WARP_MAX } from '../config.js';
import { fmtDist, fmtSpeed, fmtTime, clamp, wrapAngle, TAU } from '../core/math.js';
import { trueAt, timeToTrue } from '../core/orbit.js';

const $ = (id) => document.getElementById(id);

export class Hud {
  constructor() {
    this.el = {};
    for (const id of ['hud', 'alt', 'altUnit', 'spd', 'spdLabel', 'vs', 'gf', 'situation', 'met', 'warp', 'orbitBox', 'ap', 'apT', 'pe', 'peT', 'thrFill', 'thr', 'stageLbl', 'fuelFill', 'fuel', 'dv', 'twr', 'hints', 'toasts', 'intro', 'loading', 'loadFill', 'loadText', 'cta', 'help', 'helpGrid', 'pause', 'crash', 'crashTitle', 'crashText']) {
      this.el[id] = $(id);
    }
    this.cache = new Map();
    this.buildHelp();
    this.flameoutShown = new Set();
  }

  set(id, text) {
    if (this.cache.get(id) === text) return;
    this.cache.set(id, text);
    this.el[id].textContent = text;
  }

  setStyle(id, prop, value) {
    const k = `${id}.${prop}`;
    if (this.cache.get(k) === value) return;
    this.cache.set(k, value);
    this.el[id].style[prop] = value;
  }

  buildHelp() {
    const groups = new Map();
    for (const b of KEYBINDS) {
      if (!groups.has(b.group)) groups.set(b.group, []);
      groups.get(b.group).push(b);
    }
    const grid = this.el.helpGrid;
    grid.innerHTML = '';
    for (const [name, binds] of groups) {
      const g = document.createElement('div');
      g.className = 'helpgroup';
      const h = document.createElement('h3');
      h.textContent = name;
      g.appendChild(h);
      for (const b of binds) {
        const row = document.createElement('div');
        row.className = 'helprow';
        const label = document.createElement('span');
        label.textContent = b.label;
        const keys = document.createElement('span');
        keys.className = 'keys';
        const seen = new Set();
        for (const k of b.keys) {
          const n = KEY_NAMES[k] ?? k.replace(/^Key/, '').replace(/^Digit/, '');
          if (seen.has(n)) continue;
          seen.add(n);
          const kb = document.createElement('span');
          kb.className = 'key';
          kb.textContent = n;
          keys.appendChild(kb);
        }
        row.append(label, keys);
        g.appendChild(row);
      }
      grid.appendChild(g);
    }
  }

  setLoading(p, text) {
    this.el.loadFill.style.transform = `scaleX(${p})`;
    if (text) this.el.loadText.textContent = text;
  }

  ready(launched) {
    this.el.loading.hidden = true;
    this.el.hud.hidden = false;
    if (launched) this.hideIntro();
    else this.el.cta.hidden = false;
  }

  hideIntro() {
    this.el.intro.classList.add('gone');
  }

  toggle(id, show) {
    const e = this.el[id];
    e.hidden = show === undefined ? !e.hidden : !show;
    return !e.hidden;
  }

  toast(text, kind = '', ms = 2600) {
    const t = document.createElement('div');
    t.className = `toast ${kind}`;
    t.textContent = text;
    const box = this.el.toasts;
    // Replace an identical toast instead of stacking duplicates
    for (const c of box.children) if (c.textContent === text) c.remove();
    box.appendChild(t);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => t.classList.add('out'), ms);
    setTimeout(() => t.remove(), ms + 450);
  }

  handleEvents(world, events) {
    for (const e of events) {
      switch (e.type) {
        case 'ignite':
          this.hideIntro();
          this.toast('Engines ignited');
          break;
        case 'liftoff':
          this.toast('Liftoff', 'good');
          break;
        case 'stage':
          this.toast('Stage separated');
          this.flameoutShown.clear();
          break;
        case 'flameout': {
          const v = e.vessel;
          const key = `${v.id}:${v.sections.length}`;
          if (v === world.active && !this.flameoutShown.has(key)) {
            this.flameoutShown.add(key);
            this.toast(v.sections.length > 1 ? 'Stage out of fuel. Press Space to separate' : 'Out of fuel', 'warn', 4000);
          }
          break;
        }
        case 'soi':
          if (e.vessel === world.active) this.toast(e.to.type === 'star' ? `Left ${e.from.name}'s gravity, now orbiting ${e.to.name}` : `Entered ${e.to.name}'s gravity`, 'good', 4200);
          break;
        case 'landed':
          if (e.vessel === world.active) this.toast(`Landed at ${e.speed.toFixed(1)} m/s`, 'good', 4000);
          break;
        case 'splashdown':
          if (e.vessel === world.active) this.toast(`Splashdown at ${e.speed.toFixed(1)} m/s`, 'good', 4000);
          break;
        case 'crash':
          if (e.vessel === world.active) {
            this.el.crashTitle.textContent = `${e.vessel.name} was destroyed`;
            this.el.crashText.textContent = e.water
              ? `It hit the water at ${fmtSpeed(e.speed)}.`
              : `It hit the ground at ${fmtSpeed(e.speed)}. Land slower than 9 m/s, engine first.`;
            this.toggle('crash', true);
          }
          break;
        case 'message':
          this.toast(e.text, 'warn');
          break;
      }
    }
  }

  update(world, mode, focusName) {
    const v = world.active;
    if (!v) return;
    const tel = world.telemetry(v);
    this.el.hud.dataset.mode = mode;

    // Altitude
    const a = tel.alt;
    if (Math.abs(a) < 100_000) {
      this.set('alt', Math.round(a).toLocaleString('en-US'));
      this.set('altUnit', 'm');
    } else if (Math.abs(a) < 100_000_000) {
      this.set('alt', (a / 1000).toLocaleString('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 1 }));
      this.set('altUnit', 'km');
    } else {
      this.set('alt', (a / 1e6).toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 }));
      this.set('altUnit', 'Mm');
    }
    this.set('spdLabel', tel.useSurface ? 'Surface speed' : 'Orbital speed');
    this.set('spd', fmtSpeed(tel.useSurface ? tel.surfSpeed : tel.orbSpeed));
    const vs = v.state === 'flying' ? tel.vSpeed : 0;
    this.set('vs', `${vs > 0.5 ? '↑ ' : vs < -0.5 ? '↓ ' : ''}${fmtSpeed(Math.abs(vs))}`);
    this.set('gf', `${(v.state === 'flying' ? v.gForce ?? 0 : 1).toFixed(1)} g`);

    // Status
    this.set('situation', tel.situation);
    if (world.launchTime === null) this.set('met', 'Ready to launch');
    else this.set('met', `T+ ${fmtTime(world.t - world.launchTime)}`);
    const w = world.warp;
    this.el.warp.hidden = w === 1 && !world.paused;
    if (world.paused) this.set('warp', 'Paused');
    else this.set('warp', `${w.toLocaleString('en-US')}×`);
    this.el.warp.classList.toggle('physics', world.warpIndex <= PHYSICS_WARP_MAX && !world.paused);

    // Orbit
    const flying = v.state === 'flying';
    this.el.orbitBox.classList.toggle('dim', !flying);
    if (flying && tel.el) {
      const el = tel.el;
      const b = tel.body;
      const soi = b.parentBody ? b.soi : Infinity;
      if (el.e < 1 && el.ra < soi) {
        this.set('ap', fmtDist(tel.apAlt));
        this.set('apT', `in ${fmtTime(timeToTrue(el, world.t, Math.PI))}`);
      } else {
        this.set('ap', el.e >= 1 ? 'Escape' : 'Beyond SOI');
        this.set('apT', '');
      }
      this.set('pe', fmtDist(tel.peAlt));
      this.set('peT', tel.peAlt > 0 ? `in ${fmtTime(timeToTrue(el, world.t, 0))}` : 'below the surface');
    } else {
      this.set('ap', '–');
      this.set('apT', '');
      this.set('pe', '–');
      this.set('peT', '');
    }

    // Propulsion
    this.setStyle('thrFill', 'transform', `scaleY(${v.throttle.toFixed(3)})`);
    this.set('thr', `${Math.round(v.throttle * 100)}%`);
    const stageNum = 1 + (this.initialStages(v) - v.sections.length);
    this.set('stageLbl', v.ignited ? `Stage ${stageNum} of ${this.initialStages(v)}` : `${v.sections.length} stages ready`);
    const sf = v.stageFuel;
    const frac = sf.capacity > 0 ? sf.fuel / sf.capacity : 0;
    this.setStyle('fuelFill', 'transform', `scaleX(${frac.toFixed(3)})`);
    this.el.fuelFill.classList.toggle('low', frac < 0.15 && frac > 0);
    this.el.fuelFill.classList.toggle('empty', frac <= 0);
    this.set('fuel', `${Math.round(frac * 100)}%`);
    this.set('dv', `${Math.round(v.totalDeltaV).toLocaleString('en-US')} m/s`);
    this.set('twr', tel.twr > 0 ? tel.twr.toFixed(2) : '–');

    // Hints
    const hints = [];
    if (mode === 'map') {
      hints.push(['Tab', `Focus: ${focusName}`]);
      hints.push(['M', 'Back to flight']);
    } else {
      if (v.state !== 'destroyed') {
        if (!v.ignited && this.el.intro.classList.contains('gone')) hints.push(['Space', 'Ignite engines', 'accent']);
        else if (sf.fuel <= 0 && v.sections.length > 1) hints.push(['Space', 'Separate stage', 'accent']);
      }
      hints.push(['M', 'Map']);
    }
    hints.push(['H', 'Controls']);
    const sasOn = v.sas;
    const sig = hints.map((h) => h.join('|')).join(';') + sasOn;
    if (this.cache.get('hints') !== sig) {
      this.cache.set('hints', sig);
      const box = this.el.hints;
      box.innerHTML = '';
      const sas = document.createElement('div');
      sas.className = `hint${sasOn ? ' on' : ''}`;
      sas.innerHTML = `<span class="dot"></span><span>Stability assist ${sasOn ? 'on' : 'off'}</span><span class="key">T</span>`;
      box.appendChild(sas);
      for (const [k, label, cls] of hints) {
        const d = document.createElement('div');
        d.className = 'hint';
        const kb = document.createElement('span');
        kb.className = `key${cls ? ' ' + cls : ''}`;
        kb.textContent = k;
        const sp = document.createElement('span');
        sp.textContent = label;
        d.append(sp, kb);
        box.appendChild(d);
      }
    }
  }

  initialStages(v) {
    return v.stagesTotal ?? v.sections.length;
  }
}

/** Attitude dial: rocket heading vs. the local horizon, plus prograde marker. */
export function drawAttitude(ctx, dpr, cam, world) {
  const v = world.active;
  if (!v || v.state === 'destroyed') return;
  const b = v.frame;
  const W = cam.w;
  const H = cam.h;
  const R = Math.min(58, Math.max(40, W * 0.035));
  const cx = W / 2;
  const cy = H - R - 26;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const up = Math.atan2(v.y, v.x);
  // Dial body
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.clip();
  // Horizon rotates so screen-up is the local "up" the camera uses
  const camUp = cam.angle;
  const horizTilt = -wrapAngle(up - camUp);
  ctx.translate(cx, cy);
  ctx.rotate(horizTilt);
  ctx.fillStyle = 'rgba(64,128,196,0.55)';
  ctx.fillRect(-R, -R, R * 2, R);
  ctx.fillStyle = 'rgba(110,84,56,0.6)';
  ctx.fillRect(-R, 0, R * 2, R);
  ctx.strokeStyle = 'rgba(238,242,245,0.75)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-R, 0);
  ctx.lineTo(R, 0);
  ctx.stroke();
  // Pitch ticks every 30 degrees around the rim
  ctx.strokeStyle = 'rgba(238,242,245,0.45)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86);
    ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = v.sas ? 'rgba(142,230,168,0.8)' : 'rgba(238,242,245,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.stroke();

  const toScreenAng = (worldAng) => -(worldAng + cam.rot);
  // Prograde marker (surface-relative in atmosphere, orbital above)
  const tel = world.telemetry(v);
  if (v.state === 'flying') {
    let vx = v.vx;
    let vy = v.vy;
    if (tel.useSurface) {
      vx += b.omega * v.y;
      vy -= b.omega * v.x;
    }
    if (Math.hypot(vx, vy) > 1) {
      const pa = toScreenAng(Math.atan2(vy, vx));
      const px = cx + Math.cos(pa) * R * 0.62;
      const py = cy + Math.sin(pa) * R * 0.62;
      ctx.strokeStyle = '#8fd3ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, TAU);
      ctx.moveTo(px, py - 6);
      ctx.lineTo(px, py - 11);
      ctx.moveTo(px - 6, py);
      ctx.lineTo(px - 11, py);
      ctx.moveTo(px + 6, py);
      ctx.lineTo(px + 11, py);
      ctx.stroke();
      const ra = pa + Math.PI;
      const rx = cx + Math.cos(ra) * R * 0.62;
      const ry = cy + Math.sin(ra) * R * 0.62;
      ctx.strokeStyle = 'rgba(143,211,255,0.55)';
      ctx.beginPath();
      ctx.arc(rx, ry, 5, 0, TAU);
      ctx.moveTo(rx - 3.5, ry - 3.5);
      ctx.lineTo(rx + 3.5, ry + 3.5);
      ctx.moveTo(rx + 3.5, ry - 3.5);
      ctx.lineTo(rx - 3.5, ry + 3.5);
      ctx.stroke();
    }
  }
  // Rocket needle
  const na = toScreenAng(v.angle);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(na);
  ctx.fillStyle = '#ff5a1f';
  ctx.strokeStyle = 'rgba(4,6,13,0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(R * 0.8, 0);
  ctx.lineTo(-R * 0.25, -5);
  ctx.lineTo(-R * 0.12, 0);
  ctx.lineTo(-R * 0.25, 5);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#eef2f5';
  ctx.beginPath();
  ctx.arc(cx, cy, 2.5, 0, TAU);
  ctx.fill();

  // Pitch readout: degrees above the horizon, and which way it leans
  const tilt = wrapAngle(v.angle - up);
  const pitch = 90 - Math.abs(tilt) * (180 / Math.PI);
  const dirLabel = Math.abs(tilt) < 0.01 ? '' : tilt < 0 ? ' east' : ' west';
  ctx.font = '600 13px Archivo, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(4,6,13,0.7)';
  const label = `Pitch ${pitch.toFixed(0)}°${dirLabel}`;
  ctx.fillText(label, cx + 1, cy + R + 7);
  ctx.fillStyle = '#eef2f5';
  ctx.fillText(label, cx, cy + R + 6);
  ctx.textAlign = 'start';
}

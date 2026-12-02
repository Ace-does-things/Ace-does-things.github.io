// Retro instrument console. Writes to the DOM only when a value changes.
// Segment displays: values use DSEG fonts; each window's unlit "ghost" segments
// are generated from the value's own shape so digits, colons and points line up.
import { KEYBINDS, KEY_NAMES, PHYSICS_WARP_MAX } from '../config.js';
import { fmtSpeed, clamp, wrapAngle, TAU } from '../core/math.js';
import { timeToTrue, elementsFromState, trueAtRadius, trueAt } from '../core/orbit.js';

const $ = (id) => document.getElementById(id);
const STATUS_WIDTH = 20;

/** h:mm:ss style with fixed hour digits, clamped. */
function hms(s, hourDigits = 2) {
  if (!isFinite(s) || s < 0) return '-'.repeat(hourDigits) + ':--:--';
  const max = 10 ** hourDigits - 1;
  const h = Math.min(max, Math.floor(s / 3600));
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  return `${String(h).padStart(hourDigits, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export class Hud {
  constructor() {
    this.el = {};
    for (const id of ['hud', 'situation', 'sitGhost', 'message', 'msgGhost', 'clkY', 'clkD', 'clkT', 'met', 'warp', 'mapctl', 'btnShip', 'focusName', 'focusGhost', 'console', 'throttleSlot', 'lever', 'thr', 'stageBtn', 'stageLegend', 'stageNum', 'needle', 'dv', 'twr', 'alt', 'uM', 'uKM', 'uMM', 'spdLabel', 'spd', 'vs', 'gf', 'fdai', 'pitch', 'ap', 'apT', 'pe', 'peT', 'annunciators', 'intro', 'loading', 'ledbar', 'loadText', 'cta', 'help', 'helpGrid', 'pause', 'crash', 'crashTitle', 'crashText']) {
      this.el[id] = $(id);
    }
    this.cache = new Map();
    this.ann = {};
    for (const a of this.el.annunciators.querySelectorAll('.ann')) this.ann[a.dataset.k] = a;
    this.fdaiCtx = this.el.fdai.getContext('2d');
    this.buildHelp();
    this.flameoutShown = new Set();
    this.msg = { text: '', until: 0, offset: 0, lastStep: 0 };
    for (let i = 0; i < 20; i++) this.el.ledbar.appendChild(document.createElement('i'));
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

  setClass(el, cls) {
    if (el.className !== cls) el.className = cls;
  }

  /** 7-segment window: right-aligned in `width` digit cells. */
  seg(id, text, width) {
    const cells = text.replace(/[.:]/g, '').length;
    const pad = Math.max(0, width - cells);
    const value = '!'.repeat(pad) + text;
    if (this.cache.get(id) === value) return;
    this.cache.set(id, value);
    const el = this.el[id];
    el.textContent = value;
    const ghost = el.previousElementSibling;
    if (ghost && ghost.classList.contains('ghost')) ghost.textContent = value.replace(/[^.:]/g, '8');
  }

  /** 14-segment text line, left-aligned, `width` cells. */
  seg14(id, ghostId, text, width = STATUS_WIDTH) {
    const clean = text.toUpperCase().replace(/[^A-Z0-9 \-./]/g, '').slice(0, width);
    const value = clean.replace(/ /g, '!').padEnd(width, '!');
    if (this.cache.get(id) === value) return;
    this.cache.set(id, value);
    this.el[id].textContent = value;
    this.el[ghostId].textContent = '~'.repeat(width);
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
          kb.className = 'kbd';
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
    const leds = this.el.ledbar.children;
    const n = Math.round(p * leds.length);
    for (let i = 0; i < leds.length; i++) leds[i].classList.toggle('on', i < n);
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

  get introVisible() {
    return !this.el.intro.classList.contains('gone');
  }

  toggle(id, show) {
    const e = this.el[id];
    e.hidden = show === undefined ? !e.hidden : !show;
    return !e.hidden;
  }

  /** Show a message on the amber line of the status display. */
  toast(text, kind = '', ms = 3200) {
    this.msg = { text: text.toUpperCase().replace(/[^A-Z0-9 \-./]/g, ''), until: performance.now() + ms + Math.max(0, text.length - STATUS_WIDTH) * 180, offset: 0, lastStep: performance.now() + 900, kind };
  }

  handleEvents(world, events) {
    for (const e of events) {
      switch (e.type) {
        case 'ignite':
          this.hideIntro();
          this.toast('Ignition');
          break;
        case 'liftoff':
          this.toast('Liftoff');
          break;
        case 'stage':
          this.toast('Stage separation');
          this.flameoutShown.clear();
          break;
        case 'flameout': {
          const v = e.vessel;
          const key = `${v.id}:${v.sections.length}`;
          if (v === world.active && !this.flameoutShown.has(key)) {
            this.flameoutShown.add(key);
            this.toast(v.sections.length > 1 ? 'Stage dry - press space to separate' : 'Propellant depleted', 'warn', 4200);
          }
          break;
        }
        case 'soi':
          if (e.vessel === world.active) this.toast(e.to.type === 'star' ? `Left ${e.from.name} SOI` : `Entered ${e.to.name} SOI`, 'good', 4200);
          break;
        case 'landed':
          if (e.vessel === world.active) this.toast(`Touchdown ${e.speed.toFixed(1)} m/s`, 'good', 4200);
          break;
        case 'splashdown':
          if (e.vessel === world.active) this.toast(`Splashdown ${e.speed.toFixed(1)} m/s`, 'good', 4200);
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

  updateMessage(now) {
    const m = this.msg;
    if (!m.text || now > m.until) {
      this.seg14('message', 'msgGhost', '');
      return;
    }
    let shown = m.text;
    if (m.text.length > STATUS_WIDTH) {
      if (now - m.lastStep > 170) {
        m.offset = Math.min(m.offset + 1, m.text.length - STATUS_WIDTH);
        m.lastStep = now;
      }
      shown = m.text.slice(m.offset, m.offset + STATUS_WIDTH);
    }
    this.seg14('message', 'msgGhost', shown);
  }

  /** Verda calendar from the home body: solar day and year length. */
  calendar(world) {
    const home = world.system.bodies.find((b) => b.launchpads) ?? world.system.bodies[1];
    if (!this._cal) {
      const sid = Math.abs(TAU / home.omega);
      const year = home.el.period;
      const solar = (sid * year) / (year - sid);
      this._cal = { day: solar, year };
    }
    const t = Math.max(0, world.t);
    const y = Math.floor(t / this._cal.year);
    const inYear = t - y * this._cal.year;
    const d = Math.floor(inYear / this._cal.day);
    const tod = inYear - d * this._cal.day;
    return { year: y + 1, day: d + 1, tod };
  }

  update(world, mode, focusName, freeLook, now = performance.now()) {
    const v = world.active;
    if (!v) return;
    // Lever, attitude ball and message scroll run every frame; readouts at ~15 Hz.
    this.setStyle('lever', 'transform', `translateY(${((1 - v.throttle) * 102).toFixed(1)}px)`);
    this.updateMessage(now);
    const tel = world.telemetry(v);
    this.drawFdai(world, v, tel);
    if (now - (this.lastReadout ?? 0) < 66) return;
    this.lastReadout = now;
    this.el.hud.dataset.mode = mode;

    // Status display
    this.seg14('situation', 'sitGhost', tel.status);

    // Clocks
    const cal = this.calendar(world);
    this.seg('clkY', String(cal.year).padStart(2, '0'), 2);
    this.seg('clkD', String(cal.day).padStart(3, '0'), 3);
    this.seg('clkT', hms(cal.tod, 2), 6);
    this.seg('met', world.launchTime === null ? '000:00:00' : hms(world.t - world.launchTime, 3), 7);
    this.seg('warp', world.paused ? '0' : String(world.warp), 6);

    // Map controls
    this.seg14('focusName', 'focusGhost', freeLook ? 'Free look' : focusName, 14);
    this.setClass(this.el.btnShip, `pushbtn wide${freeLook || focusName !== v.name ? ' amberlit' : ''}`);

    // Throttle
    this.seg('thr', String(Math.round(v.throttle * 100)), 3);

    // Stage button + number
    const sf = v.stageFuel;
    const frac = sf.capacity > 0 ? sf.fuel / sf.capacity : 0;
    const total = v.stagesTotal ?? v.sections.length;
    const stageNum = 1 + (total - v.sections.length);
    const destroyed = v.state === 'destroyed';
    let legend = 'Stage';
    let btn = 'pushbtn big';
    if (!destroyed) {
      if (!v.ignited) {
        legend = 'Ignite';
        btn += ' lit pulse';
      } else if (v.sections.length > 1) {
        btn += frac <= 0 ? ' lit pulse' : ''; // lights up when the current stage runs dry
      }
    }
    this.set('stageLegend', legend);
    this.setClass(this.el.stageBtn, btn);
    this.seg('stageNum', `${v.ignited ? stageNum : 0}-${total}`, 2);

    // Propellant
    this.setStyle('needle', 'transform', `rotate(${(-90 + frac * 180).toFixed(1)}deg)`);
    this.seg('dv', String(Math.min(99999, Math.round(v.totalDeltaV))), 5);
    this.seg('twr', tel.twr > 0 ? Math.min(99.9, tel.twr).toFixed(2) : '-.--', 3);

    // Altitude
    const a = tel.alt;
    let altText;
    let unit;
    if (Math.abs(a) < 100_000) {
      altText = String(Math.round(a));
      unit = 'uM';
    } else if (Math.abs(a) < 100_000_000) {
      altText = (a / 1000).toFixed(1);
      unit = 'uKM';
    } else {
      altText = (a / 1e6).toFixed(1);
      unit = 'uMM';
    }
    this.seg('alt', altText, 7);
    for (const u of ['uM', 'uKM', 'uMM']) this.setClass(this.el[u], u === unit ? 'unit on' : 'unit');

    this.set('spdLabel', tel.useSurface ? 'Surface' : 'Orbital');
    this.seg('spd', String(Math.min(99999, Math.round(tel.useSurface ? tel.surfSpeed : tel.orbSpeed))), 5);
    const vs = v.state === 'flying' ? tel.vSpeed : 0;
    this.seg('vs', String(clamp(Math.round(vs), -9999, 99999)), 5);
    this.seg('gf', (v.state === 'flying' ? v.gForce ?? 0 : 1).toFixed(1), 3);

    // Orbit
    const flying = v.state === 'flying' && tel.el;
    if (flying) {
      const el = tel.el;
      const b = tel.body;
      const soi = b.parentBody ? b.soi : Infinity;
      if (el.e < 1 && el.ra < soi) {
        this.seg('ap', (tel.apAlt / 1000).toFixed(1), 7);
        this.seg('apT', hms(timeToTrue(el, world.t, Math.PI), 2), 6);
      } else {
        this.seg('ap', '-------', 7);
        this.seg('apT', '--:--:--', 6);
      }
      this.seg('pe', (tel.peAlt / 1000).toFixed(1), 7);
      this.seg('peT', tel.peAlt > 0 ? hms(timeToTrue(el, world.t, 0), 2) : '--:--:--', 6);
    } else {
      for (const id of ['ap', 'pe']) this.seg(id, '-------', 7);
      for (const id of ['apT', 'peT']) this.seg(id, '--:--:--', 6);
    }

    // Annunciators
    const b = tel.body;
    const inAtmo = v.state === 'flying' && b.atmosphere && tel.alt < b.atmosphere.height;
    let impactSoon = false;
    if (v.state === 'flying' && tel.el && tel.el.rp < b.radius && tel.vSpeed < -30) {
      const ni = trueAtRadius(tel.el, b.radius);
      if (!isNaN(ni)) {
        const nu = trueAt(tel.el, world.t);
        if (nu < -ni) impactSoon = timeToTrue(tel.el, world.t, -ni) < 15 && !v.thrusting;
      }
    }
    const A = (k, cls, text) => {
      const el = this.ann[k];
      this.setClass(el, `ann${cls ? ' ' + cls : ''}`);
      if (text && el.firstChild.textContent !== text) el.firstChild.textContent = text;
    };
    A('engine', v.thrusting ? 'green' : '');
    A('sas', v.sas && !destroyed ? 'green' : '');
    A('stage', !destroyed && (!v.ignited || (v.sections.length > 1 && frac <= 0)) ? 'amber blink' : '');
    A('fuel', v.ignited && frac < 0.15 && !destroyed ? 'amber' : '');
    A('atmo', inAtmo ? 'green' : '');
    A('orbit', tel.status.startsWith('ORBIT') ? 'green' : '');
    if (world.paused) A('warp', 'amber blink', 'Hold');
    else A('warp', world.warp > 1 ? (world.warpIndex > PHYSICS_WARP_MAX ? 'amber' : 'green') : '', 'Warp');
    A('alarm', destroyed || impactSoon ? 'red blink' : '');
  }

  /** Flight director attitude indicator: the ball turns, the vehicle symbol stays put. */
  drawFdai(world, v, tel) {
    const c = this.el.fdai;
    const ctx = this.fdaiCtx;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const S = 104;
    if (c.width !== S * dpr) {
      c.width = S * dpr;
      c.height = S * dpr;
    }
    const R = S / 2;
    ctx.setTransform(dpr, 0, 0, dpr, R * dpr, R * dpr);
    ctx.clearRect(-R, -R, S, S);
    const up = Math.atan2(v.y, v.x);
    const tilt = wrapAngle(v.angle - up);
    const pitchDeg = 90 - (Math.abs(tilt) * 180) / Math.PI;
    this.seg('pitch', String(Math.round(pitchDeg)), 3);

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.clip();
    ctx.rotate(tilt);
    // Sky (light) and ground (black), shaded like a sphere
    const sky = ctx.createLinearGradient(0, -R, 0, 0);
    sky.addColorStop(0, '#9a9a94');
    sky.addColorStop(1, '#e4e2da');
    ctx.fillStyle = sky;
    ctx.fillRect(-R, -R, S, R);
    const gnd = ctx.createLinearGradient(0, 0, 0, R);
    gnd.addColorStop(0, '#2a2a2a');
    gnd.addColorStop(1, '#0a0a0a');
    ctx.fillStyle = gnd;
    ctx.fillRect(-R, 0, S, R);
    // Pitch ladder across the ball
    ctx.lineWidth = 1;
    for (let d = -60; d <= 60; d += 30) {
      if (d === 0) continue;
      const y = -(d / 90) * R * 0.95;
      ctx.strokeStyle = d > 0 ? 'rgba(20,20,20,0.6)' : 'rgba(230,230,220,0.5)';
      ctx.beginPath();
      ctx.moveTo(-R * 0.32, y);
      ctx.lineTo(R * 0.32, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#f0731c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-R, 0);
    ctx.lineTo(R, 0);
    ctx.stroke();
    ctx.restore();

    // Sphere shading
    const sh = ctx.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R);
    sh.addColorStop(0, 'rgba(255,255,255,0.18)');
    sh.addColorStop(0.7, 'rgba(0,0,0,0)');
    sh.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.fill();

    // Prograde marker on the ball
    if (v.state === 'flying') {
      const b = v.frame;
      let vx = v.vx;
      let vy = v.vy;
      if (tel.useSurface) {
        vx += b.omega * v.y;
        vy -= b.omega * v.x;
      }
      if (Math.hypot(vx, vy) > 1) {
        const th = Math.atan2(vy, vx) - v.angle + Math.PI / 2;
        const px = Math.cos(th) * R * 0.62;
        const py = -Math.sin(th) * R * 0.62;
        ctx.strokeStyle = '#9bff7a';
        ctx.shadowColor = 'rgba(155,255,122,0.8)';
        ctx.shadowBlur = 4;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, TAU);
        ctx.moveTo(px, py - 5);
        ctx.lineTo(px, py - 9);
        ctx.moveTo(px - 5, py);
        ctx.lineTo(px - 9, py);
        ctx.moveTo(px + 5, py);
        ctx.lineTo(px + 9, py);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }

    // Fixed vehicle symbol (points at the nose)
    ctx.fillStyle = '#f0731c';
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -R * 0.42);
    ctx.lineTo(6, -6);
    ctx.lineTo(R * 0.36, 4);
    ctx.lineTo(6, 2);
    ctx.lineTo(0, 8);
    ctx.lineTo(-6, 2);
    ctx.lineTo(-R * 0.36, 4);
    ctx.lineTo(-6, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Index pointer at the top of the bezel
    ctx.fillStyle = '#ece7da';
    ctx.beginPath();
    ctx.moveTo(0, -R + 1);
    ctx.lineTo(-4, -R + 8);
    ctx.lineTo(4, -R + 8);
    ctx.fill();
  }
}

// Entry point: wires input -> sim -> renderers -> HUD, and runs the frame loop.
import { World } from './sim/world.js';
import { SYSTEM } from './data/system.js';
import { DEFAULT_ROCKET } from './data/rockets.js';
import { PHYSICS, CAMERA, VERSION } from './config.js';
import { Input } from './core/input.js';
import { loadSave, writeSave, clearSave } from './core/save.js';
import { clamp, lerp } from './core/math.js';
import { Camera } from './render/camera.js';
import { SceneRenderer } from './render/scene.js';
import { MapRenderer } from './render/map.js';
import { Hud } from './ui/hud.js';
import { loadTextures, TEX_URLS, TEX } from './render/assets.js';

const canvas = document.getElementById('view');
const ctx = canvas.getContext('2d', { alpha: false });
const input = new Input(window);
const hud = new Hud();
const scene = new SceneRenderer(ctx);
const mapView = new MapRenderer(ctx, scene);
const cam = new Camera();
const mapCam = new Camera();

let world = null;
let mode = 'flight';
let focusIndex = 0; // map focus: 0 vessel, 1 its body, 2 the star, -1 free look (dragged)
let revertArmed = 0;
let introOffset = 0;
let lastSave = 0;
let orbitAnnounced = false;
let fpsAvg = 60;
let consoleH = 0;
let zoomAnchor = null; // screen point the map zoom stays pinned to
const drag = { on: false, x: 0, y: 0, moved: false };

function newWorld() {
  const w = new World(SYSTEM);
  w.spawnOnPad(DEFAULT_ROCKET, 'verda', 'lc1');
  return w;
}

function bootWorld() {
  const save = loadSave();
  if (save) {
    try {
      const w = World.deserialize(SYSTEM, save);
      if (w.active && w.active.state !== 'destroyed') return { w, resumed: true };
    } catch (e) {
      console.warn('Ignoring unreadable save', e);
    }
  }
  return { w: newWorld(), resumed: false };
}

/** Scale the console to fit the window, then size the canvas and cameras around it. */
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  const root = document.documentElement;
  const inner = document.querySelector('.console-inner');
  root.style.setProperty('--ui-zoom', '1');
  const natural = inner.offsetWidth;
  const naturalH = inner.offsetHeight;
  const z = clamp(Math.min((W - 12) / natural, (H * 0.3) / naturalH), 0.45, 1);
  root.style.setProperty('--ui-zoom', z.toFixed(3));
  consoleH = document.getElementById('console').getBoundingClientRect().height;
  root.style.setProperty('--console-h', `${Math.round(consoleH)}px`);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  cam.resize(W, H, consoleH);
  mapCam.resize(W, H, consoleH);
  scene.resize(W, H, dpr);
}

function revert() {
  clearSave();
  world = newWorld();
  scene.particles.n = 0;
  scene.particles.frame = null;
  scene.heat.clear();
  scene.armRetract = 0;
  hud.toggle('crash', false);
  hud.el.intro.classList.remove('gone');
  hud.el.cta.hidden = false;
  orbitAnnounced = false;
  mode = 'flight';
  cam.targetZoom = CAMERA.flightZoomDefault;
  snapCamera();
  hud.toast('Reverted to launch');
}

function focusTarget() {
  const v = world.active;
  if (focusIndex < 0) return { x: mapCam.x, y: mapCam.y, name: 'Free look', body: v.frame, free: true };
  const opts = [v, v.frame, world.system.root];
  const t = opts[focusIndex % opts.length];
  if (t === v) return { x: v.frame.x + v.x, y: v.frame.y + v.y, name: v.name, body: v.frame };
  return { x: t.x, y: t.y, name: t.name, body: t };
}

function snapCamera() {
  const v = world.active;
  cam.x = v.frame.x + v.x;
  cam.y = v.frame.y + v.y;
  cam.angle = Math.atan2(v.y, v.x);
  cam.zoom = cam.targetZoom;
}

function returnToShip() {
  focusIndex = 0;
  zoomAnchor = null;
  const v = world.active;
  mapCam.targetZoom = (Math.min(cam.w, cam.h) * 0.5) / (v.frame.radius * 2.6);
}

function stageNow() {
  world.stage();
  hud.hideIntro();
}

// ------------------------------------------------------------------ pointer

canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'map' || e.button !== 0) return;
  drag.on = true;
  drag.moved = false;
  drag.x = e.clientX;
  drag.y = e.clientY;
  canvas.setPointerCapture(e.pointerId);
  canvas.classList.add('grabbing');
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag.on) return;
  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < 3) return;
  drag.moved = true;
  drag.x = e.clientX;
  drag.y = e.clientY;
  focusIndex = -1;
  zoomAnchor = null;
  const off = mapCam.screenToWorldOffset(dx, dy, { x: 0, y: 0 });
  mapCam.x -= off.x;
  mapCam.y -= off.y;
});
const endDrag = () => {
  drag.on = false;
  canvas.classList.remove('grabbing');
};
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

document.getElementById('btnShip').addEventListener('click', returnToShip);
document.getElementById('stageBtn').addEventListener('click', (e) => {
  e.currentTarget.blur();
  stageNow();
});

// Drag the throttle lever with the mouse
const slot = document.getElementById('throttleSlot');
function throttleFromPointer(e) {
  const r = slot.getBoundingClientRect();
  const t = 1 - (e.clientY - r.top - 8 * (r.height / 118)) / (r.height * (102 / 118));
  const v = world.active;
  if (v && v.controllable && v.state !== 'destroyed') v.throttle = clamp(t, 0, 1);
}
slot.addEventListener('pointerdown', (e) => {
  slot.setPointerCapture(e.pointerId);
  throttleFromPointer(e);
  const move = (ev) => throttleFromPointer(ev);
  const up = () => {
    slot.removeEventListener('pointermove', move);
    slot.removeEventListener('pointerup', up);
  };
  slot.addEventListener('pointermove', move);
  slot.addEventListener('pointerup', up);
});

// ------------------------------------------------------------------ input

function handleInput(dt) {
  const v = world.active;

  if (input.pressed('help')) {
    const open = hud.toggle('help');
    if (open) hud.toggle('pause', false);
  }
  if (input.pressed('pause')) {
    if (!hud.el.help.hidden) hud.toggle('help', false);
    else {
      world.paused = !world.paused;
      hud.toggle('pause', world.paused);
    }
  }
  if (input.pressed('map')) {
    mode = mode === 'flight' ? 'map' : 'flight';
    canvas.classList.toggle('grab', mode === 'map');
    if (mode === 'map') {
      focusIndex = 0;
      zoomAnchor = null;
      const R = v.frame.radius;
      mapCam.targetZoom = (Math.min(cam.w, cam.h) * 0.5) / (R * 2.6);
      mapCam.zoom = mapCam.targetZoom;
      const f = focusTarget();
      mapCam.x = f.x;
      mapCam.y = f.y;
      mapCam.angle = cam.angle;
    }
  }
  if (mode === 'map' && input.pressed('focus')) {
    focusIndex = focusIndex < 0 ? 0 : (focusIndex + 1) % 3;
    zoomAnchor = null;
    const f = focusTarget();
    const span = focusIndex === 2 ? world.system.bodies[1].el.a * 2.6 : f.body.radius * 2.6;
    mapCam.targetZoom = (Math.min(cam.w, cam.h) * 0.5) / span;
  }
  if (mode === 'map' && input.pressed('returnShip')) returnToShip();

  // Zoom
  const c = mode === 'map' ? mapCam : cam;
  if (input.held('zoomIn')) c.targetZoom *= Math.pow(CAMERA.zoomStep, dt * 36);
  if (input.held('zoomOut')) c.targetZoom /= Math.pow(CAMERA.zoomStep, dt * 36);
  if (input.wheel) {
    c.targetZoom /= Math.pow(CAMERA.zoomStep, input.wheel * 2.2);
    // In free look the map zooms toward the cursor
    if (mode === 'map' && focusIndex < 0) zoomAnchor = { x: input.mouseX, y: input.mouseY };
  }

  // Time warp
  if (input.pressed('warpUp')) world.setWarp(world.warpIndex + 1);
  if (input.pressed('warpDown')) world.setWarp(world.warpIndex - 1);
  if (input.pressed('warpStop')) world.setWarp(0);

  // Revert (press twice)
  if (input.pressed('revert')) {
    const now = performance.now();
    if (now - revertArmed < 2500 || v.state === 'destroyed') {
      revert();
      return;
    }
    revertArmed = now;
    hud.toast('Press R again to revert', 'warn', 2400);
  }

  if (world.paused || !v || v.state === 'destroyed' || !v.controllable) {
    world.controls.rotate = 0;
    return;
  }

  if (input.pressed('stage')) stageNow();
  if (input.held('throttleUp')) v.throttle = clamp(v.throttle + PHYSICS.throttleRate * dt, 0, 1);
  if (input.held('throttleDown')) v.throttle = clamp(v.throttle - PHYSICS.throttleRate * dt, 0, 1);
  if (input.pressed('throttleFull')) v.throttle = 1;
  if (input.pressed('throttleCut')) v.throttle = 0;
  world.controls.rotate = (input.held('rotateRight') ? 1 : 0) - (input.held('rotateLeft') ? 1 : 0);
  if (input.pressed('sas')) {
    v.sas = !v.sas;
    hud.toast(v.sas ? 'SAS on' : 'SAS off');
  }
}

// ------------------------------------------------------------------ camera

function updateCameras(dt) {
  const v = world.active;
  const vx = v.frame.x + v.x;
  const vy = v.frame.y + v.y;
  const b = v.frame;
  // Flight camera: follow the craft, keep the local horizon level.
  if (b.type !== 'star') cam.easeAngle(Math.atan2(v.y, v.x), dt, v.state === 'flying' ? 5 : 20);
  cam.ease(dt);
  // Shift the view so the rocket sits right of the title before launch.
  const wantOffset = hud.introVisible ? Math.min(cam.w * 0.16, 260) : 0;
  introOffset = lerp(introOffset, wantOffset, 1 - Math.exp(-dt * 3));
  cam.prepare();
  const off = cam.screenToWorldOffset(-introOffset, -cam.h * 0.03, { x: 0, y: 0 });
  cam.x = vx + off.x;
  cam.y = vy + off.y;
  if (scene.shake > 0.01) {
    const k = (scene.shake * 5) / cam.zoom;
    cam.x += (Math.random() - 0.5) * k;
    cam.y += (Math.random() - 0.5) * k;
    scene.shake *= Math.exp(-dt * 5);
  }
  cam.prepare();

  if (mode === 'map') {
    if (focusIndex >= 0) {
      const f = focusTarget();
      const k = 1 - Math.exp(-dt * 8);
      mapCam.x += (f.x - mapCam.x) * k;
      mapCam.y += (f.y - mapCam.y) * k;
    }
    mapCam.easeAngle(Math.PI / 2, dt, 4);
    mapCam.prepare();
    if (zoomAnchor) {
      // Keep the world point under the cursor fixed while the zoom eases.
      const before = mapCam.screenToWorld(zoomAnchor.x, zoomAnchor.y, { x: 0, y: 0 });
      mapCam.ease(dt, CAMERA.mapZoomMin, CAMERA.mapZoomMax);
      mapCam.prepare();
      const after = mapCam.screenToWorld(zoomAnchor.x, zoomAnchor.y, { x: 0, y: 0 });
      mapCam.x += before.x - after.x;
      mapCam.y += before.y - after.y;
      if (Math.abs(Math.log(mapCam.zoom / mapCam.targetZoom)) < 0.002) zoomAnchor = null;
    } else {
      mapCam.ease(dt, CAMERA.mapZoomMin, CAMERA.mapZoomMax);
    }
    mapCam.prepare();
  }
}

// ------------------------------------------------------------------ loop

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, PHYSICS.maxFrameDt);
  last = now;
  fpsAvg = lerp(fpsAvg, 1 / Math.max(dt, 1e-3), 0.05);

  handleInput(dt);
  const t0 = world.t;
  world.update(dt);
  const gameDt = world.t - t0;

  const events = world.events.splice(0);
  scene.handleEvents(world, events);
  hud.handleEvents(world, events);

  updateCameras(dt);
  if (mode === 'flight') {
    scene.draw(world, cam, dt, gameDt);
  } else {
    scene.emitExhaust(world, gameDt, dt);
    mapView.draw(world, mapCam);
  }
  const f = focusTarget();
  hud.update(world, mode, f.name, !!f.free, now);

  // Orbit reached?
  const v = world.active;
  if (!orbitAnnounced && v.state === 'flying') {
    const tel = world.telemetry(v);
    if (tel.situation.startsWith('Orbiting')) {
      orbitAnnounced = true;
      hud.toast(`Orbit achieved - periapsis ${Math.round(tel.peAlt / 1000)} km`, 'good', 5000);
    }
  }

  // Autosave every few seconds
  if (now - lastSave > 4000) {
    lastSave = now;
    if (v.state === 'destroyed') clearSave();
    else writeSave(world.serialize());
  }

  input.endFrame();
  window.__ascent = { world, cam, mapCam, mode, fps: fpsAvg, version: VERSION };
  window.__ascentScene = scene;
  window.__ascentTex = TEX;
  requestAnimationFrame(frame);
}

/** Painted-metal grain for the panels, rendered once as a PNG tile. */
function makePanelNoise() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const img = g.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random();
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v > 0.5 ? 255 : 0;
    img.data[i + 3] = Math.abs(v - 0.5) * 34;
  }
  g.putImageData(img, 0, 0);
  document.documentElement.style.setProperty('--noise', `url(${c.toDataURL('image/png')})`);
}

async function start() {
  makePanelNoise();
  await loadTextures();
  // Powder-coat grain from a real material scan replaces the generated noise
  document.documentElement.style.setProperty('--panel-tex', `url(${TEX_URLS.panel})`);
  const { w, resumed } = bootWorld();
  world = w;
  try {
    await Promise.all([document.fonts.load('600 16px Archivo'), document.fonts.load('700 16px DSEG7'), document.fonts.load('700 16px DSEG14')]);
  } catch {
    /* fall back to system fonts */
  }
  hud.el.hud.hidden = false; // the console powers up during the systems check
  resize();
  window.addEventListener('resize', resize);
  // The console's height settles once its displays fill in; keep the view centered above it.
  new ResizeObserver(() => {
    const h = document.getElementById('console').getBoundingClientRect().height;
    if (Math.abs(h - consoleH) > 0.5) resize();
  }).observe(document.getElementById('console'));
  snapCamera();
  await scene.init(world, (p) => hud.setLoading(p));
  hud.ready(world.launchTime !== null);
  resize();
  if (resumed && world.launchTime !== null) hud.toast('Resumed last flight', '', 4200);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && world.active.state !== 'destroyed') writeSave(world.serialize());
  });
  window.addEventListener('beforeunload', () => {
    if (world.active.state !== 'destroyed') writeSave(world.serialize());
  });
  last = performance.now();
  requestAnimationFrame(frame);
}

start();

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
import { Hud, drawAttitude } from './ui/hud.js';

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
let focusIndex = 0; // map focus: 0 vessel, 1 its body, 2 the star
let revertArmed = 0;
let introOffset = 0;
let lastSave = 0;
let orbitAnnounced = false;
let running = false;
let fpsAvg = 60;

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

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  cam.resize(W, H);
  mapCam.resize(W, H);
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
    if (mode === 'map') {
      focusIndex = 0;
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
    focusIndex = (focusIndex + 1) % 3;
    const f = focusTarget();
    const span = focusIndex === 2 ? world.system.bodies[1].el.a * 2.6 : f.body.radius * 2.6;
    mapCam.targetZoom = (Math.min(cam.w, cam.h) * 0.5) / span;
  }

  // Zoom
  const c = mode === 'map' ? mapCam : cam;
  if (input.held('zoomIn')) c.targetZoom *= Math.pow(CAMERA.zoomStep, dt * 36);
  if (input.held('zoomOut')) c.targetZoom /= Math.pow(CAMERA.zoomStep, dt * 36);
  if (input.wheel) c.targetZoom /= Math.pow(CAMERA.zoomStep, input.wheel * 2.2);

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
    hud.toast('Press R again to revert to launch', 'warn', 2400);
  }

  if (world.paused || !v || v.state === 'destroyed' || !v.controllable) {
    world.controls.rotate = 0;
    return;
  }

  if (input.pressed('stage')) {
    world.stage();
    hud.hideIntro();
  }
  if (input.held('throttleUp')) v.throttle = clamp(v.throttle + PHYSICS.throttleRate * dt, 0, 1);
  if (input.held('throttleDown')) v.throttle = clamp(v.throttle - PHYSICS.throttleRate * dt, 0, 1);
  if (input.pressed('throttleFull')) v.throttle = 1;
  if (input.pressed('throttleCut')) v.throttle = 0;
  world.controls.rotate = (input.held('rotateRight') ? 1 : 0) - (input.held('rotateLeft') ? 1 : 0);
  if (input.pressed('sas')) {
    v.sas = !v.sas;
    hud.toast(v.sas ? 'Stability assist on' : 'Stability assist off');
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
  const wantOffset = hud.el.intro.classList.contains('gone') ? 0 : Math.min(cam.w * 0.16, 260);
  introOffset = lerp(introOffset, wantOffset, 1 - Math.exp(-dt * 3));
  cam.prepare();
  const off = cam.screenToWorldOffset(-introOffset, -cam.h * 0.04, { x: 0, y: 0 });
  cam.x = vx + off.x;
  cam.y = vy + off.y;
  if (scene.shake > 0.01) {
    const k = scene.shake * 5 / cam.zoom;
    cam.x += (Math.random() - 0.5) * k;
    cam.y += (Math.random() - 0.5) * k;
    scene.shake *= Math.exp(-dt * 5);
  }
  cam.prepare();

  if (mode === 'map') {
    const f = focusTarget();
    const k = 1 - Math.exp(-dt * 8);
    mapCam.x += (f.x - mapCam.x) * k;
    mapCam.y += (f.y - mapCam.y) * k;
    mapCam.easeAngle(Math.PI / 2, dt, 4);
    mapCam.ease(dt, CAMERA.mapZoomMin, CAMERA.mapZoomMax);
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
    drawAttitude(ctx, scene.dpr, cam, world);
  } else {
    scene.emitExhaust(world, gameDt, dt);
    mapView.draw(world, mapCam);
  }
  hud.update(world, mode, focusTarget().name);

  // Orbit reached?
  const v = world.active;
  if (!orbitAnnounced && v.state === 'flying') {
    const tel = world.telemetry(v);
    if (tel.situation.startsWith('Orbiting')) {
      orbitAnnounced = true;
      hud.toast(`You're in orbit. Periapsis ${Math.round(tel.peAlt / 1000)} km`, 'good', 5000);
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
  requestAnimationFrame(frame);
}

async function start() {
  resize();
  window.addEventListener('resize', resize);
  const { w, resumed } = bootWorld();
  world = w;
  snapCamera();
  try {
    await document.fonts.load('600 16px Archivo');
  } catch {
    /* fall back to system font */
  }
  await scene.init(world, (p) => hud.setLoading(p));
  hud.ready(world.launchTime !== null);
  if (resumed && world.launchTime !== null) hud.toast('Resumed your last flight. Press R twice to revert', '', 4200);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && world.active.state !== 'destroyed') writeSave(world.serialize());
  });
  window.addEventListener('beforeunload', () => {
    if (world.active.state !== 'destroyed') writeSave(world.serialize());
  });
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}

start();

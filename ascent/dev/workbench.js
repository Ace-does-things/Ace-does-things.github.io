// Parts workbench: renders the game's real part code large, with controls and the
// reference sheet beside it. Bundled into dist/workbench.html by tools/build-workbench.mjs.
import { Vessel } from '../src/sim/vessel.js';
import { drawVessel } from '../src/render/rocket.js';
import { ROCKETS } from '../src/data/rockets.js';
import { PARTS } from '../src/data/parts.js';
import { DOCK_SIZES } from '../src/data/docking.js';
import { rng } from '../src/core/math.js';
import { REVISIONS } from './revisions.js';

const ITEMS = [
  { id: 'capsule', label: 'Capsule', spec: ['capsule-mk1'], ref: 'capsules' },
  { id: 'fl400', label: 'FL-400', spec: ['tank-fl400'], ref: 'tanks' },
  { id: 'fl1600', label: 'FL-1600', spec: ['tank-fl1600'], ref: 'tanks' },
  { id: 'spark', label: 'Spark', spec: ['engine-spark'], ref: 'engines' },
  { id: 'heron', label: 'Heron', spec: ['engine-heron'], ref: 'engines' },
  {
    id: 'mounts',
    label: 'Engine mounts',
    group: [
      { spec: ['tank-fl400', 'engine-spark'], label: 'Spark under FL-400' },
      { spec: ['tank-fl400', 'engine-heron'], label: 'Heron under FL-400' },
    ],
    note: 'Engines where they meet the tank above, as they sit on the rocket.',
    ref: null,
  },
  { id: 'decoupler', label: 'Decoupler', spec: ['decoupler-td12'], ref: 'misc' },
  { id: 'fins', label: 'Fins', spec: [{ part: 'tank-fl400', radial: 'fins-delta' }], ref: 'fins' },
  {
    id: 'docks',
    label: 'Docking ports',
    group: Object.keys(DOCK_SIZES).map((k) => `dock-${k.toLowerCase()}`),
    note: 'One port design in four standard sizes. Each size doubles the last and only docks with its own size.',
    ref: null,
  },
  { id: 'rocket', label: 'Pathfinder I', spec: ROCKETS.pathfinder.stack, ref: null },
  { id: 'all', label: 'All parts', spec: null, ref: null },
];
// Crops of the reference sheet (in its original 1536 x 1024 pixels)
const CROPS = {
  capsules: [730, 20, 530, 230],
  tanks: [20, 210, 880, 350],
  engines: [20, 570, 980, 190],
  fins: [20, 770, 860, 180],
  misc: [860, 760, 676, 250],
};

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const ctx = stage.getContext('2d');
let state = { sel: 'heron', scale: 0, lx: -0.55, k: 1, heat: false, ref: true };

function vesselsFor(item) {
  if (item.group) {
    return item.group.map((g) => {
      if (typeof g === 'object') return { v: new Vessel(g.spec), label: g.label };
      const d = PARTS[g];
      return { v: new Vessel([g]), label: `${d.dock}, ${d.width} m` };
    });
  }
  if (item.id === 'all') return ITEMS.filter((i) => i.spec && i.id !== 'rocket').map((i) => ({ v: new Vessel(i.spec), label: i.label }));
  return [{ v: new Vessel(item.spec), label: item.label }];
}

function widthOf(v) {
  return Math.max(...v.parts.map((p) => p.def.width + (p.radial ? p.radial.span * 2 : 0)), 0.5);
}

function backdrop(W, H) {
  const r = rng(7);
  ctx.fillStyle = '#7e8083';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) {
    const x = r() * W;
    const y = r() * H;
    const rad = 14 + r() * 70;
    ctx.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(30,30,30,0.04)';
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
}

function draw() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = stage.clientWidth;
  const H = stage.clientHeight;
  if (!W || !H) return;
  stage.width = Math.round(W * dpr);
  stage.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  backdrop(W, H);
  const item = ITEMS.find((i) => i.id === state.sel) ?? ITEMS[0];
  const list = vesselsFor(item);
  const gap = 0.8;
  const totalW = list.reduce((a, o) => a + widthOf(o.v), 0) + gap * (list.length - 1);
  const maxH = Math.max(...list.map((o) => o.v.length + (o.v.parts.some((p) => p.radial) ? 0.4 : 0)));
  const labelSpace = list.length > 1 ? 34 : 18;
  const fit = Math.min(400, (W - 60) / totalW, (H - 50 - labelSpace) / maxH);
  const scale = state.scale > 0 ? state.scale : fit;
  $('zoom').value = String(Math.round(scale));
  $('zoomVal').textContent = `${Math.round(scale)} px/m`;
  const L = { k: state.k, lx: state.lx, ppm: scale };
  let x = W / 2 - (totalW * scale) / 2;
  // round parts dip below their base line by the ellipse of their bottom ring
  const dip = Math.max(...list.map((o) => 0.14 * (widthOf(o.v) / 2) * scale));
  const base = H / 2 + (maxH * scale) / 2 - labelSpace / 2 + 6;
  for (const o of list) {
    const v = o.v;
    const w = widthOf(v) * scale;
    const cx = x + w / 2;
    const bottom = base + (v.parts.some((p) => p.radial) ? 0.35 * scale : 0);
    // Soft dark halo behind the part, as on the reference sheet
    const hy = base - (v.length * scale) / 2;
    const hr = Math.max(w, v.length * scale) * 0.75;
    const g = ctx.createRadialGradient(cx, hy, 0, cx, hy, hr);
    g.addColorStop(0, 'rgba(20,20,22,0.35)');
    g.addColorStop(1, 'rgba(20,20,22,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - hr, hy - hr, hr * 2, hr * 2);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, cx * dpr, (base - (v.length - v.com) * scale) * dpr);
    drawVessel(ctx, v, L, state.heat ? 0.85 : 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (list.length > 1) {
      ctx.fillStyle = '#1b1c1e';
      ctx.font = '600 13px Archivo, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(o.label, cx, bottom + 22 + dip);
    }
    x += w + gap * scale;
  }
  info(item, list);
  reference(item);
}

function info(item, list) {
  const el = $('specs');
  if (item.note) {
    el.textContent = item.note;
    return;
  }
  if (list.length !== 1 || item.id === 'rocket') {
    const v = list[0].v;
    el.textContent = item.id === 'rocket' ? `${v.length.toFixed(1)} m tall, ${(v.mass / 1000).toFixed(1)} t fueled, ${Math.round(v.totalDeltaV).toLocaleString('en-US')} m/s of delta-v` : `${list.length} parts at the same scale`;
    return;
  }
  const v = list[0].v;
  const d = v.parts[0].def;
  const bits = [`${d.height} m tall`, `${d.width} m wide`, `${((v.mass) / 1000).toFixed(2)} t${d.fuel ? ' full' : ''}`];
  if (d.thrustVac) bits.push(`${Math.round(d.thrustVac / 1000)} kN vacuum`, `Isp ${d.ispSL} to ${d.ispVac} s`);
  if (d.fuel) bits.push(`${(d.fuel / 1000).toFixed(1)} t propellant`);
  if (v.parts[0].radial) bits.push(`with ${v.parts[0].radial.name}`);
  el.textContent = `${d.name}: ${bits.join(', ')}`;
}

function reference(item) {
  const box = $('refbox');
  box.hidden = !state.ref || !item.ref;
  if (box.hidden) return;
  const [x, y, w, h] = CROPS[item.ref];
  const s = 1152 / 1536;
  const c = $('ref');
  const img = $('refimg');
  const draw = () => {
    const cw = c.clientWidth;
    const ch = Math.round((cw * h) / w);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.style.height = `${ch}px`;
    c.width = Math.round(cw * dpr);
    c.height = Math.round(ch * dpr);
    const g = c.getContext('2d');
    g.drawImage(img, x * s, y * s, w * s, h * s, 0, 0, c.width, c.height);
  };
  if (img.complete) draw();
  else img.onload = draw;
}

function chips() {
  const box = $('parts');
  box.innerHTML = ITEMS.map((i) => `<button type="button" class="chip" data-id="${i.id}" aria-pressed="${i.id === state.sel}">${i.label}</button>`).join('');
  box.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    state.sel = b.dataset.id;
    state.scale = 0;
    sync();
  };
}

function revisions() {
  const r = REVISIONS[0];
  $('revn').textContent = `Revision ${r.n}`;
  $('revnote').textContent = r.note;
  $('revlist').innerHTML = REVISIONS.slice(1, 8)
    .map((x) => `<li><b>Rev ${x.n}</b> ${x.note.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])}</li>`)
    .join('');
  $('older').hidden = REVISIONS.length < 2;
}

function sync() {
  for (const b of document.querySelectorAll('.chip')) b.setAttribute('aria-pressed', String(b.dataset.id === state.sel));
  $('sun').value = String(state.lx);
  $('light').value = String(state.k);
  $('heat').checked = state.heat;
  $('refToggle').checked = state.ref;
  draw();
}

function start(saved) {
  state = { ...state, ...(saved && typeof saved === 'object' ? saved : {}) };
  chips();
  revisions();
  $('zoom').oninput = (e) => {
    state.scale = Number(e.target.value);
    draw();
  };
  $('fit').onclick = () => {
    state.scale = 0;
    draw();
  };
  $('sun').oninput = (e) => {
    state.lx = Number(e.target.value);
    draw();
  };
  $('light').oninput = (e) => {
    state.k = Number(e.target.value);
    draw();
  };
  $('heat').onchange = (e) => {
    state.heat = e.target.checked;
    draw();
  };
  $('refToggle').onchange = (e) => {
    state.ref = e.target.checked;
    draw();
  };
  new ResizeObserver(() => draw()).observe(stage);
  sync();
  window.claude?.hot?.snapshot?.(() => state);
}

const hot = window.claude?.hot;
if (hot?.ready) hot.ready(start);
else start(hot?.data ?? {});

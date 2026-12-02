// Keyboard input mapped to actions from config KEYBINDS.
// held(action) for continuous controls, pressed(action) for one-shot edges.
import { KEYBINDS } from '../config.js';

export class Input {
  constructor(target = window) {
    this.down = new Set();
    this.edges = new Set();
    this.byCode = new Map();
    for (const b of KEYBINDS) for (const k of b.keys) {
      if (!this.byCode.has(k)) this.byCode.set(k, []);
      this.byCode.get(k).push(b.action);
    }
    this.wheel = 0;
    this.mouseX = 0;
    this.mouseY = 0;
    target.addEventListener('pointermove', (e) => {
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
    });
    target.addEventListener('keydown', (e) => {
      const acts = this.byCode.get(e.code);
      if (!acts) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return; // leave browser shortcuts alone
      e.preventDefault();
      if (!e.repeat) for (const a of acts) this.edges.add(a);
      for (const a of acts) this.down.add(`${a}:${e.code}`);
    });
    target.addEventListener('keyup', (e) => {
      const acts = this.byCode.get(e.code);
      if (!acts) return;
      for (const a of acts) this.down.delete(`${a}:${e.code}`);
    });
    target.addEventListener('blur', () => this.down.clear());
    target.addEventListener(
      'wheel',
      (e) => {
        if (e.target && e.target.closest && e.target.closest('.panel')) return; // let panels scroll
        e.preventDefault();
        this.mouseX = e.clientX;
        this.mouseY = e.clientY;
        this.wheel += Math.sign(e.deltaY) * Math.min(3, Math.abs(e.deltaY) / 60 + 0.5);
      },
      { passive: false },
    );
  }

  held(action) {
    for (const k of this.down) if (k.startsWith(action + ':')) return true;
    return false;
  }

  pressed(action) {
    return this.edges.has(action);
  }

  /** Call at the end of each frame. */
  endFrame() {
    this.edges.clear();
    this.wheel = 0;
  }
}

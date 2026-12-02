// Tunables and key bindings. The help overlay is generated from KEYBINDS,
// so changing a binding here updates the in-game controls list automatically.

export const VERSION = '0.2.2';

export const PHYSICS = {
  dt: 1 / 120, // fixed physics step (s of game time)
  maxFrameDt: 0.1, // clamp real frame time to avoid spiral-of-death
  landingSpeed: 9, // m/s: touch the ground slower than this and you land
  landingTilt: 0.35, // rad: max tilt from vertical for a safe landing
  maxAngVel: 1.1, // rad/s cap for player rotation
  maxAngAccel: 2.2, // rad/s^2 cap so light upper stages aren't twitchy
  sasDamping: 4.0, // how hard SAS kills rotation
  aeroStability: 1.0, // scales the weathervane torque in atmosphere
  throttleRate: 0.9, // throttle change per second when holding the key
};

// Warp levels. The first PHYSICS_WARP_MAX entries run full physics (thrust, drag).
// Higher levels put the craft "on rails" (analytic Kepler), which needs: no thrust,
// above the atmosphere (or landed).
export const WARP_LEVELS = [1, 2, 3, 4, 10, 50, 100, 1_000, 10_000, 100_000];
export const PHYSICS_WARP_MAX = 3; // index of the last physics warp level (4x)

export const CAMERA = {
  flightZoomDefault: 11, // pixels per meter
  flightZoomMin: 0.0004,
  flightZoomMax: 70,
  mapZoomMin: 2e-8,
  mapZoomMax: 0.02,
  zoomStep: 1.12,
};

export const SAVE_KEY = 'ascent.save.v1';

// action ids are what game code listens for. keys use KeyboardEvent.code.
export const KEYBINDS = [
  { action: 'stage', keys: ['Space'], label: 'Ignite / next stage', group: 'Flight' },
  // Ctrl is deliberately unused: Ctrl+W would close the browser tab mid-flight.
  { action: 'throttleUp', keys: ['KeyW', 'ArrowUp', 'ShiftLeft'], label: 'Throttle up', group: 'Flight', hold: true },
  { action: 'throttleDown', keys: ['KeyS', 'ArrowDown'], label: 'Throttle down', group: 'Flight', hold: true },
  { action: 'throttleFull', keys: ['KeyZ'], label: 'Full throttle', group: 'Flight' },
  { action: 'throttleCut', keys: ['KeyX'], label: 'Cut throttle', group: 'Flight' },
  { action: 'rotateLeft', keys: ['KeyA', 'ArrowLeft'], label: 'Rotate left', group: 'Flight', hold: true },
  { action: 'rotateRight', keys: ['KeyD', 'ArrowRight'], label: 'Rotate right', group: 'Flight', hold: true },
  { action: 'sas', keys: ['KeyT'], label: 'Stability assist on/off', group: 'Flight' },
  { action: 'map', keys: ['KeyM'], label: 'Map view', group: 'View' },
  { action: 'zoomIn', keys: ['Equal', 'NumpadAdd'], label: 'Zoom in (or mouse wheel)', group: 'View', hold: true },
  { action: 'zoomOut', keys: ['Minus', 'NumpadSubtract'], label: 'Zoom out', group: 'View', hold: true },
  { action: 'focus', keys: ['Tab'], label: 'Map: cycle focus', group: 'View' },
  { action: 'returnShip', keys: ['KeyF'], label: 'Map: return to ship (or drag to pan)', group: 'View' },
  { action: 'warpUp', keys: ['Period'], label: 'Time warp faster', group: 'Time' },
  { action: 'warpDown', keys: ['Comma'], label: 'Time warp slower', group: 'Time' },
  { action: 'warpStop', keys: ['Slash'], label: 'Stop time warp', group: 'Time' },
  { action: 'pause', keys: ['Escape', 'KeyP'], label: 'Pause', group: 'Time' },
  { action: 'revert', keys: ['KeyR'], label: 'Revert to launch (press twice)', group: 'Game' },
  { action: 'help', keys: ['KeyH', 'F1'], label: 'Show / hide controls', group: 'Game' },
];

/** Pretty names for KeyboardEvent.code values shown in the help overlay. */
export const KEY_NAMES = {
  Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Ctrl', ControlRight: 'Ctrl',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Equal: '=', Minus: '−',
  NumpadAdd: 'Num +', NumpadSubtract: 'Num −', Period: '.', Comma: ',', Slash: '/', Escape: 'Esc', Tab: 'Tab',
};

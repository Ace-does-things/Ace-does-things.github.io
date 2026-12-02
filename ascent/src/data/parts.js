// Part catalog. Every rocket is a stack of these. Adding a part = adding an entry.
//
// Common fields
//   id, name, kind ('capsule' | 'tank' | 'engine' | 'decoupler')
//   height, width            meters (width = diameter at the base)
//   dryMass                  kg
//   drag                     drag coefficient contribution (dimensionless, frontal)
//   maxImpact                m/s the part survives on contact with the ground
//   look                     render hints (colors, details). Sim ignores these.
//
// Kind-specific
//   capsule:   topWidth, torque (N·m reaction wheel)
//   tank:      fuel (kg of propellant); look.bands = [{ at: 0..1 down the tank, h: meters, fill: 'accent' | 'dark' | 'checker' }]
//   fins:      RADIAL part (attached to a stack part, drawn on both sides): span, overhang, stability
//   engine:    thrustVac (N), ispVac, ispSL (s), gimbal (radians), bellWidth;
//              look.vacuum = long narrow-throat bell, one turbopump; look.lip = colored nozzle lip
//   decoupler: (separates everything below it when its stage fires)

const DEG = Math.PI / 180;

export const PARTS = {
  'capsule-mk1': {
    id: 'capsule-mk1',
    name: 'Mk1 Capsule',
    kind: 'capsule',
    height: 1.7,
    width: 1.25,
    topWidth: 0.42,
    dryMass: 840,
    torque: 60_000,
    drag: 0.3,
    maxImpact: 12,
    look: {},
  },
  'tank-fl400': {
    id: 'tank-fl400',
    name: 'FL-400 Tank',
    kind: 'tank',
    height: 2.4,
    width: 1.25,
    dryMass: 200,
    fuel: 1600,
    drag: 0.05,
    maxImpact: 8,
    look: { bands: [{ at: 0.72, h: 0.3, fill: 'accent' }] },
  },
  'tank-fl1600': {
    id: 'tank-fl1600',
    name: 'FL-1600 Tank',
    kind: 'tank',
    height: 7.6,
    width: 1.25,
    dryMass: 1000,
    fuel: 8000,
    drag: 0.08,
    maxImpact: 8,
    look: {
      hatch: true,
      bands: [
        { at: 0.06, h: 0.42, fill: 'checker' },
        { at: 0.52, h: 0.2, fill: 'dark' },
        { at: 0.86, h: 0.3, fill: 'accent' },
      ],
    },
  },
  'engine-spark': {
    id: 'engine-spark',
    name: 'Spark Vacuum Engine',
    kind: 'engine',
    height: 1.25,
    width: 1.0,
    bellWidth: 1.05,
    dryMass: 500,
    thrustVac: 60_000,
    ispVac: 345,
    ispSL: 250,
    gimbal: 2 * DEG,
    drag: 0.05,
    maxImpact: 7,
    look: { vacuum: true },
  },
  'engine-heron': {
    id: 'engine-heron',
    name: 'Heron Lift Engine',
    kind: 'engine',
    height: 1.6,
    width: 1.25,
    bellWidth: 1.15,
    dryMass: 1500,
    thrustVac: 250_000,
    ispVac: 310,
    ispSL: 270,
    gimbal: 3 * DEG,
    drag: 0.1,
    maxImpact: 7,
    look: { lip: 'accent' },
  },
  'decoupler-td12': {
    id: 'decoupler-td12',
    name: 'TD-12 Decoupler',
    kind: 'decoupler',
    height: 0.3,
    width: 1.25,
    dryMass: 50,
    drag: 0.02,
    maxImpact: 8,
    look: {},
  },
  'fins-delta': {
    id: 'fins-delta',
    name: 'Delta Fins (pair)',
    kind: 'fins',
    radial: true,
    height: 1.9, // root chord along the host
    span: 0.9,
    overhang: 0.35, // how far the fin hangs below its host
    width: 0,
    dryMass: 80,
    drag: 0.04,
    stability: 1.2, // extra weathervane stability in atmosphere
    maxImpact: 10,
    look: {},
  },
};

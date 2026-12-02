// Prebuilt rockets. A rocket is a vertical stack of part ids, listed top to bottom.
// An entry can also be { part, radial } to attach a radial part (like fins) to it.
// Stages are derived automatically: the stack is split at decouplers, the bottom
// section ignites first, and each later press of Stage drops the spent section
// and ignites the next one up. The future rocket builder will write this same format.

export const ROCKETS = {
  pathfinder: {
    id: 'pathfinder',
    name: 'Pathfinder I',
    stack: [
      'capsule-mk1',
      'tank-fl400',
      'engine-spark',
      'decoupler-td12',
      { part: 'tank-fl1600', radial: 'fins-delta' },
      'engine-heron',
    ],
  },
};

export const DEFAULT_ROCKET = 'pathfinder';

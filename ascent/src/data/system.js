// The star system. Pure data: add a body here and the sim, renderer and map pick it up.
//
// Scale is Kerbin-like (KSP): 600 km planet, 70 km atmosphere, ~2.3 km/s orbital speed.
// Units: meters, kilograms, seconds, radians.
//
// Body fields
//   id, name, type ('star' | 'planet' | 'moon'), parent (id or null)
//   radius            mean surface radius (sea level)
//   mu                gravitational parameter G*M (m^3/s^2)
//   orbit             { a, e, argPe, meanAnomalyAtEpoch, dir }  (dir: +1 CCW, -1 CW)
//   rotationPeriod    sidereal day in seconds; rotationDir +1 CCW / -1 CW
//   atmosphere        { height, scaleHeight, density, pressure } or null
//   look              colors for rendering. Renderers read these; sim ignores them.
//   surface           procedural terrain look (seed, ocean coverage)
//   launchpads        [{ id, name, lon }]  lon = body-fixed angle of the pad
//
// The sphere of influence (soi) is derived at load time from the orbit and masses.

const DEG = Math.PI / 180;

export const SYSTEM = {
  name: 'Aurel system',
  epochNote: 't = 0 is launch morning at Launch Complex 1',
  bodies: [
    {
      id: 'aurel',
      name: 'Aurel',
      type: 'star',
      parent: null,
      radius: 261_600_000,
      mu: 1.1723328e18,
      look: { core: '#fff6e0', glow: '#ffd27a', corona: '#ff9b3d', light: '#fff2dc' },
    },
    {
      id: 'verda',
      name: 'Verda',
      type: 'planet',
      parent: 'aurel',
      radius: 600_000,
      mu: 3.5316e12,
      orbit: {
        a: 13_599_840_256,
        e: 0,
        argPe: 0,
        // Places Aurel 20° above the eastern horizon at the pad when t = 0 (morning).
        meanAnomalyAtEpoch: 160 * DEG,
        dir: -1,
      },
      rotationPeriod: 21_549.425,
      rotationDir: -1,
      rotationAtEpoch: 0,
      atmosphere: {
        height: 70_000,
        scaleHeight: 5_600,
        density: 1.225, // kg/m^3 at sea level
        pressure: 101_325, // Pa at sea level
      },
      look: {
        ocean: '#1d4f7a',
        oceanDeep: '#0f2f52',
        shallows: '#2f7ea0',
        land: '#4f7a3a',
        landDry: '#8a7a4c',
        highland: '#6b6a5a',
        snow: '#e8eef2',
        beach: '#c9b47e',
        soil: '#5a4630',
        rock: '#3d3833',
        skyDay: '#5b9fe0',
        skyZenith: '#2266b8',
        skySunset: '#f08a4b',
        atmosphereRim: '#7fc2ff',
      },
      surface: { seed: 1337, oceanBias: 0.06 },
      launchpads: [{ id: 'lc1', name: 'Launch Complex 1', short: 'LC-1', lon: 90 * DEG }],
    },
  ],
};

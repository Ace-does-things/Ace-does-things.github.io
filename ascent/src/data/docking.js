// Docking port standard. One port design in four sizes.
//
//   D0  0.3125 m  capsule and probe noses
//   D1  0.625 m   small stacks
//   D2  1.25 m    standard stacks (the FL tanks)
//   D3  2.5 m     large stacks
//
// Rules
// - Each size doubles the one below and is named for the stack diameter it
//   mounts on, so a standalone port sits flush on a part of its own size. The
//   ring itself is 90% of that diameter, standing on a full-width flange.
// - Ports only mate with the same size.
// - Every proportion comes from the diameter (dockGeometry), so all ports look
//   like the same part at different sizes. They are drawn by one function,
//   drawDockingPort in render/rocket.js.
// - A part can carry a built-in port on its top with `dock: 'D0'` (etc.). The
//   part's top has to narrow to the ring's diameter so the two meet flush.
// - Standalone ports are ordinary parts (kind 'dock', ids dock-d0 to dock-d3).

export const DOCK_SIZES = {
  D0: { id: 'D0', d: 0.3125 },
  D1: { id: 'D1', d: 0.625 },
  D2: { id: 'D2', d: 1.25 },
  D3: { id: 'D3', d: 2.5 },
};

/** Shape of a port of the given size, all in meters. */
export function dockGeometry(size) {
  const d = (DOCK_SIZES[size] ?? DOCK_SIZES.D0).d;
  const R = d * 0.45; // ring radius (90% of the mounting diameter)
  const h = 0.04 + 0.08 * d; // ring height: slim, grows slowly with size
  return {
    d,
    R,
    h,
    collar: h * 0.32, // lit mating collar at the top of the ring
    hole: R * 0.66, // radius of the open tunnel in the top face
  };
}

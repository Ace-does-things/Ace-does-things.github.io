# Changelog

## 0.2.3 (2026-12-01)
- Parts redrawn again against Corin's reference sheet: proper cylinder lighting (wrap diffuse plus metal specular), heavier outlines, beveled staggered panel seams with rivets, dark rounded end caps and foot rings on tanks, soot that gathers low, a capsule with curved seams, side windows, a port and RCS blocks, engines with injector dome, turbopumps, looping pipes, valve blocks, a throat collar and ribbed bells (the Spark is now a long vacuum bell with one pump), bolted decoupler, swept clipped-delta fins with root rails.
- Fix: the camera no longer slides away after a crash. Wrecks now stay pinned to the rotating surface. Regression test added.
- New dev tool: dev/gallery.html renders every part large for design review.
- Default flight zoom 14 px/m so the rocket reads better on the pad.

## 0.2.2 (2026-12-01)
- Real material textures (CC0, ambientCG): soil grain in the ground cross-section (pinned to the surface so it scrolls with the planet), concrete on the launch complex, powder-coat grain on the console panels. Converted to lightweight grain layers so they cost almost nothing to draw. Credits in assets/CREDITS.md.

## 0.2.1 (2026-12-01)
- Fix: after landing away from the pad, throttling up slowly could never take off. A barely-lifting rocket re-triggered a landing every step and the landing zeroed the throttle. Ground contact while thrusting upward is now a resting contact, and landing keeps your throttle setting. Regression tests added.

## 0.2.0 (2026-12-01)
- 1970s rocket-interior UI: an instrument console of painted panel modules with screws and engraved placards. Green electroluminescent 7-segment readouts (DSEG7), 14-segment status and message display (DSEG14), a throttle lever you can drag, a lit IGNITE / STAGE push-button, an analog fuel gauge, an attitude ball (FDAI) with a prograde marker, caution and warning annunciators, and a checklist-card controls panel.
- Game clock: year, day and time of day on Verda's calendar (6-hour solar day, 426-day year), plus mission elapsed time and warp.
- Map view restyled as a phosphor navigation screen (green vectors, amber markers, polar range grid, scanlines). Drag to pan, scroll zooms toward the cursor, Return to ship (F or the button), Tab cycles focus.
- Parts redrawn in the illustrated style of Corin's reference sheet: outlines, rivets, panel seams, orange/black/checker bands, weathering, ribbed engine bells with plumbing. New radial part: delta fins (Pathfinder I's booster carries a pair).
- Performance: smoke renders at half resolution, launch billows trimmed, HUD readouts refresh at 15 Hz.

## 0.1.0 (2026-12-01)
Foundation release.
- Aurel star system: one star (Aurel) and one Kerbin-scale planet (Verda) with a rotating, procedurally textured surface, clouds, oceans, and a 70 km atmosphere.
- Launch Complex 1 on Verda's east coast, with a service tower, swing arms, a water tower and night lighting.
- Pathfinder I, a two-stage rocket (capsule, FL-400, Spark, decoupler, FL-1600, Heron) with ~5 km/s of dv.
- Physics: patched conics, Kepler rails, drag against a co-rotating atmosphere, pressure-dependent Isp, weathervane stability, landing and crash detection, splashdowns.
- Time warp: 1–4x physics warp, 10x–100,000x on rails, with automatic warp drop near the atmosphere.
- Flight view: day/night sky, sunsets, stars, sun glare, parallax hills, flora, engine plumes with shock diamonds, launch steam, smoke, staging sparks, explosions, reentry plasma.
- Map view: predicted trajectory with apoapsis, periapsis, impact and escape markers. Escape trajectories continue around the star.
- HUD: altitude, speed (surface or orbital), vertical speed, g, apoapsis/periapsis with countdowns, throttle, stage fuel, dv, TWR, attitude dial with prograde marker, contextual key hints, auto-generated controls panel.
- Autosave in the browser, plus revert to launch.

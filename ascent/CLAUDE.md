# Ascent: notes for Claude

Ascent is Corin's 2D rocketry and orbital mechanics game (Spaceflight Simulator style), played with the keyboard in a browser. It lives in `/ascent` of the `Ace-does-things/ace-does-things.github.io` repo. **Corin does not touch code.** He describes changes in chat, and Claude makes them, tests them, builds and ships them. Keep it that way: every change should leave the game playable and deployed.

## Workflow for any change

1. `cd ascent && npm install` (first time in a fresh session: installs esbuild + font package)
2. Edit `src/` (and `styles.css` / `index.html` for UI)
3. `npm test`: orbit math, pad hold-down, crash, save round trip, plus an **autopilot that must fly the default rocket to orbit**. If a balance change breaks orbit, this fails. Keep it green.
4. `npm run build`: bundles `src/` into `game.js` and stamps a cache-busting build id into `index.html`. **Never skip this.** The site serves `game.js`, not `src/`.
5. Look at it: `node tools/serve.mjs 8123`, then a Playwright screenshot (Chromium + Playwright are preinstalled in the cloud workspace). `window.__ascent` exposes `{ world, cam, mapCam, mode, fps }` for scripted checks.
6. `node tools/build-single.mjs` makes `dist/ascent.html` (everything inlined), for sending as a file.
7. Commit `game.js`, `game.js.map` and `index.html` along with source changes, then push. GitHub Pages serves `https://ace-does-things.github.io/ascent/`.
8. Bump `VERSION` in `src/config.js` and add a line to `CHANGELOG.md` for anything player-visible.

## Architecture (vanilla JS ES modules, Canvas 2D, no framework)

```
src/
  config.js         tunables, warp levels, KEYBINDS (help overlay is generated from these)
  main.js           boot, frame loop, input -> sim -> render -> HUD, cameras, autosave
  data/             PURE DATA. Most "add a concept" requests start here.
    system.js       star + planets (radius, mu, orbit, rotation, atmosphere, look, launchpads)
    parts.js        part catalog (capsule, tank, engine, decoupler) with stats + look
    rockets.js      prebuilt rockets = stacks of part ids, top to bottom
  core/             math, Kepler orbits (orbit.js), noise, input, save
  sim/              DOM-free simulation (runs in Node for tests)
    bodies.js       Body + StarSystem: analytic positions on rails, SOI, density
    vessel.js       Vessel: parts -> mass, CoM, inertia, stages (auto-split at decouplers), thrust, dv
    world.js        time, warp, physics step, rails propagation, staging, landing/crash, SOI changes, telemetry
    terrain.js      ocean/land field shared by physics (splashdown) and renderer
  render/           canvas renderers
    camera.js       floating-origin camera (doubles in star frame; draws relative to camera)
    scene.js        flight view: sky, stars, sun glare, planet disk + close-up surface, hills, pad, vessels, plumes, reentry
    map.js          map view: orbits, predicted trajectory (patched conics), Ap/Pe/impact/escape markers
    rocket.js       per-part drawing; add a kind = add a function to DRAW
    launchpad.js    Launch Complex 1 art
    particles.js    struct-of-arrays particle pool (smoke, fire, sparks, steam)
    textures.js     procedural planet/cloud textures (chunked, shows loading progress), starfield, sprites
  ui/hud.js         DOM HUD + attitude dial
tests/              node --test
tools/              build.mjs, build-single.mjs, serve.mjs
```

### Physics model
- Patched conics. A vessel's state is relative to its `frame` body (non-rotating). Only that body's gravity applies.
- Fixed step 1/120 s with semi-implicit Euler while thrusting or in atmosphere. Otherwise the craft is **on rails**: exact Kepler propagation (`core/orbit.js`). Rails warp (10x and up) needs no thrust and to be above the atmosphere. Physics warp goes up to 4x.
- The atmosphere co-rotates with the planet: drag and the surface speed readout use `v - omega x r`.
- Planets rotate clockwise (`rotationDir: -1`), so east is to the right at the pad and orbits run clockwise.
- Landing: bottom-first, under min(9 m/s, the part's `maxImpact`), tilt under 20°. Anything else is a crash.
- Staging: the stack splits at decouplers. Space ignites the bottom section, and each later press drops it as debris (its own Vessel) and ignites the next section up.

### Scale and balance (Kerbin-like)
Verda: R 600 km, mu 3.5316e12, 70 km atmosphere (scale height 5.6 km), sidereal day 21,549 s. Aurel: the star, 13.6 Gm away. Pathfinder I has about 5,080 m/s of vacuum dv. The autopilot reaches orbit with about 1,600 m/s to spare, enough to escape Verda.

## UI theme: 1970s rocket interior (since v0.2)
- Bottom instrument console (`index.html` footer) of `.module` panels: painted grey with corner screws, engraved `.placard` labels (the one place ALL CAPS is used, as on real panels).
- Readouts are `.seg7` / `.seg14` windows using DSEG fonts (`fonts/`, OFL). Use `hud.seg(id, text, width)` / `hud.seg14(...)`: they pad with DSEG's blank `!` and build the unlit ghost segments from the value's shape. DSEG14 can't show commas or apostrophes.
- Colour roles: EL green `--el` = data, amber = caution/messages, red = alarm, international orange `--accent` = anything you act on (throttle knob, lit buttons).
- Annunciators in `.caution` must each reflect a real state (see `Hud.update`).
- The console scales with CSS `zoom` (`--ui-zoom`) to fit the window; the cameras center the view above it (`Camera.resize(w, h, insetBottom)`).
- Map = phosphor nav screen (`render/map.js`): drag pans (free look), F / button returns to ship.
- Live part design with Corin: the "Parts workbench" artifact (https://claude.ai/artifact/YJSabXD7NMPkzhqkBC4a4h) renders the real part code beside his reference sheet. Loop: edit `src/render/rocket.js` / `src/data/parts.js`, add an entry at the top of `dev/revisions.js` saying what changed, run `node tools/build-workbench.mjs`, then republish `dist/workbench.html` to that same artifact URL. His selected part and zoom survive republishes (hot snapshot). Remote sessions are not notified of page comments: read them when he says he left some. Ship to the game (build, test, push) once he signs off on a round.
- Part design review: run `node tools/serve.mjs 8123` and open `/dev/gallery.html?scale=160` (also `lx`, `k` params) to see every part large on a reference-sheet backdrop. Compare against Corin's sheet before shipping part changes.
- Corin's reference sheet is a style guide, not a spec to copy (white riveted hulls, orange/black/checker bands, dark ribbed engines with plumbing). He makes the final calls on part design. His rule of thumb for the look: the parts of the KSP "Redux" mod he likes (he is gathering reference shots; confirm which mod from them). Palette in `render/rocket.js PALETTE`.
- Docking ports follow one standard (`src/data/docking.js`): sizes D0 0.3125, D1 0.625, D2 1.25, D3 2.5 m (each doubles, named for the stack it mounts on; the ring is 90% of that on a full-width flange). Only same sizes mate. Every port is drawn by `drawDockingPort` in `render/rocket.js`; a part gets a built-in one with `dock: 'D0'` and must narrow to the ring. Standalone ports are parts `dock-d0` to `dock-d3`.
- 3D direction (Dec 2026, under test): Corin's target look is a studio-rendered KSP-style part on a blueprint grid (he shared a "Soy-Juice" craft image; never copy that image or its parts, match the rendering quality with our own designs). `src/render3d/` builds parts with three.js (kit.js: materials, detail maps, lathe and surface helpers; view.js: orthographic camera at VIEW_TILT, sun + sky + custom studio environment, soft shadows, GTAO; capsule.js, docking.js). The workbench item "Capsule in 3D" shows it beside the 2D art. Not in the game yet; a strict style guide (STYLE.md) follows once he approves the look.
- Round parts are drawn from one slight top-down viewpoint (`VIEW_TILT` and `surface()` in `render/rocket.js`): rings curve as smiles, top openings are ellipses, windows are patches on the surface that follow its taper. New round details should use `surface()` so the geometry stays consistent.

## Design rules (Corin's standing preference, apply to every UI change)
Run every visual change through his 20 "unslop" rules: delete filler badges; drop redundant labels; no random italics; mono font only where needed (currently none); use the design system (tokens in `styles.css :root`); show the actual product; enlarge the main feature; group with spacing; specific headlines; emphasize the CTA; one accent colour (`--accent` international orange #ff5a1f; `--nav` cyan is only for navigation markers); consistent icons; no embellishments; inner radius = outer radius minus padding (`--r-inner`); good text contrast; headlines wrap well; align by eye; tabular nums (global); loading states; animate useful feedback.
Type: Archivo variable (self-hosted in `fonts/`, wdth 62–125) for words; DSEG7/DSEG14 for instrument readouts. Wordmark expanded 125%. Panel placards are engraved caps by design; everything else sentence case. No middle-dot meta strings.
Writing: plain, active voice, no em dashes.

## Adding things (quick recipes)
- **New planet or moon**: add to `data/system.js` with `parent`, `orbit`, `mu`, `radius`, `look`, `surface.seed`. SOI, rails, map orbit lines and textures follow automatically. Trajectory encounter prediction for other bodies is not built yet.
- **New part**: add to `data/parts.js`. If it's a new `kind`, add a draw function in `render/rocket.js` and any behavior in `sim/vessel.js` / `sim/world.js`.
- **New rocket**: add a stack to `data/rockets.js`.
- **New key**: add to `KEYBINDS` in `config.js`, then handle the action in `main.js handleInput`.

## Textures
`assets/` holds small grayscale detail maps derived from CC0 ambientCG materials (credits in `assets/CREDITS.md`). esbuild inlines them (`loader: dataurl`); `render/assets.js` loads them and turns soil/concrete into transparent grain layers drawn with normal blending (overlay blending was too slow). The console uses the panel map via the `--panel-tex` CSS variable with `background-blend-mode: overlay`. To add one: download from ambientCG / Poly Haven (both reachable from the workspace), process to a seamless detail map with PIL (wrap-padded blur high-pass), keep files small, credit it.

## Hosting status
Live on GitHub Pages at https://ace-does-things.github.io/ascent/ (deployed from the repo's default branch). Claude sessions can push since Dec 2026. Work on a branch, then merge to the default branch to publish; Pages updates about a minute later. Also keep sending `dist/ascent.html` when Corin wants an offline copy; a source backup lives in his Google Drive folder "Ascent (game source backup)".

See `ROADMAP.md` for the full-game plan.

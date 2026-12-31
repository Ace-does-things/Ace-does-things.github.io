# Build files for "Pick a line"

A build file is one JSON object that describes an off-road rig in shop units. The game reads it, works out the physics, draws it and lets you drive it. Fields left out get sensible values. Unknown fields are ignored.

Units: inches, pounds, foot-pounds, horsepower, psi, degrees.

```json
{
  "name": "The Monster truck",
  "story": "One or two plain sentences about it.",
  "body": {
    "style": "pickup",
    "color": "#5f737d", "trim": "#2c2b2c", "accent": "#4877bd", "stripe": "#c8502a",
    "width": 64, "nose": 27, "tail": 36, "tall": 50,
    "doors": "half",
    "parts": ["light bar", "stinger bumper", "winch", "sliders", "toolbox"],
    "banner": "NO PROBLEM.", "badge": "5.0"
  },
  "weight": 4200, "frontWeight": 57, "belly": 23, "cgHeight": 35,
  "tires": { "size": 39.5, "width": 13.5, "wheel": 15, "psi": 8, "tread": "mud", "beadlock": true },
  "steerAngle": 33, "steering": "assist", "winch": 9000,
  "axles": [
    { "name": "Toyota 8 front", "position": 0, "track": 64, "gear": 4.88, "diff": "open", "steer": 1,
      "suspension": { "type": "leaf", "up": 3.5, "down": 7 } },
    { "name": "Toyota 8 rear", "position": 102.2, "track": 63, "gear": 4.88, "diff": "selectable",
      "suspension": { "type": "leaf", "up": 4, "down": 8 } }
  ],
  "engine": { "name": "Ford 5.0 HO", "kind": "gas", "hp": 225, "hpRpm": 4200, "torque": 300, "torqueRpm": 3200, "idle": 750, "redline": 5500, "cylinders": 8 },
  "transmission": { "name": "NP435", "kind": "manual", "gears": [6.69, 3.34, 1.79, 1], "reverse": 8.26 },
  "transferCases": [ { "name": "Toyota case", "low": 2.28 }, { "name": "Toyota case", "low": 2.28 } ]
}
```

- A truck somebody's still building has a `todo`: the pages nobody's picked yet, out of `engine`, `gears`, `axle-f`, `axle-r`, `susp-f`, `susp-r`, `tires`, `control`, `body` and `name`. Whatever's in the file for those is only standing in. It isn't drawn, it doesn't count in the weight, and the truck can't be driven. While there's a `todo`, `weight`, `frontWeight` and `cgHeight` are worked out from the pieces and whatever's written is ignored. Leave it out of a finished truck.

## Body
- `style`: `pickup`, `wagon` (boxy SUV), `suv` (full-size, long roof, three rows), `flatfender` (old open 4x4), `kei` (tiny cab-over truck), `cabover` (big military or expedition cab on a bare frame, right for 6x6, 8x8 and 10x10), `buggy` (tube chassis), `cat` (snowcat cab with a deck behind), `tub` (open plastic hull, floats), `bare` (no body: seats, a hoop, a firewall and a slat deck, right on the frame), `runner` (JT's, a 2018 4Runner). Two more, `deckcat` and `jointed`, come as whole machines. They're under "Two long tracks".
- `width` body width. `nose` and `tail` are how far the rig sticks out past the first and last axle. `tall` is rocker panel to roof.
- `accent` colors the beadlock rings, springs and hubs. `stripe` adds a color block on a wagon.
- `doors`: `full`, `half`, `none`.
- `parts`, any of: `light bar`, `stinger bumper`, `tube bumper`, `winch`, `sliders`, `toolbox`, `hood scoop`, `mirrors`, `tow mirrors`, `steps`, `ditch lights`, `hoop` (on the front bumper), `awning`, `cab cage`, `exo cage`, `roll bar`, `roof rack`, `snorkel`, `flares`, `spare`, `bed engine` (kei), `deck` (cabover flatbed). There's room for one of the two bumpers. If a file asks for both, the stinger's the one you see.
- More `parts`: `skid plate`, `diff guard`, `grille guard`, `roof lights` (four round ones), `fog lights`, `rock lights`, `jerry cans`, `onboard air`, `second battery`, `roof tent`, `basket` (off the hitch), `whip` (and a flag), `stack`, `floats` (foam and seals: it floats and the tires paddle).
- Only on a `runner`: `side panels` (slotted plates over the back windows), `gas can` and `propane` (they hang on those plates), `stickers`, `windshield letters`, `window visors`, `black hood`, `grille lights`, `shackles`, `ball mount`.
- `stripes`: `band`, `triple` (three lines, 1970s), `hood`, or `two` (two-tone, lower half in the `stripe` color). `finish`: `gloss`, `satin`, `flat`, `primer`. `patina` 0 to 1 is how rusty. `inside` is the seat color. `amber` true for amber bulbs, `tint` `dark` for dark glass. `decals` is a list of stickers by achievement id, like `["match","wood"]`.
- `back`, pickups only: `flatbed`, `tray` (stake sides), `canopy`. `door` is lettering on both doors, 12 characters at most.
- `banner` is lettering across the windshield, 18 characters at most. `badge` is small lettering on a pickup's cab.

## Frame
- `frame` is what everything bolts to. Leave it out and the rig has whatever suits its body. `{ "kind": "box", "deep": 4, "wall": 0.188, "steel": "mild", "cross": "std" }`
- `kind`: `uni` (unibody), `chan` (open channel rails), `box` (boxed rails), `tube` (tube chassis), `big` (heavy truck rails). `deep` is how tall the rails are in inches: 4.5, 6 or 7.5 for channel, 3, 4 or 6 boxed, 8 or 10 for a big truck, and how big around the tube is (1.5, 1.75, 2) for a tube chassis. `wall` is how thick the steel is in inches.
- `steel`: `mild`, `hsla`, `cro`. `cross`: `few`, `std`, `x` for an X brace. A unibody takes only `plate`: `none`, `rails` for stiffeners, `cage`.
- An open channel frame twists about a degree for every 1,000 ft-lb, which adds flex. Boxed is about a third of that. The rig's `weight` already includes it.

## Weight and stance
- `weight` ready to wheel. `frontWeight` percent on the front half. `belly` is ground to skid plate. `cgHeight` is the centre of gravity above the ground for the whole rig, usually 30 to 38 for a truck on 37s to 40s and 45 to 60 for something huge.

## Tires
- `tread`: `mud`, `all`, `street`, `sticky` (competition rock tire), `paddle` (sand), `bog` (tractor lugs for mud), `snow` (studded, the only one that holds on ice). `beadlock` false means a hard side load under 10 psi can roll a tire off.

- `tires.design` is for tires somebody's changed. Leave it out and they're whatever that `tread` normally is. `deep` lugs in 32nds of an inch (a mud terrain's 19, a bogger's 27), `open` how much of the tread is empty (.42 is a mud terrain), `hard` the rubber's durometer (62 is normal, 50 is sticky), `sipe` 0 to 2, `stud` true for steel ones, `ply` 4, 6, 8 or 10, `bias` true if it isn't a radial, `rim` `steel`, `alloy` or `forged`, `out` inches farther out than normal (-2 to 3, and `track` has to be wider by twice that), `inner` true for a second air lock inside, which needs `beadlock` too, and `water` true for half full of it. Only put in what's different.
- Tracks go in `tires` too: `track` is `all`, or `rear` for a half-track with tires up front. `belt` is how wide in inches (15 is a normal kit, 26 a snowcat). `reach` is how long each one is on the ground, usually 1.2 to 1.8 times `size`. `size` is still how tall it stands. Tracks press on the ground about a third as hard as tires, gear the rig down by about 40 percent, and weigh 200 lb or more each.
- `wheels`, next to `tires`: `{ "style": "five", "color": "#8a6239" }`. Styles: `steel`, `wagon`, `five`, `slots`, `holes`, `mesh`, `eight`.

## Axles, one to six of them, front to back
- `position` is inches behind the first axle. `track` is centre of tire to centre of tire.
- `name` sets the weight, the diff size and how much torque breaks a shaft. Known names: Toyota 8, Dana 30, Dana 35, Chrysler 8.25, Dana 44, Ford 8.8, Ford 9, Dana 60, 14 bolt, Dana 80, Rockwell, Portal. Anything else is a custom axle; give it `shaft` (ft-lb to break one shaft) and `weight`.
- `design` is for an axle that's been built past stock. Leave it out for a stock one. `steel` (`stock`, `cro` for chromoly, `m300` for 300M), `spl` (splines, as a string: `"30"`, `"35"`, `"40"`), `joint` for a steering axle (`stock`, `forged`, `super` for bushing joints like CTMs, `cv`, `rcv`), `tubes` (`stock`, `sleeve`, `heavy`, `truss`), `rod` (`stock`, `dom`, `alloy`), `pin` (`high` or `low`), `shave` true for a flat bottom, `coat` a paint name. The game works out `shaft` and `weight` from it, and quietly drops anything that housing doesn't come with.
- `gear` ring and pinion ratio, or total reduction at the hub for electric and hydraulic motors. `portal` lifts the axle housing this many inches above the wheel centre.
- `diff`: `open`, `lsd`, `selectable` (locks from the cab), `auto` (lunchbox or Detroit), `welded`, `spool`.
- `steer`: 1 steers normally, -1 steers opposite at the back, 0.6 turns 60 percent as far, 0 does not steer. With `"steering": "skid"` on the rig nothing steers: one side slows down and the other speeds up, and it can turn standing still. `driven` false for a dead axle.
- `suspension.type`: `leaf`, `leaf-coupled` (shackles at both ends tied together), `3link`, `4link`, `radius`, `independent`. `up` and `down` are inches of travel at the spring. Optional: `rate` (lb/in per spring), `damping` (1 is normal), `wrap` for leafs (`stock`, `stacked`, `traction bar`), `sway` (0 to 3), `spring` (`coil`, `coilover`, `air`, `hydro`). Or build one out of `parts`, below.

## Suspension, part by part
Any suspension can be built out of parts. The physics builds exactly what's in the list, so it can bind, wander or wind up if it's drawn that way. Give the axle's `suspension` a `name`, `parts`, `up` and `down`, and leave `type` out.

Points are `[out, up, in]` in inches from the middle of the axle: out toward the driver's side, up, and in toward the middle of the wheelbase (below zero is toward the bumper). The frame rails sit about 16 out and 9 to 13 up. Parts come in pairs, one each side, unless it says otherwise.
```json
"suspension": { "name": "Coupled leafs, wishbone", "up": 5, "down": 9.5, "parts": [
  { "part": "leaf", "at": 21, "length": 54, "shackle": "both", "tied": true, "pack": "full" },
  { "part": "traction bar", "tip": [0, 3, 60], "mount": "drop link" },
  { "part": "track bar", "frame": [24, 5, -5], "axle": [-24, 2.5, -5] } ] }
```
- `link`: `frame`, `axle`, `pair` (false for a single one), `rubber` (bushings instead of heims). Two lowers and two angled uppers is a four-link.
- `radius arm`: `frame`, `axle`. Solid to the axle. Bring the frame ends together in the middle for truck arms.
- `track bar`: `frame`, `axle`. One bar across. `watts`: `up`. Holds the axle side to side with no swing.
- `leaf`: `at` (inches from center), `length`, `shackle` (`in`, `out`, `both`, `none`: which end hangs), `tied` (both shackles joined so they can only swing opposite ways, so the axle stays put and moves straight up and down), `pack` (`full`, `main` for a single leaf that only locates, `double` for two stacked packs that can't wind up).
- `spring`: `kind` (`coil`, `coilover`, `air`, `hydro`, `torsion`), `frame`, `axle`, `lever` (1.6 lays it over on a bellcrank, cantilever style. Up to 5 with `long: true`, which swaps the little crank for an arm as long as the lower links and lets `down` go to 40). Leafs hold the rig up by themselves. Everything else needs one of these.
- `traction bar`: `tip` (where it meets the frame), `mount` (`drop link`, `shackle`, `rigid`, `slider`), `pair` for ladder bars. `pitch lock`: two parallel links to a floating plate.
- `sway bar`: `stiff` 0.2 to 3, `valve` if it lets go from the cab. `bump stop`: hydraulic bumps.
- Each wheel on its own instead of a solid axle: `a-arms` (`pivot`, `lower`, `upper`), or `swing arm` with `a` and `b`, two points on its hinge. A hinge that runs across the rig makes a trailing arm. One that runs front to back makes a swing axle, or a twin beam if it's past the middle (out below zero).
- Something has to hold the axle four ways: fore and aft, side to side, from winding up, and from steering itself. If a part someone describes isn't on this list, use the closest thing that moves the same way.

## Power
- `kind`: `gas`, `diesel` (add `"turbo": true`), `electric`, `hydraulic`. Give peak `hp` and `torque` with their rpm.
- `mods` on a gas or diesel engine: a list of `turbo`, `blower`, `cam`, `stroke` (built for low end), `tune`, `propane` (diesel). Give the engine's stock numbers. The game works out what each one adds, and the heat.
- `cooling`, next to `engine`: 0 stock, 1 big radiator and electric fan, 2 radiator in the back. Engines get hot working hard at a crawl, so big power needs it.
- For electric and hydraulic, `torque` is per motor, `redline` is top motor speed, and `motors` is `one` (through a transmission and shafts), `per axle` or `per wheel`. `source` names what feeds it: a battery, two diesels, a fusion reactor. The game doesn't care if the source exists. It cares what it weighs and what it puts out.
- `transmission.kind`: `manual`, `automatic`, `none`. `gears` run from lowest to highest gear, big number first. Leave out `transmission` and `transferCases` for hub or axle motors.
- `transmission.design` is for a gearbox somebody's had apart. Leave it out for a stock one, and nothing between the motor and the axles can break. `clutch` (`soft`, `stock`, `puck`, `twin`), `steel` (`stock`, `peened`, `forged`, `straight`), `rings` (`sync`, `dog`), `in` the two input gears by teeth, `set` a pair for each gear with the one on top first, `od` the overdrive pair. An automatic has `stall` and `pack` instead. `f` and `r` are the driveshafts: `u` the joint (`1310` to `1550`), `cv` true for two of them at the transfer case, `tube` (`stock`, `heavy`). `coat` is a paint name. A pair has to add up to the same number of teeth it came with, and the gears have to step down in order, or the game puts them back.
- `transferCases`: up to three in a row. `low` is each one's low range. `design`, for one that's been picked by hand: `case` (`np231`, `np208`, `np241`, `np263`, `dana18`, `dana20`, `dana300`, `toyota`, `suzuki`, `np205`, `atlas`, `big`, or for the second one `range`, `crawl`, `toyota`), `chain` (`stock`, `wide`), `out` (`stock`, `big`), `sticks` (`one`, `two`).

## Whole-rig options
- `brakes`: `stock` (drums in back, weak for a while after a creek), `disc`, `boost` (hydroboost and discs).
- `stops` is for brakes somebody's picked a piece at a time. Leave it out and they're whatever `brakes` says, and they never get hot. `f` and `r` are the two ends: `kind` (`disc`, `drum`), `size` inches across, `pad` (`stock`, `ceramic`, `metal`, `race`), and for a disc `cal` (`small`, `single`, `twin`, `four`, `six`) and `rotor` (`solid`, `vented`, `thick`), or for a drum `wide`. `boost` (`none`, `vacuum`, `hydro`, `air`), `bal` how much of the squeeze goes to the back (.3 to 1), `line` (`rubber`, `steel`), `coat` a paint name. `of` has to match `brakes`, or it starts over.
- `rad` is for cooling somebody's picked a piece at a time. Leave it out and it's whatever `cooling` says (0 stock, 1 big with an electric fan, 2 in the back). `where` (`front`, `back`), `metal` (`copper`, `alum`), `w` and `h` inches, `rows` 1 to 4, `fan` (`fixed`, `clutch`, `one`, `two`, `none`), `size` inches across, `shroud`, `on` when electric fans start (fahrenheit), `pump` (`stock`, `high`, `electric`), `stat` where the thermostat opens (fahrenheit), `psi` the cap, `mix` percent antifreeze, `vents` louvers in the hood. `of` has to match `cooling`, or it starts over.
- `helm` is for steering somebody's picked a piece at a time. Leave it out and it's whatever `steering` says. `box` (`cam`, `ball`, `rack`, `power`, `big`, `orbit` for full hydraulic), `ratio` (turns of the wheel for one of the arm, or for `orbit` cubic inches of oil a turn), `pit` how long the arm on the box is in inches, `drag` how the rods run (`y`, `push`, `cross`, `high`), `pump` (`none`, `stock`, `flow`, `race`, `electric`), `ram` inches across, 0 for none, `wheel` inches across, `cast` degrees of caster, `damp`, `cool`, `coat` a paint name. `of` has to match `steering`, or it starts over. How far the tires turn is still `steerAngle`.
- `cutting` puts cutting brakes on the `rear` or on `both` ends. They need open diffs or lockers that turn off.
- `ties` joins corners with oil, air or a beam. A list of `{ "link": "corners", "valve": true }`, where `link` is `front sides`, `rear sides` or `ends` (they share the load, so one goes up as the other goes down), `corners` (cross-linked: stiff in a lean, loose in a twist, the best trick for a side hill that still flexes) or `pitch` (keeps the nose level). `valve` lets the driver open it from the cab.
- `steerAngle` 20 to 48. `steering`: `manual`, `assist`, `full hydro`. `winch` pull in pounds, 0 for none. `snorkel` true for deep water. `tank` is gallons of fuel, or kWh for a battery. `active` true for hydraulic struts that level the body.

## Two long tracks
Two styles aren't bodies you can set on a truck. Each one's a whole machine. The body, the belts and the steering are one set, and those don't mix with anybody else's.
- `deckcat` is a two-track snowcat, one belt down each side, with the cab up front and a deck behind. Think of a Thiokol Spryte. `jointed` is a carrier in two pieces on four belts, and it steers by bending in the middle. Think of a Hägglunds BV206. That one floats without any help.
- `tires` is just `{ "track": "long", "belt": 36 }`. `belt` is how wide in inches: 24 to 40 on `deckcat`, 18.4 to 28.4 on `jointed`.
- `axles` is two of them, and they're the two ends of the belts. `position` is 0 and 114 on `deckcat`, 0 and 82.7 on `jointed`, give or take a tenth. The sprocket's at the back on `deckcat` and at the front on `jointed`, so that's the one whose `gear` counts. `suspension` takes `up`, `down`, `rate` (pounds an inch) and `damping`, the same at both ends.
- `steering` on `deckcat` is `levers` or `skid`. With `levers`, pulling one slows that track down and speeds the other one up, so it has to be rolling to turn. `skid` is a pump for each track, and it'll turn standing still. `jointed` is always `joint`, and `steerAngle` is how far it bends, 16 to 38.
- `jointed` has a back half: `"rear": { "weight": 4360, "frontWeight": 52, "cgHeight": 33 }`. The rig's own `weight` is both halves together.
- `frame`, `helm`, `stops`, `ties`, `cutting` and an axle's `design` get left out. The motor, the gearbox, `rad` and most bolt-ons work like they do on anything.

## Extras: draw anything
`extras` is a list of up to 60 simple shapes bolted to the body, for things no part covers: a camper box, a reactor, a crane, fuel drums.
`{ "shape": "box", "at": [0, 66, 112], "size": [74, 54, 118], "turn": [0, 0, 0], "color": "#d8c9a4", "finish": "paint" }`
- `shape`: `box`, `cylinder` (stands upright until turned), `sphere`, `cone`, `ring` (faces forward), `wedge` (a ramp: nothing at its front edge, full height at its back edge, good for slanted noses).
- `at` is [inches to the right of centre, inches above the ground, inches behind the first axle] of the shape's middle. `size` is [width, height, length]. `turn` is degrees about each of those axes.
- `finish`: `paint`, `metal`, `glow`, `glass`, `canvas`, `wood`.
- A big box on top also counts when the rig rolls over. Add its weight to `weight` and raise `cgHeight` to match.

## Make it honest
Use real numbers for real parts. Total low gearing (first gear x every low range x axle gear) between 80 and 250 suits a rock rig on big tires. Shafts have to survive the tire: a wedged tire can ask for close to half the rig's weight times the tire's radius in feet.

## Adding a rig from a chat
Claude can put a rig straight into the garage by writing one document to this page's saved data, at `rigs/<short-id>` (lowercase letters, digits and dashes):
```json
{ "id": "short-id", "cur": 1, "t": 1798156800000, "versions": [ { "v": 1, "note": "What this version is", "at": 1798156800000, "build": { } } ] }
```
`build` is a build file as described above, `t` and `at` are the time in milliseconds, and `cur` is the version that opens first. To change a rig that's already there, read its document, add a version with the next number, set `cur` to it, and keep the older versions. Drives are logged at `runs/<id>` and are written by the game.

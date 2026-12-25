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

## Body
- `style`: `pickup`, `wagon` (boxy SUV), `suv` (full-size, long roof, three rows), `flatfender` (old open 4x4), `kei` (tiny cab-over truck), `cabover` (big military or expedition cab on a bare frame, right for 6x6, 8x8 and 10x10), `buggy` (tube chassis).
- `width` body width. `nose` and `tail` are how far the rig sticks out past the first and last axle. `tall` is rocker panel to roof.
- `accent` colors the beadlock rings, springs and hubs. `stripe` adds a color block on a wagon.
- `doors`: `full`, `half`, `none`.
- `parts`, any of: `light bar`, `stinger bumper`, `tube bumper`, `winch`, `sliders`, `toolbox`, `hood scoop`, `mirrors`, `tow mirrors`, `steps`, `ditch lights`, `hoop` (on the front bumper), `awning`, `cab cage`, `exo cage`, `roll bar`, `roof rack`, `snorkel`, `flares`, `spare`, `bed engine` (kei), `deck` (cabover flatbed).
- `banner` is lettering across the windshield, 18 characters at most. `badge` is small lettering on a pickup's cab.

## Weight and stance
- `weight` ready to wheel. `frontWeight` percent on the front half. `belly` is ground to skid plate. `cgHeight` is the centre of gravity above the ground for the whole rig, usually 30 to 38 for a truck on 37s to 40s and 45 to 60 for something huge.

## Tires
- `tread`: `mud`, `all`, `street`, `sticky` (competition rock tire), `paddle` (sand). `beadlock` false means a hard side load under 10 psi can roll a tire off.

## Axles, one to six of them, front to back
- `position` is inches behind the first axle. `track` is centre of tire to centre of tire.
- `name` sets the weight, the diff size and how much torque breaks a shaft. Known names: Toyota 8, Dana 30, Dana 35, Chrysler 8.25, Dana 44, Ford 8.8, Ford 9, Dana 60, 14 bolt, Dana 80, Rockwell, Portal. Anything else is a custom axle; give it `shaft` (ft-lb to break one shaft) and `weight`.
- `gear` ring and pinion ratio, or total reduction at the hub for electric and hydraulic motors. `portal` lifts the axle housing this many inches above the wheel centre.
- `diff`: `open`, `lsd`, `selectable` (locks from the cab), `auto` (lunchbox or Detroit), `welded`, `spool`.
- `steer`: 1 steers normally, -1 steers opposite at the back, 0.6 turns 60 percent as far, 0 does not steer. `driven` false for a dead axle.
- `suspension.type`: `leaf`, `leaf-coupled` (shackles at both ends tied together), `3link`, `4link`, `radius`, `independent`. `up` and `down` are inches of travel at the spring. Optional: `rate` (lb/in per spring), `damping` (1 is normal), `wrap` for leafs (`stock`, `stacked`, `traction bar`), `sway` (0 to 3), `spring` (`coil`, `coilover`, `air`, `hydro`).

## Power
- `kind`: `gas`, `diesel` (add `"turbo": true`), `electric`, `hydraulic`. Give peak `hp` and `torque` with their rpm.
- For electric and hydraulic, `torque` is per motor, `redline` is top motor speed, and `motors` is `one` (through a transmission and shafts), `per axle` or `per wheel`. `source` names what feeds it: a battery, two diesels, a fusion reactor. The game doesn't care if the source exists. It cares what it weighs and what it puts out.
- `transmission.kind`: `manual`, `automatic`, `none`. `gears` run from lowest to highest gear, big number first. Leave out `transmission` and `transferCases` for hub or axle motors.
- `transferCases`: up to three in a row. `low` is each one's low range.

## Whole-rig options
- `steerAngle` 25 to 45. `steering`: `manual`, `assist`, `full hydro`. `winch` pull in pounds, 0 for none. `snorkel` true for deep water. `tank` is gallons of fuel, or kWh for a battery. `active` true for hydraulic struts that level the body.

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

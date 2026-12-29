# Art direction

Corin's direction for how Pick a line looks, from his art spec, his palette, and his notes, December 2026.

**In one line:** a handcrafted miniature of the real world. The land is cool and earthy. Warm color comes in through sunlight, dirt, vehicle paint and equipment. That contrast is the game's identity.

## Color rules

- Atmospheric blue-gray for distant mountains, and lighter, less saturated colors with distance.
- Warm sunlight against cooler shadows.
- Vegetation is varied but predominantly green, olive and muted gold.
- Orange, amber and red are reserved for emphasis: vehicles, equipment, points of interest, the main button.
- No pure black or pure white in most environmental materials.
- Color varies within a biome. Not every object gets the same shade.
- Interface colors match the world and stay readable.

## Palette

**Primary: environment and world**

| Mountain blue | Deep slate | Forest green | Moss | Warm sand | Earth brown | Muted rust | Steel blue |
|---|---|---|---|---|---|---|---|
| `#587B98` | `#354F68` | `#496653` | `#788B63` | `#C2A477` | `#8C694F` | `#B96D48` | `#648AA8` |

**Secondary: sky, water and vegetation**

| Sky blue | Lake teal | Sage | Pale olive | Dry grass | Golden grass | Terracotta | Dusty mauve |
|---|---|---|---|---|---|---|---|
| `#91B9D0` | `#548C9B` | `#98A985` | `#C0B985` | `#D1A875` | `#D99A5C` | `#B65D50` | `#887987` |

**Neutrals: rocks, metal and shadows**

| Warm ivory | Stone | Concrete | Charcoal | Light tan | Taupe | Dark earth | Deep green-gray |
|---|---|---|---|---|---|---|---|
| `#E5D7C1` | `#B6A99B` | `#92918D` | `#414548` | `#CBB394` | `#9A8978` | `#706253` | `#45534E` |

**Accents: equipment, lights and UI**

| Golden amber | Trail orange | Signal red | Weathered teal | Deep blue | Dusty violet | Ice blue | Pale mint |
|---|---|---|---|---|---|---|---|
| `#F0BC59` | `#DB8145` | `#B84F45` | `#649797` | `#365A7C` | `#796E83` | `#9ACBD0` | `#A9C5A8` |

In code this is `HUE` in `art.js`, with the same names in the comments. Ground, plants, rock, sky and water are mixed from it, so changing a value there changes it everywhere.

## Shape and surface rules

- Medium-density polygons. Facets stay visible on tires, rocks, terrain, trees and curved bodywork. Body panels are smooth and clean.
- Vehicles read as the real thing: accurate proportions, clear front ends, windows, doors, grilles, lights and bumpers. Axles, diffs, driveshafts and shocks are visible. No logos.
- Trim is slim. Bezels around the headlights, windshield frames, door posts and grille bars are thin, because thick ones look like a toy.
- Matte painted metal, weathered paint, subtle glass, dirt and mud. No noisy textures, no glossy plastic.
- Uneven ground, distinct rocks, simplified grass, tree clusters with mixed outlines, layered mountains. Nothing uniform or repeating.
- Directional sun, soft shadow edges, shade gathered in nooks. Morning, midday, evening and overcast.
- Three-quarter camera that shows which way the rig points, how the suspension is working, and the trail ahead. No wide-angle distortion.

- Trucks and land stay muted. Sky and light go bold. The place is the beautiful part.
- The opening (`overlook.js`) is dusk over a lake: slate at the top of the sky, mauve through the middle, peach at the sun. Ridges stack back into lavender haze. The only strong colors are the fire, the lamps, the flag and the button you're meant to press.
- Between places you watch a film: the same dusk and the same lake as the opening, with even fewer pieces in it. An electric XJ made of about forty flat faces drives the shore past a campfire while a drone keeps up. Nobody's in it.
- Buttons on the opening are thick tokens in ivory or trail orange with a darker edge underneath. They sink when pressed.

It should not look like *Over the Hill*: no bright cyan skies, no oversized black lettering, no exaggerated cartoon proportions, no bright orange or yellow grass, no flat poster scenes, no overly simple vehicles.

## Land, near and far

- A ledge is solid rock. The physics cuts its side from tall thin triangles that look like teeth, so a wall gets facets of its own, laid out on the wall, and each one faces the way the ledge does, give or take. Boulders are the same.
- No outlines. Where rock meets dirt the edge breaks up a facet at a time and nothing gets darker along it. A hillside looks the same from 80 m as it does from 79.
- A creek too far off to be a whole dot wide is still a steady blue line. That line is painted into the ground, and the real water takes over as you get close.
- Big maps don't look like they end. The hills past the edge start out the color of the ground they carry on from, turn into woods with openings in them, then haze. A hem hangs off the seam so sky never shows through it. `node dev/edge.mjs` looks for cracks.
- A rut is cut into the ground, not drawn on top of it. The walls are steep, torn and dark, and what came out of it is piled along both sides. Water only stands in the bottom, and torn up mud is rough, so it never shines like plastic. Two tires that go two ways leave two tracks. From the next hillside it's a dark line that's still in the right place (`ruts.js`).
- Mountains painted on the sky stand behind every real hill, never in front of one. Power line is dark wire, not string that glows.
- Of the solid things, the ground gets painted last, with only the painted mountains and the sky after it. It's the most work of anything on the screen, so whatever's going to cover it goes first (`LATE` in `trail.js`).

## Up close

- From the road a tree is folded leaves on a plain pole, and that's all it needs to be. Within a few steps of the camera its boughs turn into sprays with a crease down every one, and its trunk grows bark: orange plates on a ponderosa, long furrows on a fir, a split silver pole on a dead one. Right up against it, the sprays grow needles. Grass, ferns, brush, sage, stones, boulders, ledges and dirt all go the same way.
- More shapes, not more texture. It's still flat faces you can count, in the same colors and the same light. When something changes over you shouldn't be able to say what changed, only that there's more to look at.
- Everything changes over by the same pattern of holes that clears a tree out from in front of your rig. The plain one leaves exactly the dots the fine one fills, so there's never a gap. Anything new that needs a closer look should use those too (`HOLES` in `upclose.js`).
- It goes by the bough, not by the tree, and only so many get to. Any more than that around you and the line comes in closer until they fit, so the thickest woods there are cost what they're allowed to and no more (`WOOD` and `LOW`). The closest step is only for when you're on foot or flying, and it's one or two trees' worth.
- A drive shouldn't cost anything. With nothing near, nothing gets drawn, and boulders, ledges and dirt are cut finer in the ground's own paint, so they never add a thing. `node dev/upclose.mjs` checks all of this.

## Whoever's driving

- A person cut out of flat triangles, with no face. The triangles are long and uneven, and each one's a shade off from its neighbors, so you can still count them behind a windshield.
- Down south cowboy clothes. A straw hat rolled up at the sides, a brick red pearl snap shirt with a bone yoke and long collar points, jeans, a buckle you could eat off of, and boots.
- They fit the truck. Nothing about where they sit is typed in for any one rig. The cab says where it put the seat, the wheel, the pedals and the levers, and they work it out from there, hat and all.
- Leave the view alone. From their own eyes there's no head, no hat and not much of a chest, and nothing of theirs is ever in front of the windshield.
- They have to stay close to free. The steering wheel is drawn as part of them and their shadow is part of the truck's, so a driver takes no more draws than an empty seat. A part of them only gets sent to the graphics chip when it's moved enough to see.

## Stacks

- You can follow one with your finger from the motor to the tip. It starts inside something, a turbo or a manifold or a set of headers, and it never just stops at a floor.
- Nothing about where it stands is typed in for any one truck. It feels around behind the cab for a clear spot with floor under it, and works out how to get there past the frame, the axle, the springs and the driveshaft (`stack.js`). A new body gets a stack for free.
- What makes it look like one: a heat shield with long slots in it, two straps that hold on to something, a collar where it comes through the floor, and a turnout at the top you can see down into.
- Steel that's been hot. Warm gray, brown toward the tip, black where the smoke leaves. No chrome and no flames.

## Inside a cab

- Every rig gets its own, and you should know which truck you're in without looking out the window. The Cherokee has a square dash with a hooded cluster. The Willys has one round cluster in the middle of a flat piece of steel. The army truck has a tag on everything, because the army does. Midnight has screens. The gap year truck has books, a plant and a map that's mostly pencil.
- Everything works. A gauge reads what the truck is really doing. The shifter's in the gear you're in, the pedals go down when you press them, the lamps mean what they say, and what's hanging off the mirror hangs the way you're leaning.
- What a truck's been through shows up inside. One that's been built up gets a tilt gauge, a CB, switches and an extinguisher. Worn paint gets a worn seat and a sagging headliner.
- A few things that tell you about whoever drives it, and then stop. A thermos and one glove say more than a pile of stuff.
- Leave the windshield alone. Nothing sits in the middle of the view, and the hood stays where you can see it, because that's how you place a tire.
- Colors come from the truck. The inside color you picked goes on the seats, and the rest leans that way.
- At night the dials light up in that truck's own color and throw a little of it on the wheel, your side of the door and the seat. There's no extra lamp for it. It's worked out once, corner by corner, when the cab goes together (`Cabin.shines`).
- No brand names and no logos in here either.

How it's put together: a rough one with the big pieces is what you see from outside. The whole thing gets built while a drive loads, and it's only drawn when you're sitting in it, or when there's no roof to hide it. It has to stay under 26,000 triangles and nine draws.

## Where it lives in the code

| What | Where |
|---|---|
| Palette, ground, undergrowth | `HUE`, `PAINT`, `BRUSH` in `art.js` |
| Hours of the day, and what each map does to the light | `MOODS`, `PLACES` in `art.js` |
| Sky, clouds, mountains, sun, haze | `makeSky`, `hills`, `makeLight` in `art.js` |
| Trees, brush, grass, rocks, logs | the `...Geo` functions in `art.js` |
| Rigs, paint, dirt | `rigview.js` |
| Cabs: the tools for making one, the furniture, and which truck gets what | `cabin.js`, `cabfit.js`, `cabs.js` |
| The two on long tracks: belts, wheels and running gear, then the bodies and the cabs | `longview.js`, `longcats.js` |
| Whoever's driving: what they're cut from, what they've got on, how they sit and steer | `driver.js` |
| The mountain, water, signs, flags | `trail.js` |
| The ground up close and far off, its walls and its marks | `groundCloth` in `trail.js` |
| Trees, plants, stones and rock from a few steps away | `upclose.js` |
| Far creeks, and the land past the edge of a big map | `brooklines` and `beyond` in `country.js` |
| The garage, which doubles as the test scene for the look | `stage.js` |
| The opening scene | `overlook.js`, and `MOODS.dusk` in it |
| The loading film | `FILM` in `reel.js`, shown in `#loading` in `page.html` |
| Interface colors | `:root` at the top of `page.html` |

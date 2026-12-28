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

## Trucks, people and everything somebody built

- Build it the way the real one is built, out of what it's really made of. A log cabin is logs, notched and stacked. A bridge is five big logs with planks across them, on a crib of logs and rock. If it holds weight, you can see what holds it.
- Look up the real size, in inches, and use it.
- Every kind of truck has its own shape, not a stretched copy of another one. The Cherokee's wheel openings are squared off. The Samurai's are round with a lip. The bullnose Ford has a crease down the side and a big flat grille. Which shape a truck has is saved with it (`body.cut`, picked on the Body page), so calling it something else doesn't change it. Stock ones wear the wheels they came with, and hubs match the axle: locking hubs, a bare floater, or a flat flange with five nuts.
- Detail goes where you look. The faces of trucks, wheels, hands, tools and door handles get it. Backs, bottoms and roofs get enough.
- Sheet metal has thickness, edges turn under, glass sits in something, and lamps have a bucket behind the lens.
- Nothing floats, nothing pokes through, nothing stops short. A post goes down to the dirt it stands in, whatever the slope.
- Things show how old they are and who's used them. Curbs on bridges are painted where trucks hit them. The bus in the woods has moss on the roof and half its glass. The one that still runs is clean, and it's down on the corner with the broken axle.
- People are the same low poly as the trucks. They stand the way somebody would who's waiting on you: hands in pockets, arms crossed, holding a coffee, sitting down if they're hurt. No two in a row look alike.
- Words on signs are real lettering you can read. Everything else that would have words on it goes without.
- About how many triangles: a person 2,500, a cabin 8,000, a road grader 12,000, a bridge 7,000, a truck body 15 to 30,000.

Look at a new one three ways before it goes in: by itself (`dev/prop.mjs`), where it'll really be (`dev/land.mjs`), and next to a truck.

## Trailers, loads, tracks and what you bolt on

Everything small that holds something else is drawn once, in `hardware.js`, and used everywhere. If you need a hook, a shackle, a strap or a can, take it from there and don't draw another one.

| What | Where |
|---|---|
| Bolts, hooks, chain, webbing, ratchets, tie down rings, shackles, checker plate, lamps, steel by the foot. Cans, a jack, a shovel, an axe, traction boards, a cooler, a rolled bag, firewood, a propane bottle | `Bit` in `hardware.js` |
| What people send you off with: drums, crates, chain, seedlings, groceries, a bearing, culvert, cold patch, hose, a pump, signs, insulators, steel, batteries, a water tank and more | `Bit.FREIGHT` in `freight.js` |
| What you packed, and what holds it down | `Bit.PACKED` in `freight.js` |
| Finding where a load sits in a truck, and strapping it | `stowed` and `lash` in `freight.js` |
| Winch, bumpers, sliders, racks, light bars, snorkel, tent, cans, basket, spare carrier, whip | `outfit.js` |
| Receiver, ball, coupler, chains, cord, jack, and what a trailer rides on | `hitch.js` |
| The three trailers, and the straps on a rig that's on the hauler | `carts.js` |
| Tracks, and the snowcat and amphibious bodies | `treads.js` |

How it works:

- `Bit.stuff(m)` fills in what everything's made of. Hand it a rig's own list and the pieces get muddy with the rig (`this.bits()` does that). Hand it `{}` for something standing on the ground.
- `Bit.in(K, Bit.mat(x,y,z,rx,ry,rz))` gives back a kit that draws somewhere else, so a model made standing on zero can go anywhere, turned any way.
- A strap is never drawn by eye. `Bit.over` works out where a tight one touches, `Bit.dring` puts a ring on a surface and says where its far side is, `Bit.finger` hooks on to that, and `Bit.band` is the webbing between.
- The physics carries a load as a plain box. `Hold.show` in `gear.js` makes that box and puts a name on it (`look`). `freight.js` finds the nearest spot to it where the real thing sits flat, clear of the cage and the wheel wells, and draws it there. If there's no room it isn't drawn, because one that's floating is worse. So a model can change without changing how anything drives.
- To add a load: put it in `Bit.FREIGHT` with its size (across, up, along) and a `make` that draws it standing on zero. Give it an `over` if a strap would lie on something other than the top of that box. Then say `as:'its name'` on the job. The same model stands on the ground at the landing (`stack` in `guide.js`).
- A track's lugs and its sprocket's teeth are the same distance apart, so they mesh wherever the belt is. The sprocket turns with the belt, not with the axle, because the belt is what you can see slipping.

About how many triangles: a load 700 to 3,500, a trailer's body 9 to 11,000 without its wheels, one track 5 to 8,000, a rig with every bolt-on there is adds about 15,000.

## Where it lives in the code

| What | Where |
|---|---|
| Palette, ground, undergrowth | `HUE`, `PAINT`, `BRUSH` in `art.js` |
| Hours of the day, and what each map does to the light | `MOODS`, `PLACES` in `art.js` |
| Sky, clouds, mountains, sun, haze | `makeSky`, `hills`, `makeLight` in `art.js` |
| Trees, brush, grass, rocks, logs | the `...Geo` functions in `art.js` |
| Rigs, paint, dirt | `rigview.js`, and the shape of each kind of truck in `shapes.js` and `bodies.js` |
| What holds a rig together | `bolts.js` |
| People, machines, cabins, buses, mines and tanks | `things.js` |
| Bridges, gates, culverts, the lookout, the power line | `works.js` |
| The test yard | `yard.js`. The ground under it is in `terrain.js` |
| Cabs: the tools for making one, the furniture, and which truck gets what | `cabin.js`, `cabfit.js`, `cabs.js` |
| The mountain, water, signs, flags | `trail.js` |
| The garage, which doubles as the test scene for the look | `stage.js` |
| The opening scene | `overlook.js`, and `MOODS.dusk` in it |
| The loading film | `FILM` in `reel.js`, shown in `#loading` in `page.html` |
| Interface colors | `:root` at the top of `page.html` |

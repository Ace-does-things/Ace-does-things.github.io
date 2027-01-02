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
- Vehicles read as the real thing: accurate proportions, clear front ends, windows, doors, grilles, lights and bumpers. Axles, diffs, driveshafts and shocks are visible. No logos. JT's 4Runner is the one exception, because Corin asked for that exact truck. It has its own badges, and its stickers are the names in plain cut out letters, never a copy of somebody's artwork. Its license plate is made up. The real one stays out of the game, and so do the photos it was measured from. Its body is one skin cut out of measured corners, not boxes and panels, and all of it is in `runner.js`.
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
- Water moves, and it's never glossy. Streaks of pale foam ride down a creek at the speed that stretch really runs, there's white water where it's steep, and a pond sits still. A creek that's up is fast and brown. What a truck does to it is foam too: a wave off the bumper, a V behind it, rings when it stops, and drops that fall back in (`pour` in `art.js`, `wetSkin` in `trail.js`, `wake.js`).
- Big maps don't look like they end. The hills past the edge start out the color of the ground they carry on from, turn into woods with openings in them, then haze. A hem hangs off the seam so sky never shows through it. `node dev/edge.mjs` looks for cracks.
- Open country never ends, so nothing on its horizon is painted scenery. Every far hill is land you can drive to, in the color of the trees or rock you'll find when you get there (`tintFar` in `frontier.js`).
- A rut is cut into the ground, not drawn on top of it. The walls are steep, torn and dark, and what came out of it is piled along both sides. Water only stands in the bottom, and torn up mud is rough, so it never shines like plastic. Two tires that go two ways leave two tracks. From the next hillside it's a dark line that's still in the right place (`ruts.js`).
- Whatever can roll you shows from behind the truck. A waterbar, a berm and a washout are cut out of the same dirt as the road, so their tops are pale and packed down, their sides are raw dirt, and the low spots are dark and damp, on a gray day too. It's only ever dirt: no paint, no markers, no signs. The bigger it is the more it shows, and it fades as somebody fills it in. Snow covers it, the way it does a real one. That's `dirtwork` in `country.js`, and `node dev/bumps.mjs` measures it.
- Mountains painted on the sky stand behind every real hill, never in front of one. Power line is dark wire, not string that glows.
- Of the solid things, the ground gets painted last, with only the painted mountains and the sky after it. It's the most work of anything on the screen, so whatever's going to cover it goes first (`LATE` in `trail.js`).

## Cliffs, bottoms and low cloud

This is open country, and it all comes from photos of the real thing, in the winter, out the window of a truck.

- A cliff is dark rock in columns, level along the top for a long way, with rock heaped up at the bottom and timber running right up to the lip. Brown black, never pure black, and a little warmer where the sun's been on it. Nothing grows on the face.
- Snow lies on the ledges of a cliff and nowhere else on it, so the rock always shows through. From across the valley it's one long dark line under a row of trees.
- The bottoms are where the brush is. Red brown stems in the winter with the snow showing between them, gray green leaves in the summer. Cottonwoods stand in threes and nines where the flat meets the hill, with pale trunks.
- Grass is mostly green with tan in it, more tan in dry pine country. In the winter it's all tan and it stands up through the snow. That's what makes a snowy field look like a field and not a blank page.
- One dead pine in a while is rust red, more of them along the rimrock. A few on a hillside is plenty.
- Woods have openings in them with a hard edge, the kind that hold snow. A hillside that's the same trees all the way across looks like wallpaper.
- Fences and poles are old. Gray wood, a few steel posts, some of it leaning and some of it down, and always a way through. Nobody's fixing it, and nobody's put up anything new.
- Low cloud sits on things. White heaps on the hilltops on a clear day, and on a gray one it comes down on all the high ground until the treetops go soft. It's gone before you get to it, so you never drive inside a card.
- None of it pops in. Brush draws down into the ground at the far end of how far it's seen, wire thins out, clouds fade, and a cliff is part of the ground, so it's there from as far off as you can see.

## Grass

- Green country is a carpet. A tuft is 27 or so flat blades, wide enough to run into the tuft next to it, darker at the bottom and pale at the tips. Desert, snow and dry pine country keep thin, scattered grass (`LUSH` in `art.js` says which is which).
- It drifts from deep green to pale over ten steps, and gusts cross it in slow waves with the tips catching light as they lay over. Green, olive and a little gold. Never bright yellow.
- From 15 metres out a tuft is just its 11 biggest blades. The rest have shrunk away by then, so nobody sees it change (`THIN`).
- Green places get planted twice over at Full grass and up: once as always, then again underneath, lower, with ferns in it (`lay` in `trail.js`). Taking a picture plants it three or four times over and keeps every blade out to 48 meters. The trail itself stays clean.
- Headlights top out (`DAZE` in `art.js`). Past that, more light hardly shows, so nothing in front of the bumper goes white, and far down the trail it's as bright as it ever was.
- It covers the ground, and the ground is the most work of anything on the screen, so thicker grass costs about nothing to paint.

## Under the water

- With the camera under, you see as far as the water lets you and the rest goes its color: clear and green in a creek, bluer and darker in a lake, brown in a flood, black at night with your headlights in it. It gets darker the deeper you go.
- Sun comes down in ripples that lie on the bottom and on the truck. From above they show on the bottom of a clear creek too, faint. None on a gray day, at night or in a flood.
- The top of the water from below is a window straight up and a mirror past that. Where it crosses the front of the lens there's a line, and from the driver's seat the line's on the glass and the cab stays dry until it isn't.
- Tires stir up silt the color of the bottom. Bubbles come off the tires, out of a pipe that's still blowing, and out of a cab that's filling up. All of it's gone the moment you come up.
- It's a few more numbers in the haze everything already gets (`sunk` in `art.js`), plus three small draws, and only with the camera in the water (`murk.js`). `node dev/murk.mjs` checks it.

## The camera

- The game is a handmade place, filmed with a real camera. So the place never changes, and the lens in front of it is what's real: sun spilling in from the edge of the picture, a few faint six sided ghosts, dust on the glass, corners a shade dark, and specks floating where the sun comes down (`lens.js`).
- Whatever's between you and the sun puts it out: a tree, a hill, the roof of the cab. The shadow picture knows what's close, and `open` in `lens.js` walks out to the skyline for the rest. The white of the sun and its rays are drawn behind the land, so they never lie on top of a ridge. Clouds, rain and night don't have any of it.
- Colors for the ghosts come out of the palette, and you should have to look for them. If you notice the lens before the truck, it's too much.
- It has to stay cheap. No blur, no second pass, nothing read back off the screen. Two draws and one line of math. Settings, Graphics, Lens turns it off. `node dev/lens.mjs` checks it.

## Taking a picture

- Pause, Take a picture. The world's frozen, so the picture gets seconds instead of a sixtieth of one: the same scene drawn about a hundred times and added up, each from a slightly different spot in the dot, on the lens, on the sun and in the sky (`snap.js`).
- It's still the game. Same paint, same light, same colors. What it adds is what a real camera and a real sky would: smooth edges, real blur, shadows that go soft with distance, and shade where the sky can't reach.
- It uses the paint that's already mixed. Anything that makes three.js mix new paint would stop a phone for ten seconds.
- Memory's the limit. About 80 MB on a phone and 185 on a computer, only while it's being made. `node dev/snap.mjs` checks that it all gets let go.

## Light in the air

- The reason to be out there at six in the morning. Pick Sunrise and the sun really comes up: it starts behind the ridge, gets over it in a minute or two, and it's full morning about seven minutes later. The fog lies in the low ground and burns off as it goes (`sunup.js`).
- Low fog sits at the bottom of whatever valley you're in, so climb and you come out on top of it. Clear mornings have it nearly everywhere, and how much is different every day, so some are a wisp and some are socked in. Dry desert gets a thin one about one morning in five (`Sunup.mist`).
- Rays follow the real skyline, shafts come down where the real shadows leave a gap, and a sun shower puts a rainbow across from the sun. Dust, exhaust and campfire smoke light up where the sun gets to them, and dust hangs around longer when the sun's low.
- All of it's strongest with the sun low and there's next to nothing at noon. If it's there all the time it's not worth stopping for.
- Camping trips go by the same rule, burned off by noon (`Trek.misty`).
- One thing out there never goes by luck. Every world of open country has one peak with a lookout on it above a sea of clouds (`billow.js`, `lookout.js`), and however you sleep there you wake up as the sun comes over them, with a clear sky and nothing on the screen for the first few seconds.
- The clouds are lit by the same sun as everything else: lavender in the troughs, gold where they face it, and other hilltops stand out of them like islands. From below they're an overcast that lifts as you drive up, and there's a minute of fog going through.
- A job keeps the hour it was written for. Only free roam gets the moving sun.
- It has to stay cheap: two or three draws, nothing marched through, nothing read back. On Low there are no shadows, so no shafts either. Settings, Graphics, Sun rays turns it off. `node dev/sunup.mjs` checks it.

## Alive out there

- Things that happen whether you're looking or not (`wild.js`). Clouds drag their shadows over the hills. The wind comes in gusts, and one wind moves the grass, the trees, the leaves and the clouds. Elk graze a long way off and leave if you push it. Birds go up out of the trees ahead of you. Fireflies come out at dusk in the woods.
- Nights are clear enough to stop for: the Milky Way, a moon with a face, a shooting star now and then. Northern lights about one clear night in three up in the snow, one in eleven anywhere else. Some nights there's lightning on the horizon, too far off to hear.
- High peaks go pink at both ends of the day, across from the sun. Cold clear mornings have ice in the air, and you only see it looking toward the sun. Dust devils cross the open ground on hot days. "After rain" is its own weather: wet, steaming and sunny.
- Rare on purpose, and never announced. No counter, no message, nothing to collect.
- Animals never turn up where you're looking, and nothing here touches the truck.
- Keep it cheap: each of these is one draw and it's off when there's none of it around. Cloud shadows are a few waves worked out on the spot, no picture to look up, and they're left out completely on Low. Less motion turns off the gusts and the lightning. `node dev/wild.mjs` checks it.
- Trap: don't write a smoothstep with the bigger number first. It works here, and a phone's allowed to do anything it wants with it.

## Trees

- Corin picked every one of these off a page of them: feathered Douglas firs, hemlocks and ponderosas, subalpine firs and junipers the way they really grow, and dead ones hung with lichen. They're all drawn in `boughs.js`, and whatever puts a tree on the screen gets it from there (`Boughs.shape`).
- There are three of each. On High, everything within 100 feet has every finger of every bough on it, from 900 triangles for a dead one to 4,400 for a subalpine fir. Out to about 200 feet it's a few hundred, and past that it's around a hundred that still have the right outline and a trunk you can see. Max goes farther with all of them, and a photo keeps the full ones out to 300 feet.
- Still cut paper: flat leaves with a fold down the middle and a jagged edge, light on top, dark underneath, and a dark middle you can't quite see through. No pictures of branches, and nothing round.
- In Open country a tree keeps its own shape out to 460 feet on High. Past that they're all one plain cone, because there are thousands.
- There's another way to do the far ones, off for now, on the dev screen's Numbers page (`decoy.js`): past about 150 feet a tree is a picture of the near one, taken from eight sides and two heights when the map opens. It's lit, shaded and hazed like a real one. Nothing swaps in one go: the next step comes in over the top of the last one, and only then does the last one leave. The same goes for the trees that thin out with distance, and the far edge.
- Shadows come off the old plain trees (`treeGeo` and `juniperGeo` in `art.js`). You can't tell on the ground, and thick woods would cost about 65,000 triangles more without that.
- No lichen where it's burned. A dead tree there is bare.
- Which way a triangle's wound shows, because the back of a leaf is painted half as bright. Get one the wrong way around and it goes dark.

## Up close

- From the road a bough is a few flat, folded fingers, and that's all it needs to be. From about 35 feet on in it grows. Every finger comes apart into twigs that start out lying right where it lay, the dark middle shrinks down to a trunk, and the trunk raises its bark: orange plates on a ponderosa, long furrows on a fir, a split silver pole on a dead one. From 16 feet or so each twig frays into a spray with a crease down it. Right up against it, the sprays grow needles. Grass, ferns, brush, sage, stones, boulders, ledges and dirt have finer cuts too, a few steps from the camera.
- Nothing on a tree swaps. Every step starts out as exactly the picture the last one left and grows from there, and it takes its time: no one foot of the walk in should do more than about a fifth of it. That goes for color as much as shape. A trunk can't turn into one with more sides, so the better one comes up through the old one from inside.
- More shapes, not more texture. It's still flat faces you can count, in the same colors and the same light. When something changes over you shouldn't be able to say what changed, only that there's more to look at.
- Dots are for things that are small, or that change over inside a step or two: plants, stones, the ground, and a tree clearing out from in front of your rig. The plain one leaves exactly the dots the fine one fills, so there's never a gap (`HOLES` in `upclose.js`). Stretched out over thirty feet they look like a screen door, so anything that has to change slowly should grow instead.
- Only so many trees get to grow at once, 4 of them on Low and 20 on Max, and the finer sprays go by the bough. Any more than that around you and the line comes in closer until they fit, so the thickest woods there are cost what they're allowed to and no more (`WOOD` and `LOW`). The lines ease in and out, so turning to look at a thicker patch doesn't make everything shrink back. The closest step is only for when you're on foot or flying, and it's one or two trees' worth.
- The one that grows is made out of the plain one, bough by bough. `Boughs.draw` writes down where it put every finger, limb and beard (`parts`), and `between` in `upclose.js` builds from that, so moving a bough takes care of itself. A new kind of part has to be added in both.
- A drive should cost next to nothing. With nothing near, nothing more gets drawn, and boulders, ledges and dirt are cut finer in the ground's own paint, so they never add a thing. `node dev/upclose.mjs` checks all of this.

## Whoever's driving

- A person cut out of flat triangles, with no face. The triangles are long and uneven, and each one's a shade off from its neighbors, so you can still count them behind a windshield.
- Down south cowboy clothes. A straw hat rolled up at the sides, a brick red pearl snap shirt with a bone yoke and long collar points, jeans, a buckle you could eat off of, and boots.
- They fit the truck. Nothing about where they sit is typed in for any one rig. The cab says where it put the seat, the wheel, the pedals and the levers, and they work it out from there, hat and all.
- Leave the view alone. From their own eyes there's no head, no hat and not much of a chest, and nothing of theirs is ever in front of the windshield.
- They have to stay close to free. The steering wheel is drawn as part of them and their shadow is part of the truck's, so a driver takes no more draws than an empty seat. A part of them only gets sent to the graphics chip when it's moved enough to see. Where the whole rig is one shape (`joined.js`) they're poured in with it, with a line in its picture for each of their joints. `dev/driver.mjs` checks all of it.

## The shop

Every bench in the vehicle creator gets its parts from one file, `jig.js`, so an axle, a gearbox and a radiator all look like they came out of the same place. If you're making something for a bench, look in there before you draw anything. If one of its parts is wrong for what you need, fix it there, for all of them.

**The three things in it**

- `Slice` is flat shapes and what a saw leaves: `face`, `side`, `solid` (a flat shape with thickness and holes), `off` (a line pushed sideways), `arc`, `ring`, `coil` (a spring), `hull` (a belt around pulleys).
- `Cog` is round shapes and teeth. `turn` spins an outline of `[along, out from the middle]` part of the way around and gives back `skin` (what's painted) and `cut` (what the saw left). `ring`, `lean`, `spur`, `inner`, `cone` and `splines` are teeth. They run along x unless you give them `Cog.Z`.
- `Jig` is parts you'd find in a drawer, and what color they are. It adds them to whatever `Kit` you hand it. The comment over each one in the file says what its numbers are.

| You need | Use |
|---|---|
| Paint | `Jig.stock()`: `cut`, `steel`, `raw` (ground or polished), `dark` (forged), `iron`, `alloy`, `brass`, `gear`, `hot` (a gear that's working right now), `weld`, `black`, `rubber`, `stripe` (a line on something round, so you can see it turn), `stand`, `oil`, `swept`. A bench only makes its own for what's painted, with `this.paints({...})` |
| A bolt, or a circle of them | `bolt`, `bolts`. The way it points is where its head is. `washer` puts one under it, `stud` makes it a nut on a stud |
| A weld | `bead` |
| A bearing | `cup` stays in the housing and gets sawn with it. `race` is the inside, the cage and what rolls, and it goes in whatever turns. Give both the same sizes. `taper` for tapered rollers |
| A seal | `seal` |
| A gear | `gear` |
| A driveshaft joint | `ujoint` for a whole one. `fork`, `cross`, `forked` and `tail` for one that has to bend |
| What a wheel bolts to | `hub`, `disc`, `caliper` |
| The end of a front axle | `cee` is welded to the tube, `knuckle` turns in it |
| A tie rod or a drag link | `rod`. It has a real ball joint on each end, and its stud goes up or down through what it's holding |
| A hose | `hose`. Say where each end screws on and which way that hole faces, and it leaves both of them straight |
| A dial | `dial` and `needle` |
| Hot and cold, or oil being pushed | `warmth(degrees, color)`, `push(how hard, color)` |

**What holds it up**

- One stand: two inch square tube, welded, in one color, on four round feet that screw up and down. The engine gets three inch. Nothing on a stand is orange, yellow or red.
- `sled` is the bottom of it and gives back how high its top is. `post` goes up from there. `saddle` holds something round, `chock` holds something round that's been sawn in half, `pad` holds something flat, and `plate` bolts to a face. Each of those gives back where the post has to stop, so nothing's guessed: `Jig.post(K,x,z,y,Jig.pad(K,x,bottom,z))`.
- A post stands on a runner or a crosspiece. Name the crosspieces you need with `cross`. A gusset only goes on a side that has tube under it.
- Size it to what it's holding, and keep the legs out of the way of anything that swings.

**Rules**

- Sawn faces are one color, on everything, moving or not. Rubber stays black. Red is only for the saw, and for trouble. Boiling water is a brighter red than either.
- Everything that turns has something it turns in, and every hose, belt and wire has two ends that go to something. If the real part goes to something that isn't on the bench, put a small version of that on the stand: a vacuum can, a pump, a motor for the belt.
- Put it together the way it goes together. A stud goes through what it holds and has a nut on the other side. A rod never comes out of its cylinder. A lever's bolted to the case it works.
- Sizes come from the math file, not from what looks good. If the picture and the numbers disagree, the picture's wrong.
- Under about 45,000 triangles with everything on it. Bearings, teeth and splines are where they go. Don't draw the end of a shaft that's inside something.

**Making a new one**

- `class ThingCut extends Cutout`, in its own `thingview.js`, loaded after `jig.js`. `Cutout` has `root`, `paints`, `bit` (a lump of parts that moves together), `back` (the half that's away from you), `along`, `coil`, `bolt` and `free`. Set `ground` to how high the floor is, and give it `see(page)` for where to stand and `step(dt)` for what moves.
- The room calls `Jig.walkUp(this)` when it opens and `Jig.from(this, ...)` in `look()`. That starts every bench from the same spot with all of it in the picture, then walks you up to the first page. Chart words are 11.5 or 12.5.
- Add it to `dev/shop.mjs`. That makes every bench with every kind of part on it and finds anything that floats, goes through the floor or weighs too much. `SAY=1` tells you the line that drew the loose piece.

The camp on the opening screen is in `campsite.js`: the chair, the cooler, the pot, the wood, the tracks behind the truck and the big pines.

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
| What only Ultra has: haze in the low ground, sun through the needles, sky on the water. More of the same place, never a filter over it | `FINE` in `art.js`, `dew` and `creekMesh` in `trail.js` |
| Trees | `boughs.js`, and the plain ones that only throw shadows in `art.js` |
| Brush, grass, rocks, logs | the `...Geo` functions in `art.js` |
| Rigs, paint, dirt | `rigview.js`, and the shape of each kind of truck in `shapes.js` and `bodies.js` |
| What holds a rig together | `bolts.js` |
| People, machines, cabins, buses, mines and tanks | `things.js` |
| The sea of clouds, from above, inside and below | `billow.js`, and `deck` in `art.js` for the fog in it |
| Bridges, gates, culverts, the lookout, the power line | `works.js` |
| The test yard | `yard.js`. The ground under it is in `terrain.js` |
| Cabs: the tools for making one, the furniture, and which truck gets what | `cabin.js`, `cabfit.js`, `cabs.js` |
| The two on long tracks: belts, wheels and running gear, then the bodies and the cabs | `longview.js`, `longcats.js` |
| Whoever's driving: what they're cut from, what they've got on, how they sit and steer | `driver.js` |
| A trunk with cuts in it, stumps, logs, the chainsaw, gloves, the axe | `Bark` and `Kitbag` in `sawview.js` |
| The mountain, water, signs, flags | `trail.js` |
| A truck's wake, its splash and the foam it leaves | `wake.js` |
| The ground up close and far off, its walls and its marks | `groundCloth` in `trail.js` |
| Trees, plants, stones and rock from a few steps away | `upclose.js` |
| Far creeks, and the land past the edge of a big map | `brooklines` and `beyond` in `country.js` |
| The garage, which doubles as the test scene for the look | `stage.js` |
| The benches: shared parts, bearings, bolts, stands | `jig.js`, and one `...view.js` for each bench |
| The opening scene | `overlook.js`, and `MOODS.dusk` in it. What’s sitting around camp is in `campsite.js` |
| The loading screen | `Reel` in `reel.js`, shown in `#loading` in `page.html` |
| Interface colors | `:root` at the top of `page.html` |

# Pick a line: the outline

What this game is turning into, what's done, and what's next. Read this first, update it every time a step ships.

## Where it's going, in Corin's words (Dec 24, 2026)

- "The end goal is a game focused on vehicle design for different goals."
- "The introduction is getting hired by an expedition company to scout out and explore and map forest roads. You have a budget and goals for each vehicle. And slowly progress to having more extreme achievements to accomplish."
- "You unlock new technologies, and with each technological progression you try to come up with on your own using natural language or imported designs; you face budget constraints and technology constraints. All aspects of the vehicles will follow this process of starting small cheap and easy and progressing."
- "Eventually you start getting contracts from other companies to do more extreme things with more extreme vehicles."
- "I want a procedural land generation that can fit the requirements of the contracts. It will start out in the woods of north Idaho or PNW and will eventually get to more extreme environments."
- "Take this each step at a time." "Don't overload yourself." "Have some creative freedom. Go wild."

Older rules that still stand: courses have no marked path. His own projects should be drivable. Playing with friends can come a lot later. Quality settings never change by themselves. It stays a home screen web app for now. The look of the world is in `ART.md`, the look of the interface in `UI.md`.

How it should feel, from him the same night: he loves the sound design, visuals, menus and effects of *Alto's Adventure* and *Alto's Odyssey*. *Mini Motorways* is his favorite phone game interface: satisfying, tactile. *Smashy Road* has a fun feel, not something to copy. Trucks and land stay muted, sky and light go bold, and the environment should be the beautiful part of the game.

After this list there's a studio pass, to make it feel like a well-designed phone game and not a web app. The research for it is here: https://claude.ai/artifact/VwBdY36q8DAT3VuRgEgKm7

## Added Dec 25, in his words

- "create the full game plot line, outline, and support structure for everything. Add maps, add abilities, add companies and contracts, the full scope of the game." It all gets finished as a web app first and ported later.
- "The main things I want when I wake up in the morning is the beginning of the campaign, which will be a separate mode from the free roam, and more vehicle customization."
- "Within the campaign, there should be several unforeseen events that force you to get creative in your route planning and driving. It shouldn't just be here's a road build a vehicle that can conquer the road. It should be. Here's a road and a condition or an event that happens build a vehicle that can handle it."
- Opening screen: "a very smooth animation on startup as well as immediately playing the intro theme. It should have one tap anywhere to begin screen with music and a well designed logo name across the top". The truck, the lake and the fire stay.
- Steering: "different steering modes where I can control the precise steering angle with a steering wheel, and I rotate it with my thumb rather than a slider." And the slider: "I do like that I can tap anywhere and that's where it centers, but I want it to stay planted there once I tap."
- "a gear loadout system where I can choose to bring certain things that fill up my available cargo space. These can be tools to help repair things or to help with capability."
- "Research good app design and make the UI incredibly polished intuitive. As well as all of your sound design stuff."
- "if you complete everything that we've talked about, you should go ahead and figure out what the game needs and continue adding things."
- The look of every screen: `UI.md`. The story: `STORY.md`.

## Added Dec 28, in Corin's words

- [ ] "Make sure there is a campaign reason for every technology to exist."
- [x] "Add deep realistic snow physics". Under Step 5
- [ ] "Add better water physics"
- [ ] "Add better looking clouds"
- [ ] "Also, add more realistic tire deformation at low pressures"

## Being built right now, and where (Dec 28, 2026)

Several chats work on this at once. Before starting something, look here and at the branches on GitHub. These are close to done in one chat, on their own branches, and go on main as each one passes its tests. Please don't start a second one of any of them.

| What | Branch | Its own files |
|---|---|---|
| Chapter three, The high side: all six jobs, a mine, slabs, odd jobs in the fall | `high-side` | `high.js`, `bore.js`, `crags.js`, `dev/high.mjs` |
| Getting out on foot, and felling a tree with your own cuts | `felling` | `foot.js`, `saw.js`, `sawview.js`, `timber.js`, `dev/foot.mjs`, `dev/tree.mjs` |
| Firewood, brush, rock fire rings, campfires | `campfire` | `wood.js`, `ember.js`, `flame.js`, `camp.js`, `dev/camp.mjs` |
| Free roam land that keeps going | `open-country` | `atlas.js`, `folio.js`, `frontier.js`, `tract.js`, `survey.js`, `wilds.js`, `places.js`, `dev/country.mjs` |
| Speed on every phone down to an iPhone SE 2, and a level above High | `speed` | `joined.js`, `dev/fast.mjs`, `dev/quick.mjs` |
| Models of trailers, loads, bolt-ons and track kits | `tow-models` | `carts.js`, `freight.js`, `hardware.js`, `hitch.js`, `dev/towed.mjs` |
| Models on the benches, and the opening camp | `bench-models` | `jig.js`, `outfit.js`, `dev/shop.mjs` |
| Every other model gone over, body shapes, the test yard, new sounds. Everything above lands here first | `model-pass` | `works.js`, `yard.js`, `things.js`, `shapes.js` |

## Rules for working on it

1. One step at a time. Each one goes live when it works, then gets ticked off here.
2. Physics stays honest. A part does what it would really do, or it doesn't go in.
3. Nothing he's saved ever breaks: old rigs, versions and drives load forever.
4. Every step is checked with `dev/` before it ships (see the bottom).

---

## Step 1. Weather, graphics menu, speed, chase camera

- [x] Clear, cloudy, rain, fog, snow at any hour on any map. Wet and white ground change grip and drag
- [x] Graphics menu: sharpness, shadows, grass, trees, frame rate. Nothing automatic
- [x] Cheaper to draw: about a third of the draw calls and 15 to 30 percent less time in the test renderer, same picture
- [x] A chase camera that holds still and does the same thing every time. Same distance, same angle, and it only moves for a real turn or a hill in the way
- [x] Checked and live (Dec 24, 2026)

## Step 1b. Music, sounds and an opening screen

Asked for Dec 24: "put together a sound library, and create some high quality and resolution synthesized audio for the game", "a well written original score for the main theme. Something that fits the game really well", "a pretty Home Screen when you first open it."

- [x] Main theme, "Low Range". Written and rendered here (`dev/sound/theme.py`), then Corin ran it through Suno for a more natural feel. His take is the one in the game: `dev/sound/in/theme-suno.m4a`, made ready by `dev/sound/bring.py`
- [x] The garage loop is the first 24 bars of his take, so the two sound like one band
- [x] Driving music, from Corin's Suno takes (`dev/sound/songs.py` readies them, `score.js` says when each one plays): Third Gear on fast gravel in clear daylight, A Day Off on red rock or granite with no job, Unfinished Tape at the survey cap in High water
- [x] Little pieces cut from the same tune: a flag, the summit, something new, getting paid (the last two wait for the career)
- [x] Sound library, all from scratch (`dev/sound/sounds.py`). Tires on eight kinds of ground, two ways to spin. Metal, shafts, beads, glass, springs, winch, air, starters, weather, places, a campfire, buttons that play notes
- [x] Opening screen: the last rig you drove, parked over a lake at dusk with a fire going
- [x] A curtain between places in the colors of wherever you're headed. No more pop-up with a progress bar
- [x] Settings in one place: music, sounds, on silent (iPhone), graphics
- [x] Updates only download what changed
- [x] Live (Dec 24, 2026)

Claude can't hear. Everything is checked by measurement (`dev/listen.mjs` records what the game plays), so what Corin says it sounds like beats what the numbers say. Real recordings of a real 5.0 would beat both.

## Step 2. The rest of the October list

- [x] Damage: tie rods that bend and pull to one side, dents where it actually hit, cracked windshields, what's hurt on the pause screen. Fixing costs time out there. The body only gets straightened in the garage
- [x] Trailers: trail trailer, camp trailer, car hauler with any rig strapped on it. Drop one in Setup, back up to it, hook up again. A parked one is solid
- [x] The Suburban 2500, stock and built, with its own body. It tows the XJ
- [x] Fuel burned by how you drive, tank and range on the spec sheet, less range with a trailer on
- [x] Two builds side by side in the garage with their numbers next to each other, and a mark for the version that's the real truck
- [x] A tester that builds random strange rigs and looks for blow-ups (`dev/fuzz.mjs`). It found that big motors on an automatic could run away to infinity in low range. Fixed
- [x] Live (Dec 24, 2026)

## Step 3. Bigger maps

- [x] Forest roads: two kilometers of drainage from any word. Rain cuts the hills first (a real erosion model), so every draw runs down to one creek and the edges of the map are the ridges around it
- [x] Roads laid out the way a logging outfit would, by a search that knows how steep a truck can climb and which way it's pointed. A mainline up the creek, a road to the lookout, spurs to landings, closed roads, a jeep trail straight up, a power line trail from tower to tower. 11 to 13 km in all
- [x] What's wrong with each one: ruts, mud, waterbars, berms and gates, washouts, slides, trees down, ledges, fords. Good roads get bridges and culverts
- [x] Things to see: a fire lookout, a transmission line, log decks, clear-cuts, meadows, road numbers on posts
- [x] A paper map that starts blank, fills in where you've been, and keeps what you found. The lookout fills in everything you can see from it
- [x] The 256 m mountains are exactly the same as before
- [x] Live (Dec 25, 2026)

How it works: `land.js` makes the country (no drawing), `country.js` draws it, `paper.js` is the map. `Country.shape()` is the one function that knows the height of any spot. Three windows of ground (25 cm, 1 m, 4 m) ride along with the rig and wrap around in memory, so only the strip you're coming up on gets worked out, a couple of milliseconds a frame. The tires feel a 12.5 cm copy of the same triangles you see. Everything comes from a `BRIEF` (how tall, how steep, how wet), which is what a contract will hand it.

## Step 4. Customizing that makes sense

- [x] Tap the part you want to change on the rig itself. The camera goes there, the body turns to glass, and you see only what that part can be
- [x] Every choice says what it does to the rig you have: clearance, weight, crawl, flex, what breaks first now
- [x] Motors, gearboxes and transfer cases are really there under the hood, and change when you change them
- [x] Suspension as a drawing you can edit: links, leafs, coilovers, bars, beams, and ties between corners. It cycles on paper, and on a flex rack in the garage
- [x] It tells you what your design does: whether it binds, wraps, wanders, steers itself, rolls the pinion or squats
- [x] New suspension from plain words, with your own name on it, on the shelf for any rig after that
- [x] Works three ways: typed in the app and read by a built-in reader, asked of Claude where Claude is there, or pasted in from a chat
- [x] Cutting brakes with a lever to pull, self-leveling struts, corners tied together with valves in the cab
- [x] Saved versions name themselves after what changed
- [x] Live (Dec 25, 2026)
- [x] Seventeen more motors and seven more gearboxes, from a Suzuki 1.3 to a Power Stroke
- [x] Something to do to the motor you have: turbo kit, supercharger, cam and heads, stroker, tune, propane. More power makes more heat, and the radiator has to keep up
- [x] Radiators and fans, disc brakes and hydroboost. Drums quit for a while after a creek
- [x] Boggers and studded tires that really are better at one thing
- [x] Wheels in six styles, any color. Stripes, two-tone, hood paint, flat to gloss, honest rust, dark glass, seat color, a name on the door
- [x] Beds: flatbed, tray, canopy. Doors off, roof chopped
- [x] Skid plates, grille guard, four roof lights, fog lights, rock lights, amber lamps, onboard air, second battery, jerry cans, roof tent, stacks, whip
- [x] Night, on every map. The lights you bolted on are the light you get

His own ideas it builds: leafs shackled at both ends with the shackles tied so they swing opposite, a triangulated front traction bar on a drop link, a pitch lock on a floating plate with a Watts link, two stacked packs, shackles both ends with radius arms, cantilevered coilovers, hydraulic sway bars worked from the cab, a single main leaf with coilovers, cutting brakes, struts that level the body.

How it works: `suspend.js` is the parts language, how each part turns into physics, and the solver that cycles a design (`study`). It agrees with his own suspension lab from October: a 72 inch wishbone on a drop link fights about 280 lb in droop, both places. `words.js` is the reader, `parts.js` the catalog (weights, used prices and tiers, ready for the career), `sketch.js` the drawing, `bench.js` the screen. Stock suspensions still use their old code, so old rigs drive exactly the same.

## Step 5. Tracks and the weird stuff

- [x] Deep snow. How far you sink depends on how much weight sits on how much rubber, spinning digs you deeper, and it all has to be pushed out of the way. How far it packs down and what that costs you come from the Army's cold lab. It's deeper in the hollows, the frame and the axles drag in it, and the second trip in the same tracks is easier. Any map, from the weather button
- [x] Deep mud and muskeg. How far you go down, what it drags and what there is to pull against come from published formulas, for the weight, the tire and the air in it. Quit when it quits moving and you can back out. Keep your foot in it and it digs down until it's sitting on its frame, and then it takes about what the Army says it takes to pull it out. Muskeg's a mat of roots floating on peat soup. It sags and carries you, until you've been down the same track too many times or you spin. Mud season's on the weather button, and it's worst in the flats because water runs off the hills. The spot you start from is packed down on every map, in mud and snow both, so you get a run at it. There's a pit of each in the Test yard, and the mud holes on the old roads have some depth to them. `node dev/mud.mjs` checks all of it against people who measured the real thing
- [x] Steering by slowing one side: skid steer, for anything
- [x] Steering by bending in the middle, with two rams at the joint. Nothing gets held back to turn, so all four tracks keep pulling the whole way around
- [x] Track kits in place of tires on any rig: all four corners, extra wide, or a half-track. Each one rocks by itself to lie flat on whatever's under it
- [x] A snowcat on four tracks, with both ends steering
- [x] Two long tracks. A snowcat with one belt down each side and two levers where the wheel should be, or a pump for each track so it turns in place. Every road wheel has its own spring and finds the ground by itself
- [x] Rigs in more than one piece, joined by a powered hitch. The Army carrier is two bodies on four belts, and it floats
- [x] Floating. An eight-wheel puddle jumper that paddles with its tires, and foam and seals for anything else
- [ ] The strange ones, below

Vehicles to build from, common to weird. Each one is a reason for a part to exist:

| Kind | Real ones to look at | What it brings |
|---|---|---|
| Beater 4x4 | XJ, Samurai, first-gen Toyota pickup | Where everybody starts |
| Portal and torsion-tube trucks | Unimog, Haflinger, Pinzgauer | Clearance without big tires |
| Six and eight wheels | 6x6 Hilux, MAN KAT, Tatra backbone 8x8 | Load, trench crossing |
| Skid-steer amphibians | Argo, Sherp | Huge soft tires, swims, turns in place |
| Bag tires | Rolligon | Tundra without leaving a mark |
| Half-tracks | Kettenkrad, Citroën-Kégresse | Steers like a truck, pulls like a tank |
| Two-track snowcats | Thiokol, PistenBully | Low ground pressure, side hills |
| Four-track snowcats | Tucker Sno-Cat | Each track pivots on its own axle, so it bends through turns |
| Two-piece carriers | Hägglunds BV206 | Tracks, a powered joint, floats |
| Fast tracks | Ripsaw | Speed on tracks |
| Overland trains | LeTourneau Sno-Train, TC-497 | A motor in every wheel, as many cars as you want |
| Screws | Fordson Snow Devil, ZIL-2906 | Slush and swamp where nothing else moves |
| Walking excavators | Menzi Muck | Wheels on legs, climbs with its arm |
| Leaning buggies | Swincar | Wheels on pendulum arms, sits level on a side hill |
| Rovers | Rocker-bogie, NASA's ATHLETE | Six wheels, no springs, other gravity |
| Walkers | Plustech harvester | Legs |

## Step 6. The career

Its own mode on the opening screen, with its own save. The whole plot and every company is in `STORY.md`.

- [x] The opening film. Plays once, the first time you open the campaign, before anybody talks. Skip it any time, and watch it again from Settings. A minute nine, cut from the jobs: the map, the slide, the bridge at 18, the power line, the fire, then where it's all going (granite, red rock, snow, the lake, the ice) and the lookout. Every shot is the game's own trucks, land and physics through a film camera (`dev/film/lens.js`), so nothing in it is a promise the game can't draw
- [x] Its score, "The North Line" (`dev/sound/northline.py`), built on the same six notes as "Low Range". 80 beats a minute, so a bar is three seconds and every cut is on a beat
- [x] Corin's Suno take of it is the one in the game: `dev/sound/in/northline-suno.m4a`, put on the cuts by `dev/sound/bring_northline.py`. The paper, the pencil and the lake ice are ElevenLabs (`dev/sound/in/film`), and every engine is the one that rig really has
- [x] Every rig bolted together properly, in the game as well as the film (`bolts.js`). Frame rails and crossmembers, brackets on both ends of every arm, link, spring and shock, engines and gearboxes on mounts, seats and tanks and bars held by something, wheel wells, bearings on the cat's shafts. Tie rods, drag links and steering racks move when you steer. The trailers got the same
- [x] The truck bugs from the December 27 list. You can see out of the Samurai camper, and the engine bay is closed off from every driver's seat. No more slots in pickup beds beside the wheels, square flaps hanging out past the front bumper, ragged corners on the pickups' hoods, or two side markers on one corner of a wagon. Both campers' boxes sit on their trucks instead of in them, and the snowcat's step clears its tracks. Shackles, coils and driveshaft joints don't turn around their own length when the truck turns
- [x] Every shock finds its own clear spot between the frame and the axle, and a driveshaft that crosses a crossmember goes through a hoop in it
- [ ] What still touches, by a centimeter or so (`node dev/studio.mjs through`): shocks on a few leaf trucks and the kei trucks, the amphibian's stub axles, and control arms that run along a rail. The arms follow the physics, so the geometry has to move, not the drawing
- [x] What breaks stays broken: flipping a truck back over doesn't revive a drowned, blown or empty engine, and one-time gear is gone once you've used it. Coming back to a job puts every piece of the truck exactly where it was
- [x] Songs come off the tape a few seconds at a time (`tape.js`), and a finished job lets go of its land, so a phone holds a lot less
- [x] A driver in the seat, in the game as well as the film (`driver.js`). Cut out of flat triangles the way Corin wanted, in down south cowboy clothes: straw hat, pearl snap shirt, jeans, big buckle, boots. They sit in whatever seat the rig's really got, sized to fit under its roof, with their hands on the wheel and their feet on the pedals. One hand does the shifting. They look into a turn, and over their shoulder backing up. From their own eyes you see arms and knees and never the hat. They take the same number of draws as an empty seat, and they get out when you do. `dev/driver.mjs` checks all of that in every rig
- [x] The stack is a real pipe now (`stack.js`). It starts in the turbo, the manifold or the headers, runs under the truck, and comes up behind the cab through a collar in the bed floor. A wagon hasn't got anywhere to do that, so there it goes up the back corner. A V8's two sides get joined by a crossover, and the big army trucks get a fat upright muffler. There's a slotted heat shield, straps that hold on to something, and a turnout with soot in it that the smoke comes out of. Corin: "it looks a little plain and drawn in the wrong way" and "make sure it's all connected"

- [x] Hired: Long Draw Field Company, Harlow, Idaho. A company truck, forty blank sheets from 1986, and a first job
- [x] Chapter one, "Thaw": six jobs you can play start to finish. Every one of them changes on you partway through: a hillside goes, a pipe blows out, a bridge knows what you weigh, trees come down at night, somebody's hurt, the creek takes the bridges
- [x] Money: buy one of five tired rigs, pay for parts by what you change, sell back what you take off, pay for fuel and what you broke
- [x] Packing: room and weight both run out. 28 things to bring, and every one does what it says out there
- [x] Getting out: walk ahead and look, saw, dig, jack, patch, weld, air down, ask June for another way, wait for daylight
- [x] Breakdowns that are real to the simulation: no fan belt means no air through the radiator, so it gets hot because it's hot. Hit something hard enough and what breaks is whatever was behind it
- [x] Sheets fill in and stay filled in, washouts and all
- [x] Five companies, each wanting something different from a rig
- [x] Parts come onto the shelf as you finish jobs
- [x] The free garage stays. The career is a separate save
- [x] Odd jobs that never run out, from anybody you've worked for: haul it, open it, pull it out, find them, map it, mark it, get steel up to a tower. Each has one thing you know going in and one or two you don't
- [x] Forty sheets on the wall, filled in as far as you've driven them. Go to any of them just to look
- [x] Things that can happen to a road are a deck of cards. Before one gets played, it checks there's another way your rig could take, or that you brought something that'll open it
- [x] A slide, a dead bridge or a blown culvert on an odd job only goes where there's another way around, both out and back. Dig out a washout and the rocks are out of it too (Dec 29, 2026)
- [x] Close the game partway through the backburn and every fire is still lit when you come back, and so is the count of gaps you left (Dec 29, 2026)
- [x] Doing right by a company gets you parts nobody else will sell you yet
- [ ] At each unlock you design your own version, in plain words or drawn, inside a budget. It goes in your catalog under your name
- [x] Chapter two, Dry: six jobs, a real fire, water that slops, a race, a choice, a backburn (Dec 25, 2026)
- [x] Went over chapters one and two: Second place no longer gets stuck on the W, bridges hold the same on any phone, every brief says how far and how high, and rough driving counts when you give somebody a ride (Dec 28, 2026)
- [ ] Chapters three through eight

First sketch of the ladder, each rung for every kind of part:

| | Start | Then | Then | Later | Far out |
|---|---|---|---|---|---|
| Rolling gear | 29 to 31s | 33 to 35s, beadlocks | 37 to 40s, portals | Bags, bogies, half-tracks | Tracks, screws, legs |
| Suspension | Tired leafs | Lift, shocks | Links, coilovers | Tied corners, hydraulic | Active, leaning, walking |
| Driveline | Open diffs | Lockers, gears | Doublers, one-tons | Hub motors | Torque to any wheel on its own |
| Power | Whatever it came with | A better junkyard motor | Turbo, diesel | Hybrid, electric | Fusion |
| Gear | Hi-lift, strap | Winch, lights | Trailer, tank, snorkel | Crane, plow, second car | Drones, a camp that comes along |

Contracts, easy to extreme: map a logging spur. Clear blowdown. Resupply a lookout. Recover a stuck log truck. Find a way around a slide. Survey a mine road. Haul drill gear over a pass. Open a snowed-in lodge. Cross muskeg to a weather station. Run a line over sea ice. Drive into a crater. Then somewhere without air.

## Step 7. Land that fits the contract

- [ ] A contract says what the ground has to be like: how steep, how soft, how wet, how tight, how far, what's in the way
- [ ] The generator builds land to that, puts the goals in it, and proves there's at least one way to do it
- [ ] North Idaho and the PNW first: ridges, draws, creeks, clear-cuts, old grades, mud, rain
- [ ] Then slickrock and dunes, high snow, tundra and muskeg, glaciers, volcanoes, the Moon
- [ ] Old climbs keep their seeds

## Someday

- [ ] Friends
- [ ] A real map from real elevation data around Coeur d'Alene
- [x] Ground that keeps your ruts (`ruts.js` draws and saves them, `Ruts` in `terrain.js` is what the tires feel). They're still there when you come back, on the last eight maps you were on. A job keeps its own until it's done, and the Test yard gets raked every time. Snow covers the old ones, and its own go when it melts. Smooth out the ruts is on the pause screen

---

## Step 8. Things the first hour needed (Dec 25, 2026)

- [x] The small map opens into a full one: drag, pinch, stick a pin in it, draw on it with a grease pencil. It tells you how far by the roads you know
- [x] The map is a real topographic sheet: contours every forty feet with heights on them, a lettered grid, north and a scale. In the campaign it comes with the 1986 roads printed on it, right or wrong
- [x] Hints sit on the control they're about and go away once you've done it. No more tips on top of the radio
- [x] Get out only lights up when there's something to get out for
- [x] The radio, the goal and the small notices stack instead of covering each other, either way you hold the phone
- [x] Every bridge meets its road. About one in fifteen used to hang over a junction with a step up to it
- [x] A drone: two batteries, goes up, looks ahead, fills in the map. In free roam too
- [x] Odd jobs for Fire District 6: water runs, a pump, and three smokes you can see from the next ridge
- [x] Burned hills: a new two kilometer map, black snags and ash with green the fire missed. Smoke is a kind of weather now
- [x] High granite: a third big map. Long ledges, larches gone gold, trails instead of roads
- [x] Two-wheel drive, on anything with a transfer case that can do it
- [x] Runs a lot lighter. A phone that gets hot slows everything down, so the ground, trees and rocks far off are drawn with a fraction of what they were. A setting for how much detail is in the ground, one for 30 frames a second
- [x] A manual: forty-some pages, with a moving drawing for every part of a truck that's easier to see than to read about, and what's true about the rig you're in
- [x] A dev screen behind a password: jump to any job, money, parts, break things, change the sky, fly the camera, put the truck anywhere, copy a bug report
- [x] Dents and cracked glass can be fixed from the pause menu, for now
- [x] Close the game in the middle of a job and it's waiting where you left it: same spot, same minute, everything you'd done still done
- [x] New sound for everything but the engines, made with ElevenLabs and mixed here. `dev/sound/real.py` has every take and what it became. Engines wait for a better idea
- [x] "Generate a lot more gravel and other driving noise in general so it doesn't sound quite so repetitive." The tires were ten loops, about four seconds each, and you could hear them come around. Nothing under a tire is a loop anymore. There are nine and a half minutes of it, on twelve kinds of ground, and each side of the truck picks its own pieces to play. On top of that there are about 1,400 single sounds, dealt off a shuffled pile: stones, sticks, splats, springs, knocks and whatever's loose in the back. Go slow and you hear each stone. `grit.js` says what each tire is doing, and the bottom of `mill.js` plays it. A kind of ground opens when a tire's about to touch it and closes when memory gets tight. The recordings are ElevenLabs, in `dev/sound/in/grit`, with what was asked for in `prompts.json`. `dev/sound/grit.py` cuts them up and packs them. `node dev/grit.mjs`

## From the play testers

- [x] Headlights break when you hit something with them. A broken one is dark, and lamps off the parts shelf go too
- [x] Say what to do. Every goal has a line under it that says how, a tag over the spot in the world with how far it is, one big button when there's one thing to do, and the briefing lists the steps
- [x] The thing you're sent to get is really there: drums, crates and steel standing on the ground, one less every time you load one
- [x] The opening screen shows your rig fixed up, whatever you did to it
- [x] A truck down in the creek next to a bridge doesn't get thrown in the air anymore. The bridge has sides and an underneath now, and a curb log that'll hold a tire at a crawl. `node dev/under.mjs` drives at them from every side
- [x] Roll it twice in the same hole and you get pulled back up to the road
- [x] Real voices for everybody in the campaign but you. The clips are in `voice/`, `voice.js` plays them, and `tools/voices.py` puts new ones in
- [x] A loading screen worth looking at: a very low poly electric XJ driving along a lake at dusk past a campfire, seen from a drone alongside. It's all in `reel.js`, drawn on its own thread, and it goes for as long as the loading does
- [x] Engine sounds out of a real engine simulation (NEXSTEAD-GAMES/engine-sim-unity, built on Ange Yaghi's engine-sim, MIT). Thirty engines, each with its own bore, stroke, firing order, cam and pipes, tuned until it makes what the real one makes, then recorded. How: `dev/engines/README.md`. What plays them: `mill.js`
- [x] The same simulation running on the phone, so an engine you build gets a real dyno curve and its own sound
- [x] Everybody starts with one stock Cherokee. There are eleven trucks to build from, ten of them opened by campaign jobs, and the parts on the campaign's shelf are the ones you can use in the garage. His own rigs only come out with the dev password. It's all in `open.js`. Dev screen, Campaign, shows the garage the way a player sees it
- [x] Reset all progress, at the bottom of Settings. One copy of the old game stays on the phone and can be put back
- [x] Low range with the tires spinning threw the motor to 100,000 rpm. A new ratio only ever meets the wheels through the clutch now, and low range picks a gear the motor can take or waits for the tires to slow down
- [x] Automatics never left first gear. They do now
- [x] Small trees go down when you hit them fast enough. Taller takes more speed, heavier rigs need less, and anything over 26 feet still stops you. They stay down until the next drive, and through closing the game partway through a job. `node dev/fell.mjs`
- [x] Over-revving. A money shift really hurts the motor, and what goes depends on what's in it
- [x] A new layout: one screen, one job. Home goes to camp, where to, or the garage. Back is always top left and always goes up one step. In the garage the truck gets the whole screen, parts are in six groups down the left, a job goes job, truck, load, pause has the hour and the weather, and settings has tabs. Where things go is `layout.css` and `layout.js`. What they look like is still `ui.css`
- [x] How that layout looks, gone over top to bottom. Every world and every job has a real picture now, taken in the game with the opening film's camera, and every truck gets its photo taken by the game itself, yours included (`photo.js`). The gauges, readouts, buttons and tabs are one set in `ui.css` that every screen shares. The map's a printed sheet on a table, and June's wall has all forty of hers up
- [ ] Radio stations in the rigs
- [x] Pick a rig before each later job: the last one, another you own, or a new build. `node dev/which.mjs`
- [x] Anything that's a number going up or down is a slider: tire size, air, transfer case and axle gears, shaft splines. A group of choices whose names are all numbers in order turns into one by itself (`Shop.rungs`), so new parts get it for free. Corin asked for this Dec 27
- [x] Real interiors, a different one for every rig: its own dash with gauges that read what the truck's doing, a wheel, levers and pedals that move when you use them, seats, doors, a ceiling, and whatever people leave in a truck. The rules are in `ART.md` under Inside a cab. `node dev/cab.mjs`
- [x] The land from far off and up close. Far creeks run in a steady line instead of broken dashes, ledges and boulders are solid rock instead of a row of teeth, patches on a hillside don't have outlines, and big maps carry on past their edge with no sky showing through the seam. The rules are in `ART.md` under Land, near and far. `node dev/edge.mjs`
- [x] "I also want the trees to have another step up in detail, but only when you get close-ish to them." "Do the same thing with trees, rocks, shrubs, and grass on the ground." Boughs turn into sprays and then into needles as you come up to them, trunks grow bark, and grass, ferns, brush, sage, stones, boulders and ledges do the same, all by the fade the trees already had. It's only what's within a few steps of the camera, so a drive costs what it did. `upclose.js`, and the rules are in `ART.md` under Up close. `node dev/upclose.mjs`
- [ ] Get out and fell a tree with your own cuts
- [ ] Firewood, brush, rock fire rings, campfires
- [ ] Land that keeps going, for free roam
- [ ] Faster at every quality level, down to an iPhone SE 2, and a level above High

## Step 9. The vehicle creator

What he asked for and the plan are in `CREATOR.md`. Then every 3D model brought into line with the others, then sound.

- [x] Engine math, checked against real engines. It isn't math, in the end. It's the same simulator the sounds came from, running on the phone
- [x] An engine bench: pick everything, watch the air and fuel go through it, pull it on a dyno, hear it
- [x] Turbos and blowers that sound like the size they are
- [x] "We should add volumetric coal rolling and exhaust based on engine problems as well as more realistic engine behavior in game." Black is fuel it didn't have the air to burn, blue is oil, white that hangs around is coolant, and white that's gone in a second is a cold day. Turbos take a second to wake up. Thin air costs 3 percent for every thousand feet. Carburetors flood when you lean them over too far. If you're shifting for yourself, a ledge in third kills it. Boil it long enough and the head gasket goes. The motor's half is `fire` and `breathe` in `physics.js`, with what's different about each one in `lungs` (`rigs.js`). The smoke is `smoke.js`. It's one draw, nothing at all when there isn't any, and `REACH` is the most it's ever allowed to cost
- [x] "The smoke looks good. It's a bit aggressive though. Could we turn it down and make it disperse a little more naturally?" and "Also if there are any numbers you can tweak to have the noise pattern behavior go away that'd be great. It looks like it's flickering almost." There's about half as much of it now. It wanders as it comes out, spreads faster the bigger it gets, comes apart and thins out to nothing. The flicker was two things. Every puff was getting cut from a different piece of the pattern each frame, and new puffs popped out of the pipe whole, about ten times a second. Now a puff keeps the piece it was cut from, and it leaves the pipe in one steady stream. How much there is of each kind is in `breathe` (`physics.js`), and how it spreads is `WIDEN` and `drift` (`smoke.js`)
- [x] Every pipe on the engine you're building, drawn over: manifolds, headers, mufflers, intakes, fuel lines, turbos, coolers and what runs between them, on all thirteen layouts. Each one starts on something, ends on something and goes around whatever's in its way. `plumbing.js` and `boost.js`
- [x] Over-revving: a money shift hurts the motor, and what goes depends on what you built it with. Bent valves first, a cylinder at a time, then a rod
- [x] Axles: housing, gears, diff, shafts, joints, tubes, tie rod and paint, cut open on stands, and a way to twist one until something breaks
- [x] Frames: five kinds, how big, how thick, what steel. They twist, you can see it, and a bad landing bends one
- [x] Starting a truck from a bare frame: two rails on stands, and every piece picked by hand until it's a truck. In the campaign you pay for each one
- [x] Gearboxes, transfer cases and driveshafts: every gear by how many teeth, cut open on stands, and a clutch to drop until something breaks
- [x] Tires and wheels: tread, rubber, sidewall, wheel, bead and air, on a stand you can saw in half, sitting on whatever you pick. Let the air out until something goes
- [x] Brakes: discs or drums, calipers, rotors, pads, what helps your foot and how much goes to the back, on a stand you can watch work. Stop it from 60, or ride it down a mountain till they glow
- [x] Cooling: the radiator, fans, pump, thermostat, cap and what's in it, sawn in half so you can follow the water. See how hot it runs doing six things on any kind of day, or run it and watch
- [x] Steering: the box, the rods, the pump, a ram, the wheel and how the front end's lined up, cut open on a stand with the tires on it. See what it can turn sitting on what, how fast, and how much road it takes
- [ ] Every model, side by side
- [ ] Sound

## How to check a change

- `node dev/world.mjs` the old mountains must come out exactly the same
- `node dev/drive.mjs` physics: sits still, climbs, turns, tows, bends, burns. Then drawn suspensions, tied corners, cutting brakes, and the plain-words reader (`dev/drive2.mjs`)

- `node dev/cats.mjs` the two snowcats: how they climb, turn, stop, float and sink next to the real ones, then every page of the garage for them, both cabs, and a drive
- `node dev/mud.mjs` mud, muskeg, deep snow and ruts, against people who measured the real ones. About 15 seconds. `node dev/mud.mjs snow` for just one part
- `node dev/fuzz.mjs 60 1` sixty random rigs from seed 1. Slow, so run it when the physics or the build files change
- `node dev/app.mjs` the phone app start to finish. `node dev/inclaude.mjs` the copy inside Claude
- `node dev/cost.mjs` what a frame costs, piece by piece. Compare before and after, never as real speed
- `node dev/lab.mjs` the dev screen, the repair button and every page of the manual. `node dev/roads.mjs` every bridge and fallen tree on every sheet. `node dev/under.mjs` over, off and under the bridges. `node dev/keep.mjs` closing the game partway through a job (`FROM=` an older copy of the game starts the jobs in that one and opens them in this one)
- `node dev/start.mjs` somebody new: one rig, what's locked, what opens it, the reset button, and a phone that already had his rigs on it. The other tests load `dev/mine.js`, which puts the dev password in
- `node dev/garage.mjs` somebody who's just started, pressing everything in the garage: nothing they can press leaves them with a rig they can't keep, and every page can be put back
- `node dev/fingers.mjs` fingers on the garage, Where to, driving and the map when the phone never says one of them lifted: one still looks around, two still zoom
- `node dev/revs.mjs` over-revving: what's safe, what isn't, and what it costs you
- `node dev/axle.mjs` axles you build: the numbers, every button on the bench, and buying one in the campaign. `ONLY=paper` for just the numbers, which is quick
- `node dev/box.mjs` the same for gearboxes, transfer cases and driveshafts
- `node dev/tire.mjs` tires and wheels, the same way. `node dev/brake.mjs` brakes, and that the sim gets as hot as the bench says. `node dev/cool.mjs` cooling, the same way
- `node dev/frame.mjs` frames, the same way
- `node dev/bare.mjs` building a truck from a bare frame, the same way: 1,500 random ones on paper, one built by pressing things, and one paid for a piece at a time
- `node dev/engine.mjs` engines you build, as numbers. `node dev/room.mjs` the engine room on a pretend phone, dyno and recording included
- `node dev/smoke.mjs` engines that breathe, stall and get hurt, and what comes out the back: how black every diesel gets, that every truck's smoke starts at the end of a real pipe, that it doesn't flicker, and that it never costs more than it's allowed to. `ONLY=paper` for just the numbers
- `node dev/pipes.mjs check` every pipe on 503 engines, about a minute: every layout with every header and every kind of boost, the rest picked at random. It lists pipes that go through each other or the engine, stop short, kink, stick out in front of the cut or touch the floor. About ten engines still come up, a few millimeters each or on sizes nobody builds. `node dev/pipes.mjs look OUT.jpg '{"d":"Jeep 4.0","v":"f34l"}'` takes a picture of one
- `node dev/stack.mjs` follows the stack from the motor to the tip on every truck, every bare frame build, every gas and diesel motor, and a couple of random piles of bolt-ons each. It lists any that come apart, don't reach the motor, stand on nothing, run into a tire or a driveshaft, or don't have the smoke at the tip. About 40 seconds. Run it when a frame, a body or a motor changes shape, or there's a new one
- `node dev/listen.mjs OUT.wav SECONDS "setup" "every frame"` records what the game plays and prints how loud each part is
- `node dev/grit.mjs` tires on every kind of ground, and the truck: it's all there, it goes quiet when you stop, it never comes around in a loop, it lets go of memory, and an old phone still gets something. Run it after `python3 dev/sound/grit.py`, or when `grit.js` changes
- `node dev/edge.mjs` the seam where a big map's real land stops: 480 views on six maps, and no sky through the land in any of them. Run it when `beyond()` or the ground tiles change
- `node dev/upclose.mjs` what's right next to the camera, about four minutes: not one dot goes empty as a plain one turns into a fine one, nothing's missing in the thickest trees there are at any graphics setting, a drive costs next to nothing, and every paint is mixed before the loading screen lifts. Run it when the trees, the plants or the ground's paint change. `ONLY=wood` or `ONLY=limits` does a part
- `node dev/shot.mjs OUT.png 874x402 "go('monster','idaho','cedar')"` pictures
- `node dev/film/stills.mjs p-red,j-first` takes those two pictures again, after the land or the light changes. No names takes all of them, a few minutes. They go in `pics/`: `p-` is a world, `s-` is the same world for the short wide tiles a phone has room for, `j-` is a job, `g-` is any other day by its weather. `dev/film/stills.js` says where each one's taken from. `node dev/wall.mjs` draws June's forty sheets again
- `python3 tools/dialfont.py` makes the digits the readouts use, `fonts/dial.woff2`. It needs `pip install fonttools brotli`
- `node dev/score.mjs` which song plays when. `node dev/tape.mjs` that songs come off the tape in pieces with no seams. `node dev/stays.mjs` that broken, used up and finished things stay that way, and that memory comes back after a job
- `node dev/studio.mjs built` thirteen trucks put together from a bare frame, checked the same way. Run it when a frame, body or axle drawing changes
- `node dev/studio.mjs check` every rig on the stand: nothing loose, no link ending in thin air, nothing inside a tire, no shackle or link turning around its own length when the rig does. `node dev/studio.mjs tight` measures it: anything that stops more than about 4 mm short of the part it's bolted to, and by how much. `node dev/studio.mjs through` lists bars that pass through something solid. Tie rods are clear. Still to do: shocks that brush a spring plate or a frame rail, and a driveshaft through the middle crossmember on some of the trucks. All of it's up underneath `node dev/studio.mjs look OUT.jpg monster under front` pictures of one, from any side. Run it after touching a model
- `node dev/film/film.mjs stills OUT.png bridge@3` one frame of the opening film. `node dev/film/film.mjs focus - bridge` says how soft the background is. `node dev/film/film.mjs roll DIR bridge` films a shot (slow, five minutes each or so), then `python3 dev/film/cut.py DIR` cuts it all together
- `python3 tools/ship.py` builds `index.html` and `sw.js` from `page.html`. Never edit those two by hand

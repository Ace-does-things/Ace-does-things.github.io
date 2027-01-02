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
- [x] "Add better water physics". Under Step 5
- [ ] "Add better looking clouds"
- [x] "Make it controller compatible" (Dec 29). Under Step 8
- [ ] "Also, add more realistic tire deformation at low pressures"
- [x] "Add a very well modeled 2018 4Runner. Silver." Then: "Put it in the game as JT's 4Runner." An SR5, stock except for Bilstein 5100s, Old Man Emu springs and aftermarket upper arms for three inches, 31 inch KO2s on black Methods, a roof rack, plates over the back windows with gas on the passenger’s side and propane on the driver’s, ditch lights, yellow fog lights, a big rooftop tent, stickers, and TOYOTA in white across the windshield. It was measured off photos of the real truck and Toyota's own pictures of the same year, so where the list and the truck disagree, it's what the truck has: the wheels have eight windows, not seven spokes. All of what's bolted on is parts, so it comes off and goes back on in the shop. The body and the cab are both in `runner.js`, and its 4.0 has its own recording. The wheels fit any rig now
- [x] "You should make it so cars you building campaign you can take out and test before you go and do a job with them" (Dec 30). Test drive is on the Truck tab, on a job's truck and load pages, and in the shop once a change is paid for. It's the test yard with your packed gear (and the job's load) on the truck, and none of it counts: no bill, no day, no dents. `Career.tryout`
- [x] JT, play testing (Dec 29): "The campfire controls are all wonky. Things are confusing and I couldn't get the fire to work." See What it tells you, under Firewood and campfires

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
- [x] Every song on Corin's music page has its place in `score.js` already, so a finished take only needs `dev/sound/songs.py NAME TAKE`. In and playing: Two Track, Wet Road, Dash Lights, Stuck, Bench Light, Dyno Day, Long Draw, Friday, High Water, Overdue, Second Place, Crown Fire, Slickrock, White Season, The High Side and What's Left. In and waiting for their chapters: Mile 0 (six), Forty Below and Town Hall (both seven). The Float plays on muskeg, which for now is the pit in the Test yard. Songs come down the first time they play and stay after that, so they're not in the first download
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

Dec 30: he asked for a cantilever four link with more to set, enough to give the Willys about 50 inches of travel, just for kicks. It has sliders for the lower links, the upper links and the crank now, and travel goes to 20 up and 40 down if there's room for the links (`Canti` in `suspend.js`, `dev/reach.mjs`). At the very top of 20 inches the tires go through the fenders, the same as any truck that isn't lifted for its travel. Left for later: fenders that get in the way of a tire, and moving the mounts themselves with sliders.

How it works: `suspend.js` is the parts language, how each part turns into physics, and the solver that cycles a design (`study`). It agrees with his own suspension lab from October: a 72 inch wishbone on a drop link fights about 280 lb in droop, both places. `words.js` is the reader, `parts.js` the catalog (weights, used prices and tiers, ready for the career), `sketch.js` the drawing, `bench.js` the screen. Stock suspensions still use their old code, so old rigs drive exactly the same.

## Step 5. Tracks and the weird stuff

- [x] Deep snow. How far you sink depends on how much weight sits on how much rubber, spinning digs you deeper, and it all has to be pushed out of the way. How far it packs down and what that costs you come from the Army's cold lab. It's deeper in the hollows, the frame and the axles drag in it, and the second trip in the same tracks is easier. Any map, from the weather button
- [x] Deep mud and muskeg. How far you go down, what it drags and what there is to pull against come from published formulas, for the weight, the tire and the air in it. Quit when it quits moving and you can back out. Keep your foot in it and it digs down until it's sitting on its frame, and then it takes about what the Army says it takes to pull it out. Muskeg's a mat of roots floating on peat soup. It sags and carries you, until you've been down the same track too many times or you spin. Mud season's on the weather button, and it's worst in the flats because water runs off the hills. The spot you start from is packed down on every map, in mud and snow both, so you get a run at it. There's a pit of each in the Test yard, and the mud holes on the old roads have some depth to them. `node dev/mud.mjs` checks all of it against people who measured the real thing
- [x] Deep, moving water. It takes the weight off the tires the way it did for a university that put a real Patrol and a Yaris in a tank, back end first, because the motor's up front. Creeks run downhill at the speed that stretch would really run, faster when they're up, and they push: twice as fast is four times as hard, and three times harder from the side than from the front. A gas motor gets its wires wet and quits, then dries off and starts. Get the intake under and it's full of creek. A truck floats for a minute or two while it fills. The foam rides along at the speed of the water, a truck leaves a wake, and going in too fast puts the wave over the hood. Four crossings in the Test yard, from one foot to four. `node dev/water.mjs` checks it against the people who measured it
- [x] Sand, gravel and loose dirt. Loose ground has to get shoved before it pushes back, so a tire slips a little the whole time it's working, and it holds better the more it slips. Lock the wheels on gravel and you stop shorter than you would rolling, by about what the highway people measured, and a truck will hang its tail out instead of plowing straight off the road. Sand's soft in some spots and packed in others. A stock truck at 35 psi has about as little to pull with in it as the K5 Blazer the Army drove through some, letting the air out is what fixes that, and standing on the gas buries you. Sliding and spinning plow furrows with a ridge down each side, and they stay there. What comes off a tire is however much really got dug up, going the way the tread was going, and there's no dust in the rain. The tire bench and the manual say how steep a sand hill you've got enough for. `node dev/dirt.mjs` checks it against people who measured the real thing
- [x] Dirt that slides (Corin, Dec 30: "I think we can go for the dirt now"). Loose piles and the sides of ruts sit only so steep, and past that they slide down till they aren't. Sand goes right away, mud slumps over a few seconds, and hard dirt, gravel and snow hold themselves up better. Never in under a tire, and never a hillside that was made steep. Everything that gets dug lands somewhere now, where about a quarter of it used to vanish, and dirt, duff, gravel and grass dig faster under a tire that's really spinning (that rate's a guess, nobody publishes one). It only looks at spots that just changed (`Ruts.slide` in terrain.js, `Sim.stand` in physics.js, `node dev/dirt.mjs rests`). Next: layers, and rain that fills ruts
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
- [x] Chapter three, The high side: six jobs up in the granite, on six new sheets June numbers H1 to H6. A slope that leans you 28 degrees, a mine tunnel you have to fit in, a real truck to stand back up, a meadow that holds five pounds on a square inch with elk in it, ledges under the snow, and Walt's camp from 1986. The forty sheets are the same to the centimeter. How it's put together is at the end of `STORY.md` (Dec 28, 2026)
- [ ] First snow: the ground goes white, your tires sink and slide, but the ledges keep their shape. Snow that fills them in and drifts goes with "deep realistic snow physics" above
- [ ] Seventy-four inches: on foot you can walk around in the mine, but only while the truck's in it or parked at the mouth. Otherwise you walk up over the hill
- [ ] Repeater: with all 960 lb in one trip, a truck on 35s with lockers gets up the nose at 7 mph, wet or dry, and got stuck partway at 5 in the dry. The hint says to carry some speed. With all of it on the left side, the robot gets hung up once near the top, at 114, -491, leaning 34 degrees. Somebody should drive it by hand and see if that's a fair fight
- [x] The robot's driven all six of chapter three's jobs start to finish, both ways up the knob and both ways to the cache, and it never needed more than one lift (Dec 29, 2026). The nose takes 11 mph, and 8 isn't enough. Going over the hill in Seventy-four inches, it hangs up once on the mine road, leaning 35 degrees at 25 m. It had been going the wrong way because the odd jobs' words are called `LINES` too, so the tests ask for `window.LINES` now
- [ ] First snow has never been closed partway through and opened again in a test. The other five have. The robot has driven it start to finish in the real snow, with one lift on the way down
- [x] The elk meadow is frozen hard till nine, and after that it holds what the sheet says it holds (`W.bog` in the job). The robot's driven it start to finish
- [x] Traction control, homemade: drags the brake on whichever tire's spinning. A part like any other
- [ ] Chapters four through eight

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
  - [x] A rough test of two trucks hitting each other, on the dev screen under Two trucks: one you park or get chased by, or a friend on their own device (`meet.js`, `mates.js`). Each device works out both trucks, and the friend's is put right by what comes in from theirs
  - [ ] Still to do: something in the middle for when two networks won't connect, more than two people, hearing their motor, trailers, the winch, a switch for the host to turn crashes off, and a real screen for it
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
- [x] The same button in the same place. Back is one size in the top left corner of every screen and goes to the screen you were just on (`Lay.up`, `Lay.bk`, `.bk`), settings is at the other end of that line, and Drive is one size in the bottom right. Going in and out of the shop keeps the truck that's standing there, and there's no curtain between the garage and Where to. A new full screen gets a `.vbar` with a `.bk` in it. `dev/menus.mjs` checks it.
- [x] Play all of it with a controller: Xbox, PlayStation, Switch or the kind that clips onto a phone, in a browser or off the home screen. `pad.js`. The right trigger's gas, the left's the brake and then reverse, by the same rules as the pedals. Right along the bottom it shows what each button does right now, and one press down on the d-pad has the rest. In a menu there's a ring you move around, and it works out what's next to what from where things are, so a new screen works without anybody telling it. The thumb controls don't change unless you press something on a controller, and they're back the moment you touch the glass. On an iPhone it can't buzz, sound needs one real tap on the screen first, and in a browser's full screen iOS 26 stops hearing the triggers (Apple's bug, 311151). Not tried with a real one yet
- [x] Driving feel on a controller (Corin, Dec 31, from JT). All the way over on the stick is as hard as the truck can turn at that speed, so it's every bit of lock at a crawl and stops short of plowing or rolling when you're moving (`Pad.helm`). The tires come around and straighten out quicker than arms would do it. The gas trigger is spread out so half of it is a trail speed. A slider in Controls goes from gentle to quick. Thumbs and keys drive the same as before. The numbers haven't been felt on a real controller yet
- [x] Your phone as the controls for the game on a computer (Corin, Dec 31: "an easy way to add progressive throttle and braking and steering to a desktop game"). Settings, Controls, Phone as the controls puts up a code, and the phone that reads it gets the pedals, the steering (thumb or tilt), the winch and whatever other buttons are up. Arrows, OK and Back in the menus. The two talk straight to each other over Wi-Fi (`link.js`, made so playing together can use it). Not tried on a real phone and a real Mac yet, so the real delay isn't known.

## From the play testers

- [x] Headlights break when you hit something with them. A broken one is dark, and lamps off the parts shelf go too
- [x] Say what to do. Every goal has a line under it that says how, a tag over the spot in the world with how far it is, one big button when there's one thing to do, and the briefing lists the steps
- [x] The thing you're sent to get is really there: drums, crates and steel standing on the ground, one less every time you load one
- [x] The opening screen shows your rig fixed up, whatever you did to it
- [x] A truck down in the creek next to a bridge doesn't get thrown in the air anymore. The bridge has sides and an underneath now, and a curb log that'll hold a tire at a crawl. `node dev/under.mjs` drives at them from every side
- [x] Roll it twice in the same hole and you get pulled back up to the road
- [x] Deep water can't trap you anymore (Corin, Dec 31). You couldn't get out because the water was over the doors, and there was nothing to pull the truck out with. Now when it's in too deep to get out and it isn't going anywhere, there's a Pull it out button, in the truck or standing on the bank. It goes back to the last dry place it stood, or a road if it went right back in. On a job it's in the Get out list. `mired` and `ashore` in `game.js`
- [x] Real voices for everybody in the campaign but you. The clips are in `voice/`, `voice.js` plays them, and `tools/voices.py` puts new ones in
- [x] A loading screen worth looking at: a very low poly electric XJ driving along a lake at dusk past a campfire, seen from a drone alongside. It's all in `reel.js`, drawn on its own thread, and it goes for as long as the loading does (Dec 31: Corin swapped it for a plain line drawing that never stops)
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
- [x] "Also I noticed some glitches in the rivers in some places." Side creeks run all the way into the bigger ones now and get there at the same height, on every big map and out in open country, and the flat blue sheets lying on the banks are gone. The water in the picture is the water the tires find. Granite's paper map has the same elevations as the dash. `node dev/creeks.mjs`
- [x] "I also want the trees to have another step up in detail, but only when you get close-ish to them." "Do the same thing with trees, rocks, shrubs, and grass on the ground." Boughs turn into sprays and then into needles as you come up to them, trunks grow bark, and grass, ferns, brush, sage, stones, boulders and ledges do the same, all by the fade the trees already had. It's only what's within a few steps of the camera, so a drive costs what it did. `upclose.js`, and the rules are in `ART.md` under Up close. `node dev/upclose.mjs`
- [x] "Also add a tree LOD between the blocky and close ones we have now. Just like a 5-35ft one that fades in nice and slow instead of jumping." From 35 feet on in a tree grows instead of getting swapped: slabs part into twigs, twigs fray into sprays, sprays grow needles, and every step starts as exactly the picture before it. About half of what a bough did on the way in used to come in one foot, and now it's under a fifth. Trees that lean don't lose boughs up close anymore either. `node dev/upclose.mjs`
- [x] "I’d like the trees at around this distance to have far more detail that still fits the games art style." New Douglas firs, hemlocks, ponderosas, subalpine firs, junipers and dead trees, each one picked by Corin off a page of them: feathered firs, hemlocks and ponderosas, natural subalpines and junipers, dead ones hung with lichen. Full detail goes to 100 feet while you drive on High and 300 in a photo, they grow into twigs and needles from there on in, and trees in Open country keep their own shape out to 460 feet. They're in `boughs.js`, and how it works is in ART.md, "Trees"
- [x] Get out and fell a tree with your own cuts. Walk around outside the truck anywhere, get the saw out of the back, and drop any tree the way you want it: aim it, cut the face, leave a hinge, drive wedges, bore it, or pull it with the winch. Then limb it, cut it to length, roll it or drag it off. Trees across roads get cut the same way. How it works is just below. `node dev/foot.mjs` and `node dev/tree.mjs`
- [x] "I want these kinds of scenery added to open country." "Same places in summer." Six photos' worth, built for snow and for summer: rimrock cliffs with the timber running along the top, willow brush and cottonwoods in the bottoms, rust red dead pines, tan grass that stands up through the snow, openings in the woods, barbed wire and old leaning poles, and low cloud that sits on the high ground. See "Scenery from photos" under Open country. `node dev/scenery.mjs`
- [x] Camping trips in Open country, solo. See Camping trips below. `node dev/trek.mjs`
- [x] Chop a tree down with the axe, no chainsaw needed, and burn it.
- [x] "Also we should consider adding achievements." Eight, one a secret, each with a sticker you can put on any truck. See Achievements below. `node dev/feats.mjs`
- [x] Firewood, brush, rock fire rings, campfires. Gather it, split it, stack it, haul it, build a ring, light it, sit by it till morning, put it out. See Firewood and campfires below. `node dev/camp.mjs`
- [x] See the big bumps coming. From behind the truck, waterbars, berms and washouts were the same color as the road. Now they've got pale worn tops, raw sides and dark low spots, in any light. `node dev/bumps.mjs` measures how far they stand out
- [x] Overdue can be driven slowly, the way it asks. Seven of the waterbars on 1431G were tall enough to leave a stock Cherokee sitting on one with its tires spinning, and backing up didn't help. On that job they stop at ten inches (`land:{bars:.25}` in `jobs.js`)
- [x] No more steps nobody put there. Where a better road started off a steep, rougher one, its flat end lay across the slope and left a step in the road, a foot high and in one spot two. Now the road that goes through keeps its shape, and the one turning off starts out on that slope and levels out over a few yards. `node dev/roads.mjs` looks at every place two roads meet, and `ONLY=land node dev/open.mjs` does it for open country

How being on foot works: `foot.js` is all of it. `Foot.out()` puts you beside the truck and `Foot.in_()` puts you back in. Anything you can do out there makes an offer, `Foot.offer(id,fn)`, and the nearest one you're facing gets the one big button. `Foot.hands` is what you're carrying. The top of the file lists everything another file can use. The truck keeps being worked out while you're close to it and sleeps where it sat past 27 metres.

How felling works, in three files:
- `timber.js` is the wood, with no drawing in it. A tree has a weight, a middle, a lean and a heavy side, always the same ones for the same tree (`weigh`). A cut is a handful of numbers (`cuts`): which way it's aimed, how deep and how open the face is, how high the back cut sits, how far in it's come. `hold` takes the shape of the wood that's left, works out how strong it is, and says whether the tree stands, goes, sits back on the bar or splits. `step` is the fall: a stiff pole on a hinge that lets go a bit at a time, with wind, other trees, the winch and the truck all pushing on it. `plan` runs that ahead of time for the line on the ground, so the line is never a promise the wood can't keep. `rest`, `bend` and `buck` are the log afterwards: what it's lying on, which side is squeezed, and when that shuts on the bar.
- `sawview.js` is what it looks like. `Bark` builds a trunk with your cuts in it, `Kitbag` is the saw, gloves, axe and wedges, `Chalk` is the lines on the ground.
- `saw.js` is the part you play. `Saw.trees` is every tree you've put a saw to and `Saw.logs` is every length of trunk on the ground. `lay()` puts logs and stumps in the ground the tires feel. `write()` and `read()` are the save: by map and word in free roam (`line-cuts`, the last twelve places), and inside the job in the campaign (`keep.js`).
- When a piece comes off short enough to carry, or a limb comes off, it goes to `Wood.drop(kind,n,kg,at)` if there is a `Wood`, which is where firewood takes over.
- Trees really lean now, in the picture too (`leant` in `trail.js`). What you see is what you cut for.
- [x] Land that keeps going, for free roam. How it's put together: "Open country", further down
- [x] Faster at every quality level, and a level above Max called Ultra. In thick woods with a trailer on, draws a frame went from 110 to 64 at Low, 148 to 83 at Medium, 159 to 98 at High, 167 to 103 at Max, and memory on the graphics chip from 117 to 52 MB at Low, 128 to 78 MB at Medium, 144 to 93 MB at High, 146 to 94 MB at Max. The pictures come out the same. How it works, and what not to undo, is under "Speed, and the level above Max"
- [x] The graphics menu's buttons slide on a phone. The pick's saved right away, and the picture changes once the menu's shut, where a hitch doesn't land on the button (`App.pickGfx`, `App.settle`). Truck photos wait for the menu too
- [x] Hitches while driving, and the dark flash between screens. New ground on the big maps gets made a little at a time instead of 64 rows at once (`Win.patch`). Smoke is made while the map loads. The loading picture stays out of sight until it's been painted (`Reel.lit`). Nothing that takes over 4 ms or so belongs in one frame of a drive: `node dev/hitch.mjs` finds the ones that do
- [x] The closest ground showing up late when you drive fast (Corin: "when driving fast the highest LOD don't load correctly or quickly", then "it's just not loaded to the right height and detail"). It fell behind whenever the game ran under about 30 frames a second. Now a second thread keeps its own copy of the place and works the ground out (`Country.dig`, `Country.hire`, `Win.lend`, survey.js), and this side only colors it. Anywhere something's happened since (`w.touched`: washouts, slides, `redo`) still gets done here, because the copy doesn't know about it. No second thread, and it all gets done here like before. Plants are laid out around where you're about to be (`scatter`). `node dev/ahead.mjs` drives at any speed and frame rate and says how far ahead the ground is; `SAME=forest` checks the two copies agree
- [x] Ramping a washout with the truck still in it threw the truck in the air. The ground came up all at once with the bumper half a metre down in it. Now a truck comes up or goes down with the ground, a bit at a time, whenever something changes it: digging, sawing up a log, a tree or a slide landing on you (`heave` in `happen.js`). Anything new that moves the ground under a truck goes through that (Dec 31, 2026)
- [x] The washout at the end of Plugged could be driven around through the field next to it. It's at the other culvert now, where the side creek goes under the road, and the creek has cut itself down for about 450 feet up, all the way down to Cedar Creek, and along that. So it's the shovel, the winch or the long way by the top trail (`gouge`, happen.js). `node dev/washout.mjs` tries to drive around it at twelve spots and then digs across
- [x] A river that ran into a lake kept going as a river out in the lake, current and all. It quits at the shore now. `node dev/lakes.mjs`
- [x] Pull up to the shop in the test yard and there's a button to go back to the garage, or back to the job or camp if that's where the test drive started. It was JT's idea
- [ ] Getting stuck around thirty frames a second until you paused (Corin: "going into the pause menu and then exiting bumps the frame rate up to 60"). A slow frame has more time to cover, so the next one's slow too, and pausing started the clock over. Now the drive does that by itself (`PACE` in game.js, `dev/pace.mjs`). Nobody's watched it on a real phone yet: the dev screen's Numbers page counts slow spells and how many it shook off (Jan 1, 2027) It didn't cure it (Corin: "It still drops and still goes back to normal when I pause"), and it's slow on JT's M2 MacBook Air in Lookout 7 after thirty seconds. Driving Lookout 7 here for five and a half minutes in Safari's engine, nothing builds up: frame time, memory, page pieces and sounds all stay level. So the numbers page has things to try the moment it drops, without pausing (`Lab.TRY`, `dev/unstick.mjs`), and a switch that holds the last picture for the black frames. Whichever one works on a real phone is the fix to build. Resting a third of a second took Corin's iPhone from 19 to 59 (fewer pixels only got 16 to 25, and keeping the processor busy did nothing), so the game now does that by itself when it's been slow for two seconds, and backs off when it doesn't help (`WAKE` in game.js, Jan 2, 2027). It only lasts them about eighteen seconds, so after one has worked they come every fifteen, as short as they can be and still work. The last picture glides forward while it rests, so it doesn't look stopped (`App.glide`). JT's Mac isn't answered yet.
- [x] Digging out a plugged culvert digs it out. Water's sitting behind the pipe with sticks and silt packed over the front of it, the dirt comes out a shovelful at a time and piles up on both sides, and then the water drops and runs out the far side, down the creek or its own little gully. Same for the plugged pipes odd jobs, and it's still dug out when you come back. Every pipe on a creek ends where the creek is now (dig.js, `dev/dig.mjs`, Dec 31, 2026)
- [ ] Ten minutes on a real iPhone SE 2, which nobody's done yet

## Two lists from Dec 26 and 27

He had two chats go through the game and write down what was wrong: a visual bug list (28 things) and a code audit. Both are docs in his Claude. As of Dec 29 everything on the bug list is fixed except half of one, and so is everything in the audit that could lose somebody's progress. What's left:

- [ ] Right up against a tree, most of the picture can still turn to dots. The hole that opens between you and the truck is a circle, and it doesn't know the camera's inside a tree (`see()` in `trail.js`)
- [ ] Giving up on a job costs nothing: no bill for fuel, broken parts or used gear, so once a job goes badly it's always the cheapest way out. It might be on purpose. Ask him (`quit()` in `career.js`)
- [ ] Change one voice clip and every phone throws away all the clips it had (`VOICE` in `tools/sw.template.js`)
- [ ] A voice is only kept once you've heard it, so a job you haven't played yet is silent with no signal. A button in Settings to keep them all would cover it
- [ ] The first visit downloads 36 MB at once while the game's starting. If one file fails, there's no offline copy till the next visit
- [ ] In Safari, without the home screen app, everything can be erased after seven days without a visit, and nothing says so
- [ ] Nobody but us runs the tests. GitHub could run `clash.mjs` and the quick ones on every pull request. It could build `index.html` and `sw.js` too, and then those two would stop clashing on every merge
- [ ] Lines are very long, so two chats changing the same one clash even when they touched different parts of it. A formatter would fix that once, on a day when nothing else is open
- [ ] What opens the next part of the story is a list of job names in `career.js`. It'd be cleaner if each job said what it opens, before chapters four to eight add more
- [x] Starting over twice keeps the copy from before the first time, a full phone still plays a voice it can't keep, and the name of the camp isn't cut off with the island on the right (Dec 29, 2026)

## Step 9. The vehicle creator

What he asked for and the plan are in `CREATOR.md`. Then every 3D model brought into line with the others, then sound.

- [x] Engine math, checked against real engines. It isn't math, in the end. It's the same simulator the sounds came from, running on the phone
- [x] An engine bench: pick everything, watch the air and fuel go through it, pull it on a dyno, hear it
- [x] What gives out first, on every bench: a line under the numbers, a tag on the part and a light on it when it’s close. `Weak` in room.js draws it, each room's `tell()` says what it is, and each stand's `part()` says which pieces to light
- [x] Building a motor, whatever would break first has a line of its own under the numbers that never scrolls away, with how close it is and why, and the part’s lit up on the stand with a tag on it (Dec 29, 2026)
- [x] Turbos and blowers that sound like the size they are
- [x] "Make superchargers and turbos sound better again with more consistent blow off and flutter." They came and went because they only counted a hard throttle, and the game holds a speed with a light one. So letting go of half a pedal did nothing. Now it watches your foot and the air packed in the pipe, and any lift with boost behind it gets heard, right away. Flutter is worked out one note at a time, and it stops when you get back on the gas. The first one was "a little clunky or mechanical", so now each note swells and sags, no two are alike, and they run together as the pipe empties. Corin picked it by ear out of four. The whistle has air around it, and a blower's lobes ring in a case. `wind.js` decides and the bottom of `mill.js` makes the sound. It isn't recordings: ElevenLabs was tried first, and its flutter came out as a steady hum. `node dev/boost.mjs`
- [x] "We should add volumetric coal rolling and exhaust based on engine problems as well as more realistic engine behavior in game." Black is fuel it didn't have the air to burn, blue is oil, white that hangs around is coolant, and white that's gone in a second is a cold day. Turbos take a second to wake up. Thin air costs 3 percent for every thousand feet. Carburetors flood when you lean them over too far. If you're shifting for yourself, a ledge in third kills it. Boil it long enough and the head gasket goes. The motor's half is `fire` and `breathe` in `physics.js`, with what's different about each one in `lungs` (`rigs.js`). The smoke is `smoke.js`. It's one draw, nothing at all when there isn't any, and `REACH` is the most it's ever allowed to cost
- [x] "The smoke looks good. It's a bit aggressive though. Could we turn it down and make it disperse a little more naturally?" and "Also if there are any numbers you can tweak to have the noise pattern behavior go away that'd be great. It looks like it's flickering almost." There's about half as much of it now. It wanders as it comes out, spreads faster the bigger it gets, comes apart and thins out to nothing. The flicker was two things. Every puff was getting cut from a different piece of the pattern each frame, and new puffs popped out of the pipe whole, about ten times a second. Now a puff keeps the piece it was cut from, and it leaves the pipe in one steady stream. How much there is of each kind is in `breathe` (`physics.js`), and how it spreads is `WIDEN` and `drift` (`smoke.js`)
- [x] "Rolling coal is broken for some reason." "Kei truck, it's just not there." Every truck's smoke was missing in Open country. Everything out there gets slid back toward zero before it's drawn, and the smoke wasn't, so it came out a mile or more away. `draw` in `smoke.js` slides it now, and `dev/smoke.mjs` counts the dots it changes out there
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
- [x] Every model, side by side. Gone over: every truck's body, face, wheels and hubs, the people, the road grader, the cabins, buses, mines and tanks at the end of old roads, bridges, gates, culverts, the lookout, the power line, signs, flags, the test yard, the three trailers and how they hook up, everything they and the trucks haul, tracks, what you bolt on (winch, bumpers, sliders, racks, lights, snorkel, tent, cans, basket), every bench in the vehicle creator, and the camp on the opening screen. What they have to live up to is in `ART.md`
- [x] "If you could make bumpers physically render thatd be great." You could buy a tube bumper or a stinger and see nothing change. Both Suburbans ignored them, JT's 4Runner had one plate for everything, and a tube bumper didn't show on anything that already had a winch or a steel bumper. Now either one goes on every truck and wins over whatever it came with, there's room for one at a time, and the chrome ones the '84 F-150 and '85 Suburban left the factory with show in the yard. `shelfBumper` in outfit.js puts them on, so a new body has to ask it before it draws its own
- [x] "To be able to see the sun rise on a foggy morning and cast rays over the mountains and through the trees." The sun comes up while you drive, low fog lies in the valleys and burns off, rays come off the ridges and down through the trees, and dust and smoke light up in it. Sun showers have rainbows. How it works is in ART.md, "Light in the air"
- [x] Foggy mornings you can count on (Corin: "you could guarantee foggy mornings in most environments"). Every clear morning has some, and how much changes by the day. Dry desert's clear about four days in five
- [ ] On the long snowcats: a rock light on the carrier hangs in the air, and the hut panels and the mast have no straps in a short bed. `node dev/towed.mjs` lists them
- [ ] The models nobody's gone over yet: the inside of the snowcat, and flares, side steps, cages and the toolbox, which are still drawn by each body
- [ ] Sound

## Camping trips

Corin: "we have like a start and a stop point. But as the day passes and turns to night we have to build a campfire." And: "make the chopping down trees with an axe or chainsaw part of the fire making process."

**Picking.** Camping trip is at the top of Where to, whatever place is picked, and takes you to Open country: one to three nights (about 5, 9 or 13 miles), and three places that far off in different directions, or your pin. They come off the big map before anything's built, so once that sheet is built Trek.find() moves the mark to where the place really is, or to the nearest other one.

**The clock.** 30 game seconds a second at the wheel, 10 on foot, the slider sitting down, 2,400 asleep. It starts at ten in the morning and it's dark a little after eight, so a day is about twenty minutes. It only runs on a trip. The light is a blend of the same moods the Hour row picks from, changed a little at a time. The hills' shade follows a couple of degrees behind, a strip a frame. The headlights and the fire's light are in the scene from the start with nothing coming out of them, because adding a light makes the chip mix all the paint again.

**The night.** Sleep by a fire that's going and you're up at six. If it burns out you get cold, and you wake up in the dark to get it going again. Wood stacked close by goes on while you sleep. In the truck you can always sleep, but you're up at nine. Nobody dies.

**The axe.** saw.js with `axe` on: the same cuts, a swing at a time, slower, and it can't pinch. Only outside of jobs. A swing (Saw.swung) ends right where the next one starts, and anything else the axe does is eased into (g.swing). Green rounds are 40% water now, so they burn on a fire that's hot and won't start one. Dead snags and burned trees are dry.

**Not built:** things that happen overnight, good and bad camps, friends, the roof tent.

## The lookout above the clouds

Corin: "it has to be floating above some very pretty clouds with a very pretty sunrise when you wake up." And: "a few destinations that are genuinely cool and gorgeous that you can actually follow some roads to with directions", with "more challenging smaller trails" for "legit wheelers". This is the first destination and the first hard trail. Corin drives this one before any more get built.

**Where.** One peak in every world, 2 to 4 sheets from the start (`Atlas.crown`). The clouds sit 75 to 120 m under the top, out to about four miles. It's always the first place on a camping trip, however many nights.

**Getting there.** Its name's on the map from the start. Put a pin on it, or pick it for a trip, and the way there gets drawn on the map: real roads on the sheets that are in, dots for the general idea past that (`Atlas.route`, `Peak.steer`). Within four sheets every fork on the way has a sign with the name, an arrow and the miles. No voice.

**The hard way up.** Two tracks that leave the good road lower down and come out on top (`Tract.hard`, and `hard` in `wear`, land.js): ledges, rock gardens, twists that lift a tire, logs. Anything can take the road instead. `ONLY=hard RIG=monster node dev/open.mjs` has a robot drive it. In cedar the monster gets up in nine minutes with no tows, the Willys needs 2 and the 4Runner 15.

**Waking up.** On foot you can climb the stairs and sleep in the cab, on a trip or not. On a trip the truck or a fire up there does it too. All of them wake you at six with a clear sky, facing the sun (`Peak.rise`). On a trip you get a quarter of a minute of it before the card comes up.

`node --import ./dev/quick.mjs dev/lookout.mjs` checks all that. The dev screen has "The lookout at sunrise" for a look without the drive.

## Firewood and campfires

A play tester asked to collect trees and brush as firewood, light fires and build fire pits out of rocks. All of it happens on foot: one big button for whatever you're looking at, up to three small ones beside it, and hold for anything that takes effort. A button you have to hold says Hold on it, and letting go early says so.

**What it tells you.** Carry anything that burns, or stand by a fire, and a card at the bottom counts what a fire takes (`Camp.NEED`: one tinder, two twigs, three sticks, which lights every time in dry weather, in any wind) and points at the nearest piece you're missing. In rain and snow it counts wood and gas. Light it is one tap. Before it lights up, `Ember.ask` burns a copy of your fire ahead of time, 25 steps a frame, so if it wouldn't catch the button is gray and says what's missing. You can still light it anyway. Nothing about how a fire burns changed for this. If one goes out, `Camp.why` says what did it. A new kind of wood needs a place in `Camp.sort`, and a new button needs its own id so a controller stays on it.

**The four files.** `ember.js` is the fire as numbers and nothing else, so it runs in plain node. `wood.js` is the shapes (`Grain`) and everything you handle (`Wood`): what lies on the ground, your arms, stacks, the axe, the truck bed. `flame.js` is what a fire looks like. `camp.js` (`Camp`) is rings, buttons, sitting, putting out, saving, the map mark and the grass fire.

**The fire.** Every piece on it has a kind (`Ember.K`), thickness, length, dry weight and water in it. A piece catches when the heat soaked into its skin covers warming it and boiling its water off, so grass goes with a match and a log doesn't. Fine stuff heaped on is a mat that cuts off the air, and so does dirt. Burnt wood drops into a bed of coals under ash that holds heat for hours. Water boils off before anything gets hotter, and the ground under it keeps its own heat, which is why you stir and feel. Rain, wind, shelter (rocks and a pit), snow, the hour and the weather all go in. Real units: kilograms, seconds, watts.

**Wood on the ground** is made as you walk, 10 m squares, the same every time for the same map word: under trees, thick in cuts and burns, no wood on slickrock or road, small stuff hidden by deep snow. Only what you've taken is remembered. Rocks go from fist size up to `Wood.LIFT` (45 kg). An armload is 13 kg.

**Rings.** Five rocks set down close together make a camp. After that each one you set down takes the nearest open place on the circle and settles on the ground or on the rock under it.

**The truck.** `Wood.weigh` adds the load's mass and pull to the truck you're in without rebuilding it (so it stays dented, rolled or hitched). It takes room like other gear. Roll an open bed or a roof rack and it all lands on the ground. A closed body keeps it.

**What's kept.** `localStorage` `line-camps`: by map and word, the camps, loose pieces, stacks and what's been picked up, plus what's in the back of each rig. Limits: 8 maps, 3 camps a map, 90 loose pieces, 6 stacks of 60, 22 rocks a ring, 40 pieces on a fire. Time away is run off the fires when you come back, up to 10 hours. Backups carry it. On a job nothing is kept after the job, and you need the axe, shovel, water and gas can in your load. In free roam the truck has all of them.

**Hooks into the rest.** `Foot.offer('camp',...)` for the buttons, `Foot.hands` for your arms, `Foot.rig` for tools in view, `Foot.duck` for sitting. Cutting up a felled tree calls `Wood.drop(kind,n,kg,at)` with `'rounds'` or `'brush'`. `App.draw` calls `Camp.frame`. `Camp.wire` wraps `Chart.marks` (the map), `Lay.trip` and `App.setMap` (the Start at camp button) and `Foot.end` (your armload goes down). `job.js` lets `Camp.warm` stand in for a bedroll.

**Left burning.** Only in free roam on the big maps, clear or smoky, little snow, in the dry country or at midday and evening elsewhere, with wind of 3.2 m/s or more (5 with a pit and six rocks) and you over 55 m off. Smoke and a warning after 20 seconds, into the grass at 170. Coming within 30 m ends it.

**Sounds** are in `sound/ring.mp4`. Four loops hand over to each other as a fire goes (`twigfire`, the old `fire`, `coals`, and `greenwood` under it) in `Camp.hear`, and the one-shots play through `Camp.snd`.

## Achievements
They're in `feats.js`. Each one's something that happened to you out there, not a counter to fill up, and nothing about the game is locked behind them. They're under Settings, Progress.
- Every one's also a sticker, under Paint and body. Whether they should unlock anything is Corin's call: `Feats.STICKERS=false` leaves the achievements and takes out everything about stickers.
- They're saved in one drawer that goes with the account like the rest. Nothing in the database changed. They only add up, and a device with an older copy of the game can't wipe them.
- Job replays, test drives and driving with the Dev screen's help don't count.
- To add one: a line in `FEATS`, its art in `Vinyl`, and `Feats.win('id')` where it happens.
- Stickers find their own spot. The truck gets looked at from behind, and they go on paint that's flat with nothing in front of it, then on the driver's side. A new body needs nothing. A sand rail's all pipe, so it gets none.
- Good Friend, for winching somebody out, waits for multiplayer.

## Open country: land that keeps going

A play tester asked for large open world maps for free roam. Open country is the first tile on the free roam screen. A word makes a whole world. You start on a road in the woods, point the truck any way you like, and there's no edge, no loading screen and no seam. Which way you go decides what you get: wet woods, dry pine, burned hills, high granite, red rock, high snow.

**The idea.** Nothing is stored. Ask how high the ground is at any spot, any distance out, and the answer gets worked out from the word and the numbers of that spot. Ask from two directions and it's the same answer, so country made an hour apart still fits. Water comes first: scattered points drain to their lowest neighbor and those are the rivers, closer points drain to the rivers and those are the creeks, and so on down to gullies. Hills are what's left between them.

**The files, from the bottom up.** The first four have no drawing in them and run in plain node.
- `atlas.js` (`Atlas`) is that whole world as one function. `at(x,z)` is the big shape of the ground, `kinds` is how much of each of the six kinds of country a spot is, `water` is the creeks through a box, `gates` is where roads cross from one sheet to the next, `places` is what's worth finding, `wires` is the power line.
- `tract.js` (`Tract`) is one sheet, 2048 m on a side: an ordinary `Country` from `land.js` that can sit anywhere. Its hills and creeks come from the atlas. Its roads get built the way they always have, except that some come in through gates both sides agreed on, and for 36 m either side of the line a road is exactly what the gate says. A road runs dead straight for 56 m on each side, so `edge` in `atlas.js` puts gates where that takes the least digging. Nothing else a sheet does to the ground reaches its edge. That's the whole reason there are no seams.
- `survey.js` (`Crew`) builds sheets on a second thread, out of the same script files, and hands them back as flat lists of numbers. If there's no second thread, the same work gets done on the main one a few milliseconds at a time. `WORKS` is the three jobs it knows: a sheet, a strip of the far view, and a square of the map.
- `wilds.js` (`Wilds`) is what the game sees: a `Country` with no edge. Every question goes to the sheet that spot is on. It asks for sheets 1500 m before you get to them and lets go of them past 2300, never more than nine. Around the truck are five windows of ground: the usual 25 cm, 1 m and 4 m ones, then 16 m out to four kilometres and 128 m out to sixteen, straight from the atlas. The mountain on the horizon is the one you'll get to.
- `frontier.js` (`Frontier`) draws it. It's a `Backcountry` with two more windows. Bridges, signs, buildings and lookouts are made once (`blue`) and stamped down (`stamp`) as sheets arrive (`dress`). The light, the haze and the brush drift with the mix of country you're in (`season`, `drift_`). A graphics chip runs out of decimals far from zero, so the whole picture is slid back toward zero before it's drawn, 2048 m at a time (`slideTo`, `org`). The game never knows. Anything new that gets added to the scene slides along by itself. Anything that works in a shader has to go by `modelMatrix` and `cameraPosition`, not by bare numbers from the scene. `slidCloth` is the ground shader from `trail.js` with a few words swapped for that, and it says so in the console if it can't find one of them.
- `places.js` is what there is to find, and `roam.js` is the odds and ends that tie it to the game: where you left off, filling the tank, what the map says about a spot.
- `folio.js` (`Folio`) is the paper map. What you know is kept by the sheet. The ground under it is never saved, it comes back out of the word. Contours get drawn on the spot from heights, so they're sharp at any size.

**What's kept.** `line-open/WORD` has where you were, your pin, your pencil marks and the places you've found. `line-page/I,J/WORD` has what you know about one sheet. Up to 160 sheets a world, five worlds and 260 sheets altogether (about a megabyte and a half), oldest out first. Go home and come back and you're where you left the truck, with a full tank. If the game got closed in the middle of a drive, the tank and the tires are how they were. A backup carries all of it to another phone (`Folio.merge`), and never goes over a world that's been driven there already.

**Memory.** It can't pile up, because there's a most for everything: nine sheets, 330 squares of ground, 150 lots of trees, 90 squares of map. Carried three miles in a straight line at 45 with no browser (`ONLY=far node dev/open.mjs`), the land, the picture of it and what the second thread keeps came to 256 MB at the highest and 208 at the end. It goes up and down as sheets come and go. An old big map measured the same way is about 130.

**Out of the picture.** A sheet's worth of pipes or stumps is one mesh (`many`), and only the ones within reach and in view get drawn (`few`, frontier.js). Anything within sixty metres stays whichever way you look, because its shadow could be in front of you. Trees on every map get asked as a pole with boughs on it (`sees`, trail.js), not as a ball as wide as the tree is tall, which used to let in most of the ones beside and behind you. Their shadows come off a separate set, so turning one away never takes its shadow. `node dev/few.mjs`.

**Scenery from photos.** All of it goes by the lie of the land, so it's the same every time you come by, and none of it moved a road, a creek or a bridge.
- Rimrock: one old lava flow that stands at about the same height all over (`Atlas.rim`). Where a hillside in the woods or the dry pine has worn back into it there's a wall up to 15 m tall, with rock heaped under it and the ground flat on top (`lift`, `wall`). `Tract.clear_` runs after the roads are in and keeps it 16 m off anything built, off running water and off the edge of a sheet. `Tract.cliff` is the shape the tires feel, and `Atlas.bluff` is the same wall for the far hills and the map.
- A truck that was parked where there's a wall now gets set down on the nearest good ground (`Wilds.footing`). About one spot in a thousand, and none of them near a road.
- Openings: `Atlas.glade`. `Tract.cover` thins the trees and `canopy` in `survey.js` does the same to the far hills. Change one and change the other.
- Brush and cottonwoods: `grove.js`. One plant for both seasons, and the leaves shrink back into the twigs when the ground goes white. A cottonwood stops a truck and holds a winch line. Brush just gets flattened.
- Fences and poles: `fences.js`. `Tract.ranch` lays them out a few steps at a time. Posts go over when you hit them and the wire goes with them. A pole doesn't give.
- Tan grass and dead trees: `tan` and `rust` in `wilds.js`. In the winter all the grass out there goes tan (`TAN` in `art.js`).
- Low cloud: `scud.js`. Four clouds get built out of round lumps while the map loads, drawn small, blurred and kept as one little picture. After that a cloud is a few flat cards, and all of them together are one draw. It sits on hilltops on a clear day and on all the high ground on a gray one.
- Everything that shows up later has its shader made during the load (`taste_` in `frontier.js`), so the first fence you come to doesn't cost a frame.

On High at the start of a drive that comes to 81 draws instead of 78 and 14% fewer triangles than before it (the openings pay for the rest), 2 MB more memory, and a 900 m drive with no more slow frames. Counted in Chrome on a machine with no graphics chip, never timed on a phone.

**Rough edges.** Past a kilometre only lakes are painted, not rivers. Where one road switches back close above itself the bank between can have a step in it of up to 4 or 5 m, same as on the other big maps. The windmill's fan doesn't turn.

**Adding to it.** A new kind of place: a name in `FOUND` and a spot in `places()` in `atlas.js`, a drawing and a line to say in `places.js`. A new kind of country: a name in `LAND_`, its share in `kinds`, its trees in `Tract.cover` and `block`, its colors in `WEAR` and `CROWN`. Anything that changes the shape of the ground has to stay 36 m away from the edge of a sheet, or be worked out from the atlas so both sides get it. `node dev/open.mjs` finds it if you slip.

## Speed, and the level above Max

What a phone pays for a frame is how many separate things get handed to the graphics chip, how many dots get worked out, and how much memory it all sits in. The oldest phone this is for is an iPhone SE 2, 667 by 375 points. **It has never been run on one.** The test machine has no graphics chip and there's no phone here, so everything below is counted, not timed, and nobody has measured how much memory an SE 2 gives a web page before it closes it. The numbers are the same game with and without this work, on Dec 28.

Thick woods, towing the camp trailer:

| Level | Draws a frame | Commands to the chip | MB on the chip | MB in all |
|---|---|---|---|---|
| Low | 110 to 64 | 617 to 414 | 117 to 52 | 267 to 217 |
| Medium | 148 to 83 | 819 to 570 | 128 to 78 | 291 to 249 |
| High | 159 to 98 | 847 to 598 | 144 to 93 | 307 to 265 |
| Max | 167 to 103 | 856 to 607 | 146 to 94 | 311 to 268 |
| Ultra | 103 | 617 | 113 | 291 |

Rain at night, every lamp on:

| Level | Draws a frame | Commands to the chip | MB on the chip | MB in all |
|---|---|---|---|---|
| Low | 79 to 50 | 529 to 398 | 105 to 40 | 218 to 137 |
| Medium | 102 to 61 | 682 to 516 | 115 to 64 | 259 to 195 |
| High | 107 to 66 | 690 to 524 | 130 to 80 | 274 to 210 |
| Max | 112 to 71 | 701 to 535 | 131 to 80 | 275 to 212 |
| Ultra | 72 | 540 | 98 | 233 |

The garage:

| Level | Draws a frame | Commands to the chip | MB on the chip |
|---|---|---|---|
| Low | 59 to 31 | 295 to 167 | 69 to 33 |
| Medium | 59 to 31 | 385 to 241 | 80 to 43 |
| High | 59 to 31 | 385 to 241 | 95 to 58 |
| Max | 59 to 31 | 385 to 241 | 95 to 58 |
| Ultra | 31 | 239 | 76 |

The opening screen:

| Level | Draws a frame | Commands to the chip | MB on the chip |
|---|---|---|---|
| Low | 123 to 99 | 743 to 616 | 72 to 35 |
| Medium | 119 to 95 | 812 to 661 | 83 to 46 |
| High | 118 to 94 | 807 to 656 | 98 to 61 |
| Max | 117 to 93 | 798 to 647 | 98 to 61 |
| Ultra | 93 | 647 | 78 |

Draws are what's on the screen plus the shadow of whatever moves, which is drawn every frame. MB on the chip counts the screen as an SE 2's. There's no "in all" for the garage and the opening screen, because for the first while in there the game's taking its photos of the trucks in the background, and what that holds comes and goes.

Keeping it smooth when nothing's happening (Dec 30, Corin: "make all screens while loading play apart from the part of the game that's loading"):

- Nothing heavy runs behind the opening screen. The trucks' photos wait for the garage and get taken in pieces (`Photo.take`), and a parked truck rests (`Stage.step`, `rest`) until something wakes it.
- Safari only shows what the page draws when the page has a moment. So a loading screen also gets something that only slides or stretches in CSS (`drift` and `glint` in `ui.css`), which keeps going while the page is stuck.
- A new version never restarts the page in front of you. It waits for Update, or goes in before anything's on the screen the next time the game opens (`FIRST` in `tools/ship.py`).
- The end of a load goes in small pieces on phones too, since Dec 31: `premix` builds the paint off to one side and puts each kind on by itself, `handover` sends the scene to the chip 2 MB at a time, and the things that only turned up on the first frame (`Sunup`, `Wild`, `Lens`) get asked for before that. Anything new that makes itself on its first `tick` has to be asked for there too, or it's back in the first frame
- The loading screen is black since Dec 31, with the name in the middle and a small white outline truck in the corner driving over a line of rocks (`reel.js`). On Corin's iPhone a canvas stopped a second and a half into a load, on its own thread or not, and so did a video. CSS animations of `transform` don't, so that's all that moves in there. It's drawn once into small pictures: one long strip lost its ground for a second, since Safari paints those a bit at a time. The painted film by the lake that was there before is in git, up to d359452
- Truck photos stay on the phone through an update unless something that draws trucks changed. `looks` in `tools/ship.py` works that out and keeps it in `tools/looks.json`. When only `art.js` or `physics.js` changed, `node dev/photos.mjs` can prove no truck looks different, so nobody's photos get taken again. `node dev/photokeep.mjs` goes through two updates and checks.
- `node dev/calm.mjs` checks all of that. `dev/mac/open.js` times it on a Mac in Safari's engine, hidden and muted.

**What does it**

- A rig is one draw, or two with its tires (`joined.js`, the comment at the top says how). It used to be 20 to 30, a trailer was about 20 more, and their shadows were another 15 to 25. The pieces are all still there and still move the way they did. They just get poured into one shape, and a small picture tells the chip where each piece is.
- The two shadow pictures keep only how deep things are, two bytes a dot. The color picture three.js makes beside each one comes off right away (`depthOnly` in `art.js`). With Shadows off they don't get made at all.
- The picture of the sky that things reflect is a quarter of the size it was, and its depths are let go once it's drawn (`skyEnv`).
- On the small maps a square of ground isn't made until you first need it (`cut` in `trail.js`). On the big maps the land already worked that way.
- The three ridgelines are one shape, except on the opening screen, where the camp turns each one by itself (`sky.rings`).
- A gauge that would come out looking the same doesn't get painted again (`Dash.same`).
- Moving the rig no longer makes a dozen throwaway vectors and lists a frame (`RigView.hands`), and checking what throws a shadow no longer makes a list unless something changed (`sameOnes` in `art.js`).
- Whole numbers have to be stored as whole numbers. The land's grid is `MAP/CELL`, 256 divided by a quarter, and the 1,024 that comes out was kept the way a decimal is, along with everything worked out from it. Safari only runs code at full speed while it can trust what kind of number it's looking at. Every time it was handed one of those to look something up with, it dropped out of its fast version and started over: 130,000 times in the making of one hill. Making the land took three times as long as it should have, and so did the physics on Cedar Peak, on phones too. `|0` on one line of `terrain.js` fixed it. Anything that comes from dividing by a fraction and gets used to count, or to find a spot in a list, needs one.
- The ground skips what it's about to throw away. It used to look up the soft, faraway color for every dot, even up close where nothing asks for it, and that was the dearest thing in its paint. And it worked out the shade under the tires for everything within 28 feet of a rig, when that shade ends about 3 feet past its sides (`RIM` in `art.js`). Neither one changes a single dot, and `dev/paint.mjs` holds it to that.
- To see that happen, a Mac has Safari's engine at `/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc`, and it can run the physics and the land with no browser. `--sample` says where the time goes and how much of it is in the slow versions (LLInt and Baseline are the slow ones, DFG and FTL are fast). `--printEachOSRExit=1` says which spot it drops out at.
- On a computer the page has to come up for air while it loads. Never draw the loading picture on a canvas again: Safari hands every frame to the page as a copy and keeps them till the page has a moment, and a first load of a Willys on 47s at iPhone size had 3.5 GB of them waiting. Shaders get asked for all together (`premix` in `game.js`), so they're built off to one side. And a laptop's graphics chip dozes off after five or six seconds with nothing to draw, then takes a second to wake up, so `stir` draws it one dot.

**The level above Max** is Ultra. It only comes on by hand, like the rest. Three settings go one past where they used to stop: Shadows at Long takes in half again as much ground at the same sharpness, Grass at Thick plants out to 44 meters where it was 27, and Light at Full puts haze in the low ground (`dew` in `trail.js`), sun through the needles, and the sky on the water. Light at Full is `FINE` in the shaders, and `fine()` turns it on for a scene. It's a define, so no other level carries any of it. It shows most in green country and near water. On slickrock and in falling snow it's nearly the same picture as Max.

**Keep in mind, so it doesn't come undone**

- Anything on a rig painted with its own paint (`fused` or `skin`) goes into the one shape by itself. To move a piece, move the piece. If its corners move every frame, call `setUsage(T.DynamicDrawUsage)` on its position and it stays out. `node dev/joined.mjs` finds the ones that don't.
- Don't let go of anything three.js still has its hands on. Deleting one texture it was done drawing to made every truck vanish, with no error on the page. `dev/fast.mjs` paints a frame in every place and asks the chip if it turned anything down.
- Low, Medium, High and Max mean what they always have, because people have them saved. A new choice goes on the end of its row, and a saved set that doesn't mention it means off.
- Something new for Ultra goes behind `FINE`. If you can't see it side by side, leave it out. Real sunbeams and ripples on the water both got made and dropped.
- `dev/fast.json` is the budget. If a change goes over it, look for why first. `WRITE=1` sets a new one, and that's for when the change is worth what it costs.

**Not done**

- The budgets had about a tenth of room when they were set. The close-up plants, ruts and driving sounds that came in the same morning used up most of it, so two of them went up a little on Dec 29: megabytes for night rain at Low, and garbage for the garage at High. The next thing that goes in has to pay for itself.
- Ten minutes of driving on a real SE 2. Start at Low with the frame rate showing. If it slows down, Sharpness comes down first, then Shadows.
- A simpler truck for far away. The ones that got counted are about 35 to 50 thousand triangles with their tires, at any distance. Leaving out what can't be seen from outside, or pieces too small to see, only saved about a tenth, so that isn't in.
- The ground. In thick woods it's the biggest thing in the picture now: 29 draws and 106 thousand triangles at High, 218 thousand at Max, where the truck and its trailer together are 58 thousand. It's `pick` in `country.js`, and it's where to look next. Its shader covers most of the screen, and nothing in that got cheaper either. What to try first: let the squares past the first ring use half their points at High too, then put neighboring squares of the same size in one draw. `pick` and `follow` each stop when a clock runs out (2.5 and 2 milliseconds), so a slow phone pays a steady 4.5 milliseconds a frame whenever there's land to make. Trees at Max are 169 thousand triangles against 62 at High (`sortTrees`).
- The garage works out the springs of a truck that's sitting still, 960 times a second, for as long as you look at it (`Stage.step`). It could stop once nothing's moving and start again when something changes.
- `dev/fast.mjs` counts garbage too, but nearly all of it is Chrome boxing up the numbers in the physics and the land. Safari keeps numbers in place, so a phone shouldn't see it.

## How to check a change

- `node dev/world.mjs` the old mountains must come out exactly the same
- `node dev/lamps.mjs` the light switches in Truck setup: Headlights (Auto, On, Off) and Rock lights (On, Off). Everything that lights up on the truck goes through `lamped` in game.js, and off is turned down to nothing, never taken out of the scene
- `node dev/trek.mjs` camping trips: picking, the day going by, a night by the fire, closing the game, getting there, too little wood, sleeping in the truck, calling it off, and a tree chopped into firewood. `ONLY=night` and so on for one part
- `node --import ./dev/quick.mjs dev/lookout.mjs` the lookout above the clouds: first on the list, the way there, signs, the stairs, and waking up to the sunrise all three ways. `ONLY=bed` and so on for one part
- `node dev/wild.mjs` the night sky, cloud shadows, gusts, birds, elk, fireflies, dust devils: there when they should be, gone when they shouldn’t. Parts: sky life wind gone open sets
- `node dev/feats.mjs paper|drive|climb|menu|save` achievements: what earns each one and what doesn't, the card and the page, and stickers on every truck
- `node dev/camp.mjs` firewood and campfires: the fire on paper, then gathering to putting it out on a pretend phone, saving and coming back, and one left burning. `paper` for just the numbers, which is quick
- `node dev/drive.mjs` physics: sits still, climbs, turns, tows, bends, burns. Then drawn suspensions, tied corners, cutting brakes, and the plain-words reader (`dev/drive2.mjs`)

- `node dev/cats.mjs` the two snowcats: how they climb, turn, stop, float and sink next to the real ones, then every page of the garage for them, both cabs, and a drive
- `node dev/mud.mjs` mud, muskeg, deep snow and ruts, against people who measured the real ones. About 15 seconds. `node dev/mud.mjs snow` for just one part
- `node dev/dirt.mjs` sand, gravel and loose dirt, against people who measured the real ones, and every rig driving off across sand. About 15 seconds. `node dev/dirt.mjs stops` for just one part
- `node dev/fuzz.mjs 60 1` sixty random rigs from seed 1. Slow, so run it when the physics or the build files change
- `node dev/app.mjs` the phone app start to finish. `node dev/inclaude.mjs` the copy inside Claude
- `node dev/cost.mjs` what a frame costs, piece by piece. Compare before and after, never as real speed
- `node dev/paint.mjs` the ground's paint with its shortcuts and without, dot for dot, on every kind of ground, then every rig's shade against how far the paint looks for it. `node dev/paint.mjs woods` for one place, `TIME=1` for how much they save
- `node dev/fast.mjs` what a frame asks for, against a budget: draws, triangles, memory. The woods, night rain, the garage and the opening screen at Low and High. `all all` for every place at every level. It also opens the opening screen the way a phone does, and checks that no quality level changed what it means
- `node dev/joined.mjs` every truck and every trailer, as one shape and in pieces, has to be the same picture. Two minutes. Run it on every merge
- `node dev/dents.mjs` nine hits on a truck, against the plain slow way of doing them: every triangle has to match, and so does the picture. 40 seconds. Run it after touching `dent` or `smash` (towview.js) or `joined.js`
- `node dev/same.mjs origin/main` the physics as it is now against any commit you name. The same drives have to end up in the same place to the last digit. No browser
- `node --import ./dev/quick.mjs dev/start.mjs` any browser test without painting the screen. Two or three times faster when it's mostly driving, no faster when it's mostly menus. Not for `dev/cost.mjs` or anything that reads the screen itself
- `node dev/lab.mjs` the dev screen, the repair button and every page of the manual. `node dev/roads.mjs` every bridge and fallen tree on every sheet. `node dev/under.mjs` over, off and under the bridges. `node dev/keep.mjs` closing the game partway through a job (`FROM=` an older copy of the game starts the jobs in that one and opens them in this one)
- `node dev/foot.mjs` getting out and walking around, with real thumbs. `node dev/tree.mjs` felling: the wood on paper, then every step by touch, a log you can drive over, one on the truck, and closing the game. Add `paper`, `game`, `big` or `job` for one part of it. `paper` needs no browser and takes a second
- `node dev/start.mjs` somebody new: one rig, what's locked, what opens it, the reset button, and a phone that already had his rigs on it. The other tests load `dev/mine.js`, which puts the dev password in
- `node dev/saves.mjs` two devices on one account: the first one's save goes up, the other loads it, and nothing's lost when they disagree
- `node dev/account.mjs` accounts and roles against a pretend server, and `sh dev/accounts-db.sh` tries to break into the accounts database on a throwaway copy. The database itself is `tools/accounts.sql`
- `node dev/garage.mjs` somebody who's just started, pressing everything in the garage: nothing they can press leaves them with a rig they can't keep, and every page can be put back
- `node dev/units.mjs` a truck with a drive unit on every axle (the Gap year), and putting one motor in it: gearbox, gears, weight, driving it, and going back
- `node dev/fingers.mjs` fingers on the garage, Where to, driving and the map when the phone never says one of them lifted: one still looks around, two still zoom
- `node dev/stick.mjs` how a controller drives, on paper: how fast the stick turns the tires, that nothing in the garage ends up on its door with it held over, and how evenly the trigger goes
- `node dev/pad.mjs` the whole game with a pretend controller: Xbox on a phone, PlayStation on an SE 2, Switch on a computer. Menus, driving, reverse, the winch, the saw, the map, the drone, unplugging it halfway, and the thumb controls being just how they were
- `node dev/revs.mjs` over-revving: what's safe, what isn't, and what it costs you
- `node dev/axle.mjs` axles you build: the numbers, every button on the bench, and buying one in the campaign. `ONLY=paper` for just the numbers, which is quick
- `node dev/box.mjs` the same for gearboxes, transfer cases and driveshafts
- `node dev/tire.mjs` tires and wheels, the same way. `node dev/brake.mjs` brakes, and that the sim gets as hot as the bench says. `node dev/cool.mjs` cooling, the same way
- `node dev/bumpers.mjs` every bumper on every truck, with no browser: it shows, you can tell which one it is, there's never two, and a tire turned all the way clears it. Three minutes, or `PART=1/3`, `2/3` and `3/3` at once for one
- `node dev/weak.mjs` what gives out first on every bench: the line, the tag, the lit part, and that the light goes out (1 minute)
- `node dev/shop.mjs` every bench with every kind of part on it, no browser needed, about ten minutes: nothing floats, nothing goes through the floor, nothing's too heavy for an old phone. `ONLY=axle` for one bench, `SAY=1` to name what's loose. The parts are in `jig.js`, and `ART.md` says how to use them
- `node dev/frame.mjs` frames, the same way
- `node dev/bare.mjs` building a truck from a bare frame, the same way: 1,500 random ones on paper, one built by pressing things, and one paid for a piece at a time
- `node dev/engine.mjs` engines you build, as numbers. `node dev/room.mjs` the engine room on a pretend phone, dyno and recording included
- `node dev/murk.mjs` what it looks like under the water, from outside and from the seat, and that it's all off when you're dry. Under a minute
- `node dev/deep.mjs` stuck in deep water, and the way out of it: driving, on foot, in open country and on a job. About half a minute with `dev/quick.mjs`
- `node dev/smoke.mjs` engines that breathe, stall and get hurt, and what comes out the back: how black every diesel gets, that every truck's smoke starts at the end of a real pipe, that it doesn't flicker, and that it never costs more than it's allowed to. `ONLY=paper` for just the numbers
- `node dev/pipes.mjs check` every pipe on 503 engines, about a minute: every layout with every header and every kind of boost, the rest picked at random. It lists pipes that go through each other or the engine, stop short, kink, stick out in front of the cut or touch the floor. About ten engines still come up, a few millimeters each or on sizes nobody builds. `node dev/pipes.mjs look OUT.jpg '{"d":"Jeep 4.0","v":"f34l"}'` takes a picture of one
- `node dev/stack.mjs` follows the stack from the motor to the tip on every truck, every bare frame build, every gas and diesel motor, and a couple of random piles of bolt-ons each. It lists any that come apart, don't reach the motor, stand on nothing, run into a tire or a driveshaft, or don't have the smoke at the tip. About 40 seconds. Run it when a frame, a body or a motor changes shape, or there's a new one
- `node dev/listen.mjs OUT.wav SECONDS "setup" "every frame"` records what the game plays and prints how loud each part is
- `node dev/boost.mjs` turbos and blowers: every lift of the pedal is heard, right away and at the same strength, flutter swells and fades, it goes quiet, and an old phone still gets it. Run it when `wind.js` or the end of `mill.js` changes
- `node dev/grit.mjs` tires on every kind of ground, and the truck: it's all there, it goes quiet when you stop, it never comes around in a loop, it lets go of memory, and an old phone still gets something. Run it after `python3 dev/sound/grit.py`, or when `grit.js` changes
- `node dev/edge.mjs` the seam where a big map's real land stops: 480 views on six maps, and no sky through the land in any of them. Run it when `beyond()` or the ground tiles change
- `node dev/quality.mjs` the graphics menu, under a minute: the lit piece slides, nothing heavy happens until the menu's shut, and then the picture is what you picked
- `node dev/upclose.mjs` what's right next to the camera, about five minutes: every step a tree takes starts out as the picture before it, no foot of the walk in does too much of it, nothing's missing in the thickest trees there are at any graphics setting, not one dot of a plant goes empty as it turns into a finer one, a drive costs next to nothing, and every paint is mixed before the loading screen lifts. Run it when the trees, the plants or the ground's paint change. `ONLY=seams,slow` or `ONLY=limits` does a part
- `node dev/shot.mjs OUT.png 874x402 "go('monster','idaho','cedar')"` pictures
- `node dev/prop.mjs OUT.png ".6 .14 2.1 3 1.5|B.leftovers('cabin',0,0,0)"` one thing by itself in the garage's light, and how many triangles it is. `node dev/land.mjs` the same out in the real country, from a camera that goes anywhere
- `node dev/high.mjs` chapter three: the story of all six jobs, both ways through each choice, with the truck put down where it's headed. `node dev/high.mjs drive repeater:nose,repeater:shoulder` drives them for real, and what comes after the colon is which way it goes. The lines the robot takes over open ground are in `dev/lines.js`
- `node dev/sheets.mjs write` measures June's sheets along with the forty. Run it if a brief in `high.js` changes
- `node dev/open.mjs` open country, with no browser: joins that match along their whole length, creeks that only go down, a robot that drives across a join with somebody watching for holes, a long haul to see if memory climbs, and closing it and coming back. `ONLY=land`, `drive` or `far` for one part, `MILES=4` for a longer drive. `node dev/above.mjs OUT.png cedar 0 0 32000` draws any stretch of it from above in plain node, and `LOOK=roads` or `LOOK=kinds` says what to draw
- `node dev/scenery.mjs` the cliffs, brush, fences and poles in open country: that they're there, that none of it's in a road, a creek or anybody's way, and that an old parked truck still lands on its wheels. No browser, ten seconds
- `node dev/country.mjs` every campaign sheet and old free roam map still comes out exactly the same. `ONLY=cedar,5` for two of them. Run it after touching `land.js`
- `node dev/clash.mjs` whether two scripts want the same name. Run it whenever you add a file
- `node dev/film/stills.mjs p-red,j-first` takes those two pictures again, after the land or the light changes. No names takes all of them, a few minutes. They go in `pics/`: `p-` is a world, `s-` is the same world for the short wide tiles a phone has room for, `j-` is a job, `g-` is any other day by its weather. `dev/film/stills.js` says where each one's taken from. `node dev/wall.mjs` draws June's forty sheets again
- `python3 tools/dialfont.py` makes the digits the readouts use, `fonts/dial.woff2`. It needs `pip install fonttools brotli`
- `node dev/score.mjs` which song plays when. `node dev/tape.mjs` that songs come off the tape in pieces with no seams. `node dev/stays.mjs` that broken, used up and finished things stay that way, and that memory comes back after a job
- `node dev/towed.mjs` trailers, loads, tracks and bolt-ons, with no browser: everything's fastened to something, every load fits in four kinds of truck with two straps on it, teeth meet the belt, and the physics doesn't change with the picture. Add `loads`, `trailers`, `tracks` or `bolts` for just one
- `node dev/soft.cjs OUT.png "new:toyota~{\"haul\":{\"cargo\":[\"drum*2\"]}}" front34 rear34 under side` pictures of any rig, trailer or load in a few seconds, with no browser. The top of the file says what else it takes
- `node dev/studio.mjs built` thirteen trucks put together from a bare frame, checked the same way. Run it when a frame, body or axle drawing changes
- `node dev/studio.mjs check` every rig on the stand: nothing loose, no link ending in thin air, nothing inside a tire, no shackle or link turning around its own length when the rig does. `node dev/studio.mjs tight` measures it: anything that stops more than about 4 mm short of the part it's bolted to, and by how much. `node dev/studio.mjs through` lists bars that pass through something solid. Tie rods are clear. Still to do: shocks that brush a spring plate or a frame rail, and a driveshaft through the middle crossmember on some of the trucks. All of it's up underneath `node dev/studio.mjs look OUT.jpg monster under front` pictures of one, from any side. Run it after touching a model
- `node dev/film/film.mjs stills OUT.png bridge@3` one frame of the opening film. `node dev/film/film.mjs focus - bridge` says how soft the background is. `node dev/film/film.mjs roll DIR bridge` films a shot (slow, five minutes each or so), then `python3 dev/film/cut.py DIR` cuts it all together
- `python3 tools/ship.py` builds `index.html` and `sw.js` from `page.html`. Never edit those two by hand

# Every file, and what it is

Written by `python3 tools/files.py` out of the first line of each one. Don't edit it here, edit that line.

## The game

In the order `page.html` loads them. They all share one set of names, so nothing can be called the same thing twice (`node dev/clash.mjs`). A script can only use what's above it while it loads, but anything once the game's running.

| File | What it is |
|---|---|
| `upclose.js` | Up close. From the road, a tree made of folded leaves on a plain pole is all the tree you need. Fly the camera into it and it isn't. So whatever's within a few steps of the camera gets a finer cut of itself. |
| `grit.js` | What's under the tires, and what the truck has to say about it. sound/grit-*.mp4 has minutes of tires on every kind of ground, and none of it's a loop. |
| `tape.js` | Songs, a few seconds at a time. A phone unpacks a sound file before it plays it, and unpacked, the main theme is 72 MB. |
| `runner.js` | JT's 4Runner. It's a silver 2018 SR5 that belongs to somebody, so this one's a real truck and not a kind of truck. Every other body is cut to fit from boxes and flat panels. |
| `smoke.js` | What comes out of the tailpipe. The motor says how much of what (breathe, in physics.js). This blows it around and draws it. Every puff is a ball of real smoke, not a picture of one. |
| `stack.js` | The stack: exhaust that goes up past the roof instead of out the back. It's one pipe, from the motor to the tip. Under the truck it's as fat as the truck's own. |
| `driver.js` | Whoever's driving. Corin picked the look from a picture of a low poly figure: a person cut out of flat triangles, no face. Then asked for some down south cowboy clothes on them, so that's what they've got on. |
| `ruts.js` | Draws what's been done to the ground: ruts, holes, the piles beside them, and the dirt it turned up. terrain.js keeps track of it, this only shows it. |
| `wake.js` | The water around the truck, up close: the wave it pushes, what the current piles up against it, the foam and mud that go off downstream, what gets inside, and what gets thrown when you hit it too fast. |
| `physics.js` | The wheeling simulation. Plain math: no drawing, no browser, so this file is the part that moves to a game engine. Units: metres, kilograms, seconds, newtons, radians. |
| `meet.js` | Two trucks touching, and keeping somebody else's truck where it really is. No drawing and no network in here, so it runs in plain node. dev/meet.mjs checks it. |
| `forge.js` | Building an engine out of choices. What you can pick, what each one's made of, and how a set of choices turns into the numbers a simulator needs: bore, stroke, ports, cam, pipes, boost. |
| `axle.js` | Building an axle out of choices. What each housing is, what fits in it, and how much every piece takes before it lets go. |
| `frame.js` | Frames. What everything else bolts to: what it weighs, how far it gives with one corner up on a rock, and what it takes to bend one. o.frame is { kind, deep, wall, steel, cross, plate }. |
| `box.js` | What goes between the motor and the axles, picked a piece at a time: the clutch or the converter, the gearbox and every gear in it, the transfer case, a second box ahead of it if you want one, and the… |
| `tire.js` | What's between the wheel and the ground, picked a piece at a time: how deep the lugs are and how much room's between them, how hard the rubber is, what the sidewall's made of, how it's held on the rim and what… |
| `brake.js` | What stops it, picked a piece at a time: discs or drums at each end, how big, what squeezes them, what they're lined with, what helps your foot, and how much of it goes to the back. |
| `cool.js` | What keeps the motor from cooking itself, picked a piece at a time: how big the radiator is, how many rows of tubes, what it's made of, what pulls air through it, and what's in it. |
| `steer.js` | What turns the tires, picked a piece at a time: the box and how it's geared, the arms and rods between it and the wheels, the pump, a ram if there is one, and the wheel in your hands. |
| `guess.js` | What an engine would make, worked out in a blink. The simulator takes a few seconds to pull one on the dyno, which is too slow for showing what every choice on the screen would do. |
| `rigs.js` | Build files. A rig is a plain description in shop units (inches, pounds, foot-pounds, psi, horsepower). |
| `suspend.js` | Suspension, part by part. A design is a list of bars, leafs, springs and arms with a place for each end. Somebody can draw one, say one in plain words, or paste one in, and the physics builds exactly that. |
| `tow.js` | Trailers, in real sizes. Each is a second set of axles and springs, tied to the rig at the ball. trailerOf() works out the physics and where the ball has to sit. Lengths are metres behind the coupler. |
| `garage.js` | The rigs that come with the game: Corin's own projects, as build files. Each has numbered versions, newest last. |
| `open.js` | What's open to you. The garage starts with one stock Cherokee. |
| `parts.js` | The parts counter: everything that can go on a rig, what it weighs, about what it costs used, and what it does. |
| `bare.js` | Building one from a bare frame. A truck that isn't finished keeps a list of what nobody's picked yet: o.todo, page names off the build screen. |
| `words.js` | Plain words in, a changed rig out. It all happens on the phone, with nobody to ask. It knows shop talk: tire sizes, axles, gears, motors, and every kind of suspension in suspend.js and how they combine. |
| `gear.js` | What you bring. Every rig has only so much room and can carry only so much weight, so what you pack decides what you can do when it goes wrong. lb and ft (cubic feet) are what it really weighs and takes up. |
| `dash.js` | The instruments. Every gauge in the game is drawn from these few pieces, so they all look like they came off the same bench: a dark well, unlit segments you can just make out, green when it's telling you… |
| `terrain.js` | Worlds from a seed. Same map and seed, same mountain, every time. No drawing in here either. The land is a mesh of loose triangles 25 cm across. |
| `land.js` | Big country from a word: two kilometres of drainage, wall to wall. No drawing in here. Rain cuts the hills first, so every draw runs downhill to one creek and the creek runs out the bottom. |
| `atlas.js` | The lay of a whole world, from one word. No drawing in here. Nothing is stored and nothing has an edge. |
| `tract.js` | One sheet of open country: two kilometres of it, built from what the atlas says, so it fits the sheets around it on every side. No drawing in here. It's a Country that can sit anywhere. |
| `survey.js` | The survey crew. Open country gets worked out while you drive, on a second thread, so the game never waits for it. |
| `wilds.js` | Open country the way the game sees it: one place, as far as you want to go. No drawing in here. It's a Country with no edge. |
| `art.js` | The look. A hand-built miniature of a real place: matte paint, soft low sun, earthy colour, and haze that stacks the ridgelines. Shared by rigs, worlds and the garage. Uses the global T (three.js). |
| `boughs.js` | Every kind of tree there is, and how it's put together. One's a unit tall, standing on 0, made of flat triangles with a color at each corner like everything else. It comes three ways. |
| `decoy.js` | Trees far enough away that you can't tell are pictures of trees. Each kind stands for its photo when a map opens: the whole tree, every finger on it, from WAYS sides and from two heights. |
| `rigview.js` | Draws any build file. Bodies are cut to fit the rig's own wheelbase and tires; everything under them follows the physics. |
| `jig.js` | The shop. Every bench in the vehicle creator gets its steel, its bolts, its bearings, its gears, its oil and the stand it's on from here, so they all look like they came out of the same place. |
| `cutaway.js` | The engine you're building, sliced through its front cylinders the way a museum does it, with the cut faces painted. |
| `plumbing.js` | Every pipe on the engine you're building: how the air gets in, how the exhaust gets out, fuel lines, mufflers. Turbos and coolers are in boost.js. A pipe is a list of places it goes through. |
| `boost.js` | What pushes the air in: turbos, the one on a belt, the cooler, and every pipe between them and the engine. Same rules as plumbing.js, which has the rest of the pipes. A turbo is two spirals on one shaft. |
| `axleview.js` | The axle you're building, on a pair of stands with the top cut off the middle and a slot down each tube, so you can see what's turning. |
| `boxview.js` | What you're building between the motor and the axles, on a stand with the near side sawn off it. |
| `tireview.js` | The tire you're building, on a stand with your truck's weight on it and something to sit on. |
| `brakeview.js` | All of your brakes on one stand, the way a shop class would have them: a front corner on the left, a back corner on the right, the pedal up in the middle, and the lines that join them. |
| `coolview.js` | What keeps it cool, on one stand, sawn right down the middle: the radiator, the fan, the pump, the front of the motor and everything between them. |
| `frameview.js` | The frame, drawn the way each kind is really made. bolts.js says where the rails run (rx, rs, ry) and hangs everything off them. This is what they look like. V: the truck being drawn |
| `bodies.js` | More bodies. Each is cut to its own real shape, so no two kinds of rig share a face. Builds on RigView, same rules: x across, y up from the middle of the weight, z forward. |
| `shapes.js` | Four bodies that used to borrow somebody else's. An '87 Samurai was a short Cherokee, an '84 F-150 was a wide Toyota and an '85 Suburban was from ten years later. Now each one's cut from its own. |
| `fit.js` | Everything else you can hang on a rig, and the ways to finish one: wheels, paint, stripes, beds, lights, racks, armor. |
| `treads.js` | Tracks, drawn. One unit is a frame that rocks on the hub, a sprocket up top, a big wheel at each end, small ones between, and a belt that really goes around. |
| `bolts.js` | Everything that holds one thing to another: frame rails that climb over the axles, link brackets, spring hangers, shackles, shock towers, yokes, boots, wheel wells, and feet for whatever's sitting on top. |
| `hardware.js` | The small stuff that holds everything else down: bolts, hooks, chain, webbing, ratchets, D-rings. Then the things people strap to a truck: cans, a jack, a shovel, boards. |
| `freight.js` | What people send you off with, and how it rides. Every load's drawn at its real size, standing on y 0 with its long way along z. |
| `outfit.js` | What you bolt on that everybody can see: bumpers, a winch, racks, lights, sliders, a snorkel, a tent, cans and a basket. |
| `bareview.js` | What you see while you're building one from a bare frame. The stands it's up on, the floor of a unibody before there's a body on it, and a truck that never gets a body at all. |
| `cabin.js` | What it's like in there. Everything a cab is made of: dashes, dials, seats, doors, levers, and what moves when you drive. There are two of each. |
| `cabfit.js` | What goes in a cab besides the dash: steering wheels, levers, pedals, seats, doors, what's overhead, and what's been left lying around. Builds on Cabin (cabin.js), same rules. |
| `cabs.js` | Which cab goes in which truck, and what's in each one. The pieces come from cabin.js and cabfit.js. Everything's measured from the top and the middle of the dash. |
| `towview.js` | A trailer dressed up so the same code can draw it, and what a hard day does to a rig's body. The trailers themselves are in hitch.js and carts.js. |
| `joined.js` | One truck, one draw. A rig is thirty-some separate pieces: the body, what's in the cab, each axle, each rim, every link and shock. |
| `hitch.js` | Everything between a truck and what it's pulling, and what a trailer rides on. On the truck: a receiver, a ball on a drop, a plug. |
| `carts.js` | The three trailers. A trail trailer that started out behind an army jeep, a squared off camper on 33s, and twenty feet of car hauler, with whatever's tied down on them. |
| `campsite.js` | What's sitting around camp on the opening screen: a chair, a cooler, a coffee pot, a mug, split wood and what you split it on, the tracks the truck left driving in, and the big pines you're looking past. |
| `overlook.js` | The opening picture: whatever rig you drove last, parked on a ledge over a big lake at the end of the day, with a fire going. |
| `stage.js` | The garage, and the picture the whole look is judged by: one rig on a dirt two-track, a few boulders, a stand of trees, hills behind, one low sun. |
| `timber.js` | What a tree weighs, how it stands, what your cuts do to it, and where it goes. No drawing in here, so it runs in plain node. dev/tree.mjs checks it. Lengths in metres, forces in newtons, angles in radians. |
| `trail.js` | Draws a World: the mountain, everything growing on it, water, flags, dust, tire tracks and the winch line. |
| `country.js` | Draws a Country: two kilometres of it, sharp under the tires and simpler the farther off it gets. Dust, tracks, grass and flags are the same ones the mountains use |
| `happen.js` | What happens to a place after it's been made, and a way to ask its road map questions. The land is only numbers. |
| `bore.js` | A mine tunnel: a floor under a hill that's still there on top of it. The land is one height for every spot, so a tunnel is a second floor kept to one side, and a truck is either in it or it isn't. |
| `props.js` | People, and what they leave in the woods. Everything stands on the real ground and gets in the way of the real truck. |
| `fire.js` | A wildfire. A ragged line of flame that walks across the hills with the wind. It climbs into the trees where they're thick, stays low in the grass, and won't cross a road or a creek by itself. |
| `paper.js` | The paper map of a big country. It starts with the lay of the land and nothing on it: contours every forty feet, and where the water goes. |
| `folio.js` | The paper map of open country. There's no edge to it, so it isn't one sheet of paper. It's as much as you've asked to see, drawn on the spot from the lay of the land. |
| `chart.js` | The map, spread out on the hood. Drag it, pinch it closer, stick a pin in it, draw your way on it with a grease pencil. What you put on it shows on the small map while you drive. Opening it stops the clock. |
| `audio.js` | Everything you hear. The files in sound/ were all made from scratch in dev/sound: no samples from anywhere. A file opens when it's needed and closes when it isn't, so a phone never holds the whole library. |
| `voice.js` | The people in the campaign, out loud. voice/ has one clip for each line, and voice/lines.json says which clip is which: who, then the words, then the file. A line is looked up by its words. |
| `wind.js` | What's pushing air into the engine, and what that sounds like. The engine itself is a recording (audio.js). This part is made live, because it follows the boost, and the boost depends on how you're driving. |
| `score.js` | What plays while you drive, and when. Songs come and go with a good stretch of quiet between them, so the truck and the woods get heard too. |
| `track.js` | Head tracking. Runs the face model in a worker so the game keeps its frame rate, or on the page if workers are blocked. |
| `store.js` | What the garage remembers. Rigs and drives are saved with the page, so they're there on any device and Claude can add a rig from a chat. |
| `sketch.js` | The drawing of a suspension: a small one for the cards, and a big one you can grab and move. It's the same parts list the physics builds, so what you draw is what you drive. Everything is in inches. |
| `photo.js` | Pictures of your trucks, for the rows you pick them from and the angles on the spec sheet. It's the same model the garage shows, stood in a plain lit room and photographed once. |
| `shop.js` | The garage screens: rig list, spec sheet, log, build files, and asking Claude to draw one up. Changing a rig happens in bench.js. |
| `bench.js` | The build screen. Tap the part you want to change, right on the rig. The camera goes there, the body gets out of the way, and you see only what that part can be, with what each choice does to the numbers. |
| `scratch.js` | The build screen while a truck's still up on stands (bare.js has what that means). A list of what it's missing, the next thing to pick, and a name for it when there's nothing left. |
| `room.js` | The engine room. The motor comes out and goes on a stand, cut open so you can see in, and you pick what it's made of. |
| `axleroom.js` | The axle bench. One axle comes out from under the truck and goes on stands with the top cut off it, and you pick what it's made of. |
| `boxroom.js` | The gearbox bench. Everything between the motor and the axles comes out from under the truck and goes on stands with the near side sawn off. You pick what it's made of, down to how many teeth are on each gear. |
| `tireroom.js` | The tire bench. One wheel comes off your truck and goes on a stand with a corner of the truck sitting on it. |
| `brakeroom.js` | The brake bench. All of it comes off the truck and goes on one stand: a front corner, a back corner, the pedal and the lines. You pick each piece. |
| `coolroom.js` | The cooling bench. The radiator, the fan, the pump, the thermostat and the cap, on one stand with the near half sawn off. You pick each piece. |
| `steerview.js` | The steering, on a stand. A front axle with both tires on it, the rods, the box with its top sawn off, the pump with its front off, the ram with its near side gone, and the wheel you'd be holding. |
| `steerroom.js` | The steering bench. The box, the rods, the pump, the ram and the wheel, all hooked up to the front axle on a stand. You pick each piece. One chart shows what it can turn sitting on what. |
| `controls.js` | Hands and feet. Touch, keys, a controller (pad.js) and a phone across the room (phone.js) come in; steering, gas, brake and buttons go out. |
| `foot.js` | On foot. Stop, get out, and walk around seeing what you'd see from there. |
| `sawview.js` | What cutting down a tree looks like, from a foot away: the trunk with your cuts in it, the stump, logs with their rings, boughs, the saw with its chain going, gloves, an axe, wedges and the lines on the… |
| `saw.js` | The chainsaw. Get it out of the truck, walk up to a tree, and drop it where you want it. Then limb it, cut it to length, or drag it off with the winch. timber.js knows what the wood does. |
| `coach.js` | The first few minutes. A hint sits on the control it's about, one or two at a time, and it's gone for good once you've done the thing. Touch only: with a keyboard there's nothing on the screen to point at. |
| `trouble.js` | The deck of things that go wrong with a rig. Each one does the real thing to the simulation: no belt means no air through the radiator, so it gets hot because it's hot. hit: what happens. |
| `story.js` | The North Line. Who's in it, who's paying, and every job, as plain data plus a script for each one. STORY.md is the whole thing on paper. |
| `sheets.js` | What the 1986 survey says is on each of the forty sheets. Written by dev/sheets.mjs from the land itself, so don't edit it here: run that again. |
| `jobs.js` | Chapter one: Thaw. Each job says what you know going in, and its script says what you find out. J is the job while it's running: J.W the land, J.T the picture of it, J.sim the rig. |
| `job.js` | One job while you're out on it: what you're supposed to do, who's on the radio, what goes wrong, what you can do about it, and the bill at the end. A job is a script. |
| `deck.js` | The deck: things that happen to a road while you're on it. An odd job draws from here. |
| `odd.js` | Odd jobs: the work between the big ones. Nobody writes these by hand. |
| `dry.js` | Chapter two: Dry. August, and it's on fire. Written the same way as jobs.js: each job says what you know going in, and its script says what you find out. |
| `high.js` | Chapter three: The high side. September and October, up in the granite, where there's hardly a road. Written the same way as jobs.js and dry.js. None of this is on the forty sheets. |
| `keep.js` | Where you were. Close the game in the middle of a job and it comes back to the same spot, with the same things done and the same things wrong. |
| `guide.js` | Telling you what to do. In a job there are always three things on the screen: the goal says what, the line under it says what to do about it right here and right now, and a tag hangs over the spot and says how… |
| `things.js` | People, and the machines and buildings they left in the woods, drawn as carefully as the trucks are. Each one's a single mesh, so a whole camp costs a handful of draws. |
| `works.js` | What the county, the power company and the Forest Service left out there: bridges, gates, culverts, the lookout and the line. country.js says where, this says what they look like |
| `places.js` | Reasons to go somewhere in open country: what each place is called, what it looks like, and what it's good for. atlas.js decides where they go, frontier.js stamps them down. |
| `frontier.js` | Draws open country. It's a Backcountry with no edge, so three things are different. The ground has two more windows on it, for the mountains you haven't got to yet. Past a kilometre you're looking at those. |
| `crags.js` | What people have put up in the high country, and what they left there. Drawn the way things.js draws: each one a single mesh, x to its left, y up, z the way it faces. |
| `yard.js` | The test yard, finished: concrete poured in forms, dirt with a clean edge on it, and a shop at the far end. The ground itself is in terrain.js, and that's what the tires feel. Nothing here moves a surface. |
| `career.js` | The campaign: its own save, its own money, its own rigs. It borrows the garage's screens for changing a rig and gives them back when you leave, so nothing here ever touches your free garage. |
| `intro.js` | The opening film. It plays once, the first time you open the campaign, and again any time you ask for it in Settings. |
| `figures.js` | The moving drawings in the manual. Each one is a function that draws itself 320 across and 200 tall: g is the canvas, t the seconds since the page opened, p which button is picked, and e remembers things… |
| `ember.js` | How a campfire burns. No drawing and no browser in here: dev/camp.mjs runs it on paper. Three things decide all of it. |
| `wood.js` | Firewood, and everything else you can pick up off the ground and carry: sticks, limbs, cones, needles, dry grass, bark, pitch, rounds, splits and rocks. Grain makes the shapes. |
| `flame.js` | What a campfire looks like. The wood lies where it was put and chars from the end that's in the fire, the coals breathe, and the flames stand on whatever's actually burning, as tall as the heat says. |
| `trek.js` | Trek: a camping trip across Open country. You pick somewhere a day or more away, the day goes by while you drive, it gets dark, and you need a fire to sleep by. |
| `camp.js` | Camp: rings of rock, the fire, sitting by it, and putting it out. Everything you do out there is one big button (foot.js) plus a few small ones beside it for whatever else makes sense right then. |
| `manual.js` | The manual. Everything in the game, explained, with a drawing that moves for the parts that are easier to see than to read about (figures.js). |
| `lab.js` | The dev screen. It's behind a password in Settings, so play testers don't wander into it. None of it is in the way until it's unlocked. The password isn't written down here, only what it scrambles to. |
| `account.js` | Player accounts: signing up, signing in, roles, and the page where an admin hands them out. The game never needs one, and nothing here runs while you drive. The rules aren't in this file. |
| `saves.js` | Saves that follow your account. The first device you sign in on puts its save there, and every one after that loads it. |
| `reel.js` | What you watch while something loads: the name in the middle, and down in the corner a truck in white outline crawling along a line of rocks, with a line of mountains behind it. |
| `roam.js` | Open country, for the rest of the game: starting where you left off, what's worth stopping for, filling the tank, and what the map says about a spot. |
| `layout.js` | The layout: which screen does what, how you get from one to the next, and the few choices that are still open. One screen, one job. Home, then where to, or the garage, or camp. |
| `longview.js` | Rigs on two long tracks, drawn: the belts, the wheels they run on, the sprockets that turn them, and what holds it all up. |
| `longcats.js` | The bodies that go on two long tracks: a two-track snowcat with a deck behind the cab, and a carrier in two pieces with a joint between them. What's under them is in longview.js. |
| `longshop.js` | The garage's side of anything that runs on two long tracks (rigs.js has the rest of it). |
| `trailers.js` | The Trailer page in Work on it: a picture of each trailer, and what's on the car hauler's deck. What's hooked on isn't part of the truck's build. |
| `link.js` | Two devices talking straight to each other. The phone that's being the controls uses it now (phone.js, and ../steer/), and playing together can use it later: nothing in here knows what's being said. |
| `mates.js` | Other trucks out there with you. Either they're yours to run into, or one of them's a friend's, on a device of their own (link.js connects the two, meet.js does the hitting and keeps the copies honest). |
| `phone.js` | Your phone as the controls. The game on a computer shows a code, the phone's camera reads it, and the phone turns into the pedals, the steering and the buttons. |
| `pad.js` | A controller. Xbox, PlayStation, Switch, or the kind that clips onto a phone. Until one's plugged in and somebody presses something on it, none of this does anything. |
| `lens.js` | The camera you're looking through. Everything else in the game is the place. |
| `sunup.js` | Light worth stopping for: the sun coming up through fog, rays off the ridges and down through the trees, a rainbow when it rains with the sun out. Every bit of it's faked, and none of it's a filter. |
| `murk.js` | Under the water. What it's like with the camera below the top of a creek or a lake, or with the water up over the glass of a cab. You see as far as the water lets you, and everything past that goes its color. |
| `wild.js` | What's going on out there besides you: a real night sky, cloud shadows crossing the valleys, gusts of wind with leaves in them, fireflies, birds and elk, and peaks that go pink. Same rule as sunup.js. |
| `billow.js` | The sea of clouds under one lookout in every world of open country (Atlas.crown picks the peak). Nothing in here goes by luck: if you're up there, so are they. |
| `scud.js` | Low cloud: the gray kind that settles on a ridge until the treetops go soft and disappear into it, and the torn strips of it that hang partway up a hillside after rain. It's done the cheap way. |
| `fences.js` | What's left of the ranches, out in open country: barbed wire along the bottoms, and a line of old wooden poles that quit working before you were born. It runs beside the roads where the ground's flat and open. |
| `grove.js` | What drops its leaves, out in open country: willow and red brush in the bottoms, and cottonwood and aspen standing along the edge of the timber. Green in summer, bare sticks when there's snow on the ground. |
| `lookout.js` | The lookout above the clouds, for somebody going there (billow.js is the clouds, Atlas.crown is which peak). The way to it drawn on the map, signs at the forks, stairs you can climb, and a bed. |
| `snap.js` | Taking a picture. The drive stops where it is, you walk the camera around it, and then it draws that one moment again, slowly. A frame out driving gets a sixtieth of a second. |
| `feats.js` | Achievements, and the stickers that come with them. Eight of them, one a secret. Each one's a thing you did out there, and it's a sticker you can put on any truck. |
| `dig.js` | A plugged pipe, and what happens when you dig it out: the dirt comes out a shovel at a time, the water that was backed up behind it goes through, and it comes out the other side and runs off down the hill. |
| `game.js` | The loop, cameras, controls, gauges and screens. The physics doesn't know any of this exists. |
| `app.js` | What makes the page an app. It keeps itself on the phone so it opens with no signal, offers to sit on the home screen, keeps the screen awake while you drive, and swaps in a new version when you aren't in the… |
| `mill.js` | Runs an engine. Each one was recorded at a handful of speeds, with your foot off, part way in, and down, and every recording is a whole number of turns of the crank. |

## Tests, cameras and tools

| File | What it is |
|---|---|
| `dev/above.mjs` | node dev/above.mjs OUT.png word x z span [pixels] [level] open country from straight up, before any roads get built: hills, water, what kind of country, and where roads cross from one sheet to the next. |
| `dev/account.mjs` | accounts, from making one to handing out roles, against a pretend server. SHOTS=DIR saves pictures. ONLY=sizes just looks at the small screens, ONLY=hail at the playtester screen, ONLY=main at the rest. |
| `dev/accounts-db.sh` | Tries to get at things it shouldn't in the accounts database: other people's rows, emails, a better role. Runs on a throwaway Postgres here, never the real one. sh dev/accounts-db.sh |
| `dev/ahead.mjs` | node dev/ahead.mjs does the ground get there before you do? |
| `dev/app.mjs` | node dev/app.mjs end to end check of the website copy on a pretend iPhone, with real touches. Works on a throwaway copy, pictures land in /tmp/app |
| `dev/axle.mjs` | axles you build: do the numbers match what people have measured, does anything already saved change, do they break and bend when they should, and does the bench work when you press things. |
| `dev/bare.mjs` | building a truck from a bare frame: do the pieces add up to what real trucks weigh, does it cost what it says, and can you get from two rails to driving it by pressing things. node dev/bare.mjs [DIR]. |
| `dev/boost.mjs` | turbos and blowers (wind.js and the end of mill.js): does every lift of the pedal get heard, right away and the same every time, does flutter swell and fade like the real thing, does anything go over the top,… |
| `dev/box.mjs` | the gearbox bench: do the teeth make the ratios in the catalog, does anything already saved change, do the right things break, and does the bench work when you press things. node dev/box.mjs [DIR]. |
| `dev/brake.mjs` | the brake bench: do the numbers add up, does anything already saved change, does the sim do what the bench says, and does the bench work when you press things. node dev/brake.mjs [DIR]. |
| `dev/bumpers.mjs` | Every bumper you can bolt on, on everything you can bolt it to. Does it show up, is it different from the other one, is there ever more than one, and does a tire turned all the way hit it? No browser. |
| `dev/bumps.mjs` | can you see it coming? The three bumps that roll trucks and are made of the same dirt as the road (waterbars, berms, washouts), from the chase camera on a phone, 14 m out, both ways. |
| `dev/cab.mjs` | the cabs: does every rig get its own, is anything missing or sticking out, do the needles and levers move, can you see out, and does it come and go cleanly. node dev/cab.mjs [DIR] |
| `dev/calm.mjs` | The opening screen has to run smoothly: a parked truck comes to rest and stops costing anything, it doesn't move when it does, anything that changes it wakes it, and what plays while something loads isn't the… |
| `dev/camp.mjs` | node dev/camp.mjs [only] firewood, rock rings and campfires. only: paper (no browser), new, game or dry The fire on paper first, in plain node. |
| `dev/career.mjs` | plays the campaign by itself, with no picture: can every job be finished, and does what's supposed to go wrong go wrong? node dev/career.mjs [DIR] [job,job] env WARP=1 checks the story and skips the driving |
| `dev/cats.mjs` | the two on long tracks: a snowcat with two levers, and a carrier that bends in the middle. Do they do what the real ones do, does every page of the garage work for them, and do they drive. |
| `dev/check.sh` | Tests a commit on a copy of it, in the background, so you can keep working: dev/check.sh NAME "lab.mjs;room.mjs;career.mjs . posted" [commit] What each one said ends up in /tmp/check-NAME.txt. |
| `dev/clash.mjs` | node dev/clash.mjs every script shares one set of names. This says if two of them want the same one, or if one of them uses a name nobody has. That second kind only breaks when somebody gets there |
| `dev/cool.mjs` | the cooling bench: do the numbers add up, does anything already saved change, does the sim get as hot as the bench says, and does the bench work when you press things. node dev/cool.mjs [DIR]. |
| `dev/cost.mjs` | What a frame costs, piece by piece. node dev/cost.mjs [rig map seed hour k] (env: WH=874x402 SCALE=2 SITE=dir N=6 PARTS=0) There's no graphics chip here, so the milliseconds are a stand-in: only compare them… |
| `dev/country.mjs` | fingerprints the big country, so a change can prove it moved nothing: every campaign sheet, the free roam maps, burned and granite, a few jobs' own land. |
| `dev/creeks.mjs` | creeks: every side creek gets all the way into the one it runs to, the roads still cross them where they were built to, and the water in the picture is the water the tires find. |
| `dev/decoy.mjs` | tree pictures (decoy.js). node dev/decoy.mjs [woodsoropenorsnoworrock] The camera stays put and only the place distances get measured from moves, half a metre at a time. |
| `dev/deep.mjs` | stuck in deep water, is there always a way out? Free roam, on foot, open country and a campaign job, with the creeks up. node --import ./dev/quick.mjs dev/deep.mjs [roam,dead,foot,open,job] |
| `dev/dents.mjs` | Hits on the body, done the quick way (towview.js) and done the plain way it used to be done, by pulling the whole body apart. Every triangle has to come out the same, down to the last digit. |
| `dev/dig.mjs` | the three plugged pipes: is there water sitting behind each one, does the real button dig it out and let the water through, and is it all still that way after you close the game? |
| `dev/dirt.mjs` | loose ground, checked against people who measured it: sand, gravel and dirt, what a sliding tire does to it, and what it does back. |
| `dev/drive.mjs` | physics with no picture: does it sit still, move, tow, bend and burn the way it should? node dev/drive.mjs |
| `dev/drive2.mjs` | part two of drive.mjs: suspensions somebody drew or said, tied corners, cutting brakes |
| `dev/driver.mjs` | whoever's driving: do they fit in everything, with their hands on the wheel, their hat under the roof and nothing in the way of the view. |
| `dev/edge.mjs` | where a big map's real land stops and the hills past it start: is there a crack anywhere you can see sky through? Ten places to stand on each map, eight ways to look from each. |
| `dev/engine.mjs` | engines you build, with no picture and no simulator: do the choices always add up to something, do the real ones come out real, and do they drive right? node dev/engine.mjs |
| `dev/exhaust.mjs` | The plain exhaust starts at the motor. Every truck with a frame and a motor up front, two of them with every gas and diesel motor there is and the rest with every sixth one (EVERY=1 for all): does the pipe… |
| `dev/fake.mjs` | The game's own scripts in plain node, with a page and a graphics chip that say yes to everything. Good for finding out whether the land and the drawing code hold up, without waiting on a browser. |
| `dev/fast.mjs` | What a frame asks for, in every kind of place, at every quality level, held against a budget so it stays fast. And the opening screen, opened the way a phone opens it. |
| `dev/feats.mjs` | Achievements and stickers. node dev/feats.mjs [paperordriveorclimbormenuorsave] no word: all of it. They don't depend on each other, so they can run at once. |
| `dev/fell.mjs` | small trees: how fast each rig has to be going to knock one over, and what stays standing. node dev/fell.mjs |
| `dev/few.mjs` | What's out of the picture doesn't get drawn, and you can't tell. |
| `dev/fingers.mjs` | fingers on the picture and on the map, with the phone forgetting to say that one of them lifted: one finger still looks around, two still zoom. |
| `dev/foot.mjs` | node dev/foot.mjs [only] getting out of the truck and walking around, on a pretend phone with real thumbs. only: roam, yard, far or job |
| `dev/frame.mjs` | frames: do they weigh, twist and bend about what real ones do, does anything already saved change, and does the page work when you press things. node dev/frame.mjs [DIR]. ONLY=paper, room or camp does one part |
| `dev/fuzz.mjs` | node dev/fuzz.mjs [how many] [first seed] builds rigs nobody would build and makes sure none of them blows up: parked, flat out, over bumps, dropped, reversed |
| `dev/garage.mjs` | somebody who's just started, in the garage, pressing everything: nothing that can be pressed should leave you with a rig you can't keep, and every page can be put back. node dev/garage.mjs [DIR] |
| `dev/getout.mjs` | is Get out there every time you stop, whatever you pressed on the way? At the size of an iPhone 16 Pro and an SE 2, touch and keys. node dev/getout.mjs [DIR] |
| `dev/grass.mjs` | what grows on the ground: High plants it twice over, tires flatten all of it, a picture plants more and then puts it back, and headlights don't turn it white. node dev/grass.mjs [DIR] under a minute |
| `dev/grit.mjs` | tires on every kind of ground, and the truck (grit.js and the end of mill.js): is it all there, does it go quiet when you stop, does it ever repeat, do knocks and splashes come through, does it let go of… |
| `dev/hand.js` | a careful driver for the campaign. It only knows what the game tells a player: where the goal is, what's on the map, and what it can do when it gets out. |
| `dev/heave.mjs` | does the ground coming up under a parked truck throw it? Parks one in washouts, on berms and on logs, does the digging the way you would from the Get out menu, and drops a tree and a slide on it too. |
| `dev/helpers.js` | things the test pictures need: park the rig part way up the line, let it settle, draw a frame |
| `dev/high.mjs` | chapter three. node dev/high.mjs the story of all six jobs, both ways through each choice. The truck gets put down where it's headed, so nothing's driven node dev/high.mjs cache,board just those. |
| `dev/hitch.mjs` | Which frames of a drive take too long, and what they were doing. It drives a road by itself and lists the slow ones, longest first, with what each part took and what ran the most. |
| `dev/inclaude.mjs` | node dev/inclaude.mjs the same files the way they run inside Claude: saved data, asking Claude for a rig, keys on a desktop |
| `dev/inside.mjs` | Nothing that holds the truck up belongs in the cab. |
| `dev/joined.mjs` | Every truck and every trailer, drawn as one shape (joined.js) and drawn in pieces, laid on top of each other. They have to come out the same. |
| `dev/keep.mjs` | close the game in the middle of a job, open it again, and see if anything's different. The robot plays each job once and keeps copies of the save along the way. |
| `dev/lab.mjs` | the dev screen: the lock, every button on every page of it, and that your own save comes back. node dev/lab.mjs [DIR] |
| `dev/lakes.mjs` | a creek that runs into a lake should quit being a creek: no creek water drawn on top of the lake or under it, nothing pushing on a truck, and the water coming right up to the shore before it stops. |
| `dev/lamps.mjs` | the light switches in Truck setup: night, day, out of the truck, a job, a camping trip, broken lamps, and nothing for the chip to redo. |
| `dev/land.mjs` | node dev/land.mjs OUT.png "maporseedorhour" "js" ... out in the real country with a camera that goes anywhere. Each js gives back {x,z,yaw,r,pitch,h}: look at that spot from r meters away. |
| `dev/layers.mjs` | What the browser stacks up to make the screen while you drive. |
| `dev/lens.mjs` | the lens (lens.js): the sun flares when you can see it, a tree, shade or a far hill puts it out, it survives every change of quality, and off means off. node dev/lens.mjs [DIR] under a minute |
| `dev/lights.mjs` | the game in a Mac's Dock: nothing you press sits under the window's own three buttons, and nothing moves anywhere else. node dev/lights.mjs, or just the last part: node dev/lights.mjs tall |
| `dev/lines.js` | lines across open ground for the test robot. Nobody playing ever sees one. The first spot on each is on a road |
| `dev/listen.mjs` | node dev/listen.mjs OUT.wav SECONDS "setup js" "js run every frame, t is seconds" what the game actually plays, recorded without speakers. SOLO=worldorskyormusorui to hear one part. Prints loudness as it goes |
| `dev/lookout.mjs` | node --import ./dev/quick.mjs dev/lookout.mjs the lookout above the clouds: it's the first place on a camping trip, there's a line to it on the map and signs at the forks, you can climb it and sleep in it, and… |
| `dev/mates.mjs` | two trucks in the game: one you put there, and one on another device. Two pretend devices and a pretend room to meet in, under a minute. node dev/mates.mjs [solo,pair] SHOT=dir keeps pictures |
| `dev/meet.mjs` | two trucks hitting each other, and two devices agreeing about it, with no picture and no network: pretend devices with pretend delay between them. |
| `dev/mends.mjs` | does a repair's button go away once you've done it? Breaks everything that can break in a job, presses each button in the Get out menu, and looks again. node dev/mends.mjs [DIR] |
| `dev/menus.mjs` | the menus: Back, settings and Drive are in the same place on every screen, Back goes where you came from, and going in and out of the shop doesn't put the truck together again. |
| `dev/meter.js` | What a frame asks the graphics chip for, counted at the chip's own door. dev/fast.mjs loads this before the page, so it's there when the game opens its 3D. |
| `dev/mine.js` | how the game looks to somebody who's put the dev password in: all eleven of Corin's rigs in the garage. It only sets what lab.js already checks against |
| `dev/mock.js` | tips out of the way so pictures are clean |
| `dev/mud.mjs` | soft ground, checked against people who measured it: mud, muskeg, deep snow, and the ruts that get left. |
| `dev/murk.mjs` | under the water (murk.js): it's only there when the camera is, it gets thicker with distance and with a flood, the line's where the top of the water is, the cab stays dry inside, and it's all gone the moment… |
| `dev/odd.mjs` | sends the robot out on odd jobs, the way they'd come up on the board. |
| `dev/onoff.mjs` | If it weighs something, it's on the truck. |
| `dev/open.mjs` | Open country: does it all fit together, and does it hold up when you drive it? Only the last part needs a browser. For the rest, a page and a graphics chip that aren't there stand in (fake.mjs). |
| `dev/pace.mjs` | The clock in the drive loop (PACE, game.js), against pretend phones. A frame costs so much however long it covers, and so much for every moment it does cover, and the screen turns over sixty times a second. |
| `dev/pad.mjs` | can you play the whole game with a controller? Xbox on a phone, PlayStation on an SE 2, Switch on a computer, all pretend. About a minute. node dev/pad.mjs [DIR] ONLY=campfire for one part of it |
| `dev/paint.mjs` | The shortcuts in the ground's paint. Skipping work is only free if nobody can see it, so this paints the same spot with them and without them and holds the two pictures together, dot for dot. |
| `dev/phone.mjs` | driving the computer's game with a phone: the code, connecting, pedals, steering, tilt, the winch, menus, losing the phone and getting it back, and rubbish coming down the line. |
| `dev/photokeep.mjs` | Goes through two updates the way a phone does, on a copy of the game. |
| `dev/photos.mjs` | Truck photos stay on the phone through an update unless trucks look different (looks in tools/ship.py). |
| `dev/picks.mjs` | finding your way around the benches: a long list starts with the one you've got, a choice that changes something else says so and can be undone right there, and the weather in Pause has room between the names. |
| `dev/pipes.js` | The page's half of dev/pipes.mjs. Builds an engine, remembers what drew every piece of it, and goes over the pipes: does one run through something solid or through another pipe, does it kink, does it stop… |
| `dev/pipes.mjs` | Go over the pipes on engines you build. node dev/pipes.mjs check every layout with every header, every way of boosting it, with and without a cooler, the rest picked at random, and every motor in the catalog. |
| `dev/places.js` | The spots dev/fast.mjs measures, and the ones its pictures are taken from. Same seed, same hour, same place on the road every time, so two runs can be laid side by side. Needs dev/helpers.js. at(): go there. |
| `dev/prop.mjs` | node dev/prop.mjs OUT.png "yaw pitch r w yorjs" ... anything that isn't a truck, by itself in the garage's light. |
| `dev/quality.mjs` | The graphics menu: the lit piece slides the moment you touch it, nothing heavy happens until the menu's shut, and then the picture really is what you picked. node dev/quality.mjs [DIR], under a minute. |
| `dev/quick.mjs` | Makes any of the tests here run faster without changing one: nothing gets painted on the screen until a test takes a picture. |
| `dev/reach.mjs` | the long cantilever: a Willys with fifty inches of travel. Does it get there, hold together and drive, and does every cantilever nobody's stretched stay put? node dev/reach.mjs |
| `dev/reverse.mjs` | when does the brake mean back up? Every way you'd press it: hung up, rocking, coming to a stop, coasting to one, stalled on a climb, easing down one, winching. |
| `dev/revs.mjs` | what over-revving does. No picture: a stock Cherokee and a few you could build, on a flat place and a steep one. node dev/revs.mjs |
| `dev/roads.mjs` | does every bridge meet its road, every road the one it runs into, and is there a wall across any of them, on all forty sheets, June's six up high and a handful of other words? |
| `dev/room.mjs` | the engine room, on a pretend phone: open it, change things, dyno it for real, hear it, save it, drive it, and buy one in the campaign. node dev/room.mjs [DIR]. ONLY=room, none or camp does one part |
| `dev/same.mjs` | Drives the same drives with the physics as it is now and the physics as it was, and wants the same numbers to the last digit. No browser. node dev/same.mjs [what to compare with, a commit or a branch. |
| `dev/saves.mjs` | saves that follow the account: two pretend devices, one pretend server. SHOTS=DIR saves pictures. node dev/saves.mjs [DIR] |
| `dev/scenery.mjs` | The scenery in open country that came out of photos: rimrock, brush, cottonwoods, fences and poles, and whether any of it gets in the way of somebody driving. No browser, about half a minute. |
| `dev/score.mjs` | node dev/score.mjs which song plays when: gravel, a day off, the survey cap, night, rain, June on the radio, the quiet after a song ends, no signal, and where every song that isn't made yet will go |
| `dev/shade.mjs` | The land's shadow picture goes down ahead of the rig, so it gets drawn about a third less often. This drives 24 metres and checks every picture against one with the shadows drawn fresh for that exact spot. |
| `dev/sharper.mjs` | High went from 2x sharp to 1.5x. Who moves over, who doesn't, and that it only happens once. node dev/sharper.mjs half a minute |
| `dev/sheets.mjs` | Reads the forty sheets the way a surveyor would and writes down what's on each one, so the job board can talk about a place without having to build it first. |
| `dev/shop.mjs` | the benches as things you could build: is every piece touching something that's touching the floor, does anything go through the floor, and is it light enough for an old phone. No browser. |
| `dev/shot.mjs` | node dev/shot.mjs OUT.png WxH "js step" "js step" ... |
| `dev/sizes.mjs` | the four things that went wrong at certain window sizes: pause cut off at the bottom, a sliver of a truck by Details, tiny type on a big monitor, and the parts panel over the truck on an upright tablet. |
| `dev/slid.mjs` | Out in open country the whole picture gets slid back toward zero before it's drawn. Does a truck look the same however far that was? |
| `dev/slide.js` | for the tests: put a slider that clicks between sizes on the one with this name, and let go of it. False if none of them has it |
| `dev/smoke.mjs` | engines that breathe, stall and get hurt, and what that looks like out the tailpipe. node dev/smoke.mjs [DIR]. ONLY=paper or game does one part. ONLY=cost prints what the smoke costs to draw |
| `dev/snap.mjs` | taking a picture (snap.js): the drive is exactly where you left it, everything it used is let go, the picture's the right size and not just the ordinary frame again, and it works on Low, on a phone, with a… |
| `dev/songs.mjs` | node dev/songs.mjs do songs stay out of the first download? The website copy: a new phone, a song's first play, the same song with no signal, and a phone that had the last version. |
| `dev/stack.mjs` | Follow every stack from the motor to the tip. |
| `dev/start.mjs` | a brand new player: one stock Cherokee, everything else earned, and starting over. Then an old phone that already has versions of Corin's rigs on it. node dev/start.mjs [DIR] |
| `dev/stays.mjs` | what's gone stays gone: gear you used up, a gearbox you broke, the land from a job you finished, and the words painted on a truck. And hitting your first tree doesn't stop the picture. node dev/stays.mjs [DIR] |
| `dev/steady.mjs` | node dev/steady.mjs the angle and tire gauges hold still: they wait before they come out or change color, a steep lean doesn't wait, and a real rough road doesn't make them blink. SITE=dir, SHOT=file.png |
| `dev/steer.mjs` | the steering bench: do the numbers add up, does anything already saved change, does the sim turn the tires as fast and as hard as the bench says, and does the bench work when you press things. |
| `dev/stick.mjs` | how it drives on a controller, on paper: how fast the stick turns the tires, whether all of it is good for something at any speed, whether anything falls over, and how evenly the trigger goes. |
| `dev/studio.js` | A plain grey room for looking at a rig, and a check for anything that isn't bolted to anything. Used by dev/studio.mjs |
| `dev/studio.mjs` | Look hard at a rig. node dev/studio.mjs look OUT.jpg RIG view view ... views: front34 rear34 side front rear top under axle0 axle1 ... |
| `dev/sunup.mjs` | light in the air (sunup.js): the sun comes up by itself and gets behind the ridge, the fog burns off, rays and shafts and the rainbow are there when they should be and gone when they shouldn't, at every… |
| `dev/tape.mjs` | node dev/tape.mjs songs come off the tape a piece at a time (tape.js). Do the pieces add up to the song? |
| `dev/tire.mjs` | the tire bench: are the numbers close to tires people have measured, does anything already saved change, do the right things go wrong, and does the bench work when you press things. node dev/tire.mjs [DIR]. |
| `dev/towed.mjs` | Trailers, loads, tracks and bolt-ons: is all of it fastened to something, and does the picture leave the physics alone? No browser. node dev/towed.mjs everything. |
| `dev/trailers.mjs` | the Trailer page in Work on it: you can find it, every trailer goes on and comes off, the deck takes another truck, and it all fits. |
| `dev/tree.mjs` | felling a tree with your own cuts. node dev/tree.mjs [paperorgameorbigorjob] paper: the wood and the hinge by themselves, in plain node. The rest is on a pretend phone with real thumbs. OUT=dir keeps pictures |
| `dev/trek.mjs` | node dev/trek.mjs a camping trip across Open country, on a pretend phone: pick a place, drive off, the day goes, it gets dark, fire, sleep, morning, close the game, get there. |
| `dev/tryout.mjs` | the campaign's test drives: out to the yard from camp, a job and the shop, back to where you were, and nothing that happened out there counts. node dev/tryout.mjs [folder for pictures] |
| `dev/turn.sh` | Runs one test or picture tool when there's room for it: dev/turn.sh node dev/lab.mjs A test opens a whole browser with no graphics chip, and a small machine can only stand about three of those at once. |
| `dev/under.mjs` | bridges: over them, off the side of them, and under them. A tire down in the creek used to feel the deck as a wall it could climb. node dev/under.mjs [DIR] [how many sheets] |
| `dev/units.mjs` | a truck with a drive unit on every axle, and putting one motor in it instead: does it get everything it needs, does it drive, and can you go back. node dev/units.mjs [DIR]. OUT=folder keeps pictures |
| `dev/unstick.mjs` | the buttons on the dev screen for a frame rate that's fallen and won't come back (Lab.TRY), and holding on to the last picture. node dev/unstick.mjs [PICTURES] |
| `dev/upclose.mjs` | up close: the finer trees, plants, stones and ground near the camera (upclose.js). |
| `dev/update.mjs` | Check for update, in settings: up to date, couldn't check, and a new one that comes down and goes in. Works on a throwaway copy. node dev/update.mjs [folder for pictures] |
| `dev/voices.mjs` | do people talk when they should? node dev/voices.mjs The website copy on a pretend iPhone: the opening scene, a job's radio, pausing, a missing clip and no signal |
| `dev/wall.mjs` | node dev/wall.mjs draws all forty 1986 sheets small, the way they look before anybody's been out there, onto one picture for the wall in June's office: pics/wall.webp Eight across and five down, in order. |
| `dev/washout.mjs` | Plugged, the washout at the end: is it really in the way? |
| `dev/water.mjs` | deep water, checked against people who put real trucks in it: what floats, what the current does, how long it takes to fill, what stops a motor. |
| `dev/weak.mjs` | what gives out first, on every bench but the motor's (dev/room.mjs has that one): does the line say it, does the tag point at it, does the right part light up, does pressing it take you where it says, and does… |
| `dev/which.mjs` | which truck you take on a job: the last one, another one, one you change first, or a new one. node dev/which.mjs [DIR] |
| `dev/wild.mjs` | everything alive out there (wild.js): stars and the moon, cloud shadows, gusts and leaves, birds, elk, fireflies, dust devils, far off lightning. |
| `dev/wipe.mjs` | Does anything wipe the 3D picture while you drive? Setting a canvas's size wipes it even when the size is the same, and that shows as a flash. |
| `dev/world.mjs` | fingerprints the land the physics feels, so a visual change can prove it moved nothing |

| File | What it is |
|---|---|
| `tools/clips.mjs` | Lists every line somebody says that hasn't been recorded yet, the way tools/voices.py wants it. |
| `tools/dialfont.py` | Makes fonts/dial.woff2, the lit numbers in the menus. |
| `tools/files.py` | Writes FILES.md: every script in the game and every tool, with what it says about itself in its own first line. python3 tools/files.py run it after adding a script |
| `tools/radio.py` | Makes clean takes sound like they came over the radio, the same way all the others do. |
| `tools/ship.py` | Turns the game's files into the website and home screen app. python3 tools/ship.py run it in place after any change, then commit page.html is the page as it runs inside Claude. |
| `tools/voices.py` | Puts recorded lines in the game. python3 tools/voices.py FOLDER these are all of them. |
| `dev/sound/band.py` | Everything between the raw voices and a finished mix: notes in, stereo out. All at 48 kHz in floats. |
| `dev/sound/bring.py` | Corin's Suno take of the main theme, made ready for the game: python3 dev/sound/bring.py -> sound/theme.mp4 and sound/garage.mp4 It kept the key, the tempo, every chord and the tune, so it lines up with the… |
| `dev/sound/bring_northline.py` | Corin's Suno take of "The North Line", made ready for the opening film: python3 dev/sound/bring_northline.py -> film/music.mp4 It kept the key and every bar of the score, so this only has to put it on the… |
| `dev/sound/grit.py` | The ground going by, and the truck taking it. grit.js and the second half of mill.js play what this makes. Every take in in/grit/ came from ElevenLabs, and in/grit/prompts.json has what was asked for. |
| `dev/sound/mix.py` | Puts the players in a room, sets who's loud, and measures the result. |
| `dev/sound/music.py` | Renders the music from the score. python3 dev/sound/music.py -> the four little pieces in sound/ The theme and the garage loop in the game come from Corin's Suno take of this score (bring.py). |
| `dev/sound/northline.py` | THE NORTH LINE. The campaign's theme, written to picture: python3 dev/sound/northline.py -> /tmp/northline.npy and /tmp/northline.m4a C sharp minor, 80 to the minute, so a bar is three seconds and every cut in… |
| `dev/sound/northline_fx.py` | The sounds under the opening film, laid to picture from the game's own library: python3 dev/sound/northline_fx.py -> /tmp/northline-fx.npy Kept apart from the music, so a new take of the theme can go in… |
| `dev/sound/real.py` | Recorded-sounding pieces made with ElevenLabs, cleaned up and set to sit where the old ones sat. sounds.py asks here first and only makes a sound from scratch if there's nothing here. |
| `dev/sound/songs.py` | Corin's Suno takes of the score, made ready for the game: python3 dev/sound/songs.py NAME TAKE -> sound/NAME.mp4, and score.js knows it's there Only level, rumble and the ends are touched. |
| `dev/sound/sounds.py` | The sound library, everything that isn't music: python3 dev/sound/sounds.py -> sound/*.mp4 and sound/library.json Engines and buttons are made from scratch here. |
| `dev/sound/theme.py` | LOW RANGE. The main theme for Pick a line. E major, 84 to the minute, with a lope. The guitar part is real: E shapes slid up the neck with the top two strings left open, so a person could play it. |
| `dev/film/cut.py` | Cut the opening film together: python3 dev/film/cut.py SHOTS_DIR [WATCH.mp4] SHOTS_DIR is where film.mjs roll put the shots. Run dev/sound/northline_fx.py first for the sounds. |
| `dev/film/driver.js` | Who's driving in the film. It's the same one that drives in the game now (driver.js), hat and all, and view.update() already moves them. This only makes sure there's one in the seat. |
| `dev/film/film.js` | Runs the shots: puts a rig somewhere, drives it with the real physics, and moves a camera around it. |
| `dev/film/film.mjs` | node dev/film/film.mjs stills OUT.png shot@secs shot@secs ... looks at moments node dev/film/film.mjs roll OUTDIR shot shot ... |
| `dev/film/lens.js` | The film camera. The game draws a frame the way it always does; this draws it several times with the lens, the shutter and the dots moved a little, and adds them up. |
| `dev/film/shots.js` | The shots, in order. set puts everything in place, drive holds the wheel, cam is the camera, lens and grade are the look. |
| `dev/film/stills.js` | The still pictures the menus use: every place in "Where to" and every job. Same camera as the film, one frame each. node dev/film/stills.mjs takes them and puts them in pics/. |
| `dev/film/stills.mjs` | node dev/film/stills.mjs takes every picture the menus use and puts them in pics/. A few minutes node dev/film/stills.mjs p-red,j-first just those. |

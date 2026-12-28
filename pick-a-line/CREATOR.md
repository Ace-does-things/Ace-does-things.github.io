# The vehicle creator

This is what Corin asked for on Dec 25, 2026, word for word, and the plan. **Engines, axles, frames, gearboxes, transfer cases, tires, wheels, brakes, cooling and steering are built, and you can start a truck from two bare rails** (what they do is at the bottom). Every 3D model side by side comes next.

## What he asked for

> Once you're done with what you're working on. I want to start working on an extremely open and customizable vehicle creator. I am thinking similar to the automation game system for creating vehicles. But only locked behind your budget and technology unlocked. The natural language method works but not as well as I'd like so now we need a different approach.
>
> You should be able to select frame type, engine type, axle type, tire type, etc.
>
> You're basically recreating a light version of the automation car tycoon game in this game. You should be able to make your own engines, choose fuel type and displacement. Turbocharged or supercharged etc. make it very comprehensive and make sure your models are excellent. Make it visually appealing and realistic to how airflow and fuel flow have to work. Also go over all of the 3D models in the game and make them more congruent. Be your own worst critic and make them perfect. After this is sound design.

So the order is: the creator, then every 3D model, then sound.

## The plan, before anything's built

**One bench, left to right.** Frame, body, engine, gearbox and transfer case, axles, suspension, tires, brakes and steering, cooling and fuel. The truck in the middle changes as you pick. Every choice shows what it costs, what it weighs, and what it does to the numbers. Free roam has everything. In the campaign a choice is locked by money and by what you've been shown, and it says which.

**Typing stays, but as a shortcut.** It fills in the same choices you'd make by hand, so you can see what it did and change it.

**The engine is the heart of it.**

| You pick | It decides |
|---|---|
| Layout and cylinders: inline, V, flat, one to twelve | Size of the block, balance, what bay it fits in, how it sounds |
| Bore and stroke | Displacement, how high it can rev, where the torque is |
| Block, crank, rods, pistons, compression | How much pressure it can take before something lets go |
| Head, valves and cam | How well it breathes, and at what speed |
| Fuel: 87, 91, race, E85, propane, diesel | How much compression and boost it can stand, how much heat, how far it goes |
| Carb or injection, injector and pump size | The most fuel it can get, which is a hard limit on power |
| Breathing on its own, turbo (size, one or two, boost), or blower | How much air gets in, when it shows up, how hot it is |
| Intercooler, exhaust, radiator | How much of that you get to keep |

**It has to be real.** Work out the air first: displacement, revs, how well it breathes, and boost give pounds of air a minute. Air sets the fuel. Fuel sets the heat. Take off friction and pumping, and what's left is the torque curve. Then the limits: knock (compression, boost and heat against the fuel's octane), injectors running out, a turbo too big to spool or too small to flow, a crank that can't take it. When something's holding it back, the bench says what.

**Check it against real engines before trusting it.** Build the 22R, 5.0 HO, 300 six, K24, 12 valve and OM617 out of the same choices and compare with what they really made. If those aren't close, the math is wrong.

**Make it something you want to look at.** A cutaway you can spin: air going in one color, fuel another, exhaust another, all moving as fast as the numbers say. Then a pull on the dyno, with your curve drawn over the last one you made.

**Sound comes from the same numbers.** Cylinders, firing order, revs, turbo and exhaust are already known, so every engine you make can sound like itself.

## In what order

1. ~~The engine math on its own, checked against real engines~~ done
2. ~~The engine bench: picking, the cutaway, the dyno~~ done
3. ~~Axles~~ done
4. ~~Frames~~ done
5. ~~Starting a truck from a bare frame~~ done
6. ~~Gearbox and transfer case~~ done
7. ~~Tires and wheels~~ done
8. ~~Brakes~~ done
9. ~~Cooling~~ done
10. ~~Steering~~ done
11. Every 3D model, looked at side by side and brought into line with each other (started: see `OUTLINE.md`, Step 9)
12. Sound

What things cost and what opens them in the campaign goes in with each one, not at the end.

## The engine room, as built

Motor page, then **Build your own**. The motor in the truck comes out, goes on a stand cut in half, and you change it. It starts as whatever you had, so you can also just open up a 4.0 and see what a cam does.

| Page | What's there |
|---|---|
| Block | Thirteen layouts from a twin to a V12, bore, stroke, iron, aluminum or compacted iron, cross-plane or flat-plane, paint |
| Inside | Cast, forged or billet, and compression |
| Top end | Flathead, pushrod in iron or aluminum, overhead cam, twin cam with four valves (or three kinds of diesel head), the intake, the cam |
| Fuel | 87, 91, race gas, E85, propane, diesel. One, two or four barrels, throttle body, ports, straight in. Injectors and pump |
| Boost | On its own, turbo, two turbos, Roots, twin screw, belt driven. How much, how big, and an intercooler |
| Exhaust | Manifolds or headers, mufflers, pipe size, one pipe or two |
| Tune | Redline, spark, idle, and what it's called |

- **The numbers are the simulator's.** The dyno pull runs the real engine simulation (the same one the engine sounds come from) on the phone, a second after you stop touching things. Until it's done you see a very good guess, dashed. What the dyno says is what the truck gets, all the way along the curve.
- **It says what would break and what's holding it back**: pressure on the pistons and block, rod speed, valve float, a blower spinning too fast, knock, a carb or pipe or head that's too small, not enough injector.
- **Turbos take time.** Boost builds from exhaust while you drive, slower for a bigger one, and it's gone when you lift.
- **It sounds like itself.** Fire it up and the phone records it at every speed, the same way the stock engines were done. A dozen of those are kept. The turbo or blower on top of that is made live (`wind.js`), from how fast its shaft would really be turning.
- **The campaign sells it to you a piece at a time.** Every choice has a price and a place on the shelf. In the garage, what you've opened up out there is what you can build with.
- **All 35 motors in the catalog are made of the same choices**, tuned until each one makes what the real one makes.
- **The pipes go where pipes go.** A header's tubes come off the ports, bend the way a bender makes them and stack into a collector, and uneven ones are as uneven as the simulator has them. A turbo sits on the end of the exhaust with its own oil lines, and its air goes down through the cooler and back up. You can see the air come in on both sides of a V.

Files: `forge.js` (what you can choose and what it comes to), `guess.js` (the guess), `cutaway.js` (the drawing), `plumbing.js` (every pipe on it), `boost.js` (turbos, blowers and coolers), `room.js` (the page, the dyno, the recordings), `wind.js` (turbos and blowers), `sim/` (the simulator), `dev/engines` (how all of it was made), `dev/engine.mjs`, `dev/room.mjs` and `dev/pipes.mjs` (tests).

## The axle bench, as built

Tap an axle, then **Build your own**. It comes out from under the truck and goes on stands, cut open, with everything turning.

| Page | What's there |
|---|---|
| Housing | Thirteen of them, Toyota 8 inch to Rockwells and portals |
| Gears | The ratios that housing's really been cut for, and which way up the pinion sits |
| Diff | Open, limited slip, selectable, automatic, welded, spool. Drive it straight, around a turn, or with one tire up, and watch what the insides do about it |
| Shafts | How thick, how many splines, and stock, chromoly or 300M |
| Joints | U-joints, better u-joints, bushings, CVs, Birfields, whatever fits that housing. Turn the wheels and see what it costs you |
| Tubes | Plain, sleeved, half inch, or a truss |
| Tie rod | Stock, thick, or aluminum |
| Paint | Eight colors, on the truck too |

- **It says what goes first.** One bar for each piece, as long as what it takes, and a line through them for one wedged tire with somebody's foot in it. Fix the shortest bar and another one's the shortest.
- **Twist it till it breaks.** It holds a tire still and turns the pinion. The shafts wind up as far as real ones do, then whatever the chart said would go, goes. It puts itself back together.
- **The numbers come from people who break them on purpose**: axle shaft testers, u-joint tests, what the makers rate the housings for. Shafts go up with the cube of how thick they are. Ring gears go up with the cube of how big around they are, and down when the pinion has fewer teeth.
- **The truck gets all of it.** A joint can break and leave the shaft. A ring gear can lose its teeth, and that end stops pulling. A housing bends if you land hard enough, and then both its tires lean in and it drags. All of it can be fixed on the trail if you brought the right thing.
- **An axle nobody's touched is exactly what it was.** Every truck that was already in the game drives the same.

Files: `axle.js` (what you can choose and what it comes to), `axleview.js` (the drawing, on the stands and on the truck), `axleroom.js` (the page and the twisting), `dev/axle.mjs` (tests; `ONLY=paper`, `room` or `camp` for one part of it).

## Frames, as built

First page on the bench. The body goes see-through and you're looking at what's holding it up.

| You pick | From |
|---|---|
| What holds it up | Unibody, open channel, boxed rails, a tube chassis, big truck rails |
| How tall and how thick | The sizes that kind really comes in |
| Steel | Mild, high strength, chromoly |
| Crossmembers | Three, five, or an X brace |
| Stiffeners, on a unibody | None, plates down both sides, or plates tied to a cage |
| Wheelbase, and how far it sticks out past the front axle | Sliders. Longer rails weigh more |

- **It really twists.** The front axle and the back one can roll different amounts, held together by however many foot-pounds it takes to twist that frame a degree. An open channel frame is about 1,000, boxed about 3,300, an eighties unibody about 4,500, a cage twice that. On an old pickup that's a couple of degrees with a corner up, and two or three inches of flex you wouldn't have had.
- **You can see it.** The bed goes one way and the cab goes the other. The body's drawn with one shader that turns each spot by how far back it is, so it costs nothing.
- **It can bend.** Come down hard enough and the weight in the middle bends it over the axles. A bent one drives a little sideways and pulls. On a job you can chain it to a tree and winch it mostly straight.
- **Stronger isn't stiffer.** Better steel takes more to bend and twists exactly as far. The page shows both.
- **Every truck already had one.** It's worked out from the body (`Frame.came`), so nothing needed changing. The twist is new on all of them. A frame nobody's touched is always strong enough for what the truck weighs.

Files: `frame.js` (what you can choose and what it comes to), `frameview.js` (the drawing), `dev/frame.mjs` (tests).

## Starting with a bare frame, as built

New rig, then **Start with a bare frame**. Two rails on red jack stands, and a list of what they need: a motor, a gearbox, both axles, suspension at both ends, tires, steering and a body. Pick them in any order. When there's nothing left, name it and put it on the ground.

- **It's the same build screen.** Every page works the way it does on a finished truck. The only difference is that nothing's picked when you get there, and the button in the corner goes to the next thing it needs.
- **It's put together in front of you.** Nothing you haven't picked is drawn. Axles sit on their own stands until there are tires.
- **It weighs what its pieces weigh.** Each one has a weight and a place, and that's where the balance and the height come from too. The same sums done on seven real trucks land within a tenth of what those weigh.
- **A number waits until it means something.** There's no crawl ratio without a gearbox and axles.
- **No body is a choice.** Seats, a hoop, a firewall and a deck of slats, right on the frame. It's how you'd drive a chassis around the block.
- **It's saved as you go.** Close the game halfway and it's still on the stands. It can't be driven, picked for a job or shown on the home screen until it's done.
- **In the campaign the frame's $350**, once you own something that runs. After that every piece has its whole price, and it goes on when you pay for it. The cheapest whole truck comes to about $3,400.

How it works: an unfinished truck has a `todo`, a list of pages nobody's picked. Each of those still has something ordinary behind it, so the physics always has a whole truck and nothing had to learn about half of one. Finishing it takes the list away, and then it's a truck like any other.

Files: `bare.js` (the list, the weights, what goes with what), `bareview.js` (stands, and leaving out what isn't there), `scratch.js` (the page), `dev/bare.mjs` (tests).

## The gearbox bench, as built

Tap the motor, go to Gearing, then **Build your own**. Everything between the motor and the axles comes out from under the truck and goes on stands with the near side sawn off. All of it turns, at the speeds it would really turn, and the gears doing the work are amber.

| Page | What's there |
|---|---|
| Gearbox | Eleven you shift and six that shift themselves, from a T18 to an Allison. Put it in any gear and see which ones it uses |
| Clutch or Converter | Light, stock, puck or twin disc. For an automatic, how high it lets the motor get before it pulls |
| Gears | A dial for every pair, by how many teeth. Only on one you shift |
| Inside | What the gears are made of, and what puts them in gear. For an automatic, the clutch packs |
| Transfer case | Twelve, with a chain or all gears. Low range, a wider chain, bigger output shafts, one lever or two |
| Doubler | A second low range ahead of the first one |
| Driveshafts | How big the joints are, one or two at the transfer case, and the tube. Let the axles hang and watch what the joints have to do about it |
| Paint | Eight colors |

- **The teeth are real.** Most of these boxes have their tooth counts in a parts catalog, and those are the ones on the stand. For the rest it finds the pair of gears that makes the ratio they're sold with. All 53 pairs come out within a percent.
- **The shafts can't move.** So a pair of gears always has the same number of teeth between them. A lower first gear means a smaller one underneath it, with a thinner root, and that's the one that breaks.
- **One chart is how fast every gear goes.** Miles an hour along the bottom, rpm up the side, and how far it falls when you shift. **Run it up** goes through all of them with the truck's own motor.
- **The other one is what breaks first.** A bar for each piece, as long as what it takes, and a line for the worst it's likely to see. **Drop the clutch** chains all four tires down and does it. Something loses its teeth, a planet falls out on the dirt, a chain ends up in a pile, a driveshaft lands on the floor, or the clutch smokes and saves the rest.
- **The clutch is the fuse.** It decides the biggest hit anything behind it can get. Hold a light one on the slip and it smells, then it's cooked.
- **The truck gets all of it.** Lose first and you drive in the others. Lose the chain, the front shaft or the front output and the back keeps pulling. Low range can break and leave you high. All of it can be fixed on the trail, for the right parts and a few minutes.
- **One nobody's opened is exactly what it was.** No limits, same weight, same drive to the last millimetre. It only starts to matter what breaks once you've had it apart.
- **It sits the way it would in a truck.** The front driveshaft has to get past the gearbox. If it won't go underneath, the whole transfer case is turned until it runs alongside.

What the numbers come from: a tooth's strength is its width and how thick it is at the root, times how far out it is, all set against what the maker rates that box for in first. Chains go by how wide they are. U-joints and tubes go by what their makers publish, and so does how far each joint bends.

Files: `box.js` (what you can choose and what it comes to), `boxview.js` (the drawing), `boxroom.js` (the page, running it up and breaking it), `dev/box.mjs` (tests; `ONLY=paper`, `room` or `camp` for one part of it). The breaking and the fixing are in `physics.js`, `game.js` and `trouble.js`, next to the axles'.

## The tire bench, as built

Tap a tire, then **Build your own**. One wheel comes off the truck and goes on a stand, with a corner of the truck's weight sitting on it. It rolls back and forth over whatever you set it on: pavement, a rock, a log, a ledge, or a tray of mud, sand, snow or ice. It leaves tracks. Saw it in half and you can see the layers, and what they do when it squats.

| Page | What's there |
|---|---|
| Size | How tall, how wide, and how big a wheel it's on |
| Tread | Seven kinds. How deep the lugs are, how much room's between them, sipes and studs |
| Rubber | How hard it is, from 40 to 74 on the gauge people really use |
| Sidewall | Four to ten ply, radial or bias |
| Wheel | Steel, aluminum or forged. Six looks, a color, and how far it sticks out |
| Bead | Just the air, a ring, or a ring and a little tire inside the big one |
| Air | How much, and whether half of it's water |

- **The bench and the sim are the same tire.** How far it squats, how much of it's on the ground and how it wraps around a rock all come from the 63 springs the sim uses. What the chart says it'll hold is what it holds out there, and there's a test for that.
- **It's been checked against tires people measured.** Somebody put a 285/75R16 on a Land Cruiser and measured the mark it left at nine pressures, from 50 down to 5. Ours is within 20 percent at every one and within half an inch on how far it comes down. Weights are checked against Interco's own list.
- **One chart is how steep a hill it'll hold,** on nine kinds of ground, with a mark for the ones you had. **Spin it** chains the table down and turns the axle until the tire lets go.
- **The other one is how low it goes.** How many square inches are on the ground at every pressure, the shape of the mark it leaves, and a red line where something goes wrong. **Let the air out** goes down until it does. Without a ring, the edge pops off the wheel. With one, the wheel finds the rock and bends. Tall stiff ones on a light truck just sit there.
- **Three ways to lose one on the trail,** once you've picked it yourself. A hard shove sideways with too little air rolls it off. A sharp rock cuts a sidewall that's folded over, and more plies take more. A hard landing bends a steel wheel or cracks an aluminum one. Steel can be beaten back. The rest need the spare.
- **An inner tire gets you home.** Lose the big one and it rides on the little one, about three inches higher than a flat.
- **One nobody's touched is exactly what it was.** Same weight, same grip, same drive.
- **Every truck shows the tread it's really got.** The same seven patterns, with fewer corners, are on every tire in the game now.

What each choice does to grip is a guess with some rules behind it: soft rubber matters most on rock and pavement, depth and open space matter most in mud and snow, and studs are for ice. The base numbers for each tread are the ones the game already had.

Files: `tire.js` (what you can choose and what it comes to), `tireview.js` (the drawing, the seven patterns, and the ones on the trucks), `tireroom.js` (the page and the two tests), `dev/tire.mjs` (tests; `ONLY=paper`, `room` or `camp` for one part of it). What goes wrong is in `physics.js`, `game.js` and `trouble.js`, with everything else that does.

## The brake bench, as built

Tap Steering, then **Build your own brakes**. All of it goes on one stand, the way a shop class would have it: a front corner on the left, a back corner on the right, the pedal and what helps it up in the middle, and the lines that join them. The near side's sawn off anything with something going on inside. It rolls along, and every few seconds somebody steps on it.

| Page | What you pick |
| --- | --- |
| Front, Rear | Discs or drums, how big, five calipers, three rotors. A drum has a width too |
| Pads | Stock, ceramic, semi-metallic or race, front and back |
| Pedal | Nothing helping, a vacuum booster, hydroboost or air. How much goes to the back. Rubber or braided hoses |
| Paint | Calipers and backing plates. You can see it through open wheels |

- **Pushing on it does what it says.** The pedal moves two pistons in the master cylinder, the lines light up as hard as they're being pushed on, and the pads close on the rotor. A sliding caliper slides. A drum's cylinder shoves the shoes out. With air, the can turns the S.
- **One chart is how far it takes to stop from 60** on six kinds of ground, and which end lets go first. Red's the back. The dark part of each bar is all the tires could have done. **Stop it** does one.
- **The other is how hot they get** with your foot on it for five miles at ten percent, which is about Teton Pass. High gear or low. **Ride it down** does it in nine seconds. They smoke, they glow, and past what the pads can take they let go.
- **The bench and the sim agree.** Same squeeze, same heat, same tires. A test rides one down a hill in both and they stay within a few percent.
- **The balance matters when it really would.** Too much in back and two-wheel drive comes around on you. In four-wheel drive the transfer case ties both ends together and holds it straight.
- **It's on the truck.** Every truck shows the brakes it's got. Wheels with spokes are open now, so you can see them. Hot ones smoke, glow at night, and warn you before they quit.
- **Ones nobody's touched are exactly what they were.** They don't heat up, and they stop the same.

A brake is worked out from how hard the fluid pushes, how much piston there is, how much the pad grabs, and how far out it is. The factory's balance is the most it can send back without the back ones locking first. How fast they cool, how much a pad has left when it's hot, and what a booster's worth are fair guesses.

Files: `brake.js` (what you can choose and what it comes to), `brakeview.js` (the drawing, and what's on the trucks), `brakeroom.js` (the page and the two tests), `dev/brake.mjs` (tests; `ONLY=paper`, `room` or `camp` for one part of it). Heat is in `physics.js` (`stoke`), the warnings are in `game.js`, and the smoke's in `trail.js`.

## The cooling bench, as built

Tap Power, then **Build your own cooling**. The radiator, the fan, the pump and the front of the motor go on one stand, sawn right down the middle, and the near half's gone. You can follow the water all the way around. Blue's cold and red's trouble.

| Page | What you pick |
| --- | --- |
| Radiator | How wide, how tall, how many rows of tubes. Copper and brass or aluminum. Behind the grille or in the back |
| Fan | Bolted on, a clutch fan, one electric, two electrics or nothing. How big, when it comes on, a shroud, louvers in the hood |
| Water | Three pumps. The pressure cap, the thermostat, and how much antifreeze |

- **The water does what it says.** Every drop goes through the motor, past the thermostat, over to the radiator and down a tube. Until the thermostat opens it takes the short way home. The cap's a valve with a spring on it, and it lifts when it's about to boil.
- **One chart is how hot it runs** doing six things, on whatever kind of day you want: idling, crawling, the highway, deep sand, up a pass with a trailer, and stuck with your foot in it. What it's asked to do comes from the truck: its weight, its gears and its motor.
- **The other is ten minutes of one of them.** You can see the fans shut off and come back on. **Run it** plays it on the stand, and if it's going to boil, it boils.
- **The bench and the sim agree.** A test drives two trucks up a long hill with a foot in it until the needle stops moving. Both ended up on the same degree as the bench.
- **There isn't one right answer.** Bigger beats thicker. A fourth row's worse when a fan has to pull through it. A shroud's worth a lot stuck and nothing on the highway. A stiffer cap doesn't cool anything, it buys time. A bolted on fan moves the most air, costs horsepower, and eats the radiator in deep water. In the back nothing can poke it, but there's no wind.
- **It's on the truck.** Every truck shows the radiator it's got, right size, when you're looking at the motor. One in the back stands up in the bed with its fans. Louvers go in the hood. And any truck that boils over steams now.
- **Ones nobody's touched are exactly what they were.** The bench says about what the game's always done with them.

How much heat there is comes from the fuel the motor's burning. How much leaves is how much air goes through and how much of the heat it can pick up on the way, worked out the way a textbook does it. Where it boils and freezes is real. How much air each fan moves and what a pump's worth are fair guesses, set so a stock truck runs as hot as it always has.

Files: `cool.js` (what you can choose and what it comes to), `coolview.js` (the drawing, and what's on the trucks), `coolroom.js` (the page and the test), `dev/cool.mjs` (tests; `ONLY=paper`, `room` or `camp` for one part of it). The heat itself is in `physics.js` (`simmer`), and the steam's in `trail.js`.

## The steering bench, as built

Tap Steering, then **Build your own steering**. The front axle goes on a stand with the truck's own tires on it, and so does everything else between them and your hands: the wheel, the column, the box, the rods, the pump, the hoses and a ram if it's got one. The top's sawn off the box, the front's off the pump and the near side's off the ram. It turns back and forth by itself until you grab hold of it.

| Page | What you pick |
| --- | --- |
| Steering box | Cam and lever, manual, rack and pinion, power, one ton, or full hydraulic. How many turns, and how long the arm on it is |
| Rods | Inverted Y, push and pull, crossover or high steer. What color |
| Pump | Four of them, or none. A cooler |
| Ram | None, one that helps, or on a rack, a piston inside of it. How big around |
| Wheel | How big around |
| Alignment | Caster, how far the tires turn, a damper |

- **Everything on the stand works.** The worm turns, the balls roll along with it, the nut climbs, and the sector swings the arm. The pump's vanes slide in and out. The star in a hydraulic valve rolls around inside its ring. Oil that's pushing is orange and oil on its way home is blue, in the box, in the ram and going down the hoses.
- **One chart is what it can turn.** Four bars for what the tires take: rolling, sitting on dirt, sitting on rock, and wedged against one. Lines across them for what there is to turn them with, idling, revved and with the motor off. A bar that's past the line doesn't move.
- **Another is how fast**, from an idle on up. The pump's what holds it back until you can't wind it any faster. **The third is turning around** in a two lane road, seen from above.
- **Turn it** goes to one side, the other, and back. If the tires won't come around at an idle, it revs up. If they still won't, it says so.
- **The bench and the sim agree.** Same seconds from side to side, same tires that won't budge. A rock kicks the wheel around unless there's a ram holding it. Hold a big pump against the stop for five minutes with no cooler and the fluid boils.
- **Death wobble's real.** Big heavy tires, not enough caster, no damper and a bump past 45. Slowing down stops it.
- **The caster page takes the near tire off** and draws the line through both ball joints down to the ground, next to one that's straight up and down.
- **It's on the truck.** The rods run the way you picked in the color you picked, and the ram, the damper, the rack and the size of the wheel in the cab are all there.
- **Ones nobody's touched are exactly what they were.** They turn as fast as they always have, sitting still or not.

What a parked tire takes to turn comes from how much is on it, how big its flat spot is and how well it's stuck down, checked against Gough's formula. Push is oil pressure times how much piston there is times the arms. Turning circles are worked out from the wheelbase and come out right for a stock Cherokee. How fast hands can wind a wheel, when the shaking starts and how much heat the fluid sheds are fair guesses.

Files: `steer.js` (what you can choose and what it comes to), `steerview.js` (the drawing), `steerroom.js` (the page and the test), `dev/steer.mjs` (tests; `ONLY=paper`, `room` or `camp` for one part of it). In the sim it's `helming` in `physics.js`. What's drawn on the trucks is in `bolts.js` and `rigview.js`.

# The vehicle creator

This is what Corin asked for on Dec 25, 2026, word for word, and the plan. **The engine part is built** (what it does is at the bottom). Frames, axles, tires and the rest of the truck on the same bench come next.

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
3. Frames, axles, tires and the rest on the same bench
4. Cost and unlocks in the campaign
5. Every 3D model, looked at side by side and brought into line with each other
6. Sound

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

Files: `forge.js` (what you can choose and what it comes to), `guess.js` (the guess), `cutaway.js` (the drawing), `room.js` (the page, the dyno, the recordings), `wind.js` (turbos and blowers), `sim/` (the simulator), `dev/engines` (how all of it was made), `dev/engine.mjs` and `dev/room.mjs` (tests).

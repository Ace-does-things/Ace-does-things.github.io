# Where the engine sounds come from

Every engine in the game is the real one, run in [engine-sim-unity](https://github.com/NEXSTEAD-GAMES/engine-sim-unity) (MIT, see `../../CREDITS.md`). Nothing here gets served.

1. `engines.json` is each engine in shop terms: bore, stroke, rod, compression, firing order, cam, port flow, pipes, boost, and the power the real one makes.
2. `Record.cs` builds it, holds it on a dyno and turns two dials (how well it burns, how freely it breathes) until it makes the real one's torque where the real one makes it. Then it records it at every speed with your foot off, part way in and down, writing down where the crank is the whole time.
3. `voice.py` cuts those into loops a whole number of turns long, lines them up with each other, puts an exhaust on them, and adds what a tailpipe doesn't carry: a diesel's knock, the valvetrain, the intake. `voices.json` says how much of each.
4. `ear.py` is how `voices.json` got picked. It asks a sound recognizer what it thinks it's hearing. It isn't a substitute for ears.
5. `../../mill.js` plays them in the game, by where the crank is.

```
dotnet build -c Release -p:Sim=PATH/engine-sim-unity -o /tmp/engines
dotnet /tmp/engines/engines.dll tune engines.json jeep40
dotnet /tmp/engines/engines.dll record engines.json /tmp/raw jeep40
SIM=PATH/engine-sim-unity RAW=/tmp/raw python3 voice.py jeep40
```

`Spec.cs` turns shop terms into the simulator's own numbers.

### One more engine, without the big simulator

The bench that comes with the game makes the same recording, so adding one only takes a browser. Write it up in `engines.json` and `voices.json`, then:

```
node dev/engines/take.mjs toy40 --tune     # until it makes what the real one makes
node dev/engines/take.mjs toy40            # writes sound/eng-toy40.mp4, and prints its line for TAKEN in audio.js
```

The 4Runner's 4.0 was done this way. An engine also wants a line in `REALS` (`forge.js`), or the engine room opens it up as something else.

## Engines people make themselves

The engine room (`../../room.js`) lets you build one from the block up, so the game needs the simulator with it.

- `../../forge.js` is the recipe: what you can choose, what it weighs and costs, what would break first, and the same shop terms `Spec.cs` reads.
- `web/` is the simulator built to run on a phone. `../../sim/bench.js` runs it on a thread of its own and does two things with it: a dyno pull, and the same recording `voice.py` makes.
- `../../guess.js` is a small network that says what the simulator would say, near enough, in under a millisecond. It's there so every choice can show what it would do. The dyno always has the last word.
- `patch.py` fixes one line of the simulator before it's built. Without it, about one flat engine in five comes out as not-a-number.

To put a fresh build in the game (.NET 10 with `wasm-tools`):

```
python3 patch.py PATH/engine-sim-unity
dotnet publish web -c Release -p:Sim=PATH/engine-sim-unity -o /tmp/millweb
SIM=PATH/engine-sim-unity python3 bring.py /tmp/millweb
```

## Teaching the guesser

Do this again if `Forge.spec` or `Guess.feat` changes in a way that matters. Everything works in `$WORK` (`/tmp/learn` unless you say otherwise).

```
cd learn
dotnet build sampler -c Release -p:Sim=PATH/engine-sim-unity -o /tmp/learn/sampler
node gen.cjs 4000          # a few thousand engines nobody asked for
./ask.sh                   # what the simulator makes of them. Hours, on two cores. It can be stopped and started
node feats.cjs
python3 ../learn.py /tmp/learn --write
node real.cjs 4            # then tune the real ones until they make what the real ones make, and write them into forge.js
node ../../engine.mjs      # and check
```

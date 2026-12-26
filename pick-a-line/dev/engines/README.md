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

`Spec.cs` turns shop terms into the simulator's own numbers. `web/` is the same thing built to run on a phone, for engines people make themselves.

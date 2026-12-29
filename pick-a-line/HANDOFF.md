# Starting here

For whoever picks this up next. It says what the game is, where everything lives, how to change it without breaking it, what's been decided, and what's left. Everything else is one click further in.

## What it is

*Pick a line* is a wheeling game about designing vehicles. You get hired to map forest roads with a truck that can barely do it, and work up to machines nobody's built. It's a home screen web app: three.js, plain scripts, no build step beyond one Python file. It lives at https://ace-does-things.github.io/pick-a-line/ and goes live from `main` a minute or so after a push.

Corin designs it, plays it on an iPhone 16 Pro held sideways, and passes on what his play tester finds. The play tester has an iPhone SE 2, so that's the slowest phone it has to run well on.

## Read these, in this order

1. `OUTLINE.md`. What's done, what isn't, and what he asked for in his own words. Tick things off there.
2. `FILES.md`. Every script and every tool, one line each.
3. Then whichever you need: `STORY.md` (the campaign, everybody in it, and how they talk), `CREATOR.md` (building a truck from parts), `ART.md` (how the world and the models look), `UI.md` (how every screen looks), `build-format.md` (what a saved truck is), `dev/sound/CAST.md` (voices), `CREDITS.md`.

## Changing something

1. Work on a branch. Several chats push to this, so `git fetch` and merge `main` before you start and again before you push. Never force push.
2. Edit the scripts and `page.html`. Never edit `index.html` or `sw.js`: `python3 tools/ship.py` writes both. They conflict on every merge and it doesn't matter. Take either side and run it again.
3. `node dev/clash.mjs`. Every script shares one set of names, and two of them wanting the same one breaks the page before it draws anything.
4. Run what tests the piece you touched (below), then `node dev/start.mjs`, which is somebody opening it for the first time.
5. Commit, push, and check the live page's `sw.js` has the version number `ship.py` printed. A phone that has it already swaps itself over the second time it's opened.

A new script goes in `page.html`, on its own line so it doesn't fight with anybody else's, below whatever it uses while it's loading. Its first line says what it is, because `FILES.md` is made out of those.

## Rules that cost a day when they get broken

- **Nothing he's saved ever breaks.** Trucks, versions, drives and campaign saves from the first day still load. Anything new a truck can have is left off until somebody picks it, and a truck nobody touched has to drive exactly the way it did. The paper half of each bench's test proves that (`ONLY=paper`), and `dev/world.mjs` and `dev/country.mjs` prove the same about the land.
- **Physics stays honest.** A part does what it would really do, with real numbers behind it, or it doesn't go in.
- **The math files have no drawing in them.** Everything above `dash.js` in `FILES.md` runs in plain node. That's how they get tested, and it's the half that moves to a game engine someday.
- **Quality settings only change when he changes them.** Nothing automatic.
- **The repository is public.** No personal information in code, notes or commit messages. The dev screen's password isn't written down anywhere in here, only what it scrambles to (`lab.js`).
- **When the land goes, everything lets go of it.** One forgotten list that still points at a truck keeps the truck, the land it was on, and 50 MB of a small phone. `letGo()` in `game.js` is where that happens, and `dev/stays.mjs` weighs it.
- **A truck on screen (`RigView`) is one object that twenty scripts hang things on**, and so are `Foot`, `Career` and the land. `clash.mjs` can't see two of them picking the same name in there. The snowcat lost its tracks that way, to the brake pedal.
- **No logos, no brand names on the models**, and nothing that looks like somebody else's game.

## Testing on a small machine

A test opens a real browser with no graphics chip, and that's slow. Three at once is about all two cores can stand. Past that they start timing out on each other, and it looks like the game broke.

- `dev/turn.sh node dev/lab.mjs` waits its turn. Use it for everything.
- `dev/check.sh NAME "start.mjs;career.mjs . posted;lab.mjs"` tests a commit on a copy of it in the background. Results in `/tmp/check-NAME.txt`.
- `dev/quick.mjs` turns off painting, so a robot drives two or three times faster. `check.sh` uses it already.
- If something fails with a timeout, run it again by itself before you go looking for a bug.

| You changed | Run |
|---|---|
| Any screen, saving, the app itself | `app`, `start`, `garage`, `inclaude`, `stays`, `fingers`, `steady` |
| Driving, tires, engines, anything in `physics.js` | `drive`, `drive2`, `engine`, `revs`, `smoke`, `mud`, `cats`, `fuzz`, `fell`, and the paper half of every bench |
| A bench | its own test (`axle`, `frame`, `bare`, `box`, `tire`, `brake`, `cool`, `steer`, `room`), and `shop` for the models on it |
| The land, roads, bridges | `world`, `roads`, `under`, `creeks` for where they meet and whether the picture's water is the tires' water, `edge` for how it's drawn past the map, `upclose` for the plants and rocks around you |
| A truck's looks | `studio check`, `studio look`, `pipes check`, `stack`, `cab`, `driver`, and `joined`, which is every truck drawn in one piece against the same truck in all its pieces |
| Trailers, loads, bolt-ons, tracks | `towed` |
| A job, the radio, the campaign | `career` (plays every job by itself), `odd`, `keep` (closes the game halfway through each one), `which`, `voices`, `high` for chapter three |
| Getting out, felling, campfires | `foot`, `tree`, `camp` |
| Anything that draws | `fast`, which holds every quality level to a budget |
| Music and sounds | `score`, `tape`, `grit`, `voices` |

Looking at things: `dev/shot.mjs` for any screen, `dev/studio.mjs` for a truck, `dev/prop.mjs` for one object by itself, `dev/land.mjs` for a camera anywhere out in the country.

## What he's decided

- It stays a web app until it's finished. Then it gets ported.
- Free roam and the garage stay the way they are. The campaign's a separate save with its own trucks and money.
- You start with one stock Cherokee and earn everything else. His own trucks only show up behind the dev password.
- Courses have no marked path. In a job, the screen always says what to do, where, and how far.
- Anything that's a number is a slider.
- The world is a hand-built miniature of a real place: matte, earthy, low sun, bold skies (`ART.md`). The screens are 1986 instruments, not a costume (`UI.md`).
- Trim around headlights and lights stays slim. Thick trim looks like a toy.
- Engines come from a real engine simulator (`sim/`), never from a sound library. Everything else you hear that isn't music is ElevenLabs.
- The loading picture (`reel.js`) and the opening film are finished. He loves them. Leave them alone.
- Writing's plain and short. When it gets cute, he has it toned down.
- The exhaust manifolds and the engine's own pipes were being redone somewhere else. Ask before touching `plumbing.js` or `boost.js`.

## Sounds

`sound/library.json` says which file each sound's in and where. `Sound.play('name')` and `Sound.loop('name', loudness, speed)` find it. Files hold what gets used together, so a phone never opens one it isn't going to play.

To add one: put the take in `dev/sound/in/real/NAME.mp3` and what was asked for in `prompts.json`, give it a line in `dev/sound/real.py` (`loud` is how loud, next to everything else in the game), add the name to a file in `LIB` in `dev/sound/sounds.py`, then `python3 dev/sound/sounds.py THATFILE`. It says how loud everything came out and whether the loops meet. ElevenLabs settings that worked: `eleven_text_to_sound_v3`, prompt influence 0.5, asked for a bit longer than you need, "dry, close-mic, no echo" in the words.

Voices are in `dev/sound/CAST.md`.

## What's left

`OUTLINE.md` has every open box. These are the ones worth starting on, roughly in order.

1. **His five asks from Dec 28**, at the top of the outline: a reason in the campaign for every technology, deep snow that behaves like snow, water, clouds, and tires that bulge and wrinkle when they're low. Look at the branches first. Some of it's already being built (the table below).
2. **Chapters four through eight.** `STORY.md` has the plot. Chapter three is the pattern to copy: `high.js` for the jobs, `crags.js` for ground nobody else has, `dev/high.mjs` to play them, and how it's put together is at the end of `STORY.md`.
3. **Design your own version at each unlock**, inside a budget, and it goes on your shelf with your name on it. The benches are all there. What's missing is the campaign asking for it.
4. **Land that fits the contract.** The generator already takes a brief (how tall, how steep, how wet) and the campaign already proves there's a way through. The two haven't met yet.
5. **The strange machines** in step 5 of the outline.
6. **Models nobody's gone over**: the inside of the snowcat, and the flares, side steps, cages and toolbox.
7. **Radio stations in the rigs.** Music's being done in a chat of its own.
8. **A real app**, once he says it's finished. He wants that done from a different GitHub account.

## What other chats have going

Look at a branch's last commit before you touch anything in its column, and ask him if it's gone quiet.

| Branch | What's on it | Files it changes most |
|---|---|---|
| `claude/project-thread-u2pt3m` | Mud, muskeg and deep snow: ruts that stay, rain softening the road | `physics.js`, `terrain.js`, `ruts.js`, `land.js` |
| `claude/project-thread-w5ykkc` | Long tracks, and a carrier in two pieces with a powered joint | the snowcats, the garage |
| `claude/project-thread-qqq0x5` | How hillsides, ledges and dirt banks are drawn, and new menu pictures | `country.js`, `trail.js`, `art.js` |
| `claude/project-thread-uhj7ak` | A 4Runner | its own body and inside |
| `claude/project-thread-12ge70` | The exhaust manifolds and the rest of the engine's pipes | `plumbing.js`, `boost.js` |

These are all in the game already and can be deleted: `bare-frame-builder`, `bench-models`, `brake-bench`, `campfire`, `cooling-bench`, `felling`, `gearbox-bench`, `high-side`, `interiors`, `speed`, `steering-bench`, `tire-bench`, `tow-models`, `model-pass`, and `claude/project-thread-` `7ufzb1`, `mop5lm`, `torau0` and `x4hacu`. `ascent-v0.1` is a different game. Don't touch it.

`claude/project-thread-5uaddv` is a second try at chapter three's ground. The one in the game is further along, but its mine is worth a look before it goes.

## Known, and left alone

- `node dev/under.mjs` can fail one of its bridges, and the robot can get stuck on the job `left`. A person doesn't.
- `odd` and `app` time out on a busy machine. By themselves they pass.
- The front differential's on the passenger side on trucks with two axles, whatever they really had.
- About ten engine and turbo combinations have a pipe through another by a few millimeters. `dev/pipes.mjs check` lists them.
- Radiators stand 7 to 14 mm off whatever's in front of them.
- Claude can't hear. Sounds are matched by measuring them, so what he says about one beats the numbers.

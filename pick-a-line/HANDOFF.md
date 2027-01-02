# Starting here

For whoever picks this up next. It says what the game is, where everything lives, how to change it without breaking it, what's been decided, and what's left. Everything else is one click further in.

## What it is

*Pick a line* is a wheeling game about designing vehicles. You get hired to map forest roads with a truck that can barely do it, and work up to machines nobody's built. It's a home screen web app: three.js, plain scripts, no build step beyond one Python file. It lives at https://ace-does-things.github.io/pick-a-line/ and goes live from `main` a minute or so after a push. `page.html` can also run inside Claude as an artifact. The copy he has there is from Dec 26 and nobody's kept it up since the site took over.

Corin designs it, plays it on an iPhone 16 Pro held sideways, and passes on what his play tester finds. The play tester has an iPhone SE 2, so that's the slowest phone it has to run well on.

## Read these, in this order

1. `OUTLINE.md`. What's done, what isn't, and what he asked for in his own words. Tick things off there.
2. `FILES.md`. Every script and every tool, one line each.
3. Then whichever you need: `STORY.md` (the campaign, everybody in it, and how they talk), `CREATOR.md` (building a truck from parts), `ART.md` (how the world and the models look), `UI.md` (how every screen looks), `build-format.md` (what a saved truck is), `dev/sound/CAST.md` (voices), `CREDITS.md`.

## Changing something

1. Work on a branch. Several chats push to this, so `git fetch` and merge `main` before you start and again before you push. Never force push.
2. Edit the scripts and `page.html`. Never edit `index.html` or `sw.js`: `python3 tools/ship.py` writes both. They conflict on every merge and it doesn't matter. Take either side and run it again. The same goes for `tools/looks.json`. If it says everybody's truck photos get taken again and trucks don't look any different, run `node dev/photos.mjs`, then `ship.py` once more.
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
- **A whole number that comes from dividing by a fraction needs `|0`** (see `GN` in `terrain.js`). Without it Safari keeps it the way it keeps a decimal, and runs the land and the physics in its slow mode, three to five times slower.
- **No logos, no brand names on the models**, and nothing that looks like somebody else's game. JT's 4Runner is the one exception, because he asked for that exact truck. `ART.md` says how far that goes.

## Testing on a small machine

A test opens a real browser with no graphics chip, and that's slow. Three at once is about all two cores can stand. Past that they start timing out on each other, and it looks like the game broke.

- `dev/turn.sh node dev/lab.mjs` waits its turn. Use it for everything.
- `dev/check.sh NAME "start.mjs;career.mjs . posted;lab.mjs"` tests a commit on a copy of it in the background. Results in `/tmp/check-NAME.txt`.
- `dev/quick.mjs` turns off painting, so a robot drives two or three times faster. `check.sh` uses it already.
- If something fails with a timeout, run it again by itself before you go looking for a bug.

| You changed | Run |
|---|---|
| Any screen, saving, the app itself | `app`, `start`, `garage`, `inclaude`, `stays`, `fingers`, `steady` |
| Driving, tires, engines, anything in `physics.js` | `drive`, `engine`, `revs`, `smoke`, `mud`, `dirt`, `water`, `cats`, `fuzz`, `fell`, and the paper half of every bench |
| Buttons, pedals, a new screen, or anything in `pad.js` | `pad` (the whole game with a controller), `stick` (how it steers and pulls away on one, 15 seconds, no browser), `getout`, `fingers`. A new driving button needs a line in `WHERE` or it's under More, and a new full screen needs one in `LAYERS` |
| The phone as the controls (`phone.js`, `link.js`, `../steer/index.html`) | `phone`. `REAL=1` meets in the real room on Supabase. If what the two say to each other changes so an old one wouldn't understand, put `VER` in `link.js` up by one |
| The long cantilever (`Canti` in `suspend.js`) | `reach`, a Willys with fifty inches of travel, on paper |
| A bench | its own test (`axle`, `frame`, `bare`, `box`, `tire`, `brake`, `cool`, `steer`, `room`), and `shop` for the models on it |
| The land, roads, bridges | `world`, `country` for what moved and on which maps, `roads`, `under`, `open` for open country, `creeks` for where they meet and whether the picture's water is the tires' water, `bumps` for whether you can see what's in the road, `edge` for how it's drawn past the map, `upclose` for the plants and rocks around you |
| A truck's looks | `studio check`, `studio look`, `pipes check`, `stack`, `cab`, `driver`, `joined`, which is every truck drawn in one piece against the same truck in all its pieces, and `slid`, which is the same truck a long way out in open country |
| Trailers, loads, bolt-ons, tracks | `towed`, and `bumpers` for anything on the front of a truck |
| A job, the radio, the campaign | `tryout` (test drives, and that nothing on one counts), `career` (plays every job by itself), `mends` (every repair button goes away once it’s done), `odd`, `keep` (closes the game halfway through each one), `which`, `voices`, `high` for chapter three |
| Getting out, felling, campfires | `foot`, `getout`, `reverse`, `tree`, `camp` |
| Anything that draws | `fast`, which holds every quality level to a budget |
| The loading picture (`reel.js`) | `reel`, `start` |
| The graphics menu, or what a quality level changes | `quality`, and `fast` |
| A rig on the car hauler (`haul.js`, `tow.js`, `carts.js`) | `haul` (on paper, a part at a time), `hauling` (in the game), `towed` |
| Two trucks, or playing with a friend (`meet.js`, `mates.js`, `link.js`) | `meet` (the hitting, and staying in step with a delay, on paper), `mates` (two pretend devices, crashing). When `physics.js` changes, `meet` too |
| Music and sounds | `score`, `songs` (what gets downloaded and when), `tape`, `grit`, `voices` |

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
- The opening film is finished. He loves it. Leave it alone. The loading screen (`reel.js`) is a plain line drawing he asked for on Dec 31.
- Writing's plain and short. When it gets cute, he has it toned down.
- On Dec 27 he said the exhaust manifolds and the engine's own pipes were being redone in another chat. That work's in the game now, but ask before touching `plumbing.js` or `boost.js`.

## Sounds

`sound/library.json` says which file each sound's in and where. `Sound.play('name')` and `Sound.loop('name', loudness, speed)` find it. Files hold what gets used together, so a phone never opens one it isn't going to play.

To add one: put the take in `dev/sound/in/real/NAME.mp3` and what was asked for in `prompts.json`, give it a line in `dev/sound/real.py` (`loud` is how loud, next to everything else in the game), add the name to a file in `LIB` in `dev/sound/sounds.py`, then `python3 dev/sound/sounds.py THATFILE`. It says how loud everything came out and whether the loops meet. ElevenLabs settings that worked: `eleven_text_to_sound_v3`, prompt influence 0.5, asked for a bit longer than you need, "dry, close-mic, no echo" in the words.

Voices are in `dev/sound/CAST.md`.

## What's left

`OUTLINE.md` has every open box. These are the ones worth starting on, roughly in order.

1. **What's left of his asks from Dec 28**, at the top of the outline: a reason in the campaign for every technology, better clouds, and tires that bulge and wrinkle when they're low. Mud, snow, ruts and water are done.
2. **Chapters four through eight.** `STORY.md` has the plot. Chapter three is the pattern to copy: `high.js` for the jobs, `crags.js` for ground nobody else has, `dev/high.mjs` to play them. How it was put together is at the end of `STORY.md`.
3. **Design your own version at each unlock**, inside a budget, and it goes on your shelf with your name on it. The benches are all there. What's missing is the campaign asking for it.
4. **Land that fits the contract.** The generator already takes a brief (how tall, how steep, how wet) and the campaign already proves there's a way through. The two haven't met yet.
5. **The strange machines** in step 5 of the outline. Long tracks and a carrier in two pieces are in.
6. **Models nobody's gone over**: the inside of the snowcat, and the flares, side steps, cages and toolbox.
7. **Ten minutes on a real iPhone SE 2**, and open country on any phone. Every number about speed so far comes from a computer with no graphics chip.
8. **Radio stations in the rigs.** Music's being done in a chat of its own.
9. **A real app**, once he says it's finished. It stays on this GitHub account.
10. **What's left of two lists he had made**, a visual bug list and a code audit. Nearly all of both is done. The rest is in the outline under "Two lists from Dec 26 and 27".

## Branches

As of noon on Dec 29, everything the other chats sent is on `main`. When there's more than one pull request open, they clash on `index.html` and `sw.js` with whatever went in ahead of them. Bring one in, run `ship.py`, run its tests, push, then do the next.

Check that the chat that made it is finished with it before you touch it.

`claude/project-thread-5uaddv` is a second try at chapter three's ground. The one in the game is further along, but its mine and its slab are worth a look before it goes.

The rest of the branches from before today are on `main` already, so they can be deleted, except `ascent-v0.1`, which is a different game. Don't touch that one.

## Known, and left alone

- `node dev/under.mjs` can fail one of its bridges, and the robot can get stuck on the job `left`. A person doesn't.
- `odd` and `app` time out on a busy machine.
- In deep snow the robot needs seven or eight lifts to get through an odd job, so `odd` can say FAIL on a job it finished. Somebody should drive one by hand and decide if deep snow's too much.
- The front differential's on the passenger side on trucks with two axles, whatever they really had.
- About ten engine and turbo combinations have a pipe through another by a few millimeters. `dev/pipes.mjs check` lists them.
- Radiators stand 7 to 14 mm off whatever's in front of them.
- Claude can't hear. Sounds are matched by measuring them, so what he says about one beats the numbers.

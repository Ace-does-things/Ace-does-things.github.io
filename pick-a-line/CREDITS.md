# Credits

## Engine sounds

Every engine you hear was run in a simulation of what goes on inside it, then recorded. The simulation is **Nx Engine Bench** (`engine-sim-unity`) by Nexstead Games,
which is based on **engine-sim** by Ange Yaghi, with fixes from engine-sim's community. The recordings also go through engine-sim's exhaust recordings.
Neither project made or endorses this game.

- https://github.com/NEXSTEAD-GAMES/engine-sim-unity
- https://github.com/ange-yaghi/engine-sim
- https://github.com/kadaxo/engine-sim-community-ultimate

What each engine was given, and how the recordings were made, is in `dev/engines`.

The same simulator comes with the game, built to run on your phone, so it can put the engines you make on a dyno and record them. One line of it was changed: a cylinder
lying perfectly flat could ask for the arc cosine of a hair more than one (`dev/engines/patch.py`). It runs on the .NET runtime, which is in `sim/` with it.

### Nx Engine Bench

MIT License

Copyright (c) 2026 NEXSTEAD GAMES PRIVATE LIMITED

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

### .NET runtime

MIT License. Copyright (c) .NET Foundation and Contributors. The terms are the same as above. https://github.com/dotnet/runtime

### engine-sim

MIT License

Copyright 2022 AngeTheGreat (Ange Yaghi)

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## The lettering on JT's 4Runner

Its badges and stickers are drawn from the outlines of three typefaces, **Russo One**, **Archivo Black** and **Montserrat**, all under the SIL Open Font License 1.1. The licenses
are `fonts/LICENSE-russo-one.txt`, `fonts/LICENSE-archivo-black.txt` and `fonts/LICENSE-montserrat.txt`. The fonts themselves aren't in the game.

Toyota, 4Runner, TRD, Bilstein, BFGoodrich, Method Race Wheels, onX, Hooke Road and TOPOAK belong to the companies that own them. None of them made or endorses this game.

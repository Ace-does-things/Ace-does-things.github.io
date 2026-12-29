# Whose voice is whose

Every recorded line came from ElevenLabs, model `eleven_v4`, voices from its own library, one take each. These are the voice ids, so a new line sounds like the same person.

| Who | Voice id |
|---|---|
| june | dmWfLQZJq7wNPv9WmtiM |
| dell | TTyZrDYo6LQowrH8mixJ |
| marlene | InPfT8SCsBWmxrEUIkkQ |
| walt | k11eEqQB8mytYnx5Rg6O |
| cole | EMiR1U2Ut3gVNbbPawg7 |
| hob | evbdtmWHmrpiAYubOLzg |
| tess | xLEEybnShiXZ6FEQi1Pc |
| gil | 2qnbMAl08RtkidYFI0Sr |
| nell | DruqipkeFENaGA2DCMeV |
| lorna | 9JqF6OmJtGjHTDODKG2c |
| rey | 0de0bczuZ7zEJdXsc0xz |
| orrin | 1sDiiDl7HEMvI0T00P5z |
| mave | KR3F14pDaNmDXXRLUgx3 |
| ruth, bea, dot, fitz | 5u41aNhyCU6hXOcjPPv0 |
| strand | JC5CBXLZbkEMt52L9Raa |
| priya | u8qCcf2br17RVf03Ffdn |
| ed, arlo, lyle | AswSSm6DUc8A3s6mzVfg |
| roy, tom, pike, teo | 8GBBN2HWEwvfpRjRSmQS |

## Adding lines

1. Write the lines. Read them out loud first: they're said over a radio, so short, plain, and one thought each. Numbers that change stay as text on the screen, they don't get recorded.
2. Make a folder with `clips.json`, a list of `{"file": "june_132.mp3", "who": "june", "text": "…", "where": ["story job: repeater"]}`. The number carries on from the last one in `voice/`. `where` says which job, scene or odd job says it, spelled the way `voice/lines.json` already spells them. `text` has to match the script letter for letter, or the game won't find it.
3. In ElevenLabs, a flow with one text list per person and one speech node per list runs a whole chapter at once. Keep a list under 20 lines: it only hands back the first 20 links of a run, and it turns down a run of 50. Half a credit per letter, and tell Corin what it'll cost first. The flows are named "Pick a Line campaign voices" (chapters one and two) and "Pick a line: chapter three voices". A direction in brackets in front of a line works, `[softly]` or `[tired]`, but go easy. Priya whispers around the elk, so hers have it.
4. Save the takes in `raw/`, under the names in `clips.json`.
5. `python3 tools/radio.py FOLDER`, then `python3 tools/voices.py FOLDER --add`, then `python3 tools/ship.py`.
6. `node dev/voices.mjs` listens in on whether people talk when they should.

Whoever you're playing never has a voice.

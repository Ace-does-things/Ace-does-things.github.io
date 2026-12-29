#!/usr/bin/env python3
"""Puts recorded lines in the game.

    python3 tools/voices.py FOLDER           these are all of them. Anything that isn't in FOLDER goes away
    python3 tools/voices.py FOLDER --add     these go in with the ones that are there already
    then python3 tools/ship.py

FOLDER has clips.json (a list of {file, who, text, where}) and clips/, the finished recordings. This makes a small copy of each in voice/, under the same name,
and writes voice/lines.json. To swap in new takes, run it again. Finished mp3s can also be dropped straight into voice/, as long as the names match.
"""
import concurrent.futures as cf, json, pathlib, re, subprocess, sys
OUT = pathlib.Path(__file__).resolve().parent.parent/'voice'

def main(src, add=False):
    src, clips = pathlib.Path(src), json.loads((pathlib.Path(src)/'clips.json').read_text())
    was = json.loads((OUT/'lines.json').read_text()) if add else {}
    lines, sets = was.get('lines', {}), was.get('sets', {}); have = {n for o in lines.values() for n in o.values()}
    for c in clips:
        name = c['file'].removesuffix('.mp3')
        assert re.fullmatch(r'\w+', name), name
        of = lines.setdefault(c['who'], {})
        # a new take of a line that's already in
        if add and of.get(c['text']) == name: have.discard(name); del of[c['text']]
        assert name not in have, f'{name} is somebody else’s'
        assert c['text'] not in of, f'recorded twice: {c["who"]}: {c["text"]}'
        of[c['text']] = name
        for w in c['where']:
            if name not in sets.setdefault(w, []): sets[w].append(name)
    OUT.mkdir(exist_ok=True)
    # they're radio voices with nothing above 4 kHz in them, so this is plenty
    def small(c): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src/'clips'/c['file'], '-map_metadata', '-1', '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '40k', OUT/c['file']], check=True)
    with cf.ThreadPoolExecutor() as ex: list(ex.map(small, clips))
    for p in [] if add else OUT.glob('*.mp3'):
        if p.name not in {c['file'] for c in clips}: p.unlink()
    (OUT/'lines.json').write_text(json.dumps({'lines': lines, 'sets': sets}, ensure_ascii=False, separators=(',', ':')))
    print(len(clips), 'lines,', round(sum(p.stat().st_size for p in OUT.iterdir())/1024), 'KB')

if __name__ == '__main__': sys.exit(main(*sys.argv[1:]))

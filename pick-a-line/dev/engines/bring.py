#!/usr/bin/env python3
"""Puts a fresh build of the simulator into the game, along with the exhausts it plays through.   python3 bring.py /tmp/millweb"""
import sys,shutil,pathlib,re,os,struct,json,gzip
HERE=pathlib.Path(__file__).resolve().parent;TO=HERE.parent.parent/'sim';SIM=os.environ.get('SIM','/home/claude/nexstead-games/engine-sim-unity');TO.mkdir(exist_ok=True)
for f in(pathlib.Path(sys.argv[1])/'wwwroot/_framework').iterdir():
    # GitHub hands these out just as they are, so they go up squeezed and get opened on the phone (boot() in bench.js)
    if f.suffix=='.js':shutil.copy(f,TO/f.name)
    if f.suffix=='.wasm':(TO/(f.name+'.bin')).write_bytes(gzip.compress(f.read_bytes(),9,mtime=0))
for f in TO.glob('*.wasm'):f.unlink()
at={};b=b''
for k,f in dict(straight='1-straight-pipe',race='2-race',street='4-street',stock='5-stock',comfort='6-comfort',muffled='7-muffled',warm='warm').items():
    x=bytes.fromhex(re.search(r'samples: ([0-9a-f]+)',open(f'{SIM}/Packages/com.nexstead.enginebench/Presets/ImpulseResponses/{f}.asset').read())[1]);at[k]=[len(b)//2,len(x)//2];b+=x
(TO/'pipes.bin').write_bytes(b);(TO/'pipes.json').write_text(json.dumps(at));print(len(b)//1024,'KB of exhausts,',sum(f.stat().st_size for f in TO.iterdir())//1024,'KB in all')

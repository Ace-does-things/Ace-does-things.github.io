#!/usr/bin/env python3
"""Turns the game's files into the website and home screen app.

    python3 tools/ship.py            run it in place after any change, then commit

page.html is the page as it runs inside Claude. This writes index.html (the same page plus what a phone needs to treat it
as an app) and sw.js (the list of files to keep on the phone), both stamped with a version made from the files themselves.
"""
import hashlib, json, pathlib, re, sys
HERE = pathlib.Path(__file__).resolve().parent.parent
SITE = 'https://ace-does-things.github.io/pick-a-line/'
SKIP = {'sw.js', 'index.html', 'page.html', 'worker.js'}          # worker.js and lib/vision-* are head tracking, which only runs inside Claude
BIG = ('sound/', 'fonts/', 'icons/', 'lib/', 'voice/', 'pics/')             # these only download again when they change
SHEETS = ('ui.css', 'layout.css')                                    # ui.css is how things look, layout.css is where they go
WORDS = 'A wheeling game with real suspension and drivetrain physics. Pick a rig, pick a mountain, find your own line up it.'
# a new version that came down last time goes in now, while the screen's still blank, and the page starts over with it. The old one can't let go while it's still handing out files, so the page stops asking for any. It starts over either way, and only ever once, so if that didn't do it the new one waits for the button
FIRST = '''{const S=navigator.serviceWorker,R=document.documentElement;let t=NaN;try{t=+sessionStorage.getItem('line-in')||0}catch{}if(S?.controller&&Date.now()-t>6e4)S.getRegistration().then(r=>{const w=r?.waiting;if(!w)return;try{sessionStorage.setItem('line-in',Date.now())}catch{return}
if(typeof App!=='undefined'&&App.ready)return;R.classList.add('newer');stop();let on=true;const again=()=>{if(on){on=false;location.reload()}};S.addEventListener('controllerchange',again);setTimeout(again,1500);w.postMessage('go')}).catch(()=>{})}'''
HEAD = f'''<script>window.LINE_APP=1;document.documentElement.classList.add('app')
{FIRST}</script>
<meta name="description" content="{WORDS}">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/png" href="icons/192.png"><link rel="apple-touch-icon" href="icons/touch.png">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Pick a line"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="theme-color" content="#252b2d">
<meta property="og:title" content="Pick a line"><meta property="og:description" content="{WORDS}"><meta property="og:url" content="{SITE}"><meta property="og:image" content="{SITE}icons/card.jpg"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">'''

# Photos of the trucks stay on the phone from one version to the next for as long as this says the same thing (photo.js). It's made from every script that has a hand in how a truck looks.
# NOT is the ones that don't. A new script counts until it's put in here, so the worst that happens is everybody's photos get taken again. dev/photos.mjs checks that nothing in here changes a photo
NOT = set("""murk upclose grit tape driver ruts wake guess garage open parts bare words dash terrain land atlas tract survey wilds cutaway plumbing boost boxview
    campsite overlook stage timber trail country happen bore props fire paper folio chart audio voice wind score track store sketch shop bench scratch
    room axleroom boxroom tireroom brakeroom coolroom steerview steerroom controls foot sawview saw coach trouble story sheets jobs job deck odd dry high
    keep guide things works places frontier crags yard career intro figures ember wood flame trek camp manual lab account saves reel roam layout longshop trailers
    decoy pad link phone mates meet lens sunup wild snap feats dig game boughs scud fences grove""".split())
# these two do trucks and the land both, so most changes to them don't show in a photo. dev/photos.mjs looks, and if every photo's the same it says so in tools/looks.json
BOTH = {'art.js', 'physics.js'}

def looks(scripts):
    sha = lambda l: hashlib.sha256(b''.join(f.encode() + (HERE/f).read_bytes() for f in l)).hexdigest()[:10]
    lost = [n for n in NOT if n + '.js' not in scripts]; assert not lost, f'NOT in ship.py names scripts the page does not load: {lost}'
    now = {'truck': sha(f for f in scripts if f[:-3] not in NOT and f not in BOTH), 'both': sha(sorted(BOTH))}
    p = HERE/'tools/looks.json'
    try: old = json.loads(p.read_text())
    except (OSError, ValueError): old = {}                              # two branches can clash in it. Then it starts over, which is always safe
    if any(old.get(k) != now[k] for k in now) or not old.get('look'):
        if old.get('truck') == now['truck']: print("art.js or physics.js changed, so everybody's truck photos get taken again. If trucks look the same as before, node dev/photos.mjs can prove it and save them")
        old = {**now, 'look': hashlib.sha256(json.dumps(now).encode()).hexdigest()[:10]}; p.write_text(json.dumps(old) + '\n')
    return old['look']

def served():
    out = []
    for p in sorted(HERE.rglob('*')):
        r = p.relative_to(HERE).as_posix()
        if not p.is_file() or r in SKIP or r.split('/')[0] in ('tools', 'dev', '.git', 'sim') or r.startswith('lib/vision') or r == 'lib/face-model.bin': continue
        if r.startswith('film/'): continue                              # the opening film plays once. It comes down when it's wanted and isn't kept
        if r.startswith('voice/') and p.suffix == '.mp3': continue      # what people say comes down with the job they say it on
        if r == 'sound/ground.mp4': continue                            # the old tire loops. grit.js only asks for them on a phone too old for the new ones, and dev/sound uses them for the opening film
        if p.suffix in ('.md',) and r != 'build-format.md': continue
        if r in ('icons/card.jpg', 'icons/512.png', 'icons/mask.png') or r.startswith('fonts/LICENSE'): continue   # only installing and link previews need these
        out.append(r)
    return out

def one(s, a, b):
    assert s.count(a) == 1, f'expected one {a!r}, found {s.count(a)}'
    return s.replace(a, b)

def main():
    page, sw = (HERE/'page.html').read_text(), (HERE/'tools/sw.template.js').read_text()
    look = looks(re.findall(r'<script src="([\w./-]+\.js)">', page))
    page = one(page, '<!--app-->', HEAD.replace('window.LINE_APP=1;', f"window.LINE_APP=1;window.LINE_LOOK='{look}';"))
    page = one(page, '<claude-share></claude-share>', '<button id="appb" hidden></button>')
    page, n = re.subn(r'<meta name="claude:search"[^>]*>\n?', '', page); assert n == 1
    page = one(page, '<script src="game.js"></script>', '<script src="game.js"></script><script src="app.js"></script>')
    # songs you hear out driving come down the first time each one plays, and stay
    made = {f'sound/{n}.mp4' for n in re.search(r"MADE=new Set\('([^']*)'", (HERE/'score.js').read_text())[1].split()}
    lost = [f for f in made if not (HERE/f).exists()]; assert not lost, f'score.js says these are made, but they are not here: {lost}'
    song = {f: hashlib.sha256((HERE/f).read_bytes()).hexdigest()[:10] for f in sorted(made)}
    files, h = [f for f in served() if f not in made], hashlib.sha256(json.dumps(song).encode())
    for f in files: h.update(f.encode() + (HERE/f).read_bytes())
    big = {f: hashlib.sha256((HERE/f).read_bytes()).hexdigest()[:10] for f in files if f.startswith(BIG)}
    h.update(page.encode() + sw.encode()); v = h.hexdigest()[:10]
    page = re.sub(r'<script src="([\w./-]+\.js)">', lambda m: f'<script src="{m[1]}?v={v}">', page)
    for c in SHEETS: page = one(page, f'href="{c}"', f'href="{c}?v={v}"')
    scripts = set(re.findall(r'<script src="([\w./-]+\.js)\?v=', page)) | set(SHEETS)
    missing = scripts - set(files); assert not missing, f'the page loads files that are not here: {missing}'
    # mill.js runs on the sound thread, which fetches it itself
    unused = [f for f in files if f.endswith('.js') and f not in scripts and f != 'mill.js']; assert not unused, f'not loaded by the page: {unused}'
    # the engine simulator is a few megabytes and only the engine room wants it, so it's kept the first time it's used
    sim = hashlib.sha256(b''.join(p.read_bytes() for p in sorted((HERE/'sim').iterdir()))).hexdigest()[:10]
    voice = hashlib.sha256(b''.join(p.name.encode() + p.read_bytes() for p in sorted((HERE/'voice').glob('*.mp3')))).hexdigest()[:10]
    keep = ['index.html'] + [f + ('?v=' + v if f in scripts else '') for f in files if f not in big]
    (HERE/'index.html').write_text(page)
    (HERE/'sw.js').write_text(sw.replace('__V__', v).replace('__FILES__', json.dumps(keep)).replace('__BIG__', json.dumps(big)).replace('__SONG__', json.dumps(song)).replace('__SIM__', sim).replace('__VOICE__', voice).replace('__LOOK__', look))
    print('version', v, '|', len(keep), 'files and', len(big), 'big ones,', round(sum((HERE/f).stat().st_size for f in files)/1024), 'KB kept on the phone, and', len(song), 'songs that come down when they play')

if __name__ == '__main__': sys.exit(main())

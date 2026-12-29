#!/usr/bin/env python3
"""Writes FILES.md: every script in the game and every tool, with what it says about itself in its own first line.

    python3 tools/files.py     run it after adding a script
"""
import pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent

def says(p, most=210):
    """the first thing a file says, cut off at a full stop"""
    t = p.read_text(errors='ignore')[:4000]
    m = re.search(r'/\*+(.*?)\*/|((?:^[ \t]*//[^\n]*\n?)+)|"""(.*?)"""|((?:^# [^\n]*\n?)+)', t, re.S | re.M)
    if not m: return ''
    s = re.sub(r'^\s*//\s?', '', m[1] or m[2] or m[3] or re.sub(r'^# ', '', m[4], flags=re.M), flags=re.M); s = re.sub(r'\s+', ' ', s).strip()
    if len(s) <= most: return s
    k = max(s.rfind(e, 0, most) for e in ('. ', '? ', '! ')); return s[:k+1] if k > 40 else s[:s.rfind(' ', 0, most)]+'…'

def table(L): return '\n'.join(['| File | What it is |', '|---|---|', *(f'| `{n}` | {s.replace("|", "or")} |' for n, s in L)])

page = (R/'page.html').read_text(); order = [n for n in dict.fromkeys(re.findall(r'src="([\w-]+\.js)"', page))]
rest = sorted(p.name for p in R.glob('*.js') if p.name not in order and p.name != 'sw.js')
OUT = f"""# Every file, and what it is

Written by `python3 tools/files.py` out of the first line of each one. Don't edit it here, edit that line.

## The game

In the order `page.html` loads them. They all share one set of names, so nothing can be called the same thing twice (`node dev/clash.mjs`). A script can only use what's above it while it loads, but anything once the game's running.

{table([(n, says(R/n)) for n in order+rest if (R/n).exists() and 'three' not in n])}

## Tests, cameras and tools

{table([(f'dev/{p.name}', says(p)) for p in sorted((R/'dev').glob('*')) if p.suffix in ('.mjs', '.js', '.sh', '.py')])}

{table([(str(p.relative_to(R)), says(p)) for d in ('tools', 'dev/sound', 'dev/film') for p in sorted((R/d).glob('*')) if p.suffix in ('.mjs', '.js', '.py') and p.name != 'sw.template.js'])}
"""
(R/'FILES.md').write_text(OUT); print(OUT.count('\n| `'), 'files')

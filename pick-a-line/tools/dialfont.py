#!/usr/bin/env python3
"""Makes fonts/dial.woff2, the lit numbers in the menus.

    pip install fonttools brotli && python3 tools/dialfont.py

They're the same seven bars the dash draws (Dash.bars in dash.js), leaning the same amount, so a number in the garage
matches a number on the dash. Each figure is two layers: every bar, barely there, and then the lit ones in whatever
color the text is. Only figures and the marks that go with them are in here. Letters fall through to Saira, so
"12.3 in" comes out as a lit number with a small printed unit after it.
"""
import pathlib
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

EM, H = 1000, 1400          # figures stand 1.4 times the type size, so the unit next to one reads as a label
W, T, E, LEAN = .56, .135, .016, .10
STEP = .72                  # from one figure to the next, in figure heights
GHOST = (0xE5, 0xD8, 0xBD, 21)      # the unlit bars: warm white, about 8 percent
LIT = {'0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc',
       '8': 'abcdefg', '9': 'abcdfg', '-': 'g', '\u2212': 'g'}
NAMES = dict(zip('0123456789', 'zero one two three four five six seven eight nine'.split())) | {'-': 'hyphen', '\u2212': 'minus'}


def bars():
    """Dash.bars, in the same units: one figure high, y down."""
    def ver(x0, x1, y0, y1, up):
        s, a, b = (1 if x1 > x0 else -1), T * .22, T * .55
        if up:
            return [(x0, y0 + a), (x0 + s * T, y0 + T + E), (x0 + s * T, y1 - b - E), (x0 + s * T * .5, y1 - E), (x0, y1 - b * .5 - E)]
        return [(x0, y1 - a), (x0 + s * T, y1 - T - E), (x0 + s * T, y0 + b + E), (x0 + s * T * .5, y0 + E), (x0, y0 + b * .5 + E)]
    return {
        'a': [(T * .22 + E, 0), (W - T * .22 - E, 0), (W - T - E, T), (T + E, T)],
        'd': [(T * .22 + E, 1), (W - T * .22 - E, 1), (W - T - E, 1 - T), (T + E, 1 - T)],
        'g': [(T * .5 + E, .5), (T + E, .5 - T * .5), (W - T - E, .5 - T * .5), (W - T * .5 - E, .5), (W - T - E, .5 + T * .5), (T + E, .5 + T * .5)],
        'f': ver(0, W, 0, .5, True), 'b': ver(W, 0, 0, .5, True), 'e': ver(0, W, .5, 1, False), 'c': ver(W, 0, .5, 1, False)}


BARS, PAD = bars(), .06     # PAD: air on the left of each figure


def draw(shapes):
    pen = TTGlyphPen(None)
    for pts in shapes:
        q = [(round((x + PAD + LEAN * (1 - y)) * H), round((1 - y) * H)) for x, y in pts]
        if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(q, q[1:] + q[:1])) > 0:
            q.reverse()     # all the same way round, or two bars that touch would knock a hole in each other
        pen.moveTo(q[0])
        for p in q[1:]:
            pen.lineTo(p)
        pen.closePath()
    return pen.glyph()


def box(x, y, w, h):
    return [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]


glyphs, wide, cmap, layers = {}, {}, {}, {}


def add(name, shapes, adv, ch=None, ghost=None):
    glyphs[name], wide[name] = draw(shapes), round(adv * H)
    if ch:
        cmap[ord(ch)] = name
    if ghost:
        layers[name] = [(ghost, 0), (name + '.lit', 0xFFFF)]
        glyphs[name + '.lit'], wide[name + '.lit'] = draw(shapes), round(adv * H)


D = .125                    # the dot is square, about as wide as a bar
add('.notdef', [], .4)
add('space', [], .2, ' ')
add('all', BARS.values(), STEP)
for ch, lit in LIT.items():
    add(NAMES[ch], [BARS[k] for k in lit], STEP, ch, 'all')
# a point tucks in under the lean of the figure before it. The comma's the same dot with a tail
add('period', [box(-.085, 1 - D, D, D)], .115, '.')
add('comma', [box(-.085, 1 - D, D, D), [(-.085 + D * .35, 1), (-.085 + D, 1), (-.085 + D * .55, 1 + D * .95), (-.085 + D * .1, 1 + D * .95)]], .115, ',')
add('colon', [box(.0, .24, D, D), box(.0, .66, D, D)], .245, ':')
for g in wide:
    glyphs.setdefault(g, draw([]))

fb = FontBuilder(EM, isTTF=True)
fb.setupGlyphOrder(list(glyphs))
fb.setupCharacterMap(cmap)
fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics({g: (wide[g], glyphs[g].xMin if hasattr(glyphs[g], 'xMin') else 0) for g in glyphs})
fb.setupHorizontalHeader(ascent=H, descent=-60)
fb.setupNameTable({'familyName': 'Dial', 'styleName': 'Regular'})
fb.setupOS2(sTypoAscender=H, sTypoDescender=-60, sTypoLineGap=0, usWinAscent=H, usWinDescent=200, sCapHeight=H, version=4, fsSelection=0x40 | 0x80)
fb.setupPost()
fb.setupCOLR(layers, version=0)
fb.setupCPAL([[tuple(v / 255 for v in GHOST)]])
fb.font.flavor = 'woff2'
out = pathlib.Path(__file__).resolve().parent.parent / 'fonts' / 'dial.woff2'
fb.save(out)
print(out.name, out.stat().st_size, 'bytes')

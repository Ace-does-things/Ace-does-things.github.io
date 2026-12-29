#!/usr/bin/env python3
"""Makes clean takes sound like they came over the radio, the same way all the others do.

    python3 tools/radio.py FOLDER     then python3 tools/voices.py FOLDER --add     then python3 tools/ship.py

FOLDER has raw/, the takes the way the voice maker gave them. This writes clips/, under the same names.
The numbers were measured off the first 589 lines: what a radio does to a voice, how loud everybody is, the click when they key up, the hiss under them, and the squelch when they let go.
"""
import concurrent.futures as cf, pathlib, subprocess, sys
import numpy as np
SR = 44100
# hertz and decibels. Nothing under 350, a bump where words are, and nothing over 4,000
TONE = [(20,-60),(100,-42),(160,-38),(200,-27),(250,-16),(315,-12.5),(400,-7),(500,-5.6),(630,-5.8),(800,-4),(1000,-1.9),(1250,.3),(1600,1.4),(2000,1),(2500,-2.7),(3150,-7.1),(3500,-10.4),(4000,-12.6),(4500,-15),(5000,-19.3),(6300,-28.9),(8000,-34),(12000,-46),(22050,-60)]
LOUD, FLOOR, LEAD, TAIL, PEAK = -20.0, -45.0, .09, .46, .56

def read(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar',str(SR),'-'], capture_output=True, check=True).stdout, np.float32).astype(np.float64)
def tone(x, extra=0):
    n = 1 << int(np.ceil(np.log2(len(x)+8192))); f = np.fft.rfftfreq(n, 1/SR); h, d = zip(*TONE)
    return np.fft.irfft(np.fft.rfft(x, n)*10**((np.interp(np.log(np.maximum(f, 10)), np.log(h), d)+extra)/20), n)[:len(x)]
def loud(x):
    """how loud somebody's talking, leaving out the gaps between words"""
    n = 1 << int(np.ceil(np.log2(len(x)+4096))); f = np.maximum(np.fft.rfftfreq(n, 1/SR), 1)
    w = 1/np.sqrt(1+(38/f)**4)*10**(4*(1/(1+(1500/f)**2))/20); y = np.fft.irfft(np.fft.rfft(x, n)*w, n)[:len(x)]**2
    k = int(.4*SR); y = np.pad(y, (0, max(0, k-len(y)))); c = np.concatenate([[0], np.cumsum(y)]); p = (c[k:]-c[:-k])/k+1e-12; g = p[p > 1e-7]; g = g[g > g.mean()/10]
    return 10*np.log10(g.mean())
def hold(x, top):
    """nothing goes over top, and it eases off instead of clipping"""
    e = np.abs(x); n = int(.003*SR); m = np.lib.stride_tricks.sliding_window_view(np.pad(np.minimum(1, top/np.maximum(e, 1e-9)), (n, n), constant_values=1), 2*n+1).min(1); k = np.hanning(n); return x*np.convolve(np.pad(m, (n, n), mode='edge'), k/k.sum(), 'same')[n:-n]
def radio(x, seed=1):
    r = np.random.default_rng(seed); a, b = int(LEAD*SR), int(TAIL*SR)
    # the voice maker leaves a bit of nothing at each end
    q = np.abs(x) > 10**(-52/20); i, j = (np.argmax(q), len(x)-np.argmax(q[::-1])) if q.any() else (0, len(x)); x = x[max(0, i-int(.035*SR)):min(len(x), j+int(.06*SR))]
    y = tone(np.concatenate([np.zeros(a), x, np.zeros(b)]))
    for _ in range(4): y = hold(y*10**((LOUD-loud(y))/20), PEAK)
    n = len(y); t = np.arange(n)/SR
    hiss = tone(r.standard_normal(n)); hiss /= np.sqrt((hiss**2).mean()); g = np.full(n, 10**(FLOOR/20)); up = 10**(-29.5/20)
    g += up*np.exp(-np.maximum(t-.03, 0)/.006); s = t-(t[-1]-.082); g += up*1.05*np.where(s < 0, 0, np.minimum(1, s/.012)*np.exp(-np.maximum(s-.05, 0)/.008))
    f = int(.004*SR); g[:f] *= np.linspace(0, 1, f); g[-f:] *= np.linspace(1, 0, f); return y+hiss*g

def main(src):
    src = pathlib.Path(src); out = src/'clips'; out.mkdir(exist_ok=True); L = sorted((src/'raw').glob('*.mp3'))
    def one(p):
        y = radio(read(p), sum(p.name.encode())).astype(np.float32); subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','96k',out/p.name], input=y.tobytes(), check=True); return len(y)/SR
    with cf.ThreadPoolExecutor(2) as ex: n = list(ex.map(one, L))
    print(len(L), 'takes,', round(sum(n)/60, 1), 'minutes')

if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    main(sys.argv[1])

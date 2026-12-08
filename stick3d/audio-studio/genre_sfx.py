"""genre_sfx — the "Segment Zero" style SFX palette, rebuilt from measurement (Demucs + CLAP on 5 of his shorts).

What his bed actually is (measured, see rules/VIRAL-FORMULA.md "Sound"):
  * hits are TONAL (spectral flatness ~0.00-0.02), bright (centroid 1.7-8 kHz), pitched 700-2800 Hz:
    cartoon plinks/pops, glockenspiel dings, shimmer twinkles. Very little noise-type foley.
  * 70-90 % of hits land within 0.12 s of a WORD START (the word the hit illustrates).
  * Density 20-35 hits/min in his clean videos (v1 hit 124/min = too busy; don't copy).
  * Rapid rising tick/pop runs (5 pops in 0.8 s) on number/money words = pills/coins stacking.
  * Music: light electronic / lo-fi bed, 106-137 BPM, sits ~15-19 dB under the voice.

Usage (library):   from genre_sfx import PALETTE;  m.add(t, PALETTE['pill'](), db=-6)
Usage (cue sheet): python3 -I genre_sfx.py cues.json out_fx.wav
  cues.json = {"dur": 60, "cues": [{"t": 6.02, "k": "pill", "db": -6, "pan": 0.2, "args": {"f": 900}}, ...]}
  Kinds: pill, stack(n), twinkle, glint, flash, whoosh, swish, sparks, coin, ding, boing, slide_up, slide_down,
         plink, thud, riser, buzz_wrong, check_right, demo (renders every sound in a row).
"""
import sys, os, json, numpy as np
from scipy.signal import butter, sosfilt
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfxlib import Mix, write_wav, SR

rng = np.random.default_rng(91)
def _bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, min(hi, SR / 2 - 100)], 'band', fs=SR, output='sos'), x)
def _hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def _lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def _N(d): return rng.standard_normal(int(d * SR))
def _t(d): return np.arange(int(d * SR)) / SR
def _env(d, a, dec): t = _t(d); return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / dec)
def _sweep(f0, f1, d, curve=1.0):
    t = _t(d); f = f0 + (f1 - f0) * (t / d) ** curve; return np.sin(2 * np.pi * np.cumsum(f) / SR)
def _sum(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o
def _at(x, t, total=None):
    i = int(t * SR); o = np.zeros((total or (i + len(x)))); m = min(len(x), len(o) - i); o[i:i + m] = x[:m]; return o
def _norm(x, pk=0.9): return x / (np.max(np.abs(x)) + 1e-9) * pk

# ---- core voices -------------------------------------------------------------------------------------
def glock(f=1760, d=1.2, bright=1.0):
    """bar-percussion partials (1, 2.76, 5.40, 8.93) — the 'ding' his label pops use."""
    t = _t(d); parts = [(1, 1.0, 0.55), (2.76, 0.45 * bright, 0.18), (5.40, 0.22 * bright, 0.07), (8.93, 0.1 * bright, 0.03)]
    x = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t / dec) for m, a, dec in parts)
    return x * np.minimum(1, t / 0.0015)

def plink(f=1100):
    """short pitched pluck: the basic 'pop' of an object/label appearing (tonal, ~0.15 s)."""
    d = 0.18; x = _sweep(f * 0.82, f * 1.06, d, 0.4) * _env(d, 0.001, 0.035)
    return x + 0.35 * glock(f * 2, d, 0.4) * _env(d, 0.001, 0.05)

def pill(f=900):
    """label-pill pop-in: rising bubbly pop + tiny glock tail (matches 700-1100 Hz pitched hits)."""
    d = 0.22; pop = _sweep(f * 0.55, f * 1.35, d, 0.35) * _env(d, 0.002, 0.03)
    click = _bp(_N(0.02), 2500, 7000) * _env(0.02, 0.0003, 0.003) * 0.35
    return _sum(pop, click, 0.4 * glock(f * 2, 0.5) * 0.6)

def stack(n=4, f=820, gap=0.12, step=1.122):
    """rapid rising pops (coins/pills stacking on a number word). step=1.122 = whole tone."""
    return _sum(*[_at(pill(f * step ** i) * (0.85 + 0.05 * i), i * gap) for i in range(n)])

def twinkle(f=2637, notes=4, gap=0.055, d=1.4):
    """magic sparkle: fast ascending glock arpeggio + airy shimmer noise (the 'little twinkle')."""
    scale = [1, 1.25, 1.5, 2.0, 2.5, 3.0]
    tones = [_at(glock(f * scale[i % 6] / 2, d - i * gap, 0.6) * (0.8 - 0.08 * i), i * gap) for i in range(notes)]
    air = _hp(_N(d), 6000) * _env(d, 0.02, 0.25) * 0.08
    return _sum(*tones, air)

def glint(d=0.9):
    """the 4-point-star glint sliding along metal: high shimmer swell that 'pings' at the end."""
    t = _t(d); sw = _bp(_N(d), 5000, 14000) * (t / d) ** 2 * 0.25
    ping = _at(glock(3520, 1.2, 1.2), d * 0.85)
    tremolo = (np.sin(2 * np.pi * 7040 * t) * (t / d) ** 3) * 0.12
    return _sum(sw + tremolo, ping)

def flash(d=1.1):
    """starburst -> white-screen transition: reverse-cymbal swell into a soft bright impact + shimmer tail."""
    pre = 0.45; t = _t(pre); swell = _hp(_N(pre), 3000) * (t / pre) ** 3 * 0.5
    hit = _hp(_N(d), 2500) * _env(d, 0.002, 0.25) * 0.4 + glock(2093, d, 1.0) * 0.5 + glock(3136, d, 0.8) * 0.3
    return _sum(swell, _at(hit, pre))

def whoosh(d=0.45, f0=350, f1=3200):
    """camera whip / object fly-by: band noise sweeping up, sine-arched."""
    n = int(d * SR); x = _N(d); w = np.linspace(0, 1, n)
    y = _bp(x, f0 * 0.6, f0 * 1.8) * (1 - w) + _bp(x, f1 * 0.6, f1 * 1.6) * w
    return _norm(y, 0.8) * np.sin(np.pi * w) ** 1.5

def swish(): return whoosh(0.22, 900, 5000)  # quick UI-ish swipe for scene/caption cuts

def sparks(d=0.8, density=60):
    """welding / wheel sparks: many tiny bright crackles that thin out."""
    o = np.zeros(int(d * SR)); tt = np.sort(rng.uniform(0, d * 0.9, density) ** 1.6 / (d * 0.9) ** 0.6)
    for k in tt:
        c = _bp(_N(0.012), 3000, 12000) * _env(0.012, 0.0002, 0.002) * rng.uniform(0.3, 1.0) * (1 - k / d)
        i = int(k * SR); o[i:i + len(c)] += c[:len(o) - i]
    return o + 0.15 * _hp(_N(d), 4000) * _env(d, 0.003, d / 4)

def coin(f=1975):
    """cash/coin: two quick bright glock strikes (the '$ PAID' pill)."""
    return _sum(glock(f, 0.9, 1.2) * 0.8, _at(glock(f * 1.335, 0.9, 1.2), 0.07))

def ding(f=1568): return glock(f, 1.6, 0.9)  # single correct/answer ding

def boing(f=180, d=0.55):
    """cartoon spring for people bouncing/getting bonked."""
    t = _t(d); fm = f * (1 + 0.35 * np.sin(2 * np.pi * 14 * t) * np.exp(-t / 0.2))
    return np.sin(2 * np.pi * np.cumsum(fm) / SR) * _env(d, 0.002, 0.2)

def slide(f0, f1, d):
    t = _t(d); f = f0 + (f1 - f0) * (t / d) ** 1.3
    s = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.006 * np.sin(2 * np.pi * 6 * t))) / SR)
    return s * np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.08) * 0.7
def slide_up(): return slide(500, 1700, 0.45)    # his 0.02 s / "Is that..." question hits measured ~760 Hz slide
def slide_down(): return slide(1500, 380, 0.5)

def thud(f=70, d=0.35):
    t = _t(d); return np.sin(2 * np.pi * (f + 80 * np.exp(-t * 28)) * t) * _env(d, 0.001, 0.07)

def riser(d=1.5):
    t = _t(d); s = _sweep(300, 1800, d, 2.0) * 0.25 * (t / d) ** 2; n = _bp(_N(d), 1500, 9000) * (t / d) ** 2.5 * 0.3
    return s + n

def buzz_wrong():
    """the 'GRIP x' red pill: two descending detuned square-ish blips."""
    def b(f, d=0.14): t = _t(d); return np.tanh(3 * np.sin(2 * np.pi * f * t)) * _env(d, 0.002, 0.08) * 0.5
    return _sum(b(330), _at(b(247, 0.22), 0.13))

def check_right(): return _sum(plink(1320), _at(plink(1760), 0.08))

PALETTE = dict(pill=pill, stack=stack, twinkle=twinkle, glint=glint, flash=flash, whoosh=whoosh, swish=swish, sparks=sparks,
               coin=coin, ding=ding, boing=boing, slide_up=slide_up, slide_down=slide_down, plink=plink, thud=thud, riser=riser,
               buzz_wrong=buzz_wrong, check_right=check_right)
# per-kind defaults: (db, reverb send) — tonal hits get a little plate so they feel 'studio', whooshes stay dry.
DEFAULTS = dict(pill=(-8, .15), stack=(-9, .15), twinkle=(-10, .25), glint=(-9, .25), flash=(-6, .3), whoosh=(-10, .05),
                swish=(-12, .05), sparks=(-11, .1), coin=(-9, .2), ding=(-9, .25), boing=(-9, .1), slide_up=(-11, .15),
                slide_down=(-11, .15), plink=(-9, .15), thud=(-6, .05), riser=(-12, .2), buzz_wrong=(-10, .1), check_right=(-9, .2))

def render_cues(spec):
    m = Mix(spec["dur"], rt60=0.8)
    for c in spec["cues"]:
        k = c["k"]; db0, s0 = DEFAULTS[k]
        m.add(c["t"], PALETTE[k](**c.get("args", {})), c.get("db", db0), c.get("pan", 0.0), c.get("send", s0))
    return m.render(peak=0.7)

if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "demo":
        ks = list(PALETTE); spec = {"dur": 1.6 * len(ks) + 1, "cues": [{"t": 0.3 + 1.6 * i, "k": k} for i, k in enumerate(ks)]}
        write_wav(sys.argv[2], render_cues(spec)); print("demo order:", ", ".join(ks))
    else:
        write_wav(sys.argv[2], render_cues(json.load(open(sys.argv[1]))))

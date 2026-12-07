"""BUBBLE WRAP sound design -> three stems (fx / amb / music), each tied to on-screen events (times from bubbleAnim.js T + words.json).
usage: python3 -I sfx_bubble.py <outdir>      (levels are set later against the voice by mix_playdoh.py)"""
import sys, os, numpy as np
from scipy.signal import butter, sosfilt
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfxlib import Mix, write_wav, SR
D = 43.0; out = sys.argv[1]; rng = np.random.default_rng(57)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lpf(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hpf(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def N(d): return rng.standard_normal(int(d * SR))
def env(n, a, d): t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def S(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o
def tone(f, d, ph=0): t = np.arange(int(d * SR)) / SR; return np.sin(2 * np.pi * f * t + ph)
def sweep(f0, f1, d): t = np.arange(int(d * SR)) / SR; f = f0 * (f1 / f0) ** (t / d); return np.sin(2 * np.pi * np.cumsum(f) / SR)

def squish(d=0.18, f=900):  # wet putty: band noise with falling resonance + low body
    n = int(d * SR); x = bp(N(d), f * 0.5, f * 1.6) * env(n, 0.006, d / 3); b = sweep(220, 120, d)[:n] * env(n, 0.003, d / 4) * 0.5; return x[:n] + b
def thud(f=80, d=0.4): n = int(d * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * (f + 70 * np.exp(-t * 30)) * t) * env(n, 0.001, 0.08)
def pop(f=700): d = 0.12; n = int(d * SR); return sweep(f, f * 1.9, d) * env(n, 0.002, 0.03) + 0.2 * bp(N(d), 2000, 6000) * env(n, 0.001, 0.01)
def ding(f=1320, d=1.4): n = int(d * SR); return sum(a * tone(f * m, d) for m, a in [(1, 1), (2.76, 0.35), (5.4, 0.15)]) * env(n, 0.002, 0.45)
def tick(): d = 0.04; n = int(d * SR); return bp(N(d), 2500, 7000) * env(n, 0.0005, 0.006) + 0.3 * tone(1800, d) * env(n, 0.0005, 0.004)
def whoosh(d, f0=300, f1=2500):
    n = int(d * SR); x = N(d); w = np.linspace(0, 1, n); lo = bp(x, max(60, f0 * 0.6), f0 * 1.6); hi = bp(x, max(60, f1 * 0.6), min(16000, f1 * 1.6))
    y = lo * (1 - w) + hi * w * np.sqrt(f0 / f1 if f1 > f0 else 1); return y / (np.max(np.abs(y)) + 1e-9) * np.sin(np.pi * w) ** 1.6
def metal(f=420, d=0.6): n = int(d * SR); return sum(a * tone(f * m, d) for m, a in [(1, 1), (2.3, 0.6), (3.9, 0.4), (5.7, 0.2)]) * env(n, 0.001, 0.12) + 0.3 * hpf(N(d), 3000) * env(n, 0.001, 0.01)
def chirp_cricket(d=0.9):
    n = int(d * SR); t = np.arange(n) / SR; car = np.sin(2 * np.pi * 4300 * t); gate = (np.sin(2 * np.pi * 30 * t) > 0) * ((t % 0.3) < 0.12); return car * gate * 0.6
def slide_whistle(f0, f1, d): n = int(d * SR); t = np.arange(n) / SR; f = f0 + (f1 - f0) * (t / d) ** 1.3; s = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.006 * np.sin(2 * np.pi * 6 * t))) / SR); return (s + 0.15 * bp(N(d), 1000, 4000)) * np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.08)
def rustle(d=0.5): n = int(d * SR); x = hpf(N(d), 2500) * (0.4 + 0.6 * np.abs(np.sin(np.linspace(0, 9, n)))) ** 2; return x * np.sin(np.pi * np.linspace(0, 1, n))
def step(): d = 0.12; n = int(d * SR); return lpf(N(d), 1200) * env(n, 0.002, 0.025) + 0.5 * thud(110, 0.12)
def scrub(d):
    n = int(d * SR); t = np.arange(n) / SR; strokes = np.abs(np.sin(2 * np.pi * (10.5 / (2 * np.pi)) * t * np.pi)) ** 0.6; return bp(N(d), 700, 3200) * (0.3 + 0.7 * strokes) * np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.1)
def drip(f): d = 0.25; n = int(d * SR); return sweep(f, f * 2.4, d) * env(n, 0.001, 0.04)
def chime(f, d=2.0): return ding(f, d) * 0.6 + ding(f * 1.5, d) * 0.35 + ding(f * 2, d) * 0.2
def sparkle(d=0.8):
    s = np.zeros(int(d * SR))
    for k in range(9): i = int(rng.uniform(0, d - 0.2) * SR); f = rng.uniform(2200, 4200); b = tone(f, 0.2) * env(int(0.2 * SR), 0.001, 0.05); s[i:i + len(b)] += b * rng.uniform(0.4, 1)
    return s


def bubpop(f=1800, a=1.0):  # crisp bubble-wrap pop: sharp click + short airy burst
    d = 0.09; n = int(d * SR); return a * (hpf(N(d), 1500) * env(n, 0.0003, 0.006) * 1.6 + bp(N(d), f * 0.6, f * 1.8) * env(n, 0.0005, 0.018) + 0.4 * sweep(f * 0.5, f * 0.25, d) * env(n, 0.0005, 0.01))
def squeak(f=1400, d=0.14): n = int(d * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * np.cumsum(f * (1 + 0.5 * t / d) * (1 + 0.04 * np.sin(2 * np.pi * 40 * t))) / SR) * np.sin(np.pi * t / d) ** 2
def crinkle(d): n = int(d * SR); x = hpf(N(d), 2200) * (rng.random(n) > 0.985) * 3 + bp(N(d), 1500, 6000) * 0.25; return x * np.sin(np.pi * np.linspace(0, 1, n)) ** 0.7
def hiss(d): n = int(d * SR); return hpf(N(d), 3000) * np.linspace(1, 0, n) ** 2
def beep(f, d=0.12): n = int(d * SR); return tone(f, d) * np.minimum(1, np.arange(n) / SR / 0.004) * np.minimum(1, (d - np.arange(n) / SR) / 0.01)
def crash(d=0.9): n = int(d * SR); return S(thud(70, 0.6) * 1.4, metal(310, 0.8), metal(530, 0.6) * 0.7, hpf(N(d), 1800) * env(n, 0.001, 0.08) * 0.8)
def buzz(d): n = int(d * SR); t = np.arange(n) / SR; x = np.sign(np.sin(2 * np.pi * 120 * t)) * 0.3 + np.sin(2 * np.pi * 240 * t) * 0.4; return lpf(x, 1800) * np.minimum(1, t / 0.02) * np.minimum(1, (d - t) / 0.1)
def coin(f): d = 0.35; n = int(d * SR); return sum(a * tone(f * m, d) for m, a in [(1, 1), (2.7, 0.5), (4.1, 0.3)]) * env(n, 0.0005, 0.07)
def page(): d = 0.25; n = int(d * SR); return bp(N(d), 800, 5000) * env(n, 0.003, 0.05) * 1.2

fx = Mix(D, rt60=0.6)
fx.add(1.0, rustle(0.7) * 0.7, -12, -0.2, 0.05)                         # curtains smoothed on the bench
fx.add(3.25, whoosh(0.45, 1800, 400), -12, 0.3, 0.1)                     # lid swings down
fx.add(3.71, S(thud(95, 0.45), metal(240, 0.5) * 0.6), -2, 0.3, 0.15)    # PRESS SLAM on "sealed"
fx.add(3.78, hiss(1.0), -12, 0.3, 0.15)                                  # heat-seal hiss
for k in range(14): fx.add(5.84 + k * 0.11, squeak(1100 + 90 * (k % 5), 0.12), -14, -0.5 + k * 0.07, 0.05)   # bubbles inflate in a wave
fx.add(7.5, sparkle(0.6), -16, 0, 0.2)
fx.add(8.75, S(thud(150, 0.2), hpf(N(0.07), 1500) * env(int(0.07 * SR), 0.001, 0.012) * 2), -6, 0.2, 0.08)  # big red X stamp
fx.add(9.4, whoosh(0.6, 300, 2200), -12, 0, 0.2)                         # -> living room
fx.add(10.94, crinkle(0.5), -14, -0.2, 0.05); fx.add(11.47, crinkle(0.5), -14, 0.2, 0.05)
fx.add(13.46, slide_whistle(900, 300, 0.55), -18, 0, 0.12)               # "Nobody wanted it"
fx.add(14.2, whoosh(0.6, 300, 2000), -12, 0, 0.2)                        # -> greenhouse
fx.add(16.73, crinkle(1.2), -10, -0.2, 0.06)                             # wrap unrolls over the glass
fx.add(18.78, slide_whistle(800, 260, 0.6), -18, 0.1, 0.12)
fx.add(19.65, S(thud(180, 0.18), squish(0.12, 700) if 'squish' in globals() else thud(200, 0.1)), -8, 0.3, 0.1)  # tomato drops
fx.add(19.9, whoosh(0.6, 1200, 300), -14, 0, 0.2)                        # -> night garage
for s in np.arange(20.1, 22.8, 0.5): fx.add(s, tick(), -14, 0.4, 0.05)  # wall clock
for s in [20.7, 21.4, 22.1]: fx.add(s, page(), -10, -0.4, 0.08)          # calendar pages rip
fx.add(22.75, whoosh(0.5, 400, 2600), -10, 0, 0.2)                       # -> IBM dock
for k in range(10): fx.add(23.2 + k * 0.33, beep(1200 + 300 * (k % 3), 0.07) * 0.5, -22, -0.3, 0.1)   # computer blips
fx.add(26.1, S(beep(880, 0.15), beep(1320, 0.15)), -16, -0.3, 0.1)
fx.add(27.6, lpf(N(1.25), 300) * 0.9, -14, 0.4, 0.1)                     # forklift engine
fx.add(28.87, crash(), 0, 0.2, 0.2)                                      # BUMP into the 1401
fx.add(29.1, S(metal(1400, 0.4) * 0.4), -16, 0.2, 0.1)
for k, s in enumerate([29.45, 29.75, 30.05]): fx.add(s, step(), -14, -0.4 + 0.1 * k, 0.05)
fx.add(31.42, crinkle(1.4), -8, -0.2, 0.06)                              # roll out the wallpaper
fx.add(33.45, crinkle(0.8), -10, 0, 0.06)                                # wrap the machine
fx.add(34.33, S(thud(120, 0.3), chime(1047, 1.4) * 0.5), -8, 0, 0.3)     # "It worked"
fx.add(34.7, whoosh(0.6, 400, 2400), -12, 0, 0.2)                        # -> warehouse
fx.add(35.54, buzz(0.9), -16, 0, 0.15); fx.add(35.54, metal(1800, 0.2) * 0.4, -16, 0, 0.1)   # sign flickers on
for i in range(40): fx.add(37.3 + rng.uniform(0, 1.4), coin(rng.uniform(2400, 3600)), -18, rng.uniform(-0.7, 0.7), 0.15)  # coin shower
fx.add(38.6, whoosh(0.7, 1800, 400), -12, 0, 0.2)                        # back to the wallpaper
for i, s in enumerate([40.22, 40.95, 41.68]): fx.add(s, bubpop(1700 + 200 * i), -4, -0.15, 0.06)
fx.add(42.05, S(bubpop(1500, 1.4), thud(160, 0.12) * 0.4), 0, -0.15, 0.12)   # the big final POP
write_wav(f"{out}/fx.wav", fx.render(wet=0.8, peak=0.9))

amb = Mix(D, rt60=0.8)
for z0, z1, f in [(0, 9.8, 300), (9.45, 14.55, 380), (14.25, 20.25, 500), (22.8, 35.0, 250), (34.75, 38.95, 200), (38.65, 43.0, 380)]:
    d = z1 - z0; x = lpf(N(d), f) * 0.4; x *= np.minimum(1, np.linspace(0, d, len(x)) / 0.3) * np.minimum(1, (d - np.linspace(0, d, len(x))) / 0.3); amb.add(z0, x, -6, 0, 0.1)
amb.add(14.25, hpf(N(6.0), 4000) * (rng.random(int(6.0 * SR)) > 0.9993) * 2, -10, 0.4, 0.1)   # greenhouse birds-ish ticks
amb.add(19.95, chirp_cricket(3.0), -16, 0.5, 0.2)                        # night crickets
amb.add(22.8, lpf(N(12.2), 120) * 0.6, -4, 0, 0.1)                       # machine hum
write_wav(f"{out}/amb.wav", amb.render(wet=0.6, peak=0.9))

# music: warm 1950s-toy feel — plucked celesta-ish arpeggios + soft upright bass, minor turn for the soot/sinking part
bpm = 108; beat = 60 / bpm; mus = np.zeros(int(D * SR))
def pluck(f, d=0.5): n = int(d * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) + 0.1 * np.sin(6 * np.pi * f * t)) * np.exp(-t / 0.18) * np.minimum(1, t / 0.004)
def bass(f, d=0.5): n = int(d * SR); t = np.arange(n) / SR; return lpf(np.sin(2 * np.pi * f * t) + 0.4 * np.sin(4 * np.pi * f * t), 500) * np.exp(-t / 0.3) * np.minimum(1, t / 0.01)
nt = lambda m: 440 * 2 ** ((m - 69) / 12)
MAJ = [(60, [60, 64, 67, 72]), (65, [65, 69, 72, 77]), (67, [67, 71, 74, 79]), (60, [60, 64, 67, 72])]
MIN = [(57, [57, 60, 64, 69]), (53, [53, 57, 60, 65]), (52, [52, 55, 59, 64]), (57, [57, 60, 64, 69])]
t = 0.0; bar = 0
while t < D:
    prog = MIN if 13.2 <= t < 22.8 else MAJ; root, ch = prog[bar % 4]
    for b in range(4):
        tb = t + b * beat; i = int(tb * SR)
        if i >= len(mus): break
        y = bass(nt(root - 12 + (7 if b == 2 else 0)), beat * 0.95) * 0.7; mus[i:i + len(y)] += y[:len(mus) - i]
        for s in range(2):
            ts = tb + s * beat / 2; j = int(ts * SR); note = ch[(b * 2 + s) % 4] + 12; y = pluck(nt(note), 0.6) * 0.35
            if j < len(mus): mus[j:j + len(y)] += y[:len(mus) - j]
    t += 4 * beat; bar += 1
mus *= np.minimum(1, np.arange(len(mus)) / SR / 0.6); fade = int(1.2 * SR); mus[-fade:] *= np.linspace(1, 0, fade)
st = np.stack([mus, np.roll(mus, int(0.012 * SR))]); st /= np.max(np.abs(st)) * 1.12
write_wav(f"{out}/music.wav", st)
print("stems ok")

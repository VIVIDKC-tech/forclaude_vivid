"""PLAY-DOH sound design -> three stems (fx / amb / music), each tied to on-screen events (times from playdohAnim.js T + words.json).
usage: python3 -I sfx_playdoh.py <outdir>      (levels are set later against the voice by mix_playdoh.py)"""
import sys, os, numpy as np
from scipy.signal import butter, sosfilt
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfxlib import Mix, write_wav, SR
D = 44.3; out = sys.argv[1]; rng = np.random.default_rng(23)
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

fx = Mix(D, rt60=0.7)
# 0-4.3 hook: putty squishes while rolling; kids' chatter is ambience (below). 4.28 silence -> clock ticks in the quiet
for k in range(9): fx.add(0.15 + k * 0.48, squish(0.2, 700 + 90 * (k % 3)), -6, -0.25, 0.04)
for s in [4.6, 5.6, 6.6]: fx.add(s, tick(), -4, 0.4, 0.05)
fx.add(6.3, whoosh(0.6, 250, 1400), -10, 0, 0.2)                     # dive into the lump -> parlor
fx.add(6.7, scrub(1.95), -4, -0.2, 0.06)                             # scrub soot off wallpaper
fx.add(8.85, whoosh(0.6, 2200, 300), -6, 0.1, 0.2); fx.add(9.3, metal(380, 0.7), -10, 0, 0.18)  # through the grate
fx.add(10.25, lpf(N(0.9), 500) * env(int(0.9 * SR), 0.03, 0.35) * 2.5, -4, 0, 0.25)            # furnace whoomp
fx.add(11.15, whoosh(0.55, 300, 2400), -8, -0.1, 0.2)
fx.add(12.45, ding(1568, 1.2), -10, 0.35, 0.3)                       # shop door bell
fx.add(14.6, S(metal(1250, 0.25) * 0.5, ding(2093, 1.0) * 0.8), -8, -0.3, 0.15)  # register "sold"
fx.add(15.4, rustle(0.5) * 0.6, -14, 0.2, 0.05)
fx.add(16.95, metal(260, 0.5), -8, -0.3, 0.12); fx.add(17.2, hpf(N(1.0), 3500) * np.linspace(1, 0, int(SR)) ** 2, -18, -0.3, 0.1)  # radiator clank + hiss
fx.add(18.3, sparkle(0.8), -12, 0.1, 0.3)                            # soot vanishes
fx.add(19.6, chirp_cricket(1.0), -18, 0.5, 0.2)                      # empty shop: crickets
fx.add(21.35, slide_whistle(1300, 260, 0.65), -14, 0, 0.15)          # business sinking
fx.add(22.0, rustle(0.6), -10, -0.2, 0.05); fx.add(24.75, rustle(0.4), -12, -0.2, 0.05)
for k, s in enumerate([24.78, 24.98, 25.18, 25.36]): fx.add(s, step(), -12, -0.3 + 0.1 * k, 0.05)
fx.add(25.69, S(thud(90, 0.4), squish(0.25, 600)), -2, -0.2, 0.12)     # SPLAT on the table
for i in range(3): fx.add(26.12 + 0.08 * i, squish(0.15, 900 + 120 * i), -10, -0.3 + 0.3 * i, 0.05)
for i in range(3): fx.add(27.04 + 0.13 * i, pop(700 + 80 * i), -10, -0.3 + 0.3 * i, 0.08)
for i in range(3): fx.add(27.71 + 0.13 * i, pop(520 + 60 * i), -10, -0.3 + 0.3 * i, 0.08)
for i in range(12): fx.add(28.3 + 0.07 * i, ding(2600 + 180 * (i % 4), 0.4) * 0.5, -20, 0.3, 0.2)  # ornaments jingle on
for i in range(4): fx.add(30.95 + 0.09 * i, tick() * 0.8, -12, -0.4, 0.03)   # Kay dials
fx.add(32.05, ding(1760, 0.35), -14, 0.3, 0.1); fx.add(32.4, metal(900, 0.2) * 0.4, -16, 0.3, 0.05)
fx.add(33.6, bp(N(0.6), 300, 1400) * np.abs(np.sin(np.linspace(0, 40, int(0.6 * SR)))) * 0.8, -12, 0.2, 0.05)  # bottle slosh
fx.add(34.3, whoosh(0.4, 400, 2600), -10, -0.2, 0.15); fx.add(35.21, thud(140, 0.3) + metal(700, 0.3) * 0.4, -10, -0.4, 0.2)
for i, f in enumerate([600, 760, 950]): fx.add(35.05 + 0.28 * i - 0.02, drip(f), -8, -0.2 + 0.2 * i, 0.12)
fx.add(36.45, S(thud(160, 0.2), hpf(N(0.06), 1500) * env(int(0.06 * SR), 0.001, 0.01) * 2), -6, 0.1, 0.08)   # label slap
fx.add(37.1, S(sparkle(0.9), chime(1047, 1.5) * 0.5), -8, 0, 0.35)    # 1956 reveal
fx.add(38.6, whoosh(0.9, 500, 1800), -14, 0.2, 0.15)
fx.add(39.4, whoosh(0.5, 1800, 400), -14, 0, 0.2)
for k in range(10): fx.add(39.7 + k * 0.42 + rng.uniform(0, 0.1), squish(0.16, 800 + 150 * (k % 4)), -11, rng.uniform(-0.6, 0.6), 0.05)
fx.add(43.5, whoosh(0.8, 300, 2000), -12, 0, 0.25); fx.add(43.9, chime(784, 2.2), -10, 0, 0.4)
write_wav(f"{out}/fx.wav", fx.render(wet=0.8, peak=0.9))

amb = Mix(D, rt60=0.9)
# classroom chatter murmur (stops dead at 4.28 "goes quiet"), kid giggles at the finale; furnace roar; parlor clock-room tone
def murmur(d): n = int(d * SR); t = np.arange(n) / SR; v = sum(bp(N(d), f * 0.8, f * 1.3) * (0.5 + 0.5 * np.sin(2 * np.pi * r * t + p)) ** 2 for f, r, p in [(380, 3.1, 0), (520, 4.3, 1), (700, 2.7, 2), (900, 5.1, 3)]); return v
m = murmur(4.3); m[-int(0.05 * SR):] *= np.linspace(1, 0, int(0.05 * SR)); amb.add(0.0, m, 0, 0, 0.25)
amb.add(25.75, murmur(0.6) * np.linspace(1, 0, int(0.6 * SR)), 0, 0, 0.3)
amb.add(26.4, murmur(4.4) * 0.5, -4, 0, 0.3); amb.add(39.6, murmur(4.7), 0, 0, 0.3)
roar = lpf(N(3.8), 220, 3) * (1 + 0.4 * np.sin(np.linspace(0, 40, int(3.8 * SR)))) + 0.25 * hpf(N(3.8), 2500) * (rng.random(int(3.8 * SR)) > 0.9995) * 8
roar *= np.minimum(1, np.linspace(0, 3.8, len(roar)) / 0.4) * np.minimum(1, (3.8 - np.linspace(0, 3.8, len(roar))) / 0.6); amb.add(8.8, roar, 4, 0, 0.2)
for z0, z1 in [(12.35, 16.3), (19.2, 22.15), (32.2, 39.75)]: d = z1 - z0; amb.add(z0, lpf(N(d), 400) * 0.35, -6, 0, 0.1)   # shop room tone
write_wav(f"{out}/amb.wav", amb.render(wet=0.6, peak=0.9))

# music: warm 1950s-toy feel — plucked celesta-ish arpeggios + soft upright bass, minor turn for the soot/sinking part
bpm = 104; beat = 60 / bpm; mus = np.zeros(int(D * SR))
def pluck(f, d=0.5): n = int(d * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) + 0.1 * np.sin(6 * np.pi * f * t)) * np.exp(-t / 0.18) * np.minimum(1, t / 0.004)
def bass(f, d=0.5): n = int(d * SR); t = np.arange(n) / SR; return lpf(np.sin(2 * np.pi * f * t) + 0.4 * np.sin(4 * np.pi * f * t), 500) * np.exp(-t / 0.3) * np.minimum(1, t / 0.01)
nt = lambda m: 440 * 2 ** ((m - 69) / 12)
MAJ = [(60, [60, 64, 67, 72]), (65, [65, 69, 72, 77]), (67, [67, 71, 74, 79]), (60, [60, 64, 67, 72])]
MIN = [(57, [57, 60, 64, 69]), (53, [53, 57, 60, 65]), (52, [52, 55, 59, 64]), (57, [57, 60, 64, 69])]
t = 0.0; bar = 0
while t < D:
    prog = MIN if 8.7 <= t < 22.0 else MAJ; root, ch = prog[bar % 4]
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

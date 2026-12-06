"""Procedural music bed + SFX for a blocky story reel (film.json 'sfx' and 'music').
Usage: python3 audio_blocky.py <slug>  -> out/<slug>/bed.wav (48 kHz stereo, no VO in it)
The music ducks under the VO (read-only envelope of films/<slug>/vo.wav) and hard-cuts on music.mute."""
import json, sys, wave
from pathlib import Path
import numpy as np

SR = 48000
root = Path(__file__).parent
slug = sys.argv[1]
film = json.loads((root / 'films' / slug / 'film.json').read_text())
DUR = film['duration']; N = int(DUR * SR)
rng = np.random.default_rng(11)

def t_(d): return np.arange(int(d * SR)) / SR
def noise(d): return rng.standard_normal(int(d * SR))
def band(x, lo=0, hi=None, soft=0.15):
    """FFT band-pass, Butterworth-shaped magnitude (smaller soft = steeper)."""
    n = max(1, round(0.3 / soft))
    X = np.fft.rfft(x); f = np.maximum(np.fft.rfftfreq(len(x), 1 / SR), 1e-3); m = np.ones_like(f)
    if lo: m /= np.sqrt(1 + (lo / f) ** (2 * n))
    if hi: m /= np.sqrt(1 + (f / hi) ** (2 * n))
    return np.fft.irfft(X * m, len(x))
def adsr(n, a=0.005, r=0.1):
    e = np.ones(n); na = max(1, min(n, int(a * SR))); nr = max(1, min(n, int(r * SR)))
    e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr) ** 2; return e
def norm(x, peak): m = np.max(np.abs(x)) or 1; return x / m * peak
def sweep(f0, f1, d, shape='sin'):
    t = t_(d); f = f0 * (f1 / f0) ** (t / d); ph = 2 * np.pi * np.cumsum(f) / SR
    if shape == 'saw': return 2 * ((ph / (2 * np.pi)) % 1) - 1
    if shape == 'sq': return np.sign(np.sin(ph))
    return np.sin(ph)

# ---------------- SFX ----------------
def chant(d=0.7):
    out = np.zeros(int(d * SR)); t = t_(d)
    for v in range(14):
        f = rng.uniform(150, 260); vib = 1 + 0.02 * np.sin(2 * np.pi * rng.uniform(4, 7) * t)
        ph = 2 * np.pi * np.cumsum(f * vib) / SR; out += (2 * ((ph / (2 * np.pi)) % 1) - 1) * rng.uniform(0.5, 1)
    out = band(out, 350, 2400) + band(noise(d), 600, 3500) * 0.8
    return norm(out * adsr(len(out), 0.04, 0.35), 0.32)
def glitch():
    d = 0.35; out = np.zeros(int(d * SR)); pos = 0
    while pos < len(out):
        L = int(rng.uniform(0.012, 0.04) * SR); kind = rng.integers(3)
        seg = sweep(rng.uniform(200, 2000), rng.uniform(200, 4000), L / SR, 'sq') if kind else noise(L / SR)
        seg = np.round(seg * 4) / 4; L = min(L, len(seg), len(out) - pos); out[pos:pos + L] = seg[:L] * (rng.uniform(0.3, 1) if rng.random() > 0.2 else 0); pos += L
    return norm(band(out, 150, 7000), 0.22)
def creak():
    d = 0.7; t = t_(d); s = sweep(230, 140, d, 'saw') * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t))
    return norm(band(s, 200, 2200) * adsr(len(s), 0.05, 0.25), 0.2)
def ding():
    t = t_(1.4); s = sum(a * np.sin(2 * np.pi * 1318.5 * k * t) * np.exp(-dk * t) for k, a, dk in [(1, 1, 3), (2.76, .35, 6), (5.4, .15, 9)])
    return norm(s * adsr(len(s), 0.002, 0.2), 0.22)
def rumble(d=1.5):
    t = t_(d); s = band(noise(d), 0, 110) * 3 + np.sin(2 * np.pi * 38 * t) * 0.5 + band(noise(d), 0, 400) * 0.4
    e = np.minimum(t / 0.25, 1) * np.clip((d - t) / 0.6, 0, 1)
    return norm(s * e, 0.5)
def horn():
    d = 1.0; s = sweep(311, 300, d, 'saw') + sweep(370, 357, d, 'saw') * 0.9 + sweep(155, 150, d, 'saw') * 0.5
    return norm(band(s, 120, 2200) * adsr(int(d * SR), 0.02, 0.15), 0.42)
def boom():
    t = t_(0.9); s = sweep(130, 38, 0.9) * np.exp(-4.5 * t) + band(noise(0.9), 0, 3000) * np.exp(-40 * t) * 0.6
    return norm(s, 0.55)
def screech():
    d = 1.7; t = t_(d); s = band(noise(d), 1900, 2600, soft=0.05) * (0.75 + 0.25 * np.sin(2 * np.pi * 13 * t))
    s += sweep(2300, 1700, d) * 0.35 * (0.7 + 0.3 * np.sin(2 * np.pi * 9 * t))
    e = np.minimum(t / 0.05, 1) * np.clip((d - t) / 0.9, 0, 1)
    return norm(s * e, 0.3)
def window_motor():
    d = 1.1; t = t_(d); s = sweep(190, 240, d, 'saw') * (0.8 + 0.2 * np.sin(2 * np.pi * 40 * t))
    return norm(band(s, 150, 1500) * adsr(len(s), 0.05, 0.15), 0.13)
def sting():
    out = np.zeros(int(1.2 * SR))
    for i, f in enumerate([392.0, 587.3]):
        t = t_(0.35); s = (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(4 * np.pi * f * t)) * np.exp(-11 * t); o = int(i * 0.16 * SR); out[o:o + len(s)] += s
    w = sweep(700, 1400, 0.45) * adsr(int(0.45 * SR), 0.05, 0.2) * 0.45; o = int(0.4 * SR); out[o:o + len(w)] += w
    return norm(out, 0.25)
def crowd(d=3.5):
    t = t_(d); s = band(noise(d), 300, 3500) * (0.7 + 0.3 * np.sin(2 * np.pi * 3.1 * t) * np.sin(2 * np.pi * 1.7 * t))
    s += chant(d) * 0.6
    e = np.minimum(t / 0.3, 1) * np.clip((d - t) / 1.2, 0, 1)
    return norm(s * e, 0.22)
def swish():
    d = 0.32; t = t_(d); s = band(noise(d), 500, 4500) * np.sin(np.pi * t / d) ** 2
    return norm(s, 0.16)
SFX = {'chant': chant, 'glitch': glitch, 'creak': creak, 'ding': ding, 'rumble': rumble, 'horn': horn, 'boom': boom, 'screech': screech,
       'window': window_motor, 'sting': sting, 'crowd': crowd, 'swish': swish}

# ---------------- music: bouncy toy groove, C major, 124 BPM ----------------
BPM = 124; B = 60 / BPM
def mtof(m): return 440 * 2 ** ((m - 69) / 12)
def pluck(f, d=0.32, bright=1.0):
    t = t_(d); s = np.sin(2 * np.pi * f * t) + 0.5 * bright * np.sin(4 * np.pi * f * t) + 0.18 * bright * np.sin(2 * np.pi * 4.01 * f * t)
    return s * np.exp(-9 * t) * adsr(len(t), 0.003, 0.05)
def bassnote(f, d):
    t = t_(d); ph = 2 * np.pi * f * t; s = np.tanh(2.2 * np.sin(ph)) + 0.25 * np.sin(2 * ph)
    return s * np.exp(-3 * t) * adsr(len(t), 0.004, 0.04)
def kick():
    t = t_(0.28); return sweep(140, 45, 0.28) * np.exp(-11 * t)
def clap():
    s = band(noise(0.16), 900, 5000); t = t_(0.16); return s * np.exp(-22 * t)
def hat():
    s = band(noise(0.05), 6000, None); t = t_(0.05); return s * np.exp(-70 * t)
PROG = [(60, [60, 64, 67]), (57, [57, 60, 64]), (53, [53, 57, 60]), (55, [55, 59, 62])]  # C Am F G
MEL = [0, None, 2, 1, None, 2, 0, None]  # chord-tone index per 8th note (bar pattern)
def music_section(t0, t1, intensity, transpose=0):
    n0, n1 = int(t0 * SR), int(t1 * SR); out = np.zeros(n1 - n0)
    def put(x, t, g):
        i = int((t - t0) * SR)
        if 0 <= i < len(out): L = min(len(x), len(out) - i); out[i:i + L] += x[:L] * g
    bar = 0; t = t0
    while t < t1:
        root_, ch = PROG[bar % 4]
        for b in range(4):
            tb = t + b * B
            put(kick(), tb, 0.55 if (b % 2 == 0 or intensity > 1) else 0.0)
            if b % 2 == 1: put(clap(), tb, 0.22 + 0.1 * intensity)
            put(bassnote(mtof(root_ - 24 + transpose), B * 0.9), tb + (B / 2 if b % 2 else 0), 0.30)
            for e in range(2):
                put(hat(), tb + e * B / 2, 0.06 + 0.05 * intensity)
        for e, idx in enumerate(MEL if bar % 2 == 0 else MEL[::-1]):
            if idx is None: continue
            note = ch[idx] + 12 + transpose + (12 if (bar % 4 == 3 and e > 4) else 0)
            put(pluck(mtof(note), bright=0.8 + 0.2 * intensity), t + e * B / 2, 0.20)
        if intensity > 1:
            for e in range(8): put(pluck(mtof(ch[e % 3] + 24 + transpose), 0.12, 0.5), t + e * B / 2, 0.05)
        bar += 1; t += 4 * B
    return out

mute0, mute1 = film['music']['mute']
LINEUP = next(s['t0'] for s in film['shots'] if s['id'] == 's16-line-up')
music = np.zeros(N)
music[:int(LINEUP * SR)] += music_section(0, LINEUP, 1)[:int(LINEUP * SR)]
a = music_section(LINEUP, mute0, 2); music[int(LINEUP * SR):int(LINEUP * SR) + len(a)] += a
b = music_section(mute1, DUR, 1.6, transpose=2); i1 = int(mute1 * SR); music[i1:i1 + len(b)] += b[:N - i1]
fade = int(0.012 * SR); music[int(mute0 * SR):int(mute1 * SR)] = 0
music[int(mute0 * SR) - fade:int(mute0 * SR)] *= np.linspace(1, 0, fade)
music[-int(1.0 * SR):] *= np.linspace(1, 0, int(1.0 * SR))

# duck under the VO (read only)
with wave.open(str(root / 'films' / slug / film['vo']), 'rb') as w:
    vsr, vn, vch, vw = w.getframerate(), w.getnframes(), w.getnchannels(), w.getsampwidth()
    vo = np.frombuffer(w.readframes(vn), dtype=np.int16 if vw == 2 else np.int32).astype(np.float64)
vo = vo.reshape(-1, vch).mean(1) / (32768 if vw == 2 else 2 ** 31)
hop = vsr // 100; rms = np.sqrt(np.convolve(vo ** 2, np.ones(hop) / hop, 'same'))[::hop]
act = (rms > 0.02).astype(float); k = np.ones(25) / 25; act = np.clip(np.convolve(act, k, 'same') * 2, 0, 1)
tt = np.arange(N) / SR; duck = np.interp(tt, np.arange(len(act)) / 100, act, right=0)
music *= 10 ** ((film['music'].get('gainDb', -6) - 7 * duck) / 20)

fx = np.zeros(N)
for e in film['sfx']:
    fn = SFX[e['type']]; x = fn(e['dur']) if 'dur' in e and e['type'] in ('rumble', 'crowd') else fn()
    i = int(e['at'] * SR); L = min(len(x), N - i); fx[i:i + L] += x[:L]

mix = music * 0.9 + fx
# gentle stereo: music slightly wide, fx centred
L_ = mix + np.roll(music, 240) * 0.05; R_ = mix - np.roll(music, 240) * 0.05
st = np.stack([L_, R_], 1); st = st / max(1.0, np.max(np.abs(st)) / 0.95)
out = root / 'out' / slug / 'bed.wav'; out.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(out), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())
print('wrote', out, round(N / SR, 2), 's')

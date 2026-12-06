"""Procedural SFX + underscore for a film.json (no downloaded audio).
Usage: python3 audio.py <slug>  -> out/<slug>/mix.wav
The music ducks 4 dB while caption words are on screen (stand-in for the VO).
"""
import json, sys, wave
from pathlib import Path
import numpy as np

SR = 48000
root = Path(__file__).parent
slug = sys.argv[1] if len(sys.argv) > 1 else 'train-sorry'
film = json.loads((root / 'films' / slug / 'film.json').read_text())
N = int(film['duration'] * SR)
rng = np.random.default_rng(7)

def t_(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, r=0.2):
    e = np.ones(n); na = max(1, int(a * SR)); nr = min(n, int(r * SR))
    e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr) ** 2
    return e
def tone(f, d, harm=(1, .4, .2), decay=4.0):
    t = t_(d); s = sum(a * np.sin(2 * np.pi * f * (i + 1) * t) for i, a in enumerate(harm))
    return s * np.exp(-decay * t)
def lowpass(x, k):
    a = np.exp(-2 * np.pi * k / SR); y = np.zeros_like(x); acc = 0.0
    for i, v in enumerate(x): acc = (1 - a) * v + a * acc; y[i] = acc
    return y
def noise(d): return rng.standard_normal(int(d * SR))

def chime():  # three-note platform jingle
    out = np.zeros(int(1.6 * SR))
    for i, f in enumerate([659.3, 830.6, 987.8]):
        s = tone(f, 1.0, (1, .25, .08), 3.0) * 0.5; o = int(i * 0.18 * SR); out[o:o + len(s)] += s
    return out * 0.5
def rumble(d):
    t = t_(d); x = lowpass(noise(d), 120) * 6
    clack = np.zeros_like(t)
    for k in np.arange(0.3, d, 0.55): i = int(k * SR); c = tone(90, 0.12, (1, .5), 30) ; clack[i:i + len(c)] += c[:len(clack) - i]
    e = np.minimum(t / 0.6, 1) * np.clip((d - t) / 1.5, 0, 1)
    return (x + clack * 0.6) * e * 0.35
def whoosh(d=0.45, up=True):
    t = t_(d); x = noise(d); x = x - lowpass(x, 400); x = lowpass(x, 2500)
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    return x * e * 0.35
def beep():
    out = np.zeros(int(1.4 * SR))
    for k in range(4):
        s = np.sign(np.sin(2 * np.pi * 1760 * t_(0.08))) * env(int(0.08 * SR), .002, .03) * 0.12
        o = int(k * 0.44 * SR); out[o:o + len(s)] += s
    return out
def pop():
    t = t_(0.12); f = 900 * np.exp(-30 * t) + 200
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-25 * t) * 0.5
def alarm():
    out = np.zeros(int(0.9 * SR))
    for k in range(3):
        f = 880 if k % 2 == 0 else 698
        s = (np.sin(2 * np.pi * f * t_(0.22)) + 0.3 * np.sin(2 * np.pi * 2 * f * t_(0.22))) * env(int(0.22 * SR), .005, .05) * 0.22
        o = int(k * 0.28 * SR); out[o:o + len(s)] += s
    return out
def thud():
    t = t_(0.35); return np.sin(2 * np.pi * (70 + 60 * np.exp(-20 * t)) * t) * np.exp(-12 * t) * 0.9 + lowpass(noise(0.35), 300) * np.exp(-30 * t) * 2
def stamp():
    t = t_(0.6); return np.sin(2 * np.pi * 55 * t) * np.exp(-6 * t) * 0.8 + lowpass(noise(0.6), 500) * np.exp(-18 * t) * 3

def hum(d=2.0):
    t = t_(d); s = np.sin(2 * np.pi * 120 * t) * 0.6 + np.sin(2 * np.pi * 240 * t) * 0.25 + np.sin(2 * np.pi * 360 * t) * 0.1
    s *= 0.8 + 0.2 * np.sin(2 * np.pi * 7.5 * t)
    e = np.minimum(t / 0.3, 1) * np.clip((d - t) / 0.4, 0, 1)
    return s * e * 0.16
def squelch():
    t = t_(0.35); f = 260 * np.exp(-5 * t) + 90
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.6 + lowpass(noise(0.35), 900) * 1.5) * np.exp(-9 * t) * 0.45
def popcorn(d=2.0):
    out = np.zeros(int(d * SR)); r = np.random.default_rng(5); tt = 0.05
    while tt < d - 0.1:
        p = pop() * r.uniform(0.4, 1.0); i = int(tt * SR); n = min(len(p), len(out) - i); out[i:i + n] += p[:n]
        tt += r.exponential(0.07 if tt > 0.3 else 0.15)
    return out * 0.8
def rattle(d=1.2):
    t = t_(d); clicks = (np.sin(2 * np.pi * 28 * t * (1 + t)) > 0.92).astype(float)
    return lowpass(clicks * noise(d), 3000) * 3 * np.minimum(t / d + 0.3, 1) * 0.35
def splat():
    t = t_(0.5); return (lowpass(noise(0.5), 1400) * 3 * np.exp(-14 * t) + np.sin(2 * np.pi * (180 * np.exp(-8 * t) + 60) * t) * np.exp(-10 * t)) * 0.6
def clang():
    t = t_(1.2); s = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-k * t) for f, a, k in [(420, 1, 5), (1130, .6, 7), (2210, .35, 9), (3170, .2, 12)])
    return (s + lowpass(noise(1.2), 4000) * np.exp(-40 * t) * 2) * 0.35
def ding():
    t = t_(1.8); s = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-k * t) for f, a, k in [(1568, 1, 2.2), (3136, .3, 4), (4704, .12, 6)])
    return s * 0.45

def jet(d=3.0):  # airliner pass: roaring low noise + whine, swelling and fading
    t = t_(d); n = lowpass(noise(d), 700) * 1.6 + lowpass(noise(d), 2500) * 0.4
    wh = np.sin(2 * np.pi * (2400 + 300 * t / d) * t) * 0.05
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.7
    return (n + wh) * e * 0.5
def cabin(d=5.0):  # continuous cabin drone (keeps a bed under everything)
    t = t_(d); n = lowpass(noise(d), 260) * 1.8 + np.sin(2 * np.pi * 110 * t) * 0.04
    return n * np.clip(t / 0.3, 0, 1) * np.clip((d - t) / 0.3, 0, 1) * 0.35
def crack():
    t = t_(1.0); s = noise(1.0) * np.exp(-30 * t) * 1.2
    for k in range(6): o = int((0.05 + k * 0.07) * SR); m = min(len(s) - o, int(0.03 * SR)); s[o:o + m] += noise(0.03)[:m] * np.exp(-np.arange(m) / (0.005 * SR)) * (1.2 - k * 0.15)
    creak = np.sin(2 * np.pi * (180 + 90 * np.sin(6 * t)) * t) * np.exp(-3 * t) * 0.25
    return (s + creak) * 0.5
def tap():
    s = np.zeros(int(0.5 * SR))
    for o in (0.0, 0.16):
        tt = t_(0.08); k = np.sin(2 * np.pi * 900 * tt) * np.exp(-60 * tt) + lowpass(noise(0.08), 3000) * np.exp(-80 * tt)
        a = int(o * SR); s[a:a + len(k)] += k * 0.5
    return s

SFX = {'jet': jet, 'cabin': cabin, 'crack': crack, 'tap': tap, 'hum': hum, 'squelch': squelch, 'popcorn': popcorn, 'rattle': rattle, 'splat': splat, 'clang': clang, 'ding': ding, 'chime': chime, 'rumble': rumble, 'whoosh': whoosh, 'whooshDown': lambda: whoosh(0.5, False),
       'beep': beep, 'pop': pop, 'alarm': alarm, 'thud': thud, 'stamp': stamp}

sfx = np.zeros(N); beds = np.zeros(N)  # beds = continuous ambience (jet, cabin drone...), mixed under the voice separately
BEDS = {'jet', 'cabin', 'hum', 'rattle', 'rumble', 'popcorn'}
for e in film['sfx']:
    s = SFX[e['type']](e['dur']) if 'dur' in e else SFX[e['type']]()
    s = s * e.get('gain', 1.0)
    o = int(e['at'] * SR); n = min(len(s), N - o)
    (beds if (e['type'] in BEDS and film.get('look') != 'classic') else sfx)[o:o + n] += s[:n]

# Underscore: light pizzicato pluck pattern, 112 BPM, curious minor-ish
bpm = 112; beat = 60 / bpm
notes = [57, 64, 60, 64, 55, 64, 59, 64, 57, 64, 60, 67, 62, 65, 64, 60]
mus = np.zeros(N)
k = 0; tt = 0.0
while tt < film['duration'] - 0.6:
    m = notes[k % len(notes)]; f = 440 * 2 ** ((m - 69) / 12)
    s = tone(f, 0.5, (1, .35, .15, .05), 9) * 0.22
    if k % 4 == 0: s += tone(f / 2, 0.5, (1, .2), 6) * 0.18
    o = int(tt * SR); n = min(len(s), N - o); mus[o:o + n] += s[:n]
    tt += beat / 2; k += 1
# swell on the button, then cut to the stamp
tm = np.arange(N) / SR
sw, me = film.get('musicSwellAt', 8.2), film.get('musicEndAt', 9.8)
mus *= np.where(tm > sw, 1.25, 1.0) * np.clip((me - tm) / 0.3, 0, 1)
# duck 4 dB under words
duck = np.ones(N)
for w in film['words']:
    a, b = int(w['t0'] * SR), int(min(w['t1'] + 0.1, film['duration']) * SR); duck[a:b] = 10 ** (-4 / 20)
duck = lowpass(duck, 8)
vo_path = root / 'films' / slug / (film.get('vo') or 'vo.wav')
if film.get('vo') and vo_path.exists():
    import subprocess
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(vo_path), '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True).stdout
    vo = np.frombuffer(raw, '<i2').astype(np.float64) / 32768
    vo = vo / (np.max(np.abs(vo)) + 1e-9)
    v = np.zeros(N); v[:min(N, len(vo))] = vo[:N]
    if film.get('look') == 'classic':
        # narrator on top: music about -20 dB under VO peaks, ducked a further 4 dB under words; SFX about -9 dB
        bed = sfx * 0.35 + mus * duck * 0.16
        mix = v * 0.9 + bed
    else:
        # Voice first. Every layer is set by measured level against the voice during speech, not by peak:
        #   ambience beds -24 dB (ducked a further 10 dB under words), music -26 dB, effect hits -12 dB (ducked 5 dB under words).
        def rms(x, m=None): x = x[m] if m is not None else x; return np.sqrt(np.mean(x ** 2)) + 1e-12
        speech = np.zeros(N, bool)
        for w in film['words']: speech[int(w['t0'] * SR):int(min(w['t1'], film['duration']) * SR)] = True
        # even out the voice itself (gentle 3:1 above -20 dBFS RMS, 30 ms window)
        env_ = np.sqrt(np.convolve(v ** 2, np.ones(int(0.03 * SR)) / int(0.03 * SR), 'same')) + 1e-9
        thr = 10 ** (-20 / 20) * np.max(env_); g = np.where(env_ > thr, (env_ / thr) ** (1 / 3 - 1), 1.0); v = v * lowpass(g, 30)
        vr = rms(v, speech)
        duckB = lowpass(np.where(speech, 10 ** (-10 / 20), 1.0), 8); duckH = lowpass(np.where(speech, 10 ** (-5 / 20), 1.0), 20)
        # continuous room tone so the mix never falls silent (P127: pause floor 15-19 dB under the voice)
        room = lowpass(rng.standard_normal(N), 300) + lowpass(rng.standard_normal(N), 1800) * 0.25
        beds = beds + room * (rms(beds, np.abs(beds) > 1e-6) / rms(room) * 0.5 if np.any(beds) else 1.0)
        def at_level(x, db, m=None): return x * (vr * 10 ** (db / 20) / rms(x, m if m is not None else np.abs(x) > 1e-6))
        b = at_level(beds, -17, ~speech) * duckB
        h = sfx.copy()
        if np.any(h):  # hits: level by their own peaks so no single hit pokes above the voice
            pk = np.max(np.abs(v)); h = h / (np.max(np.abs(h)) + 1e-9) * pk * 10 ** (-6 / 20) * duckH
        mu = at_level(mus, -24) * duck
        mix = v + b + h + mu
        on = lambda x: 20 * np.log10(rms(x, speech) / vr)
        print(f'levels during speech vs voice: ambience {on(b):.1f} dB, effects {on(h):.1f} dB, music {on(mu):.1f} dB; ambience in pauses {20 * np.log10(rms(b, ~speech) / vr):.1f} dB')
else:
    mix = sfx * 0.9 + mus * duck * 0.55
mix = mix / (np.max(np.abs(mix)) + 1e-9) * 10 ** (-3 / 20)
st = np.stack([mix, mix], 1)
out = root / 'out' / slug / 'mix.wav'
with wave.open(str(out), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype('<i2').tobytes())
print('wrote', out)
# Master to the Shorts loudness target (Rick's Clips about -14 LUFS, true peak -1.5) unless the film is 'classic'
if film.get('look') != 'classic':
    import subprocess
    norm = out.with_name('mix_norm.wav')
    import json as _j  # two-pass loudnorm: measure, then apply (single pass undershoots by about 1 LU)
    m = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(out), '-af', 'loudnorm=I=-14:TP=-1.5:LRA=7:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = _j.loads(m[m.rindex('{'):m.rindex('}') + 1])
    af = (f"loudnorm=I=-14:TP=-1.5:LRA=7:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
          f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(out), '-af', af, '-ar', '48000', str(norm)], check=True)
    print('wrote', norm, '(-14 LUFS)')

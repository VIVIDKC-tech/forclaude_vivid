"""sfxlib — studio-grade SFX bus for the Stick3D pack (numpy only).
Every event: de-clicked (fade in/out), panned (equal-power), sent to a stereo plate reverb, bus-compressed, soft-limited.
Usage:  m = Mix(duration_s);  m.add(t, mono_array, gain_db, pan=-1..1, send=0..1);  stereo = m.render()
        write_wav('sfx.wav', stereo)
"""
import numpy as np, wave
SR = 44100
rng = np.random.default_rng(5)

def lp(x, fc):
    # zero-phase-ish one-pole via FFT-free recursive filter (vectorised through lfilter-like loop in blocks)
    a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s = a * s + (1 - a) * x[i]; y[i] = s
    return y

def declick(x, fin=0.004, fout=0.010):
    x = x.copy(); n = len(x); a = min(int(fin * SR), n // 2); b = min(int(fout * SR), n // 2)
    if a: x[:a] *= np.linspace(0, 1, a) ** 1.5
    if b: x[-b:] *= np.linspace(1, 0, b) ** 1.5
    return x

def make_ir(rt60=0.9, pre=0.014, damp=5200, seed=0):
    r = np.random.default_rng(seed); n = int((rt60 + pre) * SR * 1.1); t = np.arange(n) / SR
    ir = r.standard_normal(n) * np.exp(-6.9 * np.maximum(0, t - pre) / rt60); ir[: int(pre * SR)] = 0
    # frequency-dependent decay: progressively darker tail
    ir = 0.55 * ir + 0.45 * lp(ir, damp); ir = lp(ir, damp)
    ir[:40] *= np.linspace(0, 1, 40)
    return ir / np.sqrt(np.sum(ir ** 2))

def fftconv(x, ir):
    n = len(x) + len(ir) - 1; N = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[:n]

def comp(x, thr_db=-14, ratio=2.2, att=0.008, rel=0.18):
    thr = 10 ** (thr_db / 20); env = np.empty(x.shape[-1]); e = 0.0
    a = np.exp(-1 / (att * SR)); r = np.exp(-1 / (rel * SR)); lvl = np.max(np.abs(x), axis=0) if x.ndim == 2 else np.abs(x)
    for i, v in enumerate(lvl):
        e = a * e + (1 - a) * v if v > e else r * e + (1 - r) * v; env[i] = e
    g = np.where(env > thr, (thr * (env / thr) ** (1 / ratio)) / np.maximum(env, 1e-9), 1.0)
    return x * g

def softclip(x, drive=1.0):
    return np.tanh(x * drive) / np.tanh(drive)

class Mix:
    def __init__(self, dur, rt60=0.9):
        self.n = int(dur * SR); self.dry = np.zeros((2, self.n)); self.send = np.zeros(self.n); self.rt60 = rt60
    def add(self, t, x, db=0.0, pan=0.0, send=0.12):
        x = declick(np.asarray(x, float)) * 10 ** (db / 20); i = int(t * SR); m = min(len(x), self.n - i)
        if m <= 0: return
        th = (pan + 1) * np.pi / 4; self.dry[0, i:i + m] += x[:m] * np.cos(th); self.dry[1, i:i + m] += x[:m] * np.sin(th)
        self.send[i:i + m] += x[:m] * send
    def render(self, wet=1.0, peak=0.9):
        wl = fftconv(self.send, make_ir(self.rt60, seed=1))[: self.n]; wr = fftconv(self.send, make_ir(self.rt60, seed=2))[: self.n]
        hp = lambda y: y - lp(y, 220)  # keep mud out of the reverb
        out = self.dry + wet * np.stack([hp(wl), hp(wr)])
        out = comp(out); out = softclip(out, 1.3)
        return out / np.max(np.abs(out)) * peak

def write_wav(path, st):
    w = wave.open(path, 'wb'); w.setnchannels(st.shape[0]); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st.T * 32767).astype(np.int16).tobytes()); w.close()

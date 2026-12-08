"""Voice-first mix (user rule: voice clearly over everything, NO full-mix compressor).
usage: python3 -I mix_playdoh.py <audioDir> <vo.wav> <words.json> <out.wav> [dur]
Stem levels are set from measured RMS *while words are spoken*: ambience -30 dB, effects -18 dB, music -24 dB vs the voice (his measured bed: 15-19 dB under).
Then one linear gain to -14 LUFS integrated and a true-peak limiter (-1.5 dBTP) — the limiter only catches peaks."""
import sys, json, subprocess, re, wave, numpy as np
from scipy.signal import butter, sosfiltfilt
SR = 44100
ad, vo, wj, outp = sys.argv[1:5]; D = float(sys.argv[5]) if len(sys.argv) > 5 else 44.3; n = int(D * SR)
def load(p, ch):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", str(ch), "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(float).reshape(-1, ch).T; o = np.zeros((ch, n)); m = min(n, x.shape[1]); o[:, :m] = x[:, :m]; return o
v = load(vo, 1)[0]; fx, amb, mus = load(f"{ad}/fx.wav", 2), load(f"{ad}/amb.wav", 2), load(f"{ad}/music.wav", 2)
words = json.load(open(wj)); speech = np.zeros(n, bool)
for w in words: speech[int(w["start"] * SR):int(w["end"] * SR)] = True
hp = butter(2, 80, "high", fs=SR, output="sos"); v = sosfiltfilt(hp, v)   # rumble out of the voice
def rms_db(x, mask): x = x if x.ndim == 1 else x.mean(0); return 10 * np.log10(np.mean(x[mask] ** 2) + 1e-12)
def active(x, thr_db=-45):  # 50 ms windows where a stem actually sounds
    m = x.mean(0) if x.ndim == 2 else x; w = int(0.05 * SR); k = len(m) // w; e = np.sqrt((m[:k * w].reshape(k, w) ** 2).mean(1)); pk = e.max() + 1e-12
    a = np.repeat(20 * np.log10(e / pk + 1e-12) > thr_db, w); o = np.zeros(len(m), bool); o[:len(a)] = a; return o
vdb = rms_db(v, speech)
# music ducks 4 dB under words (smoothed 120 ms), fills the gaps
duck = np.where(speech, 10 ** (-4 / 20), 1.0); sm = int(0.12 * SR); duck = np.convolve(duck, np.ones(sm) / sm, "same")
# genre levels (VIRAL-FORMULA §5), user-approved 2026-12-08
target = {"amb": -30, "fx": -18, "mus": -24}; stems = {"amb": amb, "fx": fx, "mus": mus * duck}; gains = {}
for k, x in stems.items():
    msk = speech & active(x); msk = msk if msk.sum() > SR * 0.3 else active(x)
    g = vdb + target[k] - rms_db(x, msk); gains[k] = g; stems[k] = x * 10 ** (g / 20)
mix = np.stack([v, v]) * 0.7071 + stems["amb"] + stems["fx"] + stems["mus"]
def wr(p, st):
    w = wave.open(p, "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(st, -1, 1).T * 32767).astype(np.int16).tobytes()); w.close()
tmp = outp + ".pre.wav"; mix /= np.max(np.abs(mix)) * 1.05; wr(tmp, mix)
I = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr)[-1])
gain = -13.3 - I  # limiter shaves ~0.5 dB on peaks
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", f"volume={gain:.2f}dB,alimiter=limit=0.84:attack=2:release=60:level=false", "-ar", str(SR), outp], check=True)
rep = subprocess.run(["ffmpeg", "-hide_banner", "-i", outp, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
print("voice RMS in speech: %.1f dBFS (pre-gain)" % vdb)
for k in gains:
    x = stems[k]; msk = speech & active(x); print(f"{k:4s} vs voice during words: {rms_db(x, msk if msk.sum() > SR * 0.3 else active(x)) - vdb:+.1f} dB (target {target[k]})")
print("linear gain to -14:", round(gain, 2), "dB"); print("\n".join(l.strip() for l in rep.splitlines()[-12:] if re.search(r"I:|LRA:|Peak:", l)))

"""Make vo.wav from vo_original.wav (never modified): cut lead/tail silence, squeeze gaps > 0.2 s to 0.12 s.
Writes gaps.json mapping (orig_t -> new_t) so timings can be traced back."""
import wave, json, numpy as np
w = wave.open('vo_original.wav'); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float64); w.close()
hop = sr // 100; rms = np.sqrt(np.convolve(x ** 2, np.ones(hop) / hop, 'same'))[::hop]
db = 20 * np.log10(rms / 32768 + 1e-9); loud = db > -38
runs, i = [], 0
while i < len(loud):
    if not loud[i]:
        j = i
        while j < len(loud) and not loud[j]: j += 1
        runs.append((i / 100, j / 100)); i = j
    else: i += 1
KEEP, FADE = 0.12, int(0.008 * sr)
segs, cuts, pos = [], [], 0.0
for a, b in runs:
    lead, tail = a == 0, b >= len(loud) / 100 - 0.01
    if not (lead or tail) and b - a <= 0.2: continue
    keep = 0.06 if lead else (0.25 if tail else KEEP)
    if lead: c0, c1 = 0.0, b - keep
    elif tail: c0, c1 = a + keep, len(x) / sr
    else: c0, c1 = a + keep / 2, b - keep / 2
    if c1 - c0 > 0.01: cuts.append((c0, c1))
out, last = [], 0
for c0, c1 in cuts:
    s0, s1 = int(c0 * sr), int(c1 * sr)
    seg = x[last:s0].copy()
    if len(seg) > 2 * FADE: seg[-FADE:] *= np.linspace(1, 0, FADE); 
    if last > 0 and len(seg) > 2 * FADE: seg[:FADE] *= np.linspace(0, 1, FADE)
    out.append(seg); last = s1
seg = x[last:].copy(); out.append(seg)
y = np.concatenate(out)
o = wave.open('vo.wav', 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(sr); o.writeframes(y.astype(np.int16).tobytes()); o.close()
json.dump(cuts, open('cuts.json', 'w'))
print(len(cuts), 'cuts', round(len(x) / sr, 2), '->', round(len(y) / sr, 2), 's')

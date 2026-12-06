"""Builds vo.wav from the user's two takes: hook (vo_hook_raw.wav) + body (vo_raw.wav).
Hook gain-matched to the body, every pause over 0.2 s shortened to 0.12 s (no dead air). Raw takes are never modified."""
import subprocess, numpy as np, wave
from pathlib import Path
d = Path(__file__).parent; SR = 24000
def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(d / p), '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, '<i2').astype(np.float64) / 32768
hook, body = load('vo_hook_raw.wav') * 10 ** (-2.9 / 20), load('vo_raw.wav')
x = np.concatenate([hook, np.zeros(int(0.2 * SR)), body])
win = int(0.02 * SR)
rms = np.sqrt(np.convolve(x ** 2, np.ones(win) / win, 'same'))
quiet = 20 * np.log10(rms + 1e-9) < -35 - 20 * np.log10(1 / (np.max(np.abs(x)) + 1e-9))
out, i, n, KEEP, MAXP = [], 0, len(x), int(0.12 * SR), int(0.2 * SR)
cut = 0.0
while i < n:
    if quiet[i]:
        j = i
        while j < n and quiet[j]: j += 1
        seg = x[i:j]
        if j - i > MAXP and i > 0 and j < n:  # interior pause: keep 60 ms each side
            h = KEEP // 2; f = np.linspace(1, 0, h)
            out.append(np.concatenate([seg[:h] * f, seg[-h:] * f[::-1]])); cut += (j - i - KEEP) / SR
        elif i == 0: out.append(seg[-int(0.05 * SR):])
        elif j >= n: out.append(seg[:int(0.25 * SR)])
        else: out.append(seg)
        i = j
    else:
        j = i
        while j < n and not quiet[j]: j += 1
        out.append(x[i:j]); i = j
y = np.concatenate(out)
# 5 % faster, pitch kept (Rick's Clips narrate at 3.3-3.9 words per second inside shots)
import tempfile, os
tmp = tempfile.mktemp(suffix='.wav')
with wave.open(tmp, 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', tmp, '-af', 'atempo=1.05', '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True).stdout
os.remove(tmp); y = np.frombuffer(raw, '<i2').astype(np.float64) / 32768
with wave.open(str(d / 'vo.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
print(f'vo.wav {len(y) / SR:.2f} s (removed {cut:.2f} s of pauses)')

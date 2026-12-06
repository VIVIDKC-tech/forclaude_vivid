"""Clean the user's voiceover takes into films/<slug>/vo.wav (house style: no dead air, Rick's Clips pace).

Usage: python3 tools/make_vo.py <slug> take1.wav [take2.wav ...] [--tempo 1.05]
  Takes are joined in the order given, e.g. a re-recorded hook first, then the body.
  Each take is gain-matched to the longest take by RMS.
  Every pause over 0.2 s is shortened to 0.12 s; head and tail silence are trimmed.
  The result is sped up by --tempo with pitch kept (default 1.05, which brings a normal read to 3.3-3.9 words/s).
  The raw takes are copied into the film folder as vo_raw_N.wav and are never modified."""
import sys, subprocess, shutil, wave, tempfile, os, numpy as np
from pathlib import Path
args = sys.argv[1:]; tempo = 1.05
if '--tempo' in args: i = args.index('--tempo'); tempo = float(args[i + 1]); del args[i:i + 2]
slug, takes = args[0], args[1:]
d = Path(__file__).resolve().parent.parent / 'films' / slug; d.mkdir(parents=True, exist_ok=True); SR = 24000
def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, '<i2').astype(np.float64) / 32768
xs = []
for n, t in enumerate(takes):
    dst = d / f'vo_raw_{n + 1}.wav'
    if Path(t).resolve() != dst.resolve(): shutil.copyfile(t, dst)
    xs.append(load(dst))
rms = lambda a: np.sqrt(np.mean(a[np.abs(a) > 0.01] ** 2)) + 1e-9
ref = rms(max(xs, key=len)); xs = [a * ref / rms(a) for a in xs]
x = np.concatenate([np.concatenate([a, np.zeros(int(0.2 * SR))]) for a in xs])
win = int(0.02 * SR); env = np.sqrt(np.convolve(x ** 2, np.ones(win) / win, 'same'))
quiet = 20 * np.log10(env + 1e-9) < 20 * np.log10(np.max(np.abs(x)) + 1e-9) - 35
out, i, n, KEEP, MAXP, cut = [], 0, len(x), int(0.12 * SR), int(0.2 * SR), 0.0
while i < n:
    j = i
    while j < n and quiet[j] == quiet[i]: j += 1
    seg = x[i:j]
    if quiet[i]:
        if i == 0: seg = seg[-int(0.05 * SR):]
        elif j >= n: seg = seg[:int(0.2 * SR)]
        elif j - i > MAXP: h = KEEP // 2; f = np.linspace(1, 0, h); seg = np.concatenate([seg[:h] * f, seg[-h:] * f[::-1]]); cut += (j - i - KEEP) / SR
    out.append(seg); i = j
y = np.concatenate(out)
tmp = tempfile.mktemp(suffix='.wav')
with wave.open(tmp, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', f'atempo={tempo}', '-ac', '1', '-ar', str(SR), str(d / 'vo.wav')], check=True); os.remove(tmp)
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(d / 'vo.wav')], capture_output=True, text=True).stdout)
print(f'{d / "vo.wav"}: {dur:.2f} s (cut {cut:.2f} s of pauses, tempo x{tempo})')

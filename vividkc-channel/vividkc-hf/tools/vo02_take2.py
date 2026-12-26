"""#02 VO, take 2: KC re-recorded the whole thing on his desk mic and edited it in Audacity (DEVLOG1.aup3).

    python3 tools/vo02_take2.py   -> assets/voice/vo02.wav (+ vo02.words.json)

The .aup3 was rendered to 02raw/devlog1_take2.wav (44.1 kHz). Only one edit here: a repeated "a cabin," at 105.3 s.
His pauses are kept as recorded (they're natural, 0.6-1.1 s, and the long one before "Waiting is the horror" is a beat).
"""
import os
import subprocess
import numpy as np
import soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets/voice/02raw/devlog1_take2.wav")
OUT = os.path.join(ROOT, "assets/voice/vo02.wav")
CHAIN_SH = os.path.join(ROOT, "..", "kit", "tools", "voice_chain.sh")
CUTS = [(105.30, 106.30)]   # first "a cabin," (he said it twice)
LEAD = 0.3                  # silence before the first word

a, sr = sf.read(SRC)
keep, t = [], 0.0
for c0, c1 in CUTS:
    keep.append(a[int(t * sr):int(c0 * sr)])
    t = c1
keep.append(a[int(t * sr):])
x = np.concatenate(keep)
# trim leading silence to LEAD, keep 1 s tail
env = np.abs(x) > 10 ** (-50 / 20)
first = np.argmax(env)
x = np.concatenate([np.zeros(int(LEAD * sr)), x[first:]])
tmp = os.path.join(ROOT, "assets/voice/02raw/_take2_cut.wav")
sf.write(tmp, x, sr, subtype="PCM_24")

# noise sample: the quietest non-silent 50 ms frames
fr = x[: len(x) // 2205 * 2205].reshape(-1, 2205)
rms = np.sqrt((fr ** 2).mean(1))
nz = rms[rms > 1e-5]
pool = [f for f, r in zip(fr, rms) if 1e-5 < r < np.percentile(nz, 10)]
noise = os.path.join(ROOT, "assets/voice/02raw/_take2_noise.wav")
sf.write(noise, np.concatenate(pool[:80]), sr)

# desk mic: low-mids pile up (+14 dB at 200-400 Hz vs 800-1600 on this take), presence is already fine
env_vars = dict(os.environ,
                VC_EQ="equalizer=f=260:t=q:w=1.4:g=-6,equalizer=f=4200:t=q:w=0.8:g=3,highshelf=f=10000:g=2",
                VC_DEESS="0.2")
subprocess.run(["bash", CHAIN_SH, tmp, noise, OUT], check=True, env=env_vars)
print(f"take 2: {len(x)/sr:.1f}s -> {OUT}")

# ---- post edits on the processed take (output time, seconds) ----
# KC: "do something about the pause after 'Most'". "Most" ran 0.76-1.40, then 0.36 s of hesitation before "Roblox";
# keep the t-release, drop 0.2 s. Also start the hook on the first word (drop the breath at 0.3-0.6).
POST_CUTS = [(0.0, 0.62), (1.52, 1.72)]
import json
y, sr2 = sf.read(OUT)
f = int(0.01 * sr2)
parts, t = [], 0.0
for c0, c1 in POST_CUTS:
    seg = y[int(t * sr2):int(c0 * sr2)].copy()
    if len(seg) > 2 * f:
        seg[-f:] *= np.linspace(1, 0, f)
        if t > 0:
            seg[:f] *= np.linspace(0, 1, f)
        parts.append(seg)
    t = c1
seg = y[int(t * sr2):].copy()
seg[:f] *= np.linspace(0, 1, f)
parts.append(seg)
sf.write(OUT, np.concatenate([np.zeros(int(0.1 * sr2))] + parts), sr2, subtype="PCM_16")


def shift(ts):
    """output time before POST_CUTS -> after (0.1 s lead added back)"""
    d = 0.0
    for c0, c1 in POST_CUTS:
        if ts >= c1:
            d += c1 - c0
        elif ts > c0:
            return round(c0 - d + 0.1, 3)
    return round(ts - d + 0.1, 3)


WJ = os.path.join(ROOT, "assets/voice/vo02.words.json")
RAWJ = os.path.join(ROOT, "assets/voice/02raw/vo02_take2_prepost.words.json")
if not os.path.exists(RAWJ):   # first run: the current words file is pre-cut
    os.replace(WJ, RAWJ)
words = json.load(open(RAWJ))
json.dump([dict(w, s=shift(w["s"]), e=shift(w["e"])) for w in words], open(WJ, "w"))
print("post cuts applied; words shifted")

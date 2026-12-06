"""Word timings for the microwave short on the tightened vo.wav (read only).
Sentence onsets come from a Gemini sentence-level transcript, snapped to the nearest real speech onset.
Inside each sentence, words are spread by syllables over speech time only (gaps skipped),
then inner boundaries snap to the lowest energy within +-0.08 s."""
import json, re, subprocess, numpy as np
from pathlib import Path
d = Path(__file__).parent
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(d / 'vo.wav'), '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout
x = np.frombuffer(raw, '<i2').astype(np.float32) / 32768
db = 20 * np.log10(np.sqrt(np.convolve(x ** 2, np.ones(320) / 320, 'same'))[::160] + 1e-6)  # 100 Hz frames
DUR = len(db) / 100
loud = db > -40
# speech runs (merge gaps < 0.06 s)
runs, i = [], 0
while i < len(loud):
    if loud[i]:
        j = i
        while j < len(loud) and (loud[j] or (j + 6 < len(loud) and loud[j:j + 6].any())): j += 1
        runs.append((i / 100, j / 100)); i = j
    else: i += 1
runs = [r for r in runs if r[1] - r[0] > 0.05]
SENT = [(0.0, "Percy Spencer pulls his hand from his pocket and freezes."), (3.3, "The chocolate bar he packed for lunch is a warm, sticky mess."),
        (7.2, "He is standing in front of an active magnetron, the tube that powers Raytheon's radar, and nothing in the room is hot."),
        (13.3, "No fire. No stove. Just a hum."), (15.8, "Spencer never finished grammar school, but he knows something is wrong with this picture."),
        (20.0, "The next day he brings in a bag of popcorn kernels and sets them near the tube."), (23.9, "They start jumping and popping across the bench."),
        (26.4, "Then he tries an egg."), (27.5, "It trembles, swells, and bursts in a coworker's face."), (30.4, "Spencer is grinning."),
        (31.7, "The invisible waves aren't heating the air. They are shaking the water inside the food until it cooks itself from within."),
        (37.2, "He builds a metal box to trap the waves, and in 1945 files a patent."),
        (41.7, "The first oven stands over five feet tall and weighs about 750 pounds."), (45.9, "They call it the Radarange.")]
starts = [r[0] for r in runs]
def snap(t): return min(starts, key=lambda s: abs(s - t))
S0 = [snap(t) for t, _ in SENT]
OVERRIDE = {9: 30.03}  # verified by clip transcription: 'Spencer is grinning' starts 30.03
for k, v in OVERRIDE.items(): S0[k] = v
def syl(w):
    w = re.sub(r'[^a-z0-9]', '', w.lower())
    if w == '1945': return 6
    if w == '750': return 5
    v = re.findall(r'[aeiouy]+', w); c = len(v) or 1
    if w.endswith('e') and not w.endswith(('le', 'ee')) and c > 1: c -= 1
    return c
words = []
for k, (_, text) in enumerate(SENT):
    a = S0[k]; b_lim = S0[k + 1] if k + 1 < len(SENT) else DUR
    rs = [(max(r0, a), min(r1, b_lim)) for r0, r1 in runs if r1 > a and r0 < b_lim]
    total = sum(r1 - r0 for r0, r1 in rs)
    def at_speech(u):  # speech-time u (0..total) -> absolute time
        for r0, r1 in rs:
            if u <= r1 - r0: return r0 + u
            u -= r1 - r0
        return rs[-1][1]
    ws = text.split(); W = np.array([syl(w) + (0.5 if re.search(r'[.,?!]$', w) else 0) for w in ws], float)
    cum = np.concatenate([[0], np.cumsum(W) / W.sum()])
    bounds = [at_speech(c * total) for c in cum]
    for i in range(1, len(ws)):
        i0, i1 = int((bounds[i] - 0.08) * 100), int((bounds[i] + 0.08) * 100); seg = db[max(0, i0):i1]
        if len(seg): bounds[i] = (max(0, i0) + int(np.argmin(seg))) / 100
    for i, w in enumerate(ws):
        words.append({'w': w, 't0': round(bounds[i], 2), 't1': round(max(bounds[i + 1], bounds[i] + 0.08), 2), 's': k})
(d / 'words.json').write_text(json.dumps(words, indent=0))
print(len(words), 'words; sentence starts', S0, 'dur', DUR)

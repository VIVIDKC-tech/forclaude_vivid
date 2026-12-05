"""Align a known script to a VO: phrase spans from pauses, words split by syllables + energy dips.
Usage: python3 align.py <slug>  -> prints words JSON (also written to films/<slug>/words.json)"""
import json, sys, subprocess, numpy as np
from pathlib import Path
slug = sys.argv[1]
d = Path(__file__).parent / 'films' / slug
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(d / 'vo.wav'), '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout
x = np.frombuffer(raw, '<i2').astype(np.float32) / 32768
hop = 160  # 10 ms
rms = np.sqrt(np.convolve(x ** 2, np.ones(400) / 400, 'same'))[::hop]
db = 20 * np.log10(rms + 1e-6)
speech = db > -38
# phrase spans: speech runs separated by >= 0.3 s of silence
spans, i, n = [], 0, len(speech)
while i < n:
    if speech[i]:
        j = i
        while j < n and (speech[j] or (j + 30 < n and speech[j:j + 30].any())): j += 1
        spans.append((i / 100, j / 100)); i = j
    else: i += 1
phrases = json.loads((d / 'script.json').read_text())
assert len(spans) == len(phrases), (spans, len(phrases))
words = []
for (a, b), ph in zip(spans, phrases):
    syl = [w[1] for w in ph]; tot = sum(syl)
    bounds = [a]
    acc = 0
    for k in range(len(ph) - 1):
        acc += syl[k]
        guess = a + (b - a) * acc / tot
        lo, hi = int((guess - 0.1) * 100), int((guess + 0.1) * 100)
        seg = db[lo:hi]
        bounds.append((lo + int(np.argmin(seg))) / 100 if len(seg) else guess)
    bounds.append(b)
    if min(bounds[k + 1] - bounds[k] for k in range(len(ph))) < 0.14:  # bad dip: syllable timing instead
        acc, bounds = 0, [a]
        for k in range(len(ph) - 1):
            acc += syl[k]; bounds.append(round(a + (b - a) * acc / tot, 2))
        bounds.append(b)
    for k, w in enumerate(ph):
        item = {'w': w[0], 't0': round(bounds[k], 2), 't1': round(bounds[k + 1], 2)}
        if len(w) > 2 and w[2]: item['emph'] = True
        words.append(item)
(d / 'words.json').write_text(json.dumps(words, indent=1))
print('spans', spans)
for w in words: print(w)

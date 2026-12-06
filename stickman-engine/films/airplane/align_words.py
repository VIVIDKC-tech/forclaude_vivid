"""words.json from vo.wav: whisper word timestamps, spelled as script.txt (difflib maps ASR words onto script words)."""
import json, re, difflib, whisper
from pathlib import Path
d = Path(__file__).parent
script = (d / 'script.txt').read_text().split()
r = whisper.load_model('base').transcribe(str(d / 'vo.wav'), language='en', word_timestamps=True)
asr = [w for s in r['segments'] for w in s['words']]
norm = lambda w: re.sub(r"[^a-z0-9]", '', w.lower())
A = [norm(w['word']) for w in asr]; S = [norm(w) for w in script]
times = [None] * len(script)
sm = difflib.SequenceMatcher(None, S, A, autojunk=False)
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == 'equal':
        for k in range(i2 - i1): times[i1 + k] = (asr[j1 + k]['start'], asr[j1 + k]['end'])
    elif j2 > j1:  # replaced span: spread the ASR span over the script words
        a, b = asr[j1]['start'], asr[j2 - 1]['end']; n = i2 - i1
        for k in range(n): times[i1 + k] = (a + (b - a) * k / n, a + (b - a) * (k + 1) / n)
for k in range(len(times)):  # fill any gaps from neighbours
    if times[k] is None:
        p = times[k - 1][1] if k else 0.0
        nx = next((times[j][0] for j in range(k + 1, len(times)) if times[j]), p + 0.3)
        times[k] = (p, p + max(0.08, (nx - p) / 2))
words = [{'w': w, 't0': round(t[0], 3), 't1': round(t[1], 3), 's': 0} for w, t in zip(script, times)]
(d / 'words.json').write_text(json.dumps(words, indent=1))
print(len(words), 'words; last ends', words[-1]['t1']); print(sum(1 for t in sm.get_opcodes() if t[0] != 'equal'), 'non-equal spans')
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag != 'equal': print(tag, script[i1:i2], [asr[j]['word'] for j in range(j1, j2)])

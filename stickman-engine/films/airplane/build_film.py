"""Builds film.json for the airplane short ('Why plane windows are round').
Until the user's VO arrives, word times are ESTIMATED from script.txt (about 2.9 words/s, tiny breaths only).
Once vo.wav exists, words.json from alignment replaces the estimate (same format). Plane set origin x = 2000;
cabin at local 0, sky zone at local x = 200. Camera keys use absolute times; actor keys become shot-local."""
import json, re, sys
from pathlib import Path

here = Path(__file__).parent
PREVIEW = float(sys.argv[1]) if len(sys.argv) > 1 else None  # e.g. 5.0 -> build only the first 5 s

def estimate_words(text, wps=2.9):
    toks = text.split()
    raw = [0.10 + 0.045 * len(re.sub(r'[^A-Za-z0-9]', '', w)) for w in toks]
    scale = (len(toks) / wps) / sum(raw)
    out, t = [], 0.0
    for i, w in enumerate(toks):
        d = raw[i] * scale
        out.append({'w': w, 't0': round(t, 3), 't1': round(t + d, 3), 's': 0})
        t += d + (0.09 if w[-1] in '.?!' else 0.04 if w[-1] == ',' else 0.0)
    return out

wfile = here / 'words.json'
words = json.loads(wfile.read_text()) if wfile.exists() else estimate_words((here / 'script.txt').read_text())
EMPH = {'round,', 'square', 'apart.', 'Comet,', '1952,', 'broke', 'tank,', 'split', 'corner', 'balloon.', 'egg.'}
for w in words:
    if w['w'] in EMPH: w['emph'] = True

def norm(w): return re.sub(r"[^a-z0-9']", '', w.lower())
def W(word, after=0.0):
    for w in words:
        if norm(w['w']) == word and w['t0'] >= after - 1e-6: return w['t0']
    raise KeyError(word)

X = 2000
cast = {
    'pax': {'name': 'Passenger', 'style': 'rc', 'bodyW': 1.0, 'bodyH': 1.0, 'color': '#2f8a86', 'hair': 'side-part', 'hairColor': '#6b4126', 'skin': '#f6e9dc', 'extras': ['collar']},
    'nap': {'name': 'Napper', 'style': 'rc', 'bodyW': 1.05, 'bodyH': 1.0, 'color': '#d9a23a', 'hair': 'tuft', 'hairColor': '#3a2a22', 'extras': ['buttons']},
    'gran': {'name': 'Gran', 'style': 'rc', 'bodyW': 1.0, 'bodyH': 1.0, 'color': '#8a5aa8', 'hair': 'bob', 'hairColor': '#d8d2cc', 'glasses': True, 'extras': ['collar']},
    'biz': {'name': 'Businessman', 'style': 'rc', 'bodyW': 1.0, 'bodyH': 1.0, 'color': '#3a4a5e', 'hair': 'cap', 'capColor': '#2a2622', 'mustache': True, 'extras': ['lapels', 'tie']},
}

shots = []
def shot(id, t0, t1, cam, actors=(), light='cabin', **kw):
    acts = []
    for a in actors:
        keys = [dict(k, at=round(max(0, k['at'] - t0), 3)) for k in a['keys']]
        acts.append({**a, 'keys': keys})
    s = {'id': id, 't0': round(t0, 3), 't1': round(t1, 3), 'grade': kw.pop('grade', 'warm-cabin' if light == 'cabin' else 'air'), 'light': light,
         'transitionIn': kw.pop('tr', 'cut'), 'camera': cam, 'actors': acts}
    s.update(kw); shots.append(s)
def P(x, y, z): return [round(x + X, 3), y, z]
def A(id, pos, keys, tint='#ffffff'): return {'id': id, 'pos': P(*pos), 'tint': tint, 'keys': keys}
def K(at, **kw): return {'at': at, **kw}
def G(*keys, **kw):  # glide camera; keys: (t, pos, look, lens[, roll]) in set-local coords
    c = {'move': 'glide', 'keys': [{'t': round(k[0], 3), 'pos': P(*k[1]), 'look': P(*k[2]), 'lens': k[3], 'roll': (k[4] if len(k) > 4 else 0)} for k in keys], 'shake': 0}
    c.update(kw); return c
def DS(**kw): return {'tr': 'dissolve', 'dissolve': 0.25, **kw}
SKY = 200
W5 = [SKY - 1.65, 0.45, 1.5]  # the jet's camera-side window #5 (crack origin)

# ---- word anchors ----
t_because = W('because'); t_tore = W('tore'); t_you = W('you'); t_1952 = W('1952')
LAG = 0.12

# A: cabin, glide down the aisle onto our passenger tapping the round window
seated = lambda id, x, z, keys: A(id, [x, 0.2, z], [dict(k, sit=True) for k in keys])
shot('A-round-window', 0.0, t_because + LAG,
     G((0.0, [-3.0, 1.62, -0.05], [-0.4, 1.0, 0.9], 16),
       (1.0, [-1.4, 1.48, -0.12], [0.0, 1.0, 1.0], 17),
       (t_because + LAG, [-0.4, 1.32, -0.2], [0.02, 1.02, 1.05], 18, -1.5)),
     [seated('pax', 0.0, 1.05, [K(0, pose='lap', eyes='side', brows='flat', mouth='line'), K(0.45, pose='thumb', eyes='lid', brows='oneup', mouth='smirk', pop=True)]),
      seated('nap', 0.9, 0.55, [K(0, pose='lap', eyes='sleep', brows='none', mouth='o')]),
      seated('gran', -1.8, 1.05, [K(0, pose='lap', eyes='lid', brows='flat', mouth='smile')]),
      seated('biz', 0.9, -0.55, [K(0, pose='lap', eyes='dot', brows='flat', mouth='line')])])

# B: outside, the 1952 jet with SQUARE windows; sweep along the fuselage onto window 5 as the corner cracks
shot('B-square-crack', t_because + LAG, t_you + LAG,
     G((t_because + LAG, [SKY - 9.5, 1.6, 6.5], [SKY - 5.0, 0.4, 1.5], 22),
       (t_tore, [SKY - 4.6, 1.0, 4.2], [SKY - 2.2, 0.45, 1.5], 24),
       (t_you + LAG, [SKY - 2.3, 0.62, 2.75], W5, 26, 2)),
     light='air', windows='square', **DS())

# C: wide: the Comet over the clouds (cut on 'You see')
end = PREVIEW or (t_1952 + 2.5)
shot('C-comet-wide', t_you + LAG, end,
     G((t_you + LAG, [SKY - 26, 4.5, 16], [SKY - 2, 0.0, 0], 20),
       (end, [SKY - 21, 2.2, 21], [SKY + 0, 0.5, 0], 22)),
     light='air', windows='square')

dur = PREVIEW or shots[-1]['t1']
for s in shots: s['t1'] = min(s['t1'], dur)
film = {
    'slug': 'airplane', 'title': 'Why plane windows are round', 'fps': 30, 'width': 1080, 'height': 1920, 'duration': dur,
    'set': 'station', 'extraSets': ['plane'], 'words': [w for w in words if w['t0'] < dur], 'cast': cast,
    'train': {'x0': -200, 'v': 0, 'a': 0},
    'planeEvents': {'crack': [t_tore, t_you], 'speed': 8},
    'shots': shots,
    # effects kit: reaction mark on the thumb pop, then a diagram ring + arrow on the cracking corner
    'fx': [{'at': 0.45, 'type': 'bang', 'actor': 'pax', 'dur': 0.6, 'size': 0.8},
           {'at': t_tore, 'type': 'impact', 'pos': P(*W5), 'dur': 0.45, 'size': 0.9},
           {'at': t_tore + 0.25, 'type': 'ring', 'pos': P(*W5), 'dur': t_you - t_tore, 'size': 1.1},
           {'at': t_tore + 0.35, 'type': 'arrow', 'pos': P(W5[0] - 1.2, W5[1] + 0.9, W5[2]), 'to': P(W5[0] - 0.35, W5[1] + 0.25, W5[2]), 'dur': t_you - t_tore - 0.1}],
    'sfx': [{'at': 0.0, 'type': 'cabin', 'dur': t_because + 0.6, 'gain': 0.8}, {'at': 0.0, 'type': 'ding', 'gain': 0.35},
            {'at': 0.45, 'type': 'tap'}, {'at': t_because, 'type': 'whoosh'}, {'at': t_because, 'type': 'jet', 'dur': dur - t_because + 0.5},
            {'at': t_tore, 'type': 'crack'}, {'at': t_you, 'type': 'whooshDown', 'gain': 0.7}],
    'vo': 'vo.wav' if (here / 'vo.wav').exists() else None,
    'camShake': 0, 'idleSway': 1.3, 'post': {'grain': 0, 'vignette': 0, 'sharpen': 0, 'ink': 1.0, 'inkWidth': 2.6}, 'dissolveLinear': True,
    'musicSwellAt': dur + 10, 'musicEndAt': dur,
}
(here / 'film.json').write_text(json.dumps(film, indent=1))
print(len(shots), 'shots;', 'dur', round(dur, 2), '; A/B/C starts', [s['t0'] for s in shots], '; tore', t_tore)

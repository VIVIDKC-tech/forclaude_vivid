"""TEMPLATE: copy this folder to films/<slug>/, put the script in script.txt, then fill in SETS, CAST and the SHOTS.
House style (see .claude/skills/rc-short/SKILL.md): Rick's-Clips look is the engine default; this file only plans the film.
  python3 build_film.py        -> film.json for the full video (needs vo.wav + words.json from tools/)
  python3 build_film.py 5.0    -> only the first 5 s (preview)
Camera keys: (t ABSOLUTE seconds, pos, look, lens mm[, roll deg]) in SET-LOCAL coords; P() adds the set origin X."""
import json, re, sys
from pathlib import Path
here = Path(__file__).parent
sys.path.insert(0, str(here.parent / '_lib')); from rc_shots import check_plan
PREVIEW = float(sys.argv[1]) if len(sys.argv) > 1 else None

words = json.loads((here / 'words.json').read_text())
EMPH = set()  # script tokens to pop in yellow + trigger the auto reaction, e.g. {'square', 'apart.', 'egg.'}
for w in words:
    if w['w'] in EMPH: w['emph'] = True
def norm(w): return re.sub(r"[^a-z0-9']", '', w.lower())
def W(word, after=0.0):  # start time of the first `word` at or after `after` (chain anchors: W('but', t_split))
    for w in words:
        if norm(w['w']) == word.lower() and w['t0'] >= after - 1e-6: return w['t0']
    raise KeyError(word)

X = 0          # set origin x (plane: 2000, lab: 1400, sub: 800, office: 200, rural: 600; station: 0)
EXTRA = []     # extraSets, e.g. ['plane'] or ['lab']
cast = {       # style comes from the engine default (rc). hair: side-part|tuft|bob|cap; extras: collar, buttons, lapels, tie, sweat
    'hero': {'name': 'Hero', 'bodyW': 1.0, 'bodyH': 1.0, 'color': '#2f8a86', 'hair': 'side-part', 'hairColor': '#6b4126', 'extras': ['collar']},
}
GRADE = {}     # light preset -> grade, e.g. {'cabin': 'warm-cabin', 'air': 'air', 'hangar': 'warm-cabin'}

shots = []
def shot(id, t0, t1, cam, actors=(), light='morning-platform', **kw):
    acts = [{**a, 'keys': [dict(k, at=round(max(0, k['at'] - t0), 3)) for k in a['keys']]} for a in actors]
    s = {'id': id, 't0': round(t0, 3), 't1': round(t1, 3), 'grade': kw.pop('grade', GRADE.get(light, light)), 'light': light,
         'transitionIn': kw.pop('tr', 'cut'), 'camera': cam, 'actors': acts}
    s.update(kw); shots.append(s)
def P(x, y, z): return [round(x + X, 3), y, z]
def A(id, pos, keys): return {'id': id, 'pos': P(*pos), 'tint': '#ffffff', 'keys': keys}
def K(at, **kw): return {'at': at, **kw}  # pose, eyes, brows, mouth, extras, sit, lean, pop=True, talk=[t0,t1]
def G(*keys, **kw):
    c = {'move': 'glide', 'keys': [{'t': round(k[0], 3), 'pos': P(*k[1]), 'look': P(*k[2]), 'lens': k[3], 'roll': (k[4] if len(k) > 4 else 0)} for k in keys], 'shake': 0}
    c.update(kw); return c
def DS(**kw): return {'tr': 'dissolve', 'dissolve': 0.25, **kw}
LEAD = 0.45    # every camera key list starts LEAD s before the cut and ends LEAD s after it (shots begin and end mid-move)
END = words[-1]['t1'] + 0.3

# ---- anchors ----
t_hook_end = W('because') if any(norm(w['w']) == 'because' for w in words) else 1.2

# ---- SHOTS (fill in) ----
# Rules: 10-22 shots; median 2-3.5 s; 2-3 long takes (>= 5 s) carrying ~40-50 % of the runtime; dissolves on most joins.
# Every shot MOVES: fly-around, crane, truck, push-in with a lens change (e.g. 18 -> 30 mm). Aim camera speed ~27 %w/s.
# Nothing empty: a character, a prop doing something, or an effect mark in every frame. One dark moody shot (lightKeys k ~0.35).
shot('A-hook', 0.0, t_hook_end,
     G((-LEAD, [-3, 1.8, 4], [0, 1.1, 0], 18), (t_hook_end + LEAD, [-1, 1.5, 2.2], [0, 1.1, 0], 26)),
     [A('hero', [0, 0, 0], [K(0, pose='point', eyes='wide', brows='raised', mouth='open-shout', pop=True)])])
# ... more shots ...
shot('Z-end', t_hook_end, END,
     G((t_hook_end - LEAD, [2, 1.7, 4], [0, 1.1, 0], 20), (END - 0.8, [1, 1.5, 2.6], [0, 1.15, 0], 26), (END + 0.01, [1, 1.5, 2.6], [0, 1.15, 0], 26)),
     [A('hero', [0, 0, 0], [K(0, pose='thumb', eyes='lid', brows='oneup', mouth='smirk', pop=True)])], autoReact=False, **DS())

dur = PREVIEW or END
shots = [s for s in shots if s['t0'] < dur]
for s in shots: s['t1'] = min(s['t1'], dur)
fx = [  # effect marks: impact, puff, bang ('!' or text), label (text), sparkle, sweat, streak (dir rad), ring (rx, ry), arrow (pos -> to)
    {'at': 0.4, 'type': 'bang', 'actor': 'hero', 'dy': 1.3, 'dur': 0.6, 'size': 1.1},
]
film = {
    'slug': here.name, 'title': '', 'fps': 30, 'width': 1080, 'height': 1920, 'duration': round(dur, 3),
    'set': 'station', 'extraSets': EXTRA, 'words': [w for w in words if w['t0'] < dur], 'cast': cast,
    'train': {'x0': -200, 'v': 0, 'a': 0},
    'shots': shots, 'fx': [f for f in fx if f['at'] < dur],
    # sfx: beds (jet, cabin, hum, rattle, rumble) are levelled under the voice automatically; hits: crack, tap, ding, pop, whoosh, whooshDown, clang, thud, splat, chime...
    'sfx': [{'at': 0.0, 'type': 'whoosh'}],
    'vo': 'vo.wav', 'musicSwellAt': END - 2.5, 'musicEndAt': END,
}
(here / 'film.json').write_text(json.dumps(film, indent=1))
check_plan(shots)
print(len(shots), 'shots; dur', round(dur, 2))

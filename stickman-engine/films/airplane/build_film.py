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
EMPH = {'round,', 'square', 'apart.', 'Comet,', '1952,', 'broke', 'wild.', 'tank,', 'split', 'corner?', 'balloon.', 'cracks', 'slides', 'egg.'}
for w in words:
    if w['w'] in EMPH: w['emph'] = True

def norm(w): return re.sub(r"[^a-z0-9']", '', w.lower())
def W(word, after=0.0):
    for w in words:
        if norm(w['w']) == word.lower() and w['t0'] >= after - 1e-6: return w['t0']
    raise KeyError(word)

X = 2000
cast = {
    'pax': {'name': 'Passenger', 'bodyW': 1.0, 'bodyH': 1.0, 'color': '#2f8a86', 'hair': 'side-part', 'hairColor': '#6b4126', 'skin': '#f6e9dc', 'extras': ['collar']},
    'nap': {'name': 'Napper', 'bodyW': 1.05, 'bodyH': 1.0, 'color': '#d9a23a', 'hair': 'tuft', 'hairColor': '#3a2a22', 'extras': ['buttons']},
    'gran': {'name': 'Gran', 'bodyW': 1.0, 'bodyH': 1.0, 'color': '#8a5aa8', 'hair': 'bob', 'hairColor': '#d8d2cc', 'glasses': True, 'extras': ['collar']},
    'biz': {'name': 'Businessman', 'bodyW': 1.0, 'bodyH': 1.0, 'color': '#3a4a5e', 'hair': 'cap', 'capColor': '#2a2622', 'mustache': True, 'extras': ['lapels', 'tie']},
    'eng1': {'name': 'Engineer', 'bodyW': 1.0, 'bodyH': 1.05, 'color': '#ebe6da', 'hair': 'cap', 'capColor': '#e8b53a', 'glasses': True, 'extras': ['collar', 'buttons']},
    'eng2': {'name': 'Mechanic', 'bodyW': 1.1, 'bodyH': 1.0, 'color': '#3a6a8a', 'hair': 'tuft', 'hairColor': '#2a2a2a', 'mustache': True, 'extras': ['buttons']},
}

shots = []
GRADE = {'cabin': 'warm-cabin', 'hangar': 'warm-cabin', 'air': 'air'}
def shot(id, t0, t1, cam, actors=(), light='cabin', **kw):
    acts = []
    for a in actors:
        keys = [dict(k, at=round(max(0, k['at'] - t0), 3)) for k in a['keys']]
        acts.append({**a, 'keys': keys})
    s = {'id': id, 't0': round(t0, 3), 't1': round(t1, 3), 'grade': kw.pop('grade', GRADE[light]), 'light': light,
         'transitionIn': kw.pop('tr', 'cut'), 'camera': cam, 'actors': acts}
    s.update(kw); shots.append(s)
def P(x, y, z): return [round(x + X, 3), y, z]
def A(id, pos, keys, tint='#ffffff'): return {'id': id, 'pos': P(*pos), 'tint': tint, 'keys': keys}
def K(at, **kw): return {'at': at, **kw}
def G(*keys, **kw):  # glide camera; keys: (t, pos, look, lens[, roll]) in set-local coords
    c = {'move': 'glide', 'keys': [{'t': round(k[0], 3), 'pos': P(*k[1]), 'look': P(*k[2]), 'lens': k[3], 'roll': (k[4] if len(k) > 4 else 0)} for k in keys], 'shake': 0}
    c.update(kw); return c
def DS(**kw): return {'tr': 'dissolve', 'dissolve': 0.25, **kw}
LEAD = 0.45  # camera keys start before the cut: every shot opens mid-move (P030)
SKY, J2X, HG = 200, 270, 400
W5 = [SKY - 1.65, 0.45, 1.5]          # hero jet, camera-side window 5 (crack origin)
J2C = [J2X + 1.7, 0.6, 1.55]         # breakup jet, tear point
TW4 = [HG + 2.0, 2.52, 1.5]           # tank test article, window 4 (split)
RSQ, RRD = [HG + 11.8, 2.6, -1.0], [HG + 16.2, 2.6, -1.0]  # stress rig: square / round panel centres

# ---- word anchors (from words.json) ----
t_because, t_tore, t_apart = W('because'), W('tore'), W('apart')
t_you, t_1952, t_comet = W('you'), W('1952'), W('comet'); t_it = W('it', t_comet)
t_beautiful, t_square2, t_pass = W('beautiful'), W('square', t_1952), W('passengers')
t_but, t_broke, t_so = W('but'), W('broke'), W('so')
t_they, t_pumped, t_then, t_fake = W('they'), W('pumped'), W('then'), W('fake')
t_split, t_corner = W('split'), W('corner')
t_but2, t_why, t_climbs, t_swells = W('but', t_split), W('why'), W('climbs'), W('swells')
t_all, t_piles, t_cracks = W('all'), W('piles'), W('cracks'); t_flight = W('flight', t_cracks)
t_a, t_slides = W('a', t_flight), W('slides'); t_and, t_egg = W('and', t_slides), W('egg')
END = words[-1]['t1'] + 0.3
seated = lambda id, x, z, keys: A(id, [x, 0.2, z], [dict(k, sit=True) for k in keys])
def cabin_cast(kind):  # everyone in their seats; pax at the window seat row 0
    happy = kind == 'happy'
    return [seated('nap', 0.9, 0.55, [K(0, pose='lap', eyes='sleep', brows='none', mouth='o')]),
            seated('gran', -1.8, 1.05, [K(0, pose='cheer' if happy else 'lap', eyes='happy' if happy else 'lid', brows='flat', mouth='smile')]),
            seated('biz', 0.9, -0.55, [K(0, pose='lap', eyes='happy' if happy else 'dot', brows='flat', mouth='smile' if happy else 'line')])]

# A (hook): cabin, glide down the aisle onto our passenger at the round window. FIX: camera high in the aisle so the seat no longer hides him
shot('A-round-window', 0.0, t_because + 0.12,
     G((-LEAD, [-3.2, 1.85, 0.05], [-0.2, 1.15, 0.9], 17),
       (t_because + 0.12 + LEAD, [-1.15, 1.72, 0.25], [0.0, 1.12, 1.05], 20, -1.5)),
     [seated('pax', 0.0, 1.05, [K(0, pose='tap', eyes='side', brows='flat', mouth='line'), K(0.5, pose='thumb', eyes='lid', brows='oneup', mouth='smirk', pop=True)])] + cabin_cast('calm')[:2])

# B: outside, 1952 jet, SQUARE windows; sweep along the fuselage and push hard onto window 5 as it cracks. FIX: crack fills the frame
shot('B-square-crack', t_because + 0.12, t_you,
     G((t_because + 0.12 - LEAD, [SKY - 10.5, 1.8, 7.0], [SKY - 5.0, 0.4, 1.5], 22),
       (t_tore, [SKY - 3.4, 0.85, 3.6], [SKY - 1.9, 0.5, 1.5], 26),
       (t_you + LEAD, [SKY - 2.05, 0.62, 2.45], [SKY - 1.55, 0.62, 1.5], 28, 2.5)),
     light='air', windows='square', **DS())

# C: wide, the Comet over the clouds (orbit + slight crane): 'You see, in 1952, Britain launched the Comet...'
shot('C-comet-wide', t_you, t_it,
     G((t_you - LEAD, [SKY + 22, 6.0, 10], [SKY + 6, 0.5, 0], 18),
       ((t_you + t_it) / 2, [SKY - 2, -6.5, 22], [SKY - 3, 0.0, 0], 22),
       (t_it + LEAD, [SKY - 15, 1.6, 9], [SKY - 8, 0.6, 0], 27)),
     light='air', windows='square', **DS())

# D (long take): truck along the fuselage to the big square windows: 'It flew higher and faster ... square windows.'
shot('D-truck-windows', t_it, t_pass,
     G((t_it - LEAD, [SKY - 17, 2.6, 5.5], [SKY - 12, 1.0, 0], 20),
       (t_it + 2.4, [SKY - 9, 3.4, 4.4], [SKY - 4, 0.6, 1.2], 22),
       (t_pass + LEAD, [SKY - 3.75, 0.55, 2.75], [SKY - 3.95, 0.45, 1.5], 33, 2)),
     light='air', windows='square', **DS())

# E: cabin with square windows, everyone delighted: 'Passengers loved it.'  (pan across)
shot('E-loved-it', t_pass, t_but,
     G((t_pass - LEAD, [-1.4, 1.75, -0.35], [-1.9, 1.1, 1.1], 19),
       (t_but + LEAD, [-0.9, 1.75, -0.2], [0.2, 1.1, 1.1], 19)),
     [seated('pax', 0.0, 1.05, [K(0, pose='cheer', eyes='happy', brows='flat', mouth='smile', pop=True)])] + cabin_cast('happy'),
     windows='square', **DS())

# F: the breakup (pull back): 'But within two years, two Comets broke apart in the sky.'
shot('F-breakup', t_but, t_so,
     G((t_but - LEAD, [J2X - 4, 1.8, 16], [J2X - 1, 0.4, 0], 30),
       (t_broke, [J2X + 1.0, 1.6, 17], [J2X + 1, 0.3, 0], 28),
       (t_so + LEAD, [J2X - 5, 7.5, 27], [J2X + 4, -3.5, 0], 18)),
     light='air', windows='square', **DS())

# G: hangar, engineers by the tank (push in): 'So engineers did something wild.'
ENG = [A('eng1', [HG - 2.0, 0.0, 4.6], [K(0, pose='point-up', eyes='wide', brows='raised', mouth='grin-teeth', pop=True)]),
       A('eng2', [HG - 0.8, 0.0, 4.9], [K(0, pose='hand-on-hip', eyes='lid', brows='oneup', mouth='smirk')])]
shot('G-engineers', t_so, t_they,
     G((t_so - LEAD, [HG - 1.2, 2.6, 13.5], [HG - 1.4, 1.4, 4.6], 18),
       (t_they + LEAD, [HG - 1.3, 1.5, 7.2], [HG - 1.4, 1.3, 4.7], 29)),
     ENG, light='hangar', **DS())

# H (long take): crane up over the tank as the pump runs: 'They sank a whole Comet into a giant water tank, and pumped...'
shot('H-tank-wide', t_they, t_then,
     G((t_they - LEAD, [HG - 11, 7.5, 9], [HG - 6, 2.0, 0], 18),
       ((t_they + t_then) / 2, [HG - 3, 5.2, 7.6], [HG + 0, 2.3, 1], 20),
       (t_then + LEAD, [HG + 3.6, 3.0, 5.6], [HG + 2.0, 2.4, 1.5], 27)),
     [dict(a, pos=P(HG - 3.0, 4.72, 3.7) if a['id'] == 'eng1' else P(HG + 2.5, 0.0, 4.4)) for a in ENG], light='hangar',
     lightKeys=[{'at': 0, 'k': 0.34}, {'at': t_then - t_they, 'k': 0.55}])  # the dark shot of the film (P136): pools of bulb light over the tank

# I (long take): push from the counter to window 4 as the skin splits: '...three thousand fake flights, the cabin split open. Right at the corner'
shot('I-split', t_then, t_but2,
     G((t_then - LEAD, [HG + 1.5, 3.4, 9.5], [HG - 2.0, 4.2, -6], 21),
       (t_fake, [HG + 2.6, 3.0, 8.0], [HG + 2.0, 2.6, 1.5], 22),
       (t_split + 0.2, [HG + 2.6, 2.7, 5.2], TW4, 25),
       (t_but2 + LEAD, [HG + 2.4, 2.75, 3.9], [HG + 2.3, 2.75, 1.5], 27, -2)),
     [A('eng2', [HG + 2.0, 0.0, 4.4], [K(0, pose='hand-on-hip', eyes='lid', brows='flat', mouth='line'), K(t_split - t_then + 0.1, pose='hands-up-shield', eyes='wide', brows='worried', mouth='open-shout', pop=True)])],
     light='hangar', **DS())

# J: the stress rig, engineer at the square panel (pan): 'But why the corner? Well, every time a plane climbs,'
shot('J-why', t_but2, t_climbs + 0.1,
     G((t_but2 - LEAD, [HG + 10.0, 1.6, 5.2], [HG + 10.4, 1.5, 0.4], 22),
       (t_climbs + 0.1 + LEAD, [HG + 11.4, 2.7, 5.8], [HG + 11.8, 2.6, -1], 23)),
     [A('eng1', [HG + 10.0, 0.0, 0.4], [K(0, pose='point', eyes='squint', brows='worried', mouth='o')])], light='hangar', **DS())

# K: sky, the jet climbs and its cabin swells like a balloon (tilt up with it)
shot('K-balloon', t_climbs + 0.1, t_all,
     G((t_climbs + 0.1 - LEAD, [SKY - 7, -2.5, 9.5], [SKY - 3, 0.3, 0], 21),
       (t_all + LEAD, [SKY - 2, 1.6, 6.2], [SKY - 3, 0.8, 0], 27)),
     light='air', windows='square', **DS())

# L (long take): close on the square panel, the stress flows, piles up at the corners and cracks the metal (slow push)
shot('L-stress-square', t_all, t_a,
     G((t_all - LEAD, [RSQ[0] - 2.4, 1.6, 6.5], RSQ, 20),
       (t_piles, [RSQ[0] - 0.4, 2.8, 3.6], RSQ, 26),
       (t_cracks, [RSQ[0] + 0.9, 3.35, 2.0], [RSQ[0] + 0.72, 3.32, -1], 35),
       (t_a + LEAD, [RSQ[0] + 1.4, 3.0, 2.7], [RSQ[0] + 0.5, 3.0, -1], 30, 3)),
     light='hangar', **DS())

# M: truck right to the round panel: 'A round window has no corners, so the stress just slides around it.'
shot('M-stress-round', t_a, t_and,
     G((t_a - LEAD, [RSQ[0] + 1.4, 2.8, 3.4], [RSQ[0] + 1.8, 2.6, -1], 26),
       (t_a + 1.3, [RRD[0] - 1.2, 2.6, 4.4], RRD, 22),
       (t_and + LEAD, [RRD[0] + 0.2, 2.6, 2.7], RRD, 31)),
     light='hangar', **DS())

# N (end): back in the cabin, round windows; the passenger taps his egg-shaped window. Camera arrives and settles (P027)
shot('N-egg', t_and, END,
     G((t_and - LEAD, [-1.7, 1.8, 0.3], [-0.1, 1.15, 1.05], 18),
       (END - 0.8, [-0.95, 1.6, 0.35], [0.05, 1.2, 1.2], 22),
       (END + 0.01, [-0.95, 1.6, 0.35], [0.05, 1.2, 1.2], 22)),
     [seated('pax', 0.0, 1.05, [K(0, pose='tap', eyes='lid', brows='flat', mouth='line'), K(t_egg - t_and - 0.6, pose='thumb', eyes='lid', brows='oneup', mouth='smirk', pop=True)])] + cabin_cast('calm')[:2],
     autoReact=False, **DS())

dur = PREVIEW or END
shots = [s for s in shots if s['t0'] < dur]
for s in shots: s['t1'] = min(s['t1'], dur)
fx = [
    {'at': 0.5, 'type': 'bang', 'actor': 'pax', 'dy': 1.25, 'dur': 0.6, 'size': 1.1},
    {'at': t_tore, 'type': 'impact', 'pos': P(W5[0] + 0.25, W5[1] + 0.25, W5[2]), 'dur': 0.5, 'size': 1.5},
    {'at': t_tore + 0.3, 'type': 'ring', 'pos': P(W5[0] + 0.2, W5[1] + 0.22, W5[2]), 'dur': t_you - t_tore - 0.3, 'size': 1.6},
    {'at': t_1952, 'type': 'label', 'text': '1952', 'dur': 1.6, 'size': 1.6},
    {'at': t_comet, 'type': 'streak', 'pos': P(SKY + 12, 0.5, 0), 'dur': 1.2, 'size': 2.0, 'dir': 3.14159},
    {'at': W('faster'), 'type': 'streak', 'pos': P(SKY + 8, 0.6, 1.5), 'dur': 0.9, 'size': 1.6, 'dir': 3.14159},
    {'at': t_beautiful, 'type': 'sparkle', 'pos': P(SKY - 3.95, 0.45, 1.5), 'dur': 0.9, 'size': 1.4},
    {'at': t_square2, 'type': 'ring', 'pos': P(SKY - 3.95, 0.45, 1.5), 'dur': t_pass - t_square2, 'size': 1.3},
    {'at': t_pass + 0.1, 'type': 'sparkle', 'actor': 'gran', 'dy': 1.4, 'dur': 0.8},
    {'at': t_broke, 'type': 'impact', 'pos': P(*J2C), 'dur': 0.5, 'size': 2.2},
    {'at': t_broke + 0.15, 'type': 'puff', 'pos': P(*J2C), 'dur': 1.0, 'size': 1.6, 'color': '#d8d0c4'},
    {'at': t_broke + 0.5, 'type': 'puff', 'pos': P(J2C[0] + 3, J2C[1] - 1.5, J2C[2]), 'dur': 0.9, 'size': 1.2, 'color': '#bdb4a8'},
    {'at': W('wild') - 0.05, 'type': 'bang', 'actor': 'eng1', 'dy': 1.85, 'dur': 0.6},
    {'at': W('sank'), 'type': 'puff', 'pos': P(HG - 4, 4.2, 2.5), 'dur': 0.8, 'size': 1.0, 'color': '#e6f2fa'},
    {'at': t_split, 'type': 'impact', 'pos': P(TW4[0] + 0.3, TW4[1] + 0.3, TW4[2]), 'dur': 0.5, 'size': 1.6},
    {'at': t_corner - 0.05, 'type': 'ring', 'pos': P(TW4[0] + 0.3, TW4[1] + 0.3, TW4[2]), 'dur': t_but2 - t_corner + 0.05, 'size': 1.2},
    {'at': t_why, 'type': 'bang', 'text': '?', 'actor': 'eng1', 'dy': 1.9, 'dur': 0.8},
    {'at': t_swells, 'type': 'arrow', 'pos': P(SKY - 3, 0.4, 1.5), 'to': P(SKY - 3, 3.2, 1.5), 'dur': 1.3, 'size': 1.0},
    {'at': t_swells + 0.1, 'type': 'arrow', 'pos': P(SKY - 3, -0.4, 1.5), 'to': P(SKY - 3, -3.0, 1.5), 'dur': 1.2, 'size': 1.0},
    {'at': t_cracks, 'type': 'impact', 'pos': P(RSQ[0] + 0.72, RSQ[1] + 0.72, -0.9), 'dur': 0.45, 'size': 1.0},
    {'at': t_slides, 'type': 'sparkle', 'pos': P(RRD[0], RRD[1], -0.9), 'dur': 0.9, 'size': 1.6},
    {'at': t_egg - 0.15, 'type': 'ring', 'pos': P(0.05, 1.3, 1.82), 'dur': END - t_egg + 0.15, 'size': 1.0, 'rx': 0.8, 'ry': 1.05, 'color': '#e8b53a'},
]
film = {
    'slug': 'airplane', 'title': 'Why plane windows are round', 'fps': 30, 'width': 1080, 'height': 1920, 'duration': round(dur, 3),
    'set': 'station', 'extraSets': ['plane'], 'words': [w for w in words if w['t0'] < dur], 'cast': cast,
    'train': {'x0': -200, 'v': 0, 'a': 0},
    'planeEvents': {'crack': [t_tore, t_apart + 0.2], 'crackHide': t_you, 'speed': 8, 'breakup': t_broke, 'swell': [t_swells - 0.3, t_all + 0.3],
                    'pump': [t_pumped, t_split], 'counter': [t_pumped, W('flights', t_then), 0, 3000], 'split': t_split,
                    'stress': {'square': [t_all, t_and + 1], 'heat': [t_piles, 99], 'round': [t_a - 0.2, 99], 'crack': [t_cracks, t_flight]}},
    'shots': shots, 'fx': [f for f in fx if f['at'] < dur],
    'sfx': [{'at': 0.0, 'type': 'cabin', 'dur': t_because + 0.6, 'gain': 0.8}, {'at': 0.0, 'type': 'ding', 'gain': 0.35},
            {'at': 0.5, 'type': 'tap'}, {'at': t_because, 'type': 'whoosh'}, {'at': t_because, 'type': 'jet', 'dur': t_pass - t_because + 0.4},
            {'at': t_tore, 'type': 'crack'}, {'at': t_you, 'type': 'whooshDown', 'gain': 0.7}, {'at': t_1952, 'type': 'pop', 'gain': 0.6},
            {'at': t_comet, 'type': 'whoosh', 'gain': 0.8}, {'at': t_beautiful, 'type': 'ding', 'gain': 0.4},
            {'at': t_pass, 'type': 'cabin', 'dur': t_but - t_pass + 0.4, 'gain': 0.7}, {'at': t_pass + 0.1, 'type': 'chime', 'gain': 0.4},
            {'at': t_but, 'type': 'jet', 'dur': t_so - t_but + 0.3, 'gain': 0.8}, {'at': t_broke, 'type': 'crack'}, {'at': t_broke + 0.1, 'type': 'rumble', 'dur': 1.4},
            {'at': t_so, 'type': 'hum', 'dur': t_climbs - t_so, 'gain': 0.5}, {'at': W('wild') - 0.05, 'type': 'pop'}, {'at': W('sank'), 'type': 'splat', 'gain': 0.7},
            {'at': t_pumped, 'type': 'rattle', 'dur': 2.0, 'gain': 0.5}, {'at': t_pumped + 2.0, 'type': 'rattle', 'dur': 2.0, 'gain': 0.5},
            {'at': t_split, 'type': 'crack'}, {'at': t_split + 0.05, 'type': 'clang', 'gain': 0.7}, {'at': t_why, 'type': 'pop', 'gain': 0.6},
            {'at': t_climbs, 'type': 'jet', 'dur': t_all - t_climbs + 0.3, 'gain': 0.7}, {'at': t_swells, 'type': 'whoosh', 'gain': 0.6},
            {'at': t_piles, 'type': 'hum', 'dur': t_a - t_piles, 'gain': 0.4}, {'at': t_cracks, 'type': 'crack', 'gain': 0.8},
            {'at': t_slides, 'type': 'ding', 'gain': 0.5}, {'at': t_and, 'type': 'cabin', 'dur': END - t_and + 0.3, 'gain': 0.7},
            {'at': t_egg - 0.4, 'type': 'tap'}, {'at': t_egg, 'type': 'ding', 'gain': 0.5}],
    'vo': 'vo.wav' if (here / 'vo.wav').exists() else None,
    'musicSwellAt': END - 2.5, 'musicEndAt': END,
}
(here / 'film.json').write_text(json.dumps(film, indent=1))
import sys as _s; _s.path.insert(0, str(here.parent / '_lib')); from rc_shots import check_plan
check_plan(shots)
print(len(shots), 'shots;', 'dur', round(dur, 2))
for s in shots: print(f"  {s['id']:18s} {s['t0']:6.2f}-{s['t1']:6.2f} ({s['t1']-s['t0']:.2f}s)")

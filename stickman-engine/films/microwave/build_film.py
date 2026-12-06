"""Builds film.json for the microwave short ('Percy Spencer and the melted chocolate bar').
Runs on the tightened vo.wav (vo_original.wav is the untouched upload). Lab set origin x = 1400,
molecule zone at local x = 40. Absolute times in seconds; actor keys become shot-local."""
import json, re
from pathlib import Path

here = Path(__file__).parent
words = json.loads((here / 'words.json').read_text())
EMPH = {'freezes.', 'mess.', 'hot.', 'hum.', 'wrong', 'popping', 'egg.', 'face.', 'grinning.', 'invisible', 'water', 'box', '1945', '750', 'Radarange.'}
for w in words:
    if w['w'] in EMPH: w['emph'] = True
VO_LEN = 47.16
DUR = 47.6

def norm(w): return re.sub(r"[^a-z0-9']", '', w.lower())
def W(word, after=0.0):
    for w in words:
        if norm(w['w']) == word and w['t0'] >= after - 1e-6: return w['t0']
    raise KeyError(word)

X = 1400
cast = {
    'percy': {'name': 'Percy Spencer', 'style': 'rc', 'bodyW': 1.0, 'bodyH': 1.0, 'color': '#4a5a6e', 'hair': 'side-part', 'hairColor': '#4a4440', 'glasses': True, 'stance': 0.27, 'extras': ['lapels', 'tie']},
    'cw': {'name': 'Coworker', 'style': 'rc', 'bodyW': 0.95, 'bodyH': 1.0, 'color': '#eeeae0', 'hair': 'tuft', 'hairColor': '#6b4126', 'stance': 0.27, 'extras': ['collar', 'tie', 'nametag:LAB']},
}

shots = []
def shot(id, t0, t1, cam, actors=(), grade='lab', light='lab', **kw):
    acts = []
    for a in actors:
        keys = []
        for k in a['keys']:
            k = dict(k); k['at'] = round(max(0, k['at'] - t0), 3)
            keys.append(k)
        acts.append({**a, 'keys': keys})
    s = {'id': id, 't0': round(t0, 3), 't1': round(t1, 3), 'grade': grade, 'light': light, 'transitionIn': kw.pop('tr', 'cut'), 'camera': cam, 'actors': acts}
    s.update(kw); shots.append(s)
def P(x, y, z): return [round(x + X, 3), y, z]
def A(id, pos, keys, tint='#f4f1ee'): return {'id': id, 'pos': P(*pos), 'tint': tint, 'keys': keys}
def K(at, **kw): return {'at': at, **kw}
def cam(move, frm, to, look, lens, shake=0.08, lookTo=None):
    c = {'move': move, 'from': P(*frm), 'to': P(*to), 'lookAt': P(*look), 'lens': lens, 'shake': shake}
    if lookTo: c['lookAtTo'] = P(*lookTo)
    return c
VOID = dict(light='void', grade='void')
DIM = dict(light='lab-dim', grade='lab')
MAG = [0.4, 1.12, -1.6]
PX = [0.3, 0, -0.55]  # Percy's mark in front of the magnetron

# ---- word anchors ----
t_pocket = W('pocket'); t_freezes = W('freezes'); t_the1 = W('the'); t_he1 = W('he', 7.0); t_tube = W('tube'); t_and1 = W('and', 11.3)
t_no1 = W('no'); t_no2 = W('no', t_no1 + 0.1); t_just = W('just'); t_spencer1 = W('spencer', 15); t_but = W('but'); t_picture = W('picture')
t_next = W('the', 19.9); t_sets = W('sets'); t_they1 = W('they', 24); t_then = W('then', 26); t_egg = W('egg'); t_it = W('it', 27)
t_trembles = W('trembles'); t_swells = W('swells'); t_bursts = W('bursts'); t_coworker = W("coworker's"); t_spencer2 = W('spencer', 29.8)
t_grinning = W('grinning'); t_invisible = W('the', 31.0); t_they2 = W('they', 33); t_shaking = W('shaking'); t_he2 = W('he', 36.8)
t_box = W('box'); t_trap = W('trap'); t_and2 = W('and', 38.6); t_1945 = W('1945'); t_patent = W('patent'); t_first = W('the', 41.2)
t_weighs = W('weighs'); t_750 = W('750'); t_they3 = W('they', 46); t_radarange = W('radarange')

# ---- Rick's Clips pass: 15 gliding long takes, dissolve joins, picture lags the sentence start ----
LAG, D = 0.12, 0.25
WIDE = 0.62  # Rick's Clips look: wider lens, camera closer (subject size kept at the look point)
def G(*keys, dy=0.0, wide=WIDE, **kw):  # glide camera; keys: (t, pos, look, lens[, roll]); dy raises (+) / lowers (-) the camera
    ks = []
    for k in keys:
        pos, look, lens = k[1], k[2], k[3]
        nl = round(lens * wide, 1)
        f = nl / lens
        np_ = [look[i] + (pos[i] - look[i]) * f for i in range(3)]
        np_[1] = max(0.25, np_[1] + dy)
        ks.append({'t': round(k[0], 3), 'pos': P(*[round(v, 3) for v in np_]), 'look': P(*look), 'lens': nl, 'roll': (k[4] if len(k) > 4 else 0)})
    c = {'move': 'glide', 'keys': ks, 'shake': 0}
    c.update(kw); return c
def DS(**kw): return {'tr': 'dissolve', 'dissolve': D, **kw}
PH = [0.3, 1.05, -0.55]  # Percy's head
b1, b2, b3, b4 = t_the1 + LAG, t_he1 + LAG, t_and1 + LAG, t_spencer1 + LAG
b5, b6, b7, b8 = t_but + LAG, t_next + LAG, t_then + LAG, t_it + LAG
b9, b10, b11, b12 = t_coworker - 0.2, t_spencer2 + LAG, t_invisible + LAG, t_they2 + LAG
b13, b14 = t_he2 + LAG, t_first + LAG

# A pocket -> freeze: slow drift in, crash in on 'freezes'
shot('A-pocket-freeze', 0.0, b1, G((0, [0.0, 1.25, 2.05], [0.3, 1.0, -0.55], 30), (t_pocket, [0.12, 1.23, 1.6], [0.3, 1.02, -0.55], 32, -1),
    (t_freezes, [0.24, 1.25, 1.3], [0.32, 1.06, -0.55], 33, -1), (t_freezes + 0.28, [0.32, 1.27, 0.6], [0.32, 1.1, -0.55], 34, 1.5), (b1, [0.35, 1.26, 0.48], [0.32, 1.1, -0.55], 34, 1), dy=-0.28), [
    A('percy', PX, [K(0, pose='pocket', eyes='lid', brows='flat', mouth='smile'), K(t_pocket + 0.15, pose='show-choc', eyes='lid', brows='flat', mouth='line', pop=True),
                    K(t_freezes, pose='show-choc', eyes='wide', brows='raised', mouth='o', extras=['sweat'], pop=True)])])
# B the chocolate melts: drift across the side table, settle on the puddle
shot('B-choc', b1, b2, G((b1, [-4.35, 1.5, 2.15], [-4.85, 0.92, 1.35], 28, 2), (b1 + 1.6, [-4.62, 1.36, 1.85], [-4.9, 0.92, 1.35], 30, 0), (b2, [-4.72, 1.3, 1.78], [-4.92, 0.92, 1.35], 30, -2), dy=0.2), **DS())
# C wide on the magnetron, then travel left to the radar dish on 'tube'
shot('C-magnetron-radar', b2, b3, G((b2, [2.8, 1.6, 2.8], [0.3, 1.0, -1.2], 26), (t_tube - 0.3, [1.8, 1.45, 1.9], [0.3, 1.05, -1.2], 28, 1),
    (t_tube + 0.4, [-3.0, 1.38, 1.3], [-5.5, 2.0, -3.0], 30, -3), (b3, [-4.85, 1.42, 0.7], [-6.0, 2.45, -3.5], 30, -1)), [
    A('percy', PX, [K(0, pose='stand', eyes='lid', brows='flat', mouth='line')])], **DS())
# D nothing is hot -> whip left 'No fire' -> whip right 'No stove' -> push to the humming tube
shot('D-no-fire-hum', b3, b4, G((b3, [0.35, 1.3, 1.75], PH, 30), (t_no1 - 0.1, [0.35, 1.28, 1.3], PH, 32),
    (t_no1 + 0.25, [-1.6, 1.35, 0.5], [-2.6, 1.0, -1.6], 30, -3), (t_no2 + 0.25, [1.4, 1.3, 0.4], [2.6, 1.0, -1.8], 30, 3),
    (t_just + 0.35, [1.0, 1.3, -0.3], MAG, 32, 1), (b4, [1.05, 1.3, -0.4], MAG, 32, 0)), [
    A('percy', PX, [K(0, pose='shrug', eyes='squint', brows='raised', mouth='frown', lean=-3)])], **DS())
# E1 never finished grammar school (card)
shot('E1-school', b4, b5, G((b4, [0.1, 1.26, 1.75], PH, 30), (b5, [0.42, 1.22, 1.22], PH, 33, 1)), [
    A('percy', PX, [K(0, pose='show-slip', eyes='lid', brows='flat', mouth='smile', slip={'title': 'SCHOOL', 'big': 'QUIT 12', 'stamp': 'X', 'stampColor': '#d9342b'}, pop=True)])], **DS())
# E2 something is wrong with this picture: over the shoulder, quick push on 'picture'
shot('E2-wrong', b5, b6, G((b5, [0.75, 1.36, 1.65], [0.1, 1.05, -1.0], 30), (t_picture, [0.5, 1.32, 1.15], [0.1, 1.05, -1.0], 30, -1), (t_picture + 0.3, [0.4, 1.3, 0.92], [0.05, 1.08, -1.0], 32, 0), (b6, [0.37, 1.3, 0.86], [0.05, 1.08, -1.0], 32, 0)), [
    A('percy', [-0.35, 0, -0.6], [K(0, pose='stand', eyes='squint', brows='angry', mouth='line'), K(t_picture, pose='point', eyes='smug', brows='oneup', mouth='smirk', lean=6, pop=True)])], **DS())
# F the next day: bag -> side angle on the horn -> pull back as the kernels erupt (one long take)
shot('F-popcorn', b6, b7, G((b6, [-0.4, 1.42, -0.25], [-0.75, 1.0, -1.5], 28), (t_sets, [-0.6, 1.28, -0.7], [-0.75, 1.0, -1.5], 30, -1),
    (t_sets + 0.8, [-0.2, 1.22, -0.6], [-0.55, 1.05, -1.55], 28, 1), (t_they1, [-0.3, 1.2, -0.75], [-0.55, 1.05, -1.55], 30, 1),
    (t_they1 + 0.4, [-0.62, 1.22, -0.18], [-0.7, 1.08, -1.45], 29, -2), (b7, [-0.66, 1.18, -0.4], [-0.7, 1.08, -1.45], 31, -1)), [
    A('percy', [-1.45, 0, -0.85], [K(0, pose='hand-on-hip', eyes='lid', brows='raised', mouth='smirk', lean=-5)])], **DS(dissolve=0.35))
# G1 then he tries an egg
shot('G1-egg', b7, b8, G((b7, [-0.15, 1.3, 1.55], [0.0, 1.05, -0.55], 30), (b8, [0.05, 1.28, 1.12], [0.0, 1.07, -0.55], 32, 1)), [
    A('percy', [0.0, 0, -0.55], [K(0, pose='hold-egg', eyes='happy', brows='raised', mouth='grin-teeth', pop=True)])], **DS())
# G2 trembles, swells, bursts: creep, then a push on 'bursts'
shot('G2-egg-swell', b8, b9, G((b8, [-0.2, 1.15, -0.6], [-0.35, 1.04, -1.25], 30), (t_bursts - 0.05, [-0.3, 1.12, -0.8], [-0.35, 1.04, -1.25], 32, 1), (b9, [-0.33, 1.1, -0.9], [-0.35, 1.04, -1.25], 33, -1), dy=0.12), **DS())
# H in a coworker's face: hard cut on the burst, start close, fast pull-out reveal
shot('H-egg-face', b9, b10, G((b9, [0.2, 1.28, 1.0], [0.2, 1.12, 0.35], 34, -2), (b9 + 0.35, [0.2, 1.31, 1.45], [0.2, 1.1, 0.35], 34, 1), (b10, [0.25, 1.31, 1.58], [0.2, 1.1, 0.35], 34, 0)), [
    A('cw', [0.2, 0, 0.35], [K(0, pose='hands-up-shield', eyes='squint', brows='angry', mouth='grimace', extras=['egg'], pop=True)])])
# I1 Spencer is grinning: crash in on 'grinning'
shot('I1-grin', b10, b11, G((b10, [0.3, 1.32, 1.4], [0.3, 1.15, -0.55], 32), (t_grinning, [0.3, 1.31, 1.15], [0.3, 1.15, -0.55], 32), (t_grinning + 0.22, [0.3, 1.3, 0.78], [0.3, 1.15, -0.55], 34, 2), (b11, [0.32, 1.29, 0.7], [0.3, 1.15, -0.55], 34, 1), dy=-0.3), [
    A('percy', PX, [K(0, pose='stand', eyes='happy', brows='raised', mouth='grin-teeth'), K(t_grinning, pose='cheer', eyes='happy', brows='raised', mouth='grin-teeth', pop=True)])], **DS())
# I2 the waves (dimmed lab): drift toward the horn
shot('I2-waves', b11, b12, G((b11, [-1.25, 1.4, 0.35], [-0.75, 1.12, -1.6], 30, -1), (b12, [-0.95, 1.3, -0.35], [-0.75, 1.12, -1.6], 32, 2)), **DS(**DIM))
# J molecules: push and roll through the water
shot('J-molecules', b12, b13, G((b12, [40.6, 1.7, 7.3], [40, 1.5, 0], 30, 0), (b12 + 2.0, [40.1, 1.5, 5.4], [40, 1.5, 0], 30, 3), (b13, [39.8, 1.45, 4.6], [40, 1.5, 0], 31, 5), wide=0.8), **DS(**VOID))
# K builds a metal box (door on 'trap') -> travel to the patent, FILED on 'patent'
shot('K-box-patent', b13, b14, G((b13, [-1.15, 1.42, 0.85], [-1.85, 1.0, -1.2], 30), (t_trap, [-1.4, 1.36, 0.45], [-1.85, 1.0, -1.2], 30, 1),
    (t_and2 + 0.2, [-3.5, 1.9, 1.75], [-4.25, 0.9, 1.25], 30, -2), (t_patent, [-4.18, 1.75, 1.5], [-4.25, 0.9, 1.25], 30, 0), (b14, [-4.22, 1.62, 1.42], [-4.25, 0.9, 1.25], 30, 0)), [
    A('percy', [-1.35, 0, -0.95], [K(0, pose='point', eyes='lid', brows='flat', mouth='smile'), K(t_trap, pose='cheer', eyes='happy', brows='raised', mouth='grin-teeth', pop=True)])], **DS())
# L the Radarange: tilt up its height -> Percy's 750 LB card -> push to the nameplate, settle
shot('L-radarange', b14, DUR, G((b14, [3.3, 0.7, 4.0], [4.85, 0.6, 1.6], 28), (t_weighs - 0.2, [3.4, 0.82, 3.7], [5.0, 1.75, 1.5], 28, 1),
    (t_weighs + 0.35, [3.6, 1.3, 4.45], [4.6, 1.1, 1.7], 28, -1), (t_they3, [3.72, 1.28, 4.15], [4.6, 1.1, 1.7], 28, 0),
    (t_they3 + 0.6, [4.5, 1.75, 3.35], [5.05, 1.68, 1.45], 30, 1), (DUR, [4.6, 1.74, 3.05], [5.05, 1.68, 1.45], 30, 0), settle=0.25, dy=-0.15), [
    A('percy', [4.1, 0, 2.0], [K(0, pose='stand', eyes='wide', brows='raised', mouth='o'), K(t_weighs, pose='show-slip', eyes='happy', brows='raised', mouth='grin-teeth', slip={'title': 'WEIGHT', 'big': '750 LB', 'stamp': '!'}, pop=True)])], **DS())

lab_events = {
    'magOn': [0, 99], 'chocMelt': [t_the1 + 0.3, t_he1 - 0.2],
    'popcorn': [t_they1 + 0.15, 99], 'popcornHide': t_invisible,
    'eggTremble': t_trembles, 'eggSwell': t_swells, 'eggBurst': t_bursts, 'eggDir': [0.3, 1.2, 2.2],
    'waves': [t_invisible, t_they2 + 0.05], 'jiggle': [t_shaking, 99],
    'boxShow': t_he2 - 0.4, 'boxClose': t_trap, 'patentShow': t_and2 - 0.3, 'stamp': t_patent + 0.05, 'rrOn': t_first,
}
sfx = [
    {'at': 0.0, 'type': 'hum', 'dur': t_spencer1 + 0.3}, {'at': round(t_pocket + 0.15, 3), 'type': 'squelch'}, {'at': round(t_freezes, 3), 'type': 'whooshDown'},
    {'at': round(t_no1, 3), 'type': 'pop'}, {'at': round(t_no2, 3), 'type': 'pop'}, {'at': round(t_just, 3), 'type': 'hum', 'dur': 1.6, 'gain': 2.0},
    {'at': round(t_spencer1, 3), 'type': 'stamp'}, {'at': round(t_picture, 3), 'type': 'pop'},
    {'at': round(t_they1 + 0.15, 3), 'type': 'popcorn', 'dur': t_then - t_they1}, {'at': round(t_then, 3), 'type': 'pop'},
    {'at': round(t_trembles, 3), 'type': 'rattle', 'dur': t_bursts - t_trembles}, {'at': round(t_bursts, 3), 'type': 'splat'},
    {'at': round(t_coworker - 0.2, 3), 'type': 'thud'}, {'at': round(t_grinning, 3), 'type': 'pop'},
    {'at': round(t_invisible, 3), 'type': 'whoosh'}, {'at': round(t_they2, 3), 'type': 'hum', 'dur': t_he2 - t_they2, 'gain': 1.3},
    {'at': round(t_trap, 3), 'type': 'clang'}, {'at': round(t_patent + 0.05, 3), 'type': 'stamp'},
    {'at': round(t_first, 3), 'type': 'whoosh'}, {'at': round(t_750, 3), 'type': 'thud'}, {'at': round(t_radarange + 0.25, 3), 'type': 'ding'},
]
film = {'slug': 'microwave', 'title': 'The Chocolate Bar That Invented the Microwave', 'fps': 30, 'width': 1080, 'height': 1920, 'duration': DUR,
        'set': 'station', 'extraSets': ['lab'], 'words': words, 'cast': cast, 'labEvents': lab_events,
        'train': {'x0': -200, 'v': 0, 'a': 0}, 'screens': {}, 'shots': shots, 'sfx': sfx,
        'vo': 'vo.wav', 'camShake': 0, 'idleSway': 1.3, 'post': {'grain': 0, 'vignette': 0, 'sharpen': 0.55, 'ink': 1.0}, 'dissolveLinear': True, 'musicSwellAt': t_first, 'musicEndAt': DUR - 0.2}
(here / 'film.json').write_text(json.dumps(film, indent=1))
lens = [s['t1'] - s['t0'] for s in shots]
print(len(shots), 'shots; avg', round(sum(lens) / len(lens), 2), 'max', round(max(lens), 2), 'min', round(min(lens), 2))

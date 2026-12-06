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
    'percy': {'name': 'Percy Spencer', 'bodyW': 1.0, 'bodyH': 1.0, 'color': '#4a5a6e', 'hair': 'side-part', 'hairColor': '#4a4440', 'glasses': True, 'extras': ['lapels', 'tie']},
    'cw': {'name': 'Coworker', 'bodyW': 0.95, 'bodyH': 1.0, 'color': '#eeeae0', 'hair': 'tuft', 'hairColor': '#6b4126', 'extras': ['collar', 'tie', 'nametag:LAB']},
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

# 01 hook: Percy pulls his hand from his pocket (medium, magnetron glowing behind)
shot('s01-pocket', 0.0, t_freezes, cam('pushIn', [0.0, 1.25, 1.9], [0.05, 1.2, 1.45], [0.3, 1.0, -0.55], 32), [
    A('percy', PX, [K(0, pose='pocket', eyes='dot', brows='flat', mouth='smile'), K(t_pocket + 0.15, pose='show-choc', eyes='dot', brows='flat', mouth='line', pop=True)])])
# 02 freeze: snap zoom onto the face + chocolate hand
shot('s02-freeze', t_freezes, t_the1, cam('snapZoom', [0.32, 1.3, 1.1], [0.32, 1.25, 0.55], [0.32, 1.1, -0.55], 34, 0.02), [
    A('percy', PX, [K(0, pose='show-choc', eyes='wide', brows='raised', mouth='o', extras=['sweat'])])])
# 03 the chocolate bar melts (insert on the side table)
shot('s03-choc', t_the1, t_he1, cam('pushIn', [-4.62, 1.42, 1.95], [-4.72, 1.25, 1.72], [-4.9, 0.92, 1.35], 30, 0.03))
# 04 standing in front of an active magnetron (wide, push)
shot('s04-magnetron', t_he1, t_tube, cam('pushIn', [2.6, 1.6, 2.6], [2.0, 1.45, 1.8], [0.3, 1.0, -1.2], 26), [
    A('percy', PX, [K(0, pose='stand', eyes='dot', brows='flat', mouth='line')])])
# 05 the tube that powers Raytheon's radar: the radar dish
shot('s05-radar', t_tube, t_and1, cam('pushIn', [-4.6, 1.3, 1.2], [-4.9, 1.4, 0.6], [-6.0, 2.3, -3.5], 30, 0.05, lookTo=[-6.0, 2.5, -3.5]))
# 06 nothing in the room is hot: Percy looks around, puzzled
shot('s06-nothing-hot', t_and1, t_no1, cam('pushIn', [0.35, 1.3, 1.6], [0.35, 1.28, 1.3], [0.3, 1.05, -0.55], 32), [
    A('percy', PX, [K(0, pose='shrug', eyes='squint', brows='raised', mouth='frown')])])
# 07-09 No fire. No stove. Just a hum.
shot('s07-no-fire', t_no1, t_no2, cam('static', [-2.2, 1.35, 0.4], [-2.2, 1.35, 0.4], [-2.6, 1.0, -1.6], 30, 0.02))
shot('s08-no-stove', t_no2, t_just, cam('static', [1.9, 1.3, 0.2], [1.9, 1.3, 0.2], [2.6, 1.0, -1.8], 30, 0.02))
shot('s09-hum', t_just, t_spencer1, cam('pushIn', [0.05, 1.32, -0.6], [0.15, 1.27, -0.95], MAG, 32, 0.01))
# 10 never finished grammar school: Percy holds up a card
shot('s10-school', t_spencer1, t_but, cam('pushIn', [0.3, 1.25, 1.55], [0.3, 1.22, 1.3], [0.3, 1.05, -0.55], 32), [
    A('percy', PX, [K(0, pose='show-slip', eyes='dot', brows='flat', mouth='smile', slip={'title': 'SCHOOL', 'big': 'QUIT 12', 'stamp': 'X', 'stampColor': '#d9342b'}, pop=True)])], tr='dissolve', dissolve=0.25)
# 11 but he knows something is wrong with this picture: over-the-shoulder to the tube, point on 'picture'
shot('s11-wrong', t_but, t_next, cam('pushIn', [0.55, 1.35, 1.5], [0.5, 1.32, 1.15], [0.1, 1.05, -1.0], 30), [
    A('percy', [-0.35, 0, -0.6], [K(0, pose='stand', eyes='squint', brows='angry', mouth='line'), K(t_picture, pose='point', eyes='smug', brows='oneup', mouth='smirk', pop=True)])])
# 12 the next day: a bag of popcorn kernels (dissolve = time jump)
shot('s12-popcorn-bag', t_next, t_sets, cam('pushIn', [-0.55, 1.35, -0.45], [-0.62, 1.28, -0.75], [-0.75, 1.0, -1.5], 30, 0.03), [
    A('percy', [-1.45, 0, -0.85], [K(0, pose='hand-on-hip', eyes='happy', brows='raised', mouth='smile')])], tr='dissolve', dissolve=0.35)
# 13 sets them near the tube: side angle, horn aimed at the kernels
shot('s13-near-tube', t_sets, t_they1, cam('pushIn', [-0.2, 1.22, -0.6], [-0.3, 1.2, -0.75], [-0.55, 1.05, -1.55], 28, 0.03))
# 14 popcorn erupts
shot('s14-popping', t_they1, t_then, cam('pushIn', [-0.62, 1.2, -0.2], [-0.66, 1.18, -0.42], [-0.7, 1.08, -1.45], 30, 0.18))
# 15 then he tries an egg
shot('s15-egg', t_then, t_it, cam('pushIn', [0.0, 1.3, 1.4], [0.0, 1.28, 1.15], [0.0, 1.05, -0.55], 32), [
    A('percy', [0.0, 0, -0.55], [K(0, pose='hold-egg', eyes='happy', brows='raised', mouth='grin-teeth', pop=True)])])
# 16 trembles, swells, bursts (egg close-up, holds 0.3 s after the burst)
shot('s16-egg-swell', t_it, t_coworker - 0.2, cam('pushIn', [-0.3, 1.12, -0.72], [-0.32, 1.1, -0.85], [-0.35, 1.04, -1.25], 32, 0.04))
# 17 in a coworker's face
shot('s17-egg-face', t_coworker - 0.2, t_spencer2, cam('pushIn', [0.2, 1.32, 1.55], [0.2, 1.3, 1.35], [0.2, 1.1, 0.35], 34, 0.25), [
    A('cw', [0.2, 0, 0.35], [K(0, pose='hands-up-shield', eyes='squint', brows='angry', mouth='grimace', extras=['egg'], pop=True)])])
# 18 Spencer is grinning
shot('s18-grin', t_spencer2, t_invisible, cam('snapZoom', [0.3, 1.32, 1.3], [0.3, 1.3, 0.75], [0.3, 1.15, -0.55], 34, 0.02), [
    A('percy', PX, [K(0, pose='stand', eyes='happy', brows='raised', mouth='grin-teeth'), K(t_grinning, pose='cheer', eyes='happy', brows='raised', mouth='grin-teeth', pop=True)])])
# 19 the invisible waves aren't heating the air: waves pulse out of the horn (dimmed lab)
shot('s19-waves', t_invisible, t_they2, cam('pushIn', [-1.1, 1.35, 0.1], [-1.05, 1.32, -0.2], [-0.75, 1.12, -1.6], 30, 0.03), **DIM)
# 20 shaking the water inside the food: molecule zone
shot('s20-molecules', t_they2, t_he2, cam('pushIn', [40, 1.5, 7.0], [40, 1.5, 5.0], [40, 1.5, 0], 30, 0.04), tr='dissolve', dissolve=0.3, **VOID)
# 21 builds a metal box to trap the waves: door slams on 'trap'
shot('s21-box', t_he2, t_and2, cam('pushIn', [-1.3, 1.4, 0.75], [-1.4, 1.36, 0.45], [-1.85, 1.0, -1.2], 30, 0.04), [
    A('percy', [-1.35, 0, -0.95], [K(0, pose='point', eyes='dot', brows='flat', mouth='smile'), K(t_trap, pose='cheer', eyes='happy', brows='raised', mouth='grin-teeth', pop=True)])], tr='dissolve', dissolve=0.3)
# 22 in 1945 files a patent: top-down, FILED stamp on 'patent'
shot('s22-patent', t_and2, t_first, cam('pushIn', [-4.2, 2.0, 1.55], [-4.22, 1.65, 1.42], [-4.25, 0.9, 1.25], 30, 0.02))
# 23 the first oven stands over five feet tall: tilt up the Radarange
shot('s23-radarange', t_first, t_weighs, cam('pushIn', [3.3, 0.7, 4.0], [3.4, 0.8, 3.7], [4.85, 0.6, 1.6], 28, 0.03, lookTo=[5.0, 1.75, 1.5]), [
    A('percy', [4.4, 0, 1.8], [K(0, pose='stand', eyes='wide', brows='raised', mouth='o')])], tr='dissolve', dissolve=0.3)
# 24 weighs about 750 pounds: Percy shows the card
shot('s24-750', t_weighs, t_they3, cam('pushIn', [3.6, 1.3, 4.5], [3.75, 1.28, 4.1], [4.75, 1.1, 1.6], 28), [
    A('percy', [4.25, 0, 2.0], [K(0, pose='show-slip', eyes='happy', brows='raised', mouth='grin-teeth', slip={'title': 'WEIGHT', 'big': '750 LB', 'stamp': '!'}, pop=True)])])
# 25 they call it the Radarange: push to the nameplate
shot('s25-name', t_they3, DUR, cam('pushIn', [4.6, 1.75, 3.0], [4.85, 1.72, 2.2], [5.05, 1.68, 1.45], 30, 0.02))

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
        'vo': 'vo.wav', 'musicSwellAt': t_first, 'musicEndAt': DUR - 0.2}
(here / 'film.json').write_text(json.dumps(film, indent=1))
lens = [s['t1'] - s['t0'] for s in shots]
print(len(shots), 'shots; avg', round(sum(lens) / len(lens), 2), 'max', round(max(lens), 2), 'min', round(min(lens), 2))

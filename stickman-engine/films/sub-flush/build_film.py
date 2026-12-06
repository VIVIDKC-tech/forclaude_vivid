"""Builds film.json for 'Why You Can't Flush Wrong on a Submarine' (VO untouched).
Absolute times in seconds; actor keys become shot-local. Sub set origin x = 800, surface at x = 1100.
Transitions follow the reference channel: dissolves for time jumps, blurred fly-through paths for
place jumps, hard cuts for the late punches."""
import json
from pathlib import Path

here = Path(__file__).parent
words = json.loads((here / 'words.json').read_text())
for i, w in enumerate(words):
    if w['w'] in ('submarine?', 'lost.') or (w['w'] == 'flush.' and i == len(words) - 1):
        w['emph'] = True

X, SX = 800, 1100
cast = {
    'pip': {'name': 'Pip', 'bodyW': 1.0, 'bodyH': 0.9, 'color': '#f5c518', 'hair': 'tuft', 'hairColor': '#6b4126', 'extras': ['collar']},
    'tg': {'name': 'Toilet Guy', 'bodyW': 0.95, 'bodyH': 1.05, 'color': '#2b4a8a', 'hair': 'cap', 'capColor': '#f4f1ea', 'extras': ['collar', 'stripe']},
    'cap': {'name': 'Captain', 'bodyW': 1.05, 'bodyH': 1.1, 'color': '#1f2733', 'hair': 'cap', 'capColor': '#141a22', 'mustache': True, 'extras': ['collar', 'buttons']},
    'c1': {'name': 'Crew', 'bodyW': 0.9, 'bodyH': 0.95, 'color': '#3d5a7a', 'hair': 'side-part', 'hairColor': '#3a2a1a', 'extras': ['stripe']},
    'c2': {'name': 'Crew', 'bodyW': 0.92, 'bodyH': 1.0, 'color': '#4a6a5a', 'hair': 'tuft', 'hairColor': '#2a1d17', 'extras': ['stripe']},
}

shots = []
def shot(id, t0, t1, cam, actors=(), grade='sub', light='sub-in', **kw):
    acts = []
    for a in actors:
        keys = []
        for k in a['keys']:
            k = dict(k); k['at'] = round(max(0, k['at'] - t0), 3)
            if 'talk' in k: k['talk'] = [round(k['talk'][0] - t0, 3), round(k['talk'][1] - t0, 3)]
            keys.append(k)
        acts.append({**a, 'keys': keys})
    s = {'id': id, 't0': t0, 't1': t1, 'grade': grade, 'light': light, 'transitionIn': kw.pop('tr', 'cut'), 'camera': cam, 'actors': acts}
    s.update(kw); shots.append(s)

def S(x, y, z): return [round(x + X, 3), y, z]
def F(x, y, z): return [round(x + SX, 3), y, z]
def A(id, pos, keys, tint='#f4f1ee', surf=False, **kw): return {'id': id, 'pos': (F if surf else S)(*pos), 'tint': tint, 'keys': keys, **kw}
def K(at, **kw): return {'at': at, **kw}
def cam(move, frm, to, look, lens, shake=0.12, lookTo=None, f=S):
    c = {'move': move, 'from': f(*frm), 'to': f(*to), 'lookAt': f(*look), 'lens': lens, 'shake': shake}
    if lookTo: c['lookAtTo'] = f(*lookTo)
    return c
def path(pts, looks, lens, ease=None, t0=None, t1=None, shake=0.05, roll=None, f=S):
    c = {'move': 'path', 'path': [f(*p) for p in pts], 'looks': [f(*p) for p in looks], 'lens': lens, 'shake': shake}
    if ease: c['ease'] = ease
    if t0 is not None: c['t0'] = t0
    if t1 is not None: c['t1'] = t1
    if roll: c['roll'] = roll
    return c

RED = dict(light='sub-red', grade='sub-red')
GAS = dict(light='sub-gas', grade='sub-gas')
OCEAN = dict(light='ocean', grade='ocean')
PIPE = dict(light='pipe', grade='sub')
SURF = dict(light='surface', grade='surface')
DUSK = dict(light='surface-dusk', grade='dusk')
TOILET = [9.3, 0.55, -1.3]
TG_GUARD = [K(0, pose='hand-on-hip', eyes='squint', brows='angry', mouth='line')]

# 01 hook: inside the head, pull back out through the porthole to reveal the sub in the deep (place jump)
shot('s01-hook', 0.0, 2.57, path([[9.3, 1.5, 0.9], [9.45, 1.65, 1.9], [9.5, 1.7, 2.7], [11, 2.4, 7], [16, 4, 15]],
     [TOILET, [9.3, 0.8, -1.0], [9.5, 1.4, 0], [8, 1.6, 0], [5, 1.8, 0]], 30, t0=0.45, t1=2.4), light='sub-in',
     blur=[[1.0, 2.0, 8, 1.6]], fogOverride=None)
# 02 the whole crew goes down with it: sub noses down and sinks
shot('s02-down', 2.57, 4.65, cam('pushIn', [22, 6, 22], [20, 3, 19], [2, 0, 0], 26, 0.15, lookTo=[2, -3, 0]), **OCEAN)
# 03 dissolve (time jump to the rules): only one man may flush
shot('s03-one-man', 4.65, 7.88, cam('pushIn', [9.0, 1.4, 1.9], [9.1, 1.35, 1.4], [9.4, 0.95, -0.9], 30, 0.08), [
     A('tg', [9.75, 0, -0.75], [K(4.65, pose='hand-on-hip', eyes='squint', brows='angry', mouth='line'),
                               K(6.28, pose='point-up', eyes='smug', brows='oneup', mouth='smirk', pop=True)])], tr='dissolve', dissolve=0.35)
# 04 the toilet guy, trained and certified
shot('s04-certified', 7.88, 10.21, cam('pushIn', [9.55, 1.35, 1.2], [9.6, 1.3, 0.85], [9.75, 1.05, -0.75], 34, 0.06), [
     A('tg', [9.75, 0, -0.75], [K(7.88, pose='stand', eyes='smug', brows='flat', mouth='smirk'),
                               K(9.08, pose='show-slip', eyes='happy', brows='raised', mouth='grin-teeth', slip={'title': 'CERTIFIED', 'big': 'TOILET', 'stamp': 'OK', 'stampColor': '#2e9e4f'}, pop=True)])])
# 05 new guy needs to go (control room, looking toward the head door)
shot('s05-new-guy', 10.21, 12.59, cam('pushIn', [4.0, 1.3, 1.5], [4.6, 1.3, 1.2], [7.1, 0.95, 0.2], 30, 0.1), [
     A('pip', [6.6, 0, 0.1], [K(10.21, pose='stand', eyes='dot', brows='flat', mouth='smile'),
                              K(10.80, pop=True, eyes='wide'), K(11.35, eyes='squint', brows='worried', mouth='grimace', extras=['sweat'])]),
     A('tg', [7.7, 0, 0.35], TG_GUARD)])
# 06 "Wait for me."
shot('s06-wait', 12.59, 14.68, cam('pushIn', [6.7, 1.35, 1.7], [6.95, 1.33, 1.35], [7.7, 1.1, 0.35], 32, 0.08), [
     A('tg', [7.7, 0, 0.35], [K(12.59, pose='hand-on-hip', eyes='squint', brows='angry', mouth='line'),
                              K(13.55, pose='point', talk=[13.55, 14.37], pop=True)]),
     A('pip', [6.6, 0, 0.1], [K(0, pose='stand', eyes='squint', brows='worried', mouth='grimace', extras=['sweat'])])])
# 07 the new guy laughs
shot('s07-laughs', 14.68, 15.70, cam('pushIn', [5.7, 1.25, 1.5], [5.9, 1.25, 1.2], [6.6, 1.05, 0.1], 34, 0.08), [
     A('pip', [6.6, 0, 0.1], [K(14.68, pose='stand', eyes='happy', brows='raised', mouth='grin-teeth'), K(15.29, pose='arms-up', pop=True)])])
# 08 "It's a toilet. How hard can it be?"
shot('s08-how-hard', 15.70, 18.20, cam('arc', [5.4, 1.3, 1.9], [6.3, 1.3, 2.0], [6.6, 1.0, 0.1], 32, 0.08), [
     A('pip', [6.6, 0, 0.1], [K(15.70, pose='shrug', eyes='smug', brows='oneup', mouth='smirk', talk=[15.70, 18.0])])])
# 09 he shuts the door (insert)
shot('s09-door', 18.20, 19.06, cam('pushIn', [10.5, 1.4, 1.0], [10.3, 1.38, 0.85], [8.3, 1.0, 0.4], 30, 0.1), [
     A('pip', [8.6, 0, 0.25], [K(0, pose='hand-on-hip', eyes='smug', brows='oneup', mouth='smirk')])])
# 10 pulls the lever (insert)
shot('s10-lever', 19.06, 19.98, cam('pushIn', [8.6, 1.35, -0.6], [8.7, 1.3, -0.9], [8.85, 1.2, -1.7], 34, 0.08), [
     A('pip', [8.75, 0, -0.55], [K(0, pose='point', eyes='dot', brows='flat', mouth='smile')])])
# 11 turns the valve
shot('s11-valve', 19.98, 20.87, cam('pushIn', [9.6, 1.25, -0.6], [9.65, 1.2, -0.95], [9.75, 1.15, -1.62], 36, 0.08))
# 12 a jet of freezing seawater blasts him in the face
shot('s12-jet', 20.87, 23.80, cam('pushIn', [10.4, 1.15, 0.9], [10.25, 1.12, 0.65], [9.45, 0.95, -0.6], 30, 0.25), [
     A('pip', [9.45, 0, -0.45], [K(20.87, pose='stand', eyes='dot', brows='flat', mouth='line'),
                                 K(21.20, eyes='wide', brows='raised', mouth='o', pop=True),
                                 K(22.37, pose='arms-up', eyes='sleep', brows='worried', mouth='open-shout', extras=['sweat'], pop=True)])])
# 13 lights flicker red, crew coughing (dissolve: things escalate)
shot('s13-flicker', 23.80, 26.51, cam('pushIn', [7.2, 1.4, 1.6], [6.7, 1.35, 1.35], [4.3, 1.1, 0.0], 26, 0.2), [
     A('c1', [3.6, 0, -0.4], [K(23.80, pose='stand', eyes='wide', brows='worried', mouth='o'), K(25.48, eyes='squint', mouth='grimace', pose='bow', pop=True)]),
     A('c2', [5.0, 0, 0.5], [K(23.80, pose='stand', eyes='wide', brows='worried', mouth='o'), K(25.79, eyes='sleep', mouth='open-shout', pose='bow', pop=True)])], **RED)
# 14 captain: "Gas! Surface now!"
shot('s14-captain', 26.51, 28.84, cam('snapZoom', [4.6, 1.4, 2.0], [4.5, 1.35, 1.45], [4.6, 1.25, 0.0], 32, 0.25), [
     A('cap', [4.6, 0, 0.0], [K(26.51, pose='stand', eyes='wide', brows='angry', mouth='o'),
                              K(27.16, pose='point-up', eyes='wide', brows='angry', talk=[27.16, 28.45], pop=True)])], **RED)
# 15 the sub surfaces (place jump: blurred fly-in)
shot('s15-surfaces', 28.84, 30.53, path([[30, 3, 30], [18, 2, 18], [12, 2.2, 12]], [[0, 2, 0], [0, 2, 0], [0, 3, 0]], 26, ease='out', f=F),
     blur=[[28.84, 29.3, 8, 1.6]], **SURF)
# 16 enemy planes circling
shot('s16-planes', 30.53, 32.94, cam('pushIn', [9, 1.5, 13], [8, 1.7, 11.5], [0, 6, 0], 20, 0.2, lookTo=[0, 9, 0], f=F), **SURF)
# 17 pivot (dissolve): soaked Pip: why not just flush?
shot('s17-pivot', 32.94, 35.94, cam('pushIn', [9.2, 1.3, 1.9], [9.25, 1.27, 1.45], [9.4, 1.0, -0.4], 32, 0.08), [
     A('pip', [9.4, 0, -0.4], [K(32.94, pose='shrug', eyes='squint', brows='worried', mouth='grimace', extras=['sweat']),
                               K(35.21, pose='point-up', eyes='dot', brows='raised', mouth='smile', extras=[], pop=True)])], tr='dissolve', dissolve=0.35)
# 18 deep underwater the ocean pushes in on the hull (place jump: blurred pull-out)
shot('s18-pressure', 35.94, 40.07, path([[12, 3, 3], [16, 5, 14], [10, 6, 24]], [[9, 1.4, 0], [4, 1.4, 0], [2, 1.4, 0]], 28, t1=37.4),
     blur=[[35.94, 36.6, 8, 1.6]], **OCEAN)
# 19 the toilet can't drain
shot('s19-cant-drain', 40.07, 41.59, cam('pushIn', [9.3, 1.5, 0.3], [9.3, 1.35, -0.2], TOILET, 34, 0.1))
# 20 blast it out with high pressure air: dive into the pipe (blurred fly-through)
shot('s20-pipe', 41.59, 44.44, path([[0, 0, 22], [0, 0.05, 10], [0, -0.05, -4], [0, 0, -16]], [[0, 0, 10], [0, 0, -2], [0, 0, -16], [0, 0, -30]], 30, ease='in', f=lambda x, y, z: [x + X, y - 60, z + 60]),
     blur=[[41.59, 44.44, 6, 1.4]], **PIPE)
# 21 valves in one exact order: 1, 2, 3
shot('s21-valves', 44.44, 47.31, cam('pushIn', [8.0, 1.5, 0.3], [8.35, 1.48, 0.3], [10.85, 1.45, 0.3], 24, 0.08), [
     A('tg', [10.0, 0, -1.35], [K(0, pose='point', eyes='squint', brows='flat', mouth='line')])])
# 22 get the order wrong: red, then the ocean rushes in (hard cut into the pipe)
shot('s22-wrong', 47.31, 48.47, cam('pushIn', [8.5, 1.5, 0.3], [8.8, 1.5, 0.3], [10.85, 1.45, 0.3], 26, 0.25), **RED)
shot('s23-flood', 48.47, 50.53, cam('pushIn', [0, 0, -3], [0, 0, 2], [0, 0, -20], 30, 0.35, f=lambda x, y, z: [x + X, y - 60, z + 60]), **PIPE)
# 24 under the toilet sit giant batteries (blurred descent through the grating)
shot('s24-batteries', 50.53, 53.83, path([[9.5, 2.8, 1.7], [9.5, 1.5, 1.3], [9.3, 0.75, 1.15]], [[9.3, 0.4, -1.3], [9.4, -0.4, -0.2], [9.2, -0.7, -0.5]], 28, t1=52.6),
     blur=[[50.8, 51.9, 8, 1.6]], subMode='warm')
# 25 seawater hits the batteries: chlorine gas
shot('s25-chlorine', 53.83, 56.76, cam('pushIn', [8.3, 0.85, 1.4], [8.5, 0.7, 1.2], [9.3, -0.65, -0.3], 30, 0.2), **GAS)
# 26 poison gas, nowhere to go but up (rise to the crew, blurred)
shot('s26-gas-up', 56.76, 59.02, path([[8.4, 0.6, 1.3], [7.2, 1.1, 1.6], [5.6, 1.6, 1.8]], [[7.5, -0.4, 0], [6.0, 0.8, 0], [4.2, 1.1, 0]], 28, t1=58.4),
     [A('c1', [4.0, 0, 0.1], [K(0, pose='bow', eyes='sleep', brows='worried', mouth='o')]),
      A('cap', [5.0, 0, -0.6], [K(0, pose='stand', eyes='squint', brows='worried', mouth='grimace', extras=['sweat'])])],
     blur=[[57.0, 58.2, 8, 1.6]], **GAS)
# 27 1945 (dissolve, time jump): a German sub was lost
shot('s27-1945', 59.02, 63.32, cam('pushIn', [-15, 2.6, 19], [-12, 2.2, 15], [0, 0, 0], 28, 0.08, f=F), tr='dissolve', dissolve=0.45, **DUSK)
# 28 hard cut: because of one flush (the toilet under a spotlight, iris out)
shot('s28-one-flush', 63.32, 65.7, cam('pushIn', [9.3, 1.25, 1.7], [9.3, 1.1, 0.9], [9.3, 0.4, -1.3], 30, 0.05), subMode='spot',
     iris={'t0': 64.95, 't1': 65.45, 'point': S(9.3, 0.45, -1.3)}, grade='sub-red')

sub_events = {
    'subTrack': [{'from': 0, 'to': 0.01, 'y0': 0, 'y1': 0, 'p0': 0, 'p1': 0},
                 {'from': 2.57, 'to': 4.65, 'y0': 0, 'y1': -6, 'p0': 0, 'p1': -14},
                 {'from': 4.65, 'to': 4.66, 'y0': 0, 'y1': 0, 'p0': 0, 'p1': 0}],
    'surfaceTrack': [{'from': 28.84, 'to': 30.2, 'y0': -7, 'y1': -1.7, 'p0': 6, 'p1': 0},
                     {'from': 59.02, 'to': 63.3, 'y0': -1.9, 'y1': -9, 'p0': 0, 'p1': 22}],
    'doorClose': 18.45, 'lever': 19.40, 'valveTurn': 20.30, 'jet': [21.20, 23.80],
    'valves': [{'from': 0, 's': ['off', 'off', 'off']}, {'from': 45.03, 's': ['green', 'off', 'off']},
               {'from': 45.62, 's': ['green', 'green', 'off']}, {'from': 46.02, 's': ['green', 'green', 'green']},
               {'from': 47.31, 's': ['green', 'red', 'red']}, {'from': 50.5, 's': ['off', 'off', 'off']}],
    'pressure': [35.94, 40.07], 'squeezeAt': 39.27, 'airBlast': [42.1, 44.44], 'flood': [48.47, 50.53],
    'drip': [54.0, 56.76], 'gas': [54.6, 59.02], 'gasUp': [56.76, 59.02], 'spray': [29.0, 30.6],
}
sfx = [
    {'at': 1.0, 'type': 'whoosh'}, {'at': 2.6, 'type': 'alarm'}, {'at': 2.7, 'type': 'rumble', 'dur': 2.0},
    {'at': 6.28, 'type': 'pop'}, {'at': 9.08, 'type': 'stamp'}, {'at': 10.80, 'type': 'pop'}, {'at': 13.55, 'type': 'pop'},
    {'at': 15.29, 'type': 'pop'}, {'at': 18.45, 'type': 'thud'}, {'at': 19.40, 'type': 'beep'}, {'at': 20.30, 'type': 'whooshDown'},
    {'at': 21.20, 'type': 'whoosh'}, {'at': 22.37, 'type': 'pop'}, {'at': 24.14, 'type': 'alarm'}, {'at': 27.16, 'type': 'alarm'},
    {'at': 28.84, 'type': 'whoosh'}, {'at': 29.0, 'type': 'rumble', 'dur': 1.6}, {'at': 30.6, 'type': 'rumble', 'dur': 2.2},
    {'at': 35.21, 'type': 'pop'}, {'at': 35.94, 'type': 'whooshDown'}, {'at': 39.27, 'type': 'thud'}, {'at': 41.59, 'type': 'whoosh'},
    {'at': 42.1, 'type': 'rumble', 'dur': 2.2}, {'at': 45.03, 'type': 'beep'}, {'at': 45.62, 'type': 'beep'}, {'at': 46.02, 'type': 'beep'},
    {'at': 47.31, 'type': 'alarm'}, {'at': 48.47, 'type': 'rumble', 'dur': 2.0}, {'at': 50.6, 'type': 'whooshDown'},
    {'at': 54.62, 'type': 'thud'}, {'at': 56.76, 'type': 'whoosh'}, {'at': 59.02, 'type': 'chime'}, {'at': 62.62, 'type': 'thud'},
    {'at': 63.32, 'type': 'stamp'}, {'at': 64.95, 'type': 'whooshDown'},
]
film = {'look': 'classic', 'slug': 'sub-flush', 'title': "Why You Can't Flush Wrong on a Submarine", 'fps': 30, 'width': 1080, 'height': 1920, 'duration': 65.7,
        'set': 'station', 'extraSets': ['sub'], 'words': words, 'cast': cast, 'subEvents': sub_events,
        'train': {'x0': -200, 'v': 0, 'a': 0}, 'screens': {}, 'shots': shots, 'sfx': sfx,
        'vo': 'vo.wav', 'musicSwellAt': 59.02, 'musicEndAt': 65.4}
(here / 'film.json').write_text(json.dumps(film, indent=1))
print(len(shots), 'shots; max len', round(max(s['t1'] - s['t0'] for s in shots), 2))

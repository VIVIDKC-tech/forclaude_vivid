"""Builds film.json for 'The 20-Second Apology' from words.json (VO is used untouched).
Times below are absolute seconds; actor keys are converted to shot-local time."""
import json
from pathlib import Path

here = Path(__file__).parent
words = json.loads((here / 'words.json').read_text())
for w in words:
    if w['w'] in ('sorry.', 'promise.', 'job.'):
        w['emph'] = True

PIP = {'name': 'Pip', 'bodyW': 1.0, 'bodyH': 0.9, 'color': '#f5c518', 'hair': 'tuft', 'hairColor': '#6b4126', 'extras': ['collar', 'nametag:PIP']}
cast = {
    'ono': {'name': 'Ono', 'bodyW': 0.9, 'bodyH': 1.08, 'color': '#2f5fd0', 'hair': 'cap', 'capColor': '#1f3566', 'mustache': True, 'extras': ['collar', 'tie', 'buttons']},
    'pip': PIP,
    'mika': {'name': 'Mika', 'bodyW': 0.85, 'bodyH': 1.0, 'color': '#7d4fc9', 'hair': 'side-part', 'hairColor': '#1e1b22', 'extras': ['buttons']},
    'boss': {'name': 'Boss', 'bodyW': 1.05, 'bodyH': 1.05, 'color': '#6b4a2e', 'hair': 'side-part', 'hairColor': '#2a2a2a', 'mustache': True, 'extras': ['collar', 'tie']},
}
crowd_cols = ['#d9342b', '#2fb5a6', '#f28a2e', '#4caf50', '#e86a9a', '#5a6a7a', '#8d6e63', '#3f51b5']
hairs = ['tuft', 'side-part', 'cap', 'side-part', 'tuft', 'cap', 'side-part', 'tuft']
for i, c in enumerate(crowd_cols):
    cast[f'c{i+1}'] = {'name': f'Rider {i+1}', 'bodyW': 0.8 + (i % 3) * 0.1, 'bodyH': 0.9 + (i % 2) * 0.15, 'color': c,
                       'hair': hairs[i], 'hairColor': ['#1e1b22', '#6b4126', '#3a2a1a'][i % 3], 'capColor': '#20242c', 'extras': ['collar'] if i % 2 else []}

shots = []
def shot(id, t0, t1, cam, actors=(), grade='morning-platform', light='morning-platform', **kw):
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

def A(id, pos, keys, tint='#f1ede8', **kw): return {'id': id, 'pos': pos, 'tint': tint, 'keys': keys, **kw}
def K(at, **kw): return {'at': at, **kw}
def cam(move, frm, to, look, lens, shake=0.15, lookTo=None):
    c = {'move': move, 'from': frm, 'to': to, 'lookAt': look, 'lens': lens, 'shake': shake}
    if lookTo: c['lookAtTo'] = lookTo
    return c

EVE = dict(grade='evening-platform', light='evening-platform')
board_cam = lambda t0: cam('snapZoom', [-2.6, 2.6, 7.6], [-2.6, 3.4, 4.5], [-2.6, 3.5, 0.55], 24, 0.25)
clock_cam = cam('snapZoom', [1.7, 2.6, 6.4], [1.7, 3.4, 4.25], [1.7, 3.45, 0.55], 35, 0.25)

# S1 hook wide: train leaves
shot('s01-hook', 0.0, 2.80, cam('pushIn', [-0.3, 1.2, 6.6], [-0.4, 1.25, 5.6], [-0.4, 1.95, -1.5], 28), [
    A('ono', [-1.7, 0, -0.5], [K(0, pose='stand', eyes='side', brows='flat', mouth='line'), K(2.07, eyes='wide', brows='raised', mouth='o', pop=True)], '#fff4e6'),
    A('pip', [0.9, 0, 0.6], [K(0, pose='hold-phone', eyes='dot', brows='flat', mouth='smile')]),
    A('c3', [3.2, 0, 1.6], [K(0, pose='stand', eyes='side')]),
    A('c5', [-4.0, 0, 1.9], [K(0, pose='hold-phone', eyes='dot')]),
])
# S2 board flips to apology, Ono bows
shot('s02-company-sorry', 2.80, 4.33, cam('pushIn', [-2.25, 0.6, 4.8], [-2.45, 0.75, 3.8], [-2.45, 1.8, 0.0], 24, 0.2), [
    A('ono', [-2.4, 0, -0.3], [K(2.8, pose='stand', eyes='wide', brows='worried', mouth='grimace', extras=['sweat']),
                                K(3.66, pose='bow', eyes='sleep', brows='worried', mouth='line', extras=['sweat'], pop=True)], '#ffe8e4', rim='#ff6a5c'),
], grade='board-alarm')
# S3 snap on the apology board
shot('s03-in-public', 4.33, 5.56, board_cam(4.33), grade='board-alarm')
# S4 clock macro, ticking seconds
shot('s04-to-the-second', 5.56, 7.54, clock_cam)
# S5 board rules
shot('s05-rules', 7.54, 10.57, cam('pushIn', [-2.6, 3.3, 5.0], [-2.6, 3.45, 4.4], [-2.6, 3.5, 0.55], 24, 0.15))
# S6 Pip shrugs
shot('s06-shrug', 10.57, 11.81, cam('arc', [2.7, 1.2, 3.6], [1.6, 1.15, 3.3], [1.3, 1.15, 0.6], 40, 0.1), [
    A('pip', [1.3, 0, 0.6], [K(10.57, pose='hold-phone', eyes='dot', brows='flat', mouth='line'),
                             K(11.35, pose='shrug', eyes='smug', brows='oneup', mouth='smirk', pop=True)]),
    A('mika', [3.6, 0, -0.4], [K(0, pose='stand', eyes='side')], '#ece9ef'),
])
# S7 Pip close: "Twenty seconds? Who even noticed?"
shot('s07-who-noticed', 11.81, 13.87, cam('pushIn', [1.5, 1.35, 2.9], [1.4, 1.35, 2.5], [1.3, 1.25, 0.6], 45, 0.1), [
    A('pip', [1.3, 0, 0.6], [K(11.81, pose='shrug', eyes='smug', brows='oneup', mouth='smirk', talk=[11.81, 13.45]), K(13.5, eyes='side')]),
])
# S8 six months later (evening)
shot('s08-six-months', 13.87, 15.59, cam('pushIn', [-1.4, 1.5, 7.8], [-2.2, 2.3, 6.2], [-2.6, 3.4, 0.55], 26, 0.12), tr='flash', **EVE)
# S9 clock: 25 seconds early
shot('s09-25-early', 15.59, 17.58, clock_cam, **EVE)
# S10 riders left on the platform
shot('s10-left-behind', 17.58, 19.74, cam('pushIn', [1.8, 1.0, 5.2], [1.2, 1.05, 4.4], [-0.5, 1.35, -2.0], 24, 0.3), [
    A('c1', [-1.2, 0, -0.9], [K(0, pose='run', eyes='wide', brows='worried', mouth='open-shout')], '#ffe9dc'),
    A('c2', [0.6, 0, 0.2], [K(0, pose='arms-up', eyes='wide', brows='worried', mouth='o')], '#ffe9dc'),
    A('c4', [2.2, 0, 1.0], [K(0, pose='run', eyes='wide', brows='worried', mouth='grimace', extras=['sweat'])], '#ffe9dc'),
    A('mika', [-3.0, 0, 0.4], [K(0, pose='stand', eyes='wide', brows='worried', mouth='frown')], '#ffe9dc'),
], **EVE)
# S11 POV phone: apology goes around the world
shot('s11-world', 19.74, 21.92, cam('pushIn', [-14, 1.2, 3.95], [-14, 1.2, 3.62], [-14, 1.2, 2.0], 35, 0.2), bloom=0.04, **EVE)
# S12 Pip puzzled (present day)
shot('s12-why', 21.92, 24.70, cam('pushIn', [1.45, 1.35, 3.0], [1.35, 1.3, 2.45], [1.3, 1.25, 0.6], 45, 0.1), [
    A('pip', [1.3, 0, 0.6], [K(21.92, pose='stand', eyes='squint', brows='worried', mouth='line'), K(23.0, pose='shrug', eyes='wide', brows='raised', mouth='o', pop=True)]),
], tr='flash')
# S13a crowd: millions plan their mornings
crowd = [('c1', [-3.5, 0, 0.6]), ('c2', [-2.3, 0, 1.6]), ('c3', [-1.1, 0, 0.2]), ('c4', [0.2, 0, 1.3]), ('c5', [1.4, 0, 0.3]),
         ('c6', [2.6, 0, 1.5]), ('c7', [3.8, 0, 0.5]), ('c8', [-4.6, 0, 2.2]), ('mika', [4.8, 0, 2.0]), ('pip', [-0.3, 0, 2.6])]
poses = ['hold-phone', 'stand', 'hold-phone', 'stand', 'hand-on-hip', 'hold-phone', 'stand', 'hold-phone', 'stand', 'hold-phone']
shot('s13-millions', 24.70, 27.31, cam('pullOut', [0, 1.3, 5.2], [0.3, 3.2, 8.6], [0, 1.2, 0.5], 26, 0.1, lookTo=[0, 1.0, -0.5]),
     [A(i, p, [K(0, pose=poses[n], eyes=['dot', 'side', 'sleep'][n % 3], mouth='line')]) for n, (i, p) in enumerate(crowd)])
# S13b down to the minute
shot('s13b-minute', 27.31, 28.66, clock_cam)
# S14 delayed board
shot('s14-delayed', 28.66, 29.80, board_cam(28.66))
# S15 delay slip handoff
shot('s15-slip', 29.80, 31.23, cam('pushIn', [0.1, 1.25, 4.4], [0.05, 1.25, 3.7], [0, 1.1, 0.8], 35, 0.1), [
    A('ono', [-0.65, 0, 0.8], [K(29.8, pose='hold-slip', eyes='happy', brows='flat', mouth='smile')], '#fff4e6'),
    A('pip', [0.65, 0, 0.8], [K(29.8, pose='stand', eyes='wide', brows='raised', mouth='o'), K(30.4, eyes='happy', mouth='grin-teeth', pop=True)]),
])
# S16 office: show the boss
shot('s16-boss', 31.23, 33.52, cam('pushIn', [199.75, 1.45, 3.5], [199.75, 1.42, 3.0], [199.8, 1.15, -0.3], 30, 0.1), [
    A('pip', [199.2, 0, 0.8], [K(31.23, pose='show-slip', eyes='smug', brows='raised', mouth='smile', pop=True)]),
    A('boss', [200.6, 0, -1.2], [K(31.23, pose='hand-on-hip', eyes='squint', brows='angry', mouth='frown'),
                                 K(32.86, eyes='dot', brows='raised', mouth='smile', pop=True)]),
], grade='office', light='office')
# S17 cab: point and call
shot('s17-point-call', 33.52, 36.18, cam('pushIn', [401.0, 2.5, 5.8], [400.85, 2.45, 5.1], [400.3, 2.25, 1.5], 24, 0.15), [
    A('ono', [400.2, 1.05, 3.5], [K(33.52, pose='stand', eyes='squint', brows='angry', mouth='line'),
                                  K(33.9, pose='point-up', eyes='squint', brows='angry', mouth='open-shout', pop=True, talk=[34.0, 36.0])], '#fff4e6'),
], grade='cab', light='cab-day')
# S18 green signal macro
shot('s18-signal', 36.18, 37.68, cam('pushIn', [401.0, 3.0, -9.8], [401.5, 3.35, -11.6], [402.0, 3.55, -14.0], 35, 0.15), grade='cab', light='cab-day')
# S19 departure is a promise
shot('s19-promise', 37.68, 39.66, cam('pushIn', [3.1, 1.2, 3.4], [2.8, 1.2, 2.9], [1.2, 1.3, -1.5], 28, 0.1), [
    A('ono', [1.6, 0, -0.7], [K(37.68, pose='stand', eyes='dot', brows='flat', mouth='line'), K(38.5, pose='point', eyes='squint', brows='flat', mouth='open-shout', pop=True)], '#fff4e6'),
    A('c6', [-1.5, 0, 1.4], [K(0, pose='hold-phone', eyes='dot')]),
])
# S20 broken: red clock cracks
shot('s20-broken', 39.66, 42.20, cam('snapZoom', [1.7, 2.6, 6.4], [1.7, 3.42, 4.1], [1.7, 3.45, 0.55], 35, 0.35), grade='board-alarm')
# S21a wide station
shot('s21-in-japan', 42.20, 43.35, cam('pushIn', [0.4, 2.0, 9.4], [0.4, 2.2, 8.6], [0.4, 3.4, -7.0], 24, 0.1),
     [A(i, p, [K(0, pose='stand', eyes='dot')]) for i, p in crowd[:7]])
# S21b Ono bows under the apology board
shot('s21b-bow', 43.35, 45.84, cam('pullOut', [-2.1, 2.3, 4.2], [-1.5, 2.8, 7.0], [-2.4, 1.1, -0.3], 28, 0.1, lookTo=[-2.3, 1.7, -0.3]), [
    A('ono', [-2.4, 0, -0.3], [K(43.35, pose='bow', eyes='sleep', brows='worried', mouth='line', pop=True)], '#fff4e6'),
    A('pip', [0.4, 0, 1.0], [K(0, pose='stand', eyes='side', brows='flat', mouth='line')]),
])
# S22 It's the job.
shot('s22-job', 45.84, 47.40, cam('pushIn', [-2.25, 1.25, 3.1], [-2.3, 1.25, 2.7], [-2.4, 1.2, -0.3], 40, 0.1), [
    A('ono', [-2.4, 0, -0.3], [K(45.84, pose='stand', eyes='dot', brows='flat', mouth='line'),
                               K(46.22, pose='hand-on-hip', eyes='smug', brows='oneup', mouth='smirk', pop=True)], '#fff4e6'),
], iris={'t0': 46.5, 't1': 47.0, 'target': 'ono', 'targetY': 1.0})

def board(lines, bg='#0b1530'): return {'bg': bg, 'lines': lines}
NORMAL = board([{'text': 'DEPARTURES', 'size': 64, 'y': 70, 'color': '#ffb347'},
                {'text': '09:44   LINE 7   KAWAMORI', 'size': 70, 'y': 210, 'align': 'left'},
                {'text': '10:02   LINE 7   MINAMI', 'size': 70, 'y': 330, 'align': 'left', 'color': '#c8d0e0'},
                {'text': 'ON TIME', 'size': 60, 'y': 470, 'color': '#4cff6a'}])
APOLOGY = board([{'text': 'WE SINCERELY', 'size': 110, 'y': 150}, {'text': 'APOLOGIZE', 'size': 170, 'y': 300, 'color': '#ffd84a'},
                 {'text': 'for the early departure', 'size': 62, 'y': 450, 'weight': 600}])
def rules(n):
    L = [{'text': 'EARLY = WRONG', 'size': 120, 'y': 110, 'color': '#ff5a4f'},
         {'text': 'LATE = WRONG', 'size': 120, 'y': 290, 'color': '#ff5a4f'},
         {'text': 'ON TIME = RIGHT', 'size': 120, 'y': 470, 'color': '#4cff6a'}]
    return board(L[:n])

screens = {
    'board': [
        {'at': 0, 'spec': NORMAL},
        {'at': 3.14, 'spec': APOLOGY, 'flashFor': 0.65, 'alarm': True},
        {'at': 7.54, 'spec': rules(1)}, {'at': 9.27, 'spec': rules(2)}, {'at': 9.95, 'spec': rules(3)},
        {'at': 13.87, 'spec': board([{'text': '6 MONTHS', 'size': 190, 'y': 200, 'color': '#ffd84a'}, {'text': 'LATER', 'size': 150, 'y': 400}])},
        {'at': 28.66, 'spec': board([{'text': 'DELAYED', 'size': 190, 'y': 200}, {'text': '+7 MIN', 'size': 170, 'y': 410, 'color': '#231a17'}], '#f28a2e'), 'flashFor': 0.5},
        {'at': 43.35, 'spec': APOLOGY},
    ],
    'clock': [
        {'at': 0, 'spec': {'top': ['SCHEDULED', '9:44:', '40'], 'bottom': ['DEPARTED', '9:44:', '20']}, 'blink': True},
        {'at': 5.56, 'spec': {}, 'live': {'base': 8 * 3600 + 59 * 60 + 57}},
        {'at': 15.59, 'spec': {'top': ['SCHEDULED', '7:12:', '00'], 'bottom': ['DEPARTED', '7:11:', '35']}, 'blink': True},
        {'at': 27.31, 'spec': {'top': ['NEXT TRAIN', '8:02', ''], 'bottom': ['PLATFORM', '2', '']}},
        {'at': 39.66, 'spec': {'big': '9:44:20', 'bigColor': '#ff3b30'}, 'crackAt': 41.22},
        {'at': 42.2, 'spec': {'top': ['SCHEDULED', '9:44:', '40'], 'bottom': ['DEPARTED', '9:44:', '20'], 'tailRed': True}},
    ],
    'phone': [
        {'at': 0, 'spec': {'headline': ['Train leaves', '25 seconds early', 'Company says', 'SORRY'], 'sub': 'trending worldwide', 'count': '2.1M shares'}, 'pinsFrom': 20.3, 'pinsDur': 1.4},
    ],
}
trains = [{'from': 0, 'depart': 0.9}, {'from': 13.87, 'depart': 17.3}, {'from': 21.92, 'depart': 1e4}, {'from': 37.68, 'depart': 38.5}, {'from': 42.2, 'depart': 1e4}]
sfx = [
    {'at': 0.0, 'type': 'chime'}, {'at': 0.9, 'type': 'rumble', 'dur': 3.5}, {'at': 2.05, 'type': 'pop'},
    {'at': 3.1, 'type': 'alarm'}, {'at': 3.66, 'type': 'thud'}, {'at': 4.3, 'type': 'whoosh'}, {'at': 5.55, 'type': 'beep'},
    {'at': 7.54, 'type': 'pop'}, {'at': 9.27, 'type': 'pop'}, {'at': 9.95, 'type': 'pop'}, {'at': 11.35, 'type': 'pop'},
    {'at': 13.8, 'type': 'whoosh'}, {'at': 15.55, 'type': 'beep'}, {'at': 17.3, 'type': 'rumble', 'dur': 3.0},
    {'at': 19.7, 'type': 'whoosh'}, {'at': 20.4, 'type': 'pop'}, {'at': 20.9, 'type': 'pop'}, {'at': 21.4, 'type': 'pop'},
    {'at': 21.9, 'type': 'whoosh'}, {'at': 23.0, 'type': 'pop'}, {'at': 24.68, 'type': 'whoosh'}, {'at': 27.3, 'type': 'beep'},
    {'at': 28.66, 'type': 'alarm'}, {'at': 30.4, 'type': 'pop'}, {'at': 32.86, 'type': 'stamp'}, {'at': 33.5, 'type': 'whoosh'},
    {'at': 33.9, 'type': 'pop'}, {'at': 37.65, 'type': 'chime'}, {'at': 38.5, 'type': 'rumble', 'dur': 3.0},
    {'at': 41.2, 'type': 'thud'}, {'at': 42.2, 'type': 'whoosh'}, {'at': 43.35, 'type': 'thud'}, {'at': 46.22, 'type': 'pop'},
    {'at': 46.5, 'type': 'whooshDown'}, {'at': 47.0, 'type': 'stamp'},
]
film = {'look': 'classic', 'slug': 'twenty-seconds', 'title': 'The 20-Second Apology', 'fps': 30, 'width': 1080, 'height': 1920, 'duration': 47.4,
        'set': 'station', 'extraSets': ['office', 'cab'], 'words': words, 'cast': cast,
        'train': {'x0': 0, 'v': 0.4, 'a': 1.6}, 'trains': trains, 'screens': screens, 'shots': shots, 'sfx': sfx,
        'vo': 'vo.wav', 'musicSwellAt': 43.35, 'musicEndAt': 47.0}
(here / 'film.json').write_text(json.dumps(film, indent=1))
print(len(shots), 'shots; max len', max(s['t1'] - s['t0'] for s in shots))

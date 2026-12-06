"""Builds film.json for 'The Station That Stayed Open for One Girl' (VO untouched).
Absolute times in seconds; actor keys are converted to shot-local time. Rural set origin x = 600."""
import json
from pathlib import Path

here = Path(__file__).parent
words = json.loads((here / 'words.json').read_text())
grad = [i for i, w in enumerate(words) if w['w'] == 'graduated.']
for i, w in enumerate(words):
    if w['w'] in ('passenger.', 'kept.') or (grad and i == grad[-1]):
        w['emph'] = True

R = 600  # rural origin
cast = {
    'kana': {'name': 'Kana', 'bodyW': 0.82, 'bodyH': 0.92, 'legH': 0.95, 'color': '#2b3a67', 'hair': 'bob', 'hairColor': '#2a1d17', 'extras': ['scarf']},
    'ono': {'name': 'Ono', 'bodyW': 0.9, 'bodyH': 1.08, 'color': '#2f5fd0', 'hair': 'cap', 'capColor': '#1f3566', 'mustache': True, 'extras': ['collar', 'tie', 'buttons']},
    'boss': {'name': 'Boss', 'bodyW': 1.05, 'bodyH': 1.05, 'color': '#6b4a2e', 'hair': 'side-part', 'hairColor': '#2a2a2a', 'mustache': True, 'extras': ['collar', 'tie']},
}

shots = []
def shot(id, t0, t1, cam, actors=(), grade='snow', light='snow-day', **kw):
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

def A(id, pos, keys, tint='#f4f1ee', **kw): return {'id': id, 'pos': [pos[0] + R if pos[0] < 100 else pos[0], pos[1], pos[2]], 'tint': tint, 'keys': keys, **kw}
def K(at, **kw): return {'at': at, **kw}
def P(x, y, z): return [x + R, y, z]
def cam(move, frm, to, look, lens, shake=0.12, lookTo=None, rural=True):
    f = (lambda v: P(*v)) if rural else (lambda v: v)
    c = {'move': move, 'from': f(frm), 'to': f(to), 'lookAt': f(look), 'lens': lens, 'shake': shake}
    if lookTo: c['lookAtTo'] = f(lookTo)
    return c

MORN = dict(light='snow-morning', grade='snow-warm')
EVE = dict(light='snow-evening', grade='snow-warm')
OFFICE = dict(light='office', grade='office')
notice_cam = cam('snapZoom', [-0.35, 1.6, 7.0], [-0.35, 1.48, 4.5], [-0.35, 1.45, 1.36], 35, 0.15)
KANA_W = [K(0, pose='stand', eyes='dot', brows='flat', mouth='smile')]

shots_def = []
# R1 establishing: the train arrives at the tiny snowy platform
shot('r01-tiny-station', 0.0, 2.87, cam('pushIn', [7.5, 3.4, 11.0], [6.4, 3.0, 9.6], [0.0, 0.8, -1.5], 24, 0.1), [
    A('kana', [1.1, 0, 0.7], KANA_W)], **MORN)
# R2 calendar flips: for years
shot('r02-for-years', 2.87, 3.75, notice_cam)
# R3 for one passenger
shot('r03-one-passenger', 3.75, 4.92, cam('pushIn', [4.0, 1.3, 3.8], [3.6, 1.3, 3.3], [1.0, 1.1, 0.4], 28), [
    A('kana', [1.0, 0, 0.6], [K(3.75, pose='stand', eyes='dot', brows='flat', mouth='line'), K(4.01, eyes='happy', mouth='smile', pop=True)])], **MORN)
# R4 her name was Kana
shot('r04-kana', 4.92, 6.52, cam('pushIn', [1.15, 1.28, 3.1], [1.1, 1.26, 2.7], [1.0, 1.0, 0.6], 45, 0.08), [
    A('kana', [1.0, 0, 0.6], [K(4.92, pose='stand', eyes='dot', brows='raised', mouth='smile'), K(5.57, eyes='happy', mouth='grin-teeth', extras=['blush'], pop=True)])])
# R5 high school student
shot('r05-student', 6.52, 9.35, cam('arc', [2.6, 1.25, 3.3], [1.4, 1.22, 3.1], [1.0, 0.98, 0.6], 40, 0.08), [
    A('kana', [1.0, 0, 0.6], [K(6.52, pose='stand', eyes='dot', mouth='smile'),
                              K(7.63, pose='show-slip', eyes='happy', brows='raised', mouth='smile', slip={'title': 'HIGH SCHOOL', 'big': 'ID', 'stamp': ''}, pop=True)])])
# R6 crane up: middle of nowhere, deep in snowy Hokkaido
shot('r06-nowhere', 9.35, 13.0, cam('pullOut', [1.6, 1.9, 3.0], [8.0, 13.0, 24.0], [1.6, 1.95, 0.55], 28, 0.06, lookTo=[0.0, 0.0, -4.0]), [
    A('kana', [1.0, 0, 0.9], KANA_W)])
# R7 almost nobody used it: empty platform
shot('r07-nobody', 13.0, 14.4, cam('pushIn', [3.6, 0.6, 3.8], [3.2, 0.65, 3.2], [-1.0, 1.0, 0.0], 24, 0.1), tr='flash')
# R8 company plans to shut it down
shot('r08-shut-down', 14.4, 16.71, cam('pushIn', [200.5, 1.35, 3.6], [200.55, 1.33, 3.1], [200.6, 1.05, 0.5], 32, 0.1, rural=False), [
    A('boss', [200.6, 0, 0.5], [K(14.4, pose='hand-on-hip', eyes='squint', brows='angry', mouth='frown'),
                                 K(15.68, pose='show-slip', eyes='squint', brows='angry', mouth='line', slip={'title': 'STATION PLAN', 'big': 'CLOSE', 'stamp': 'OK'}, pop=True)])], **OFFICE)
# R9 but one girl still rode it
shot('r09-one-girl', 16.71, 18.55, cam('pushIn', [2.2, 1.3, 4.6], [2.1, 1.3, 4.1], [1.85, 1.1, 0.4], 30), [
    A('ono', [2.7, 0, 0.6], [K(16.71, pose='stand', eyes='dot', brows='flat', mouth='line'), K(17.63, eyes='wide', brows='raised', mouth='o', pop=True)]),
    A('kana', [0.8, 0, 0.3], [K(0, pose='hold-phone', eyes='dot', mouth='smile')])], **MORN)
# R10 every single day: calendar days flip
shot('r10-every-day', 18.55, 19.83, notice_cam)
# R11 so they made a decision
shot('r11-decision', 19.83, 22.23, cam('pushIn', [201.5, 1.35, 3.4], [201.3, 1.33, 3.0], [200.6, 1.05, 0.5], 35, 0.1, rural=False), [
    A('boss', [200.6, 0, 0.5], [K(19.83, pose='hand-on-hip', eyes='side', brows='worried', mouth='line'),
                                 K(21.19, pose='show-slip', eyes='happy', brows='raised', mouth='smile', slip={'title': 'STATION PLAN', 'big': 'OPEN', 'stamp': 'OK', 'stampColor': '#2e9e4f'}, pop=True)])], **OFFICE)
# R12 stays open until she graduates
shot('r12-stay-open', 22.23, 25.02, cam('pushIn', [0.1, 1.4, 5.6], [0.2, 1.38, 4.8], [0.25, 1.25, 1.36], 30, 0.08), [
    A('kana', [0.95, 0, 1.9], [K(22.23, pose='stand', eyes='wide', brows='raised', mouth='o'), K(23.96, pose='cheer', eyes='happy', mouth='grin-teeth', pop=True)])])
# R13 morning train to school
shot('r13-morning', 25.02, 26.09, cam('pushIn', [4.6, 1.2, 2.5], [4.3, 1.2, 2.2], [-2.0, 1.2, -1.8], 28, 0.1), [
    A('kana', [1.6, 0, -0.3], [K(0, pose='point', eyes='happy', mouth='smile')])], **MORN)
# R14 afternoon train home
shot('r14-afternoon', 26.09, 27.24, cam('pushIn', [3.6, 2.1, 4.6], [3.3, 2.0, 4.1], [0.8, 1.0, -0.8], 28, 0.1), [
    A('kana', [1.6, 0, 0.2], [K(0, pose='point', eyes='happy', mouth='smile')])], **EVE)
# R15 timed to her class schedule
shot('r15-schedule', 27.24, 29.07, notice_cam)
# R16 three years later: year flips
shot('r16-three-years', 29.07, 29.99, notice_cam, tr='flash')
# R17 she graduated
shot('r17-graduated', 29.99, 31.06, cam('pushIn', [1.15, 1.3, 3.1], [1.1, 1.28, 2.75], [1.0, 1.02, 0.6], 40, 0.08), [
    A('kana', [1.0, 0, 0.6], [K(29.99, pose='show-slip', eyes='happy', brows='raised', mouth='smile', slip={'title': 'DIPLOMA', 'big': '2016', 'stamp': ''}),
                              K(30.16, mouth='grin-teeth', extras=['blush'], pop=True)])])
# R18 the station closed the same month; the train passes without stopping
shot('r18-closed', 31.06, 33.38, cam('pushIn', [1.2, 1.5, 4.9], [0.9, 1.45, 4.2], [-0.3, 1.35, 1.0], 30, 0.08), **EVE)
# R19 not because it made money
shot('r19-money', 33.38, 34.80, cam('pushIn', [200.5, 1.35, 3.6], [200.55, 1.33, 3.15], [200.6, 1.05, 0.5], 32, 0.1, rural=False), [
    A('boss', [200.6, 0, 0.5], [K(33.38, pose='shrug', eyes='dot', brows='raised', mouth='line'),
                                 K(34.05, pose='show-slip', eyes='smug', brows='oneup', mouth='smirk', slip={'title': 'PROFIT', 'big': '¥0', 'color': '#d9342b', 'stamp': ''}, pop=True)])], **OFFICE)
# R20 because someone still needed it (flashback, warm)
shot('r20-needed', 34.80, 36.81, cam('pushIn', [3.0, 1.1, 4.6], [2.4, 1.15, 3.7], [0.8, 1.25, -0.4], 30, 0.06), [
    A('kana', [1.1, 0, 0.5], [K(0, pose='stand', eyes='happy', brows='flat', mouth='smile', extras=['blush'])])], tr='flash', **MORN)
# R21 that's a promise kept: Ono bows as the train leaves; iris out
shot('r21-promise', 36.81, 38.8, cam('pushIn', [1.6, 1.25, 3.8], [1.8, 1.28, 3.2], [2.0, 1.05, 0.3], 35, 0.06), [
    A('ono', [2.0, 0, 0.3], [K(36.81, pose='stand', eyes='dot', brows='flat', mouth='smile'), K(37.27, pose='bow', eyes='sleep', brows='flat', mouth='smile', pop=True)])],
    iris={'t0': 37.95, 't1': 38.45, 'target': 'ono', 'targetY': 0.9}, **EVE)

def N(title=None, lines=(), **kw): d = {'lines': list(lines), **kw}; d.update({'title': title} if title else {}); return d
def L(text, size, y, **kw): return {'text': text, 'size': size, 'y': y, **kw}
YEAR = lambda y: N('YEAR', [L(str(y), 300, 440)])
DAY = lambda d: N('EVERY DAY', [L(d, 280, 440)])
TT = N('TIMETABLE', [L('TRAINS PER DAY', 72, 260, weight=600), L('2', 300, 480, color='#2f5fd0')])
notice = [
    {'at': 0, 'spec': TT},
    {'at': 2.87, 'spec': YEAR(2013)}, {'at': 3.12, 'spec': YEAR(2014)}, {'at': 3.37, 'spec': YEAR(2015)},
    {'at': 3.75, 'spec': TT},
    {'at': 18.6, 'spec': DAY('MON')}, {'at': 18.82, 'spec': DAY('TUE')}, {'at': 19.04, 'spec': DAY('WED')}, {'at': 19.26, 'spec': DAY('THU')}, {'at': 19.48, 'spec': DAY('FRI')},
    {'at': 22.23, 'spec': N('NOTICE', [L('THIS STATION', 90, 270), L('STAYS OPEN', 120, 400, color='#2e9e4f'), L('until she graduates', 64, 540, weight=600)])},
    {'at': 25.02, 'spec': TT},
    {'at': 27.24, 'spec': N('TIMETABLE', [L('MORNING: to school', 74, 280), L('AFTERNOON: home', 74, 410), L('= her class times', 64, 560, color='#2f5fd0', weight=600)])},
    {'at': 27.98, 'spec': N('TIMETABLE', [L('MORNING: to school', 74, 280), L('AFTERNOON: home', 74, 410), L('= her class times', 64, 560, color='#d9342b')])},
    {'at': 29.1, 'spec': YEAR(2013)}, {'at': 29.32, 'spec': YEAR(2014)}, {'at': 29.54, 'spec': YEAR(2015)}, {'at': 29.76, 'spec': YEAR(2016)},
    {'at': 31.06, 'spec': N('NOTICE', [L('THIS STATION', 90, 280)], titleBg='#d9342b')},
    {'at': 31.76, 'spec': N('NOTICE', [L('THIS STATION', 90, 260), L('HAS CLOSED', 120, 380, color='#d9342b'), L('MARCH 2016', 70, 490), L('thank you for riding', 56, 600, weight=600)], titleBg='#d9342b')},
    {'at': 34.8, 'spec': TT},
]
rural_train = [
    {'from': 0, 'mode': 'arrive', 'at': 2.4, 'a': 3, 'xs': 0}, {'from': 2.87, 'mode': 'park', 'xs': 0},
    {'from': 9.35, 'mode': 'gone'}, {'from': 16.71, 'mode': 'park', 'xs': 0}, {'from': 19.83, 'mode': 'gone'},
    {'from': 25.02, 'mode': 'arrive', 'at': 25.95, 'a': 20, 'xs': 0}, {'from': 26.09, 'mode': 'depart', 'at': 26.35, 'a': 5, 'xs': 0},
    {'from': 27.24, 'mode': 'gone'}, {'from': 31.06, 'mode': 'pass', 'at': 32.4, 'v': 16, 'xs': 0}, {'from': 33.38, 'mode': 'gone'},
    {'from': 34.8, 'mode': 'arrive', 'at': 36.5, 'a': 6, 'xs': 0}, {'from': 36.81, 'mode': 'depart', 'at': 37.1, 'a': 3, 'xs': 0},
]
sfx = [
    {'at': 0.0, 'type': 'rumble', 'dur': 2.8}, {'at': 2.3, 'type': 'chime'}, {'at': 2.85, 'type': 'whoosh'},
    {'at': 2.87, 'type': 'pop'}, {'at': 3.12, 'type': 'pop'}, {'at': 3.37, 'type': 'pop'}, {'at': 4.01, 'type': 'pop'},
    {'at': 5.57, 'type': 'pop'}, {'at': 7.63, 'type': 'pop'}, {'at': 9.33, 'type': 'whoosh'}, {'at': 12.98, 'type': 'whooshDown'},
    {'at': 15.68, 'type': 'stamp'}, {'at': 17.63, 'type': 'pop'}, {'at': 18.6, 'type': 'pop'}, {'at': 18.82, 'type': 'pop'},
    {'at': 19.04, 'type': 'pop'}, {'at': 19.26, 'type': 'pop'}, {'at': 19.48, 'type': 'pop'}, {'at': 21.19, 'type': 'stamp'},
    {'at': 23.96, 'type': 'pop'}, {'at': 25.0, 'type': 'rumble', 'dur': 2.2}, {'at': 27.22, 'type': 'whoosh'},
    {'at': 29.1, 'type': 'pop'}, {'at': 29.32, 'type': 'pop'}, {'at': 29.54, 'type': 'pop'}, {'at': 29.76, 'type': 'pop'},
    {'at': 30.16, 'type': 'chime'}, {'at': 31.0, 'type': 'rumble', 'dur': 2.4}, {'at': 31.76, 'type': 'thud'},
    {'at': 34.05, 'type': 'pop'}, {'at': 34.78, 'type': 'whoosh'}, {'at': 35.6, 'type': 'rumble', 'dur': 2.6},
    {'at': 37.27, 'type': 'thud'}, {'at': 37.95, 'type': 'whooshDown'}, {'at': 38.45, 'type': 'stamp'},
]
film = {'look': 'classic', 'slug': 'one-girl', 'title': 'The Station That Stayed Open for One Girl', 'fps': 30, 'width': 1080, 'height': 1920, 'duration': 38.8,
        'set': 'station', 'extraSets': ['office', 'rural'], 'words': words, 'cast': cast,
        'officeMonitor': [{'text': 'RIDERS / DAY', 'size': 46, 'y': 70}, {'text': '~1', 'size': 90, 'y': 180, 'color': '#ff5a4f'}],
        'train': {'x0': 0, 'v': 0, 'a': 0}, 'ruralTrain': rural_train, 'screens': {'notice': notice}, 'shots': shots, 'sfx': sfx,
        'vo': 'vo.wav', 'musicSwellAt': 34.8, 'musicEndAt': 38.45}
(here / 'film.json').write_text(json.dumps(film, indent=1))
print(len(shots), 'shots; max len', round(max(s['t1'] - s['t0'] for s in shots), 2))

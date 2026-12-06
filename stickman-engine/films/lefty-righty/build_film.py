"""Builds film.json for 'Lefty vs Righty' (blocky story reel). The VO is never modified.
Town street: road along -z, left sidewalk x < -2.8 (Lefties), right sidewalk x > 2.8 (Righties), town sign at z = -50.
Classroom set at x = 60. All times are absolute seconds."""
import json, math, re
from pathlib import Path

here = Path(__file__).parent
words = json.loads((here / 'words.json').read_text())
VO_LEN = 55.41
DUR = round(VO_LEN + 0.3, 2)
PI = math.pi

def norm(w): return re.sub(r"[^a-z0-9']", '', w.lower())
def W(word, after=0.0, end=False):
    for w in words:
        if norm(w['w']) == word and w['t0'] >= after - 1e-6: return w['t1'] if end else w['t0']
    raise KeyError(word)

TEAMS = {
    'L': {'name': 'LEFTY', 'color': '#D93A3A', 'chant': '#FF6B6B', 'shop1': 'LEFT MART', 'shop2': 'LEFT PIZZA', 'shop3': 'LEFT SHOES'},
    'R': {'name': 'RIGHTY', 'color': '#1FA7B5', 'chant': '#4FE0EC', 'shop1': 'RIGHT FOODS', 'shop2': 'RIGHT CAFE', 'shop3': 'RIGHT TOYS'},
    'M': {'name': 'MIDDLY', 'color': '#F2C230', 'chant': '#FFD84A'},
}
SIGN = [{'text': 'MIDDLETON', 'size': 170, 'y': 215}, {'text': 'POP. 2 SIDES', 'size': 72, 'y': 365, 'color': '#6b7480'}]

# ---------------- cast ----------------
cast = {
    'max': {'shirt': '#8A929C', 'pants': '#3a3f48', 'shoes': '#F2C230', 'hair': 'spiky', 'hairColor': '#5a3a22', 'top': 'hoodie'},
    'lefty': {'shirt': TEAMS['L']['color'], 'pants': '#22262E', 'shoes': TEAMS['L']['color'], 'hair': 'flat', 'hairColor': '#2B2D30', 'top': 'hoodie'},
    'righty': {'shirt': TEAMS['R']['color'], 'pants': '#22262E', 'shoes': TEAMS['R']['color'], 'hair': 'bun', 'hairColor': '#4a2e1c', 'top': 'jacket', 'stripe': '#ffffff'},
    'driver': {'shirt': '#3a4250', 'pants': '#2a3a5a', 'shoes': '#22262E', 'hair': 'cap', 'capColor': TEAMS['M']['color'], 'badgeColor': '#ffffff', 'hairColor': '#7a7f88', 'top': 'vest', 'vest': TEAMS['M']['color']},
    'dogL': {'kind': 'dog', 'color': '#c89a6a', 'collar': TEAMS['L']['color']},
    'dogR': {'kind': 'dog', 'color': '#e8e2d8', 'collar': TEAMS['R']['color']},
    'truck': {'kind': 'truck', 'color': TEAMS['M']['color']},
}
def rnd(i, n): return ((math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1
HAIRS, HC, SK = ['spiky', 'flat', 'bun', 'side', 'spiky'], ['#2B2D30', '#5a3a22', '#8a5a2a', '#1d1d1d', '#c08a3a'], ['#D6C8B8', '#C9B29C', '#B08E72', '#E3D3C2']
NC = 14
for team in 'LR':
    for i in range(NC):
        k = i + (0 if team == 'L' else 40)
        cast[f'{team}{i}'] = {'shirt': TEAMS[team]['color'], 'pants': '#22262E', 'shoes': TEAMS[team]['color'], 'hair': HAIRS[int(rnd(k, 1) * 5)],
                              'hairColor': HC[int(rnd(k, 2) * 5)], 'skin': SK[int(rnd(k, 3) * 4)], 'top': 'hoodie' if rnd(k, 4) > 0.5 else 'jacket', 'stripe': '#ffffff'}

# ---------------- helpers ----------------
shots = []
def shot(id, t0, t1, cam, actors=(), **kw):
    shots.append({'id': id, 't0': round(t0, 3), 't1': round(t1, 3), 'cam': cam, 'actors': list(actors), **kw})
def cam(frm, to=None, look=None, lookTo=None, fov=40, shake=0.0, hz=6, ease='sine'):
    c = {'from': frm, 'to': to or frm, 'lookAt': look, 'fov': fov, 'shake': shake, 'shakeHz': hz, 'ease': ease}
    if lookTo: c['lookTo'] = lookTo
    return c
def K(at, face=None, pose=None, **p):
    k = {'at': round(at, 3)}
    if face: k['face'] = face
    if pose: k['pose'] = pose
    if p: k['p'] = p
    return k
def A(id, pos, ry=0.0, keys=(), move=None, **kw):
    a = {'id': id, 'pos': pos, 'ry': ry, 'keys': list(keys)}
    if move: a['move'] = move
    a.update(kw); return a
def MV(t0, t1, frm, to, ease='linear', ry=None):
    m = {'t0': round(t0, 3), 't1': round(t1, 3), 'from': frm, 'to': to, 'ease': ease}
    if ry is not None: m['ry'] = ry
    return m
SW = 0.16  # sidewalk height

def lineup(team, z0, z1, x=3.4, face='stern', pose='idle', at=0.0, n=NC, ry=None, keys_extra=(), jitter=True):
    """Crowd standing along a sidewalk facing the road."""
    sg = -1 if team == 'L' else 1
    out = []
    for i in range(n):
        z = z0 + (z1 - z0) * i / max(1, n - 1)
        xx = sg * (x + (0.75 * (i % 2) if jitter else 0))
        r = ry if ry is not None else (PI / 2 if team == 'L' else -PI / 2)
        out.append(A(f'{team}{i}', [xx, SW, round(z, 2)], r + (rnd(i, 7) - 0.5) * 0.3, [K(at, face, pose), *keys_extra], phase=round(rnd(i, 9) * 0.3, 2)))
    return out

# ---------------- word anchors ----------------
t_or = W('or'); t_lefties = W('lefties'); t_righties = W('righties')
t_they = W('they'); t_they2 = W('they', t_they + 0.1); t_even = W('even'); t_dogs = W('dogs')
t_every = W('every'); t_flips = W('flips'); t_then = W('then'); t_his = W('his'); t_max = W('max'); t_nobody = W('nobody')
t_on = W('on', 24.5); t_whoever = W('whoever'); t_ground = W('ground'); t_looks1 = W('looks'); t_left = W('left', 35); t_maxr = W('max', 36.2); t_right = W('right', 36.5)
t_sil = W('silence'); t_then2 = W('then', 39); t_middle = W('middle'); t_horn = W('horn'); t_a2 = W('a', 43.0); t_truck = W('truck'); t_stop = W('stop')
t_driver = W('driver') - 0.12; t_slowly = W('slowly'); t_middly = W('middly'); t_wait = W('wait'); t_third = W('third'); t_comment = W('comment')
CH = [w['t0'] for w in words if w.get('chant')]  # chant onsets

# ---------------- shots ----------------
DAY = {'light': 'DAY'}
# 01 hook: HOME_WIDE down the road to the sign, two sides on their sidewalks
hook_crowd = lineup('L', -3, -22, x=3.3, face='stern', ry=0.45) + lineup('R', -3.5, -22.5, x=3.3, face='stern', ry=-0.45)
shot('s01-hook', 0.0, t_or - 0.02, cam([0, 3.8, 7.0], [0, 3.6, 5.8], [0, 0.7, -26]), hook_crowd, keyTarget=[0, 0, -10], shadowSpan=22, **DAY)
# 02 "or a Righty": face-off two-shot, rivals at the frame edges, sign centred behind
shot('s02-faceoff', t_or - 0.02, CH[0], cam([0, 1.5, 2.5], [0, 1.5, 2.0], [0, 1.4, -40], fov=40), [
    A('lefty', [-0.4, 0, -1.6], PI / 2 - 0.45, [K(0, 'stern'), K(W('righty') , 'angry_shout')]),
    A('righty', [0.4, 0, -1.6], -PI / 2 + 0.45, [K(0, 'stern'), K(W('righty'), 'angry_shout')])], keyTarget=[0, 0, -3], **DAY)
# 03/04 chant MCUs, low angle, arms pumping, shop sign behind
def chant_mcu(id, t0, t1, who, team, pos, ry, cfrom, cto, look):
    shot(id, t0, t1, cam(cfrom, cto, look, fov=40, shake=0.03, hz=6, ease='out'), [A(who, pos, ry, [K(t0, 'angry_shout', 'chant')])],
         dof={'focus': round(math.dist(cfrom, look), 2), 'aperture': 0.0015}, keyTarget=[pos[0], 0, pos[2]], shadowSpan=6, **DAY)
chant_mcu('s03-chantL', CH[0], CH[1], 'lefty', 'L', [-4.5, SW, -8.0], 1.2, [-1.85, 1.2, -6.7], [-2.15, 1.25, -6.95], [-4.5, 1.75, -8.0])
chant_mcu('s04-chantR', CH[1], t_lefties, 'righty', 'R', [4.5, SW, -9.0], -1.2, [1.85, 1.2, -7.7], [2.15, 1.25, -7.95], [4.5, 1.75, -9.0])
# 05 Lefties walk on the left sidewalk (toward camera)
walkL = [A(f'L{i}', [-3.6 - 0.8 * (i % 2), SW, -6 - i * 1.7], 0, [K(0, 'stern' if i % 3 else 'smug', 'walk')], phase=round(rnd(i, 3), 2),
           move=[MV(t_lefties, t_righties, [-3.6 - 0.8 * (i % 2), SW, -6 - i * 1.7], [-3.6 - 0.8 * (i % 2), SW, -3.0 - i * 1.7])]) for i in range(8)]
shot('s05-left-walk', t_lefties, t_righties, cam([-1.2, 1.0, 3.5], [-1.35, 1.0, 3.0], [-4.0, 1.1, -8]), walkL, keyTarget=[-4, 0, -6], **DAY)
walkR = [A(f'R{i}', [3.6 + 0.8 * (i % 2), SW, -6 - i * 1.7], 0, [K(0, 'stern' if i % 3 else 'smug', 'walk')], phase=round(rnd(i, 4), 2),
           move=[MV(t_righties, t_they, [3.6 + 0.8 * (i % 2), SW, -6 - i * 1.7], [3.6 + 0.8 * (i % 2), SW, -3.6 - i * 1.7])]) for i in range(8)]
shot('s06-right-walk', t_righties, t_they, cam([1.2, 1.0, 3.5], [1.35, 1.0, 3.0], [4.0, 1.1, -8]), walkR, keyTarget=[4, 0, -6], **DAY)
# 07 they shop at different stores: from the left shops, glaring across the road at the right shops
shot('s07-shops', t_they, t_they2, cam([-5.0, 1.7, -14.8], [-4.7, 1.7, -14.4], [6.0, 1.9, -9.0], fov=42), [
    A('L0', [-5.4, SW, -12.0], 1.25, [K(0, 'stern', 'stern')]), A('L1', [-5.9, SW, -10.6], 1.45, [K(0, 'angry_shout', 'point')]),
    A('R0', [5.6, SW, -8.5], -1.9, [K(0, 'stern', 'stern')]), A('R1', [5.9, SW, -10.2], -1.7, [K(0, 'stern', 'point')])], keyTarget=[0, 0, -10], shadowSpan=12, **DAY)
# 08 they sit on different sides of class
CX = 60
desks = [(sg * (0.95 + c * 1.45), -1.8 + r * 1.9 + 0.62) for sg in (-1, 1) for r in range(3) for c in range(2)]
kids = []
for j, (x, z) in enumerate(desks):
    team = 'L' if x < 0 else 'R'; cid = f'{team}{8 + (j % 6)}'
    kids.append(A(cid, [CX + x, -0.24, z], PI, [K(0, 'stern', 'drive', headTurn=(-30 if team == 'L' else 30), armL=60, armR=60)]))
shot('s08-class', t_they2, t_even, cam([CX, 5.2, 7.8], [CX, 5.0, 7.2], [CX, 1.0, -2.0], fov=50), kids, keyTarget=[CX, 0, 0], shadowSpan=8, **DAY)
# 09 even the dogs pick a side: knee-height LOW_GAG across the road
shot('s09-dogs', t_even, CH[2], cam([0, 0.55, 1.3], [0, 0.52, 0.8], [0, 0.5, -6.5], fov=44), [
    A('dogL', [-0.5, 0, -3.4], PI / 2 - 0.5, []), A('dogR', [0.5, 0, -3.5], -PI / 2 + 0.5, []),
    A('L2', [-1.3, 0, -6.2], PI / 2, [K(0, 'stern')]), A('R2', [1.3, 0, -6.4], -PI / 2, [K(0, 'stern')])], keyTarget=[0, 0, -4], shadowSpan=6, **DAY)
# 10/11 crowd chants
def crowd_chant(id, t0, t1, team):
    sg = -1 if team == 'L' else 1
    crowd = [A(f'{team}{i}', [sg * (3.4 + 0.8 * (i % 3)), SW, -5 - i * 1.15], sg * -0.9, [K(t0, 'angry_shout', 'chant')], phase=round(rnd(i, 5) * 0.3, 2)) for i in range(10)]
    shot(id, t0, t1, cam([sg * 1.2, 2.6, -1.0], [sg * 1.35, 2.6, -1.4], [sg * 4.2, 1.7, -8.0], fov=40, shake=0.035), crowd, keyTarget=[sg * 4, 0, -8], **DAY)
crowd_chant('s10-crowdL', CH[2], CH[3], 'L')
crowd_chant('s11-crowdR', CH[3], t_every - 0.05, 'R')
# 12 night: someone flips the one-way sign (a yellow cap, foreshadowing the third side)
shot('s12-night-sign', t_every - 0.05, t_then, cam([-0.6, 1.2, -1.2], [-0.75, 1.25, -1.6], [-3.1, 1.75, -6.2], fov=42), [
    A('driver', [-3.45, SW, -6.75], -0.3, [K(0, 'stern', 'idle'), K(t_flips - 0.15, None, None, armR=165, armRz=-10)])],
    light='NIGHT', spot={'from': [-0.8, 7.0, -3.5], 'to': [-3.2, 1.2, -6.4]}, glitchIn=True, keyTarget=[-3, 0, -6], shadowSpan=6, fogNear=10, fogFar=60)
# 13 then a new kid moves to town: Max walks down the road edge with a moving box
maxwalk = [MV(t_then, t_his, [0.6, 0, -45.0], [0.6, 0, -42.6])]
shot('s13-new-kid', t_then, t_his, cam([0.9, 1.45, -35.0], [0.9, 1.45, -35.4], [0.6, 1.25, -44.0], fov=38), [
    A('max', [0.6, 0, -45.0], 0, [K(0, 'smile', 'walk', armL=80, armR=80)], move=maxwalk, prop='box')], keyTarget=[0, 0, -44], shadowSpan=8, **DAY)
# 14 his name is Max: INTRO_CU, wink on the name
shot('s14-max-cu', t_his, t_nobody, cam([0.62, 1.73, -40.9], [0.61, 1.72, -41.1], [0.6, 1.70, -42.6], fov=38), [
    A('max', [0.6, 0, -42.6], 0, [K(0, 'smile', 'idle', armL=80, armR=80), K(t_max + 0.05, 'wink')], prop='box')],
    dof={'focus': 1.6, 'aperture': 0.003}, keyTarget=[0.6, 0, -42.6], shadowSpan=4, **DAY)
# 15 nobody knows what he is: Max's POV, Lefty and Righty squint at him
shot('s15-nobody', t_nobody, t_on, cam([0.6, 1.55, -43.3], [0.6, 1.55, -42.9], [0.6, 1.45, -36.0], fov=40), [
    A('lefty', [0.05, 0, -38.6], PI + 0.2, [K(0, 'stern', 'stern', headRoll=10), K(W('what'), 'smug')]),
    A('righty', [1.15, 0, -38.6], PI - 0.2, [K(0, 'stern', 'stern', headRoll=-10), K(W('what'), 'worried')])], keyTarget=[0.6, 0, -38.6], shadowSpan=5, **DAY)
# 16 on his first day both sides line up to watch (crowds walk to the curb, Max far at the end of the corridor)
def lineup_move(team, t0, t1):
    sg = -1 if team == 'L' else 1; out = []
    for i in range(NC):
        z = -2 - i * 2.2; x0, x1 = sg * (6.2 + 0.5 * (i % 2)), sg * (3.15 + 0.7 * (i % 2))
        out.append(A(f'{team}{i}', [x0, SW, z], -sg * PI / 2, [K(0, 'stern', 'walk'), K(t1, None, 'idle')], phase=round(rnd(i, 6), 2), move=[MV(t0, t1, [x0, SW, z], [x1, SW, z])]))
    return out
MAXZ = -40.0
max_far = A('max', [0, 0, MAXZ], 0, [K(0, 'neutral', 'idle')])
shot('s16-line-up', t_on, CH[4], cam([0, 3.3, 5.5], [0, 3.2, 4.6], [0, 1.0, -30], fov=36), lineup_move('L', t_on + 0.2, t_on + 1.6) + lineup_move('R', t_on + 0.3, t_on + 1.7) + [max_far],
     keyTarget=[0, 0, -16], shadowSpan=26, **DAY)
# 17-20 duelling chant cuts (alternating characters)
chant_mcu('s17-chantL2', CH[4], CH[5], 'L3', 'L', [-3.4, SW, -12.0], 1.0, [-0.9, 1.2, -10.6], [-1.15, 1.25, -10.85], [-3.4, 1.75, -12.0])
chant_mcu('s18-chantR2', CH[5], CH[6], 'R3', 'R', [3.4, SW, -12.0], -1.0, [0.9, 1.2, -10.6], [1.15, 1.25, -10.85], [3.4, 1.75, -12.0])
chant_mcu('s19-chantL3', CH[6], CH[7], 'lefty', 'L', [-3.4, SW, -16.0], 0.8, [-1.2, 1.25, -14.0], [-1.45, 1.28, -14.3], [-3.4, 1.75, -16.0])
chant_mcu('s20-chantR3', CH[7], t_whoever, 'righty', 'R', [3.4, SW, -16.0], -0.8, [1.2, 1.25, -14.0], [1.45, 1.28, -14.3], [3.4, 1.75, -16.0])
# 21 whoever he picks wins the town forever: Max MCU, worried, the sign behind him
shot('s21-stakes', t_whoever, t_ground, cam([0.25, 1.55, MAXZ + 2.6], [0.15, 1.62, MAXZ + 1.9], [0, 1.55, MAXZ], fov=38), [
    A('max', [0, 0, MAXZ], 0, [K(0, 'worried', 'idle'), K(W('forever'), 'sweat_shock')])], dof={'focus': 2.2, 'aperture': 0.002}, keyTarget=[0, 0, MAXZ], shadowSpan=5, **DAY)
# 22 the ground starts shaking: wide, everyone chanting, heavy shake
shake_crowd = [A(a['id'], [a['move'][0]['to'][0], SW, a['pos'][2]], a['ry'], [K(t_ground, 'angry_shout', 'chant')], phase=a['phase'])
               for a in lineup_move('L', 0, 0.01) + lineup_move('R', 0, 0.01)]
shot('s22-shaking', t_ground, t_looks1, cam([0, 3.0, 4.0], [0, 3.0, 3.6], [0, 1.0, -30], fov=36, shake=0.09, hz=14), shake_crowd + [A('max', [0, 0, MAXZ], 0, [K(0, 'worried')])],
     keyTarget=[0, 0, -16], shadowSpan=26, **DAY)
# 23/24 Max looks left, Max looks right (his left is +x)
shot('s23-look-left', t_looks1, t_maxr, cam([0.0, 1.55, MAXZ + 2.6], [0.0, 1.55, MAXZ + 2.3], [0, 1.6, MAXZ], fov=38), [
    A('max', [0, 0, MAXZ], 0, [K(0, 'worried'), K(t_left, 'worried', None, headTurn=40)])], dof={'focus': 1.9, 'aperture': 0.002}, keyTarget=[0, 0, MAXZ], shadowSpan=5, **DAY)
shot('s24-look-right', t_maxr, t_sil, cam([0.0, 1.55, MAXZ + 2.3], [0.0, 1.55, MAXZ + 2.0], [0, 1.6, MAXZ], fov=38), [
    A('max', [0, 0, MAXZ], 0, [K(0, 'worried', None, headTurn=40), K(t_right, 'worried', None, headTurn=-40)])], dof={'focus': 1.8, 'aperture': 0.002}, keyTarget=[0, 0, MAXZ], shadowSpan=5, **DAY)
# 25 Silence: very still wide, crowd frozen (music cut)
still_crowd = [A(a['id'], [a['move'][0]['to'][0], SW, a['pos'][2]], a['ry'], [K(0, 'neutral', 'idle')], phase=a['phase']) for a in lineup_move('L', 0, 0.01) + lineup_move('R', 0, 0.01)]
shot('s25-silence', t_sil, t_then2, cam([0, 3.3, 5.0], None, [0, 1.0, -30], fov=36), still_crowd + [A('max', [0, 0, MAXZ], 0, [K(0, 'neutral')])], keyTarget=[0, 0, -16], shadowSpan=26, **DAY)
# 26 he walks straight down the middle of the road
MAXZ2 = MAXZ + 3.6
gasp = [A(f'{t}{i}', [(-1 if t == 'L' else 1) * 3.05, SW, -30.5 - i * 1.6], (1 if t == 'L' else -1) * PI / 2, [K(0, 'stern'), K(t_middle, 'o_mouth')]) for t in 'LR' for i in range(6)]
shot('s26-middle', t_then2, t_horn, cam([0, 1.55, -29.0], [0, 1.55, -28.3], [0, 1.2, -39.0], fov=46), gasp + [
    A('max', [0, 0, MAXZ], 0, [K(0, 'neutral', 'walk')], move=[MV(t_then2 + 0.15, t_horn, [0, 0, MAXZ], [0, 0, MAXZ2])])], keyTarget=[0, 0, -36], shadowSpan=10, **DAY)
# 27 a horn blasts: Max ECU in the headlights, impact frame
TRZ = MAXZ2 + 3.75
shot('s27-horn', t_horn, t_a2, cam([0.1, 1.55, MAXZ2 + 2.3], [0.1, 1.58, MAXZ2 + 2.0], [0, 1.55, MAXZ2], fov=40, shake=0.02, hz=10), [
    A('max', [0, 0, MAXZ2], 0, [K(0, 'sweat_shock', None, armL=25, armR=25, armLz=35, armRz=35)])],
    spot={'from': [0, 1.2, MAXZ2 + 6], 'to': [0, 1.6, MAXZ2]}, keyTarget=[0, 0, MAXZ2], shadowSpan=4, bloom=0.25, **DAY)
# 28 a truck screeches to a stop, bumper inches from Max (side view)
shot('s28-screech', t_a2, t_driver, cam([2.7, 0.95, MAXZ2 - 4.4], [2.6, 0.95, MAXZ2 - 4.2], [0.7, 1.5, MAXZ2 + 4.0], fov=44, shake=0.02), [
    A('max', [0, 0, MAXZ2], 0, [K(0, 'sweat_shock', None, armL=25, armR=25, armLz=35, armRz=35)]),
    A('truck', [0, 0, -12.0], PI, [K(0, lights=True)], move=[MV(t_a2, W('stop') + 0.25, [0, 0, -14.0], [0, 0, TRZ], ease='out')])] , keyTarget=[0, 0, MAXZ2 + 2], shadowSpan=10, **DAY)
for a in shots[-1]['actors']:
    if a['id'] == 'truck': a['keys'] = [{'at': 0, 'lights': True}]
# 29 the driver slowly rolls down his window (truck ry = pi: its left side faces +x)
WX, WZ = 1.16, TRZ - 1.43
DRV = A('driver', [0.42, 0.3, TRZ - 1.30], PI / 2, [K(0, 'neutral', 'idle', armL=70, armR=70)])
TRUCK_STOP = A('truck', [0, 0, TRZ], PI, [{'at': 0, 'lights': True}, {'at': t_slowly, 'window': 0.0}, {'at': t_slowly + 0.3, 'window': 0.3}, {'at': t_slowly + 0.6, 'window': 0.6}, {'at': t_slowly + 0.9, 'window': 1.0}])
shot('s29-window', t_driver, t_middly, cam([3.6, 1.95, WZ + 0.2], [3.2, 1.95, WZ + 0.1], [WX, 1.95, WZ], fov=40), [TRUCK_STOP, DRV], spot={'from': [4.0, 3.2, WZ + 0.6], 'to': [0.42, 1.9, WZ]}, keyTarget=[0, 0, TRZ], shadowSpan=8, **DAY)
# 30 Middly? ECU through the window: neutral -> o mouth -> smug
shot('s30-middly', t_middly, t_wait, cam([2.05, 2.0, WZ + 0.12], [1.9, 2.0, WZ + 0.1], [0.42, 2.0, WZ + 0.12], fov=38), [
    {**TRUCK_STOP, 'keys': [{'at': 0, 'lights': True, 'window': 1.0}]},
    A('driver', [0.42, 0.3, TRZ - 1.30], PI / 2, [K(0, 'neutral', 'idle', armL=70, armR=70), K(t_middly + 0.05, 'o_mouth'), K(t_middly + 0.42, 'smug')])],
    dof={'focus': 1.55, 'aperture': 0.002}, spot={'from': [3.0, 2.6, WZ + 0.4], 'to': [0.42, 2.0, WZ]}, keyTarget=[0, 0, TRZ], shadowSpan=5, **DAY)
# 31 Wait... there's a THIRD side?! Max ECU
shot('s31-third', t_wait, t_third + 0.42, cam([0.0, 1.55, MAXZ2 - 2.2], [0.0, 1.55, MAXZ2 - 1.9], [0, 1.55, MAXZ2], fov=40, shake=0.015), [
    A('max', [0, 0, MAXZ2], PI, [K(0, 'shocked', None, armL=25, armR=25, armLz=35, armRz=35), K(t_third, 'sweat_shock')])], keyTarget=[0, 0, MAXZ2], shadowSpan=4, **DAY)
# 32 reveal wide: the truck says MIDDLE, everyone frozen
shot('s32-reveal', t_third + 0.42, t_comment, cam([8.0, 2.4, TRZ - 1.2], [7.6, 2.4, TRZ - 1.4], [0, 1.7, TRZ - 1.6], fov=42), [
    {**TRUCK_STOP, 'keys': [{'at': 0, 'lights': True, 'window': 1.0}]}, A('driver', [0.42, 0.3, TRZ - 1.30], PI / 2, [K(0, 'smug', 'idle', armL=70, armR=70)]),
    A('max', [0, 0, MAXZ2], -0.6, [K(0, 'sweat_shock')])] + [A(f'R{i}', [3.6 + 0.7 * (i % 2), SW, TRZ - 5 - i * 1.6], -PI / 2 - 0.4, [K(0, 'o_mouth')]) for i in range(5)],
    glitchIn=True, keyTarget=[0, 0, TRZ], shadowSpan=10, **DAY)
# 33 CTA: everyone cheering, three sides, comment card on top
cta_crowd = [A(a['id'], [a['move'][0]['to'][0], SW, a['pos'][2] - 16], a['ry'], [K(0, 'grin', 'cheer')], phase=a['phase']) for a in lineup_move('L', 0, 0.01) + lineup_move('R', 0, 0.01)]
shot('s33-cta', t_comment, DUR, cam([0, 2.6, -29.0], [0, 2.5, -29.6], [0, 1.3, -38.0], fov=40), cta_crowd + [
    A('driver', [0.9, 0, MAXZ2 - 0.4], -0.25, [K(0, 'grin', 'chant')]), A('max', [-0.6, 0, MAXZ2], 0.2, [K(0, 'grin', 'wave')])], keyTarget=[0, 0, -28], shadowSpan=22, **DAY)

# ---------------- captions ----------------
TEAMW = {'lefty': 'L', 'lefties': 'L', 'righty': 'R', 'righties': 'R', 'middly': 'M'}
DANGER = {'third', 'side?!'}
caps = []
sent, cur = [], []
for w in words:
    cur.append(w)
    if w.get('chant') or re.search(r'[.?!…]$', w['w']) or w['w'].endswith('?!'): sent.append(cur); cur = []
if cur: sent.append(cur)
for s in sent:
    if len(s) == 1 and s[0].get('chant'):
        w = s[0]; team = TEAMW[norm(w['w'])]
        caps.append({'t0': w['t0'], 'words': [{'w': w['w'], 't0': w['t0']}], 'color': TEAMS[team]['chant']}); continue
    n = len(s); groups = []
    i = 0
    while i < n:
        left = n - i; take = 3 if left >= 5 or left == 3 else (2 if left in (2, 4) else 1)
        groups.append(s[i:i + take]); i += take
    for g in groups:
        ws = []
        for w in g:
            key = norm(w['w']); c = None
            if key in TEAMW: c = TEAMS[TEAMW[key]]['chant']
            if key in DANGER or w['w'].lower() in DANGER: c = '#E1335D'
            ws.append({'w': w['w'], 't0': w['t0'], **({'color': c} if c else {})})
        caps.append({'t0': g[0]['t0'], 'words': ws, 'end': g[-1]['t1']})
for k, c in enumerate(caps):
    nxt = caps[k + 1]['t0'] if k + 1 < len(caps) else DUR
    end = c.get('end', c['words'][-1]['t0'] + 0.6)
    c['t1'] = round(nxt if nxt - end < 0.8 else end + 0.3, 3)
    c.pop('end', None)

overlays = [{'type': 'cta', 't0': t_comment, 't1': DUR, 'parts': [
    {'text': 'LEFTY', 'color': TEAMS['L']['chant'], 'size': 70}, {'text': 'RIGHTY', 'color': TEAMS['R']['chant'], 'size': 70}, {'text': 'MIDDLY', 'color': TEAMS['M']['chant'], 'size': 70}],
    'sub': 'MOST COMMENTS WINS PART 2'}]
events = {'flips': [round(t_flips + 0.05, 3)], 'impacts': [round(t_horn + 0.03, 3)],
          'flashes': [{'t': round(t_horn + 0.03 + 6 / 30, 3), 'color': '#ffffff', 'frames': 1, 'alpha': 0.85}]}
sfx = [{'at': c, 'type': 'chant'} for c in CH] + [
    {'at': round(t_every - 0.05, 3), 'type': 'glitch'}, {'at': round(t_flips + 0.05, 3), 'type': 'creak'}, {'at': round(t_max + 0.05, 3), 'type': 'ding'},
    {'at': round(t_ground, 3), 'type': 'rumble', 'dur': 1.5}, {'at': round(t_horn, 3), 'type': 'horn'}, {'at': round(t_horn + 0.03, 3), 'type': 'boom'},
    {'at': round(t_a2 + 0.1, 3), 'type': 'screech'}, {'at': round(t_slowly, 3), 'type': 'window'}, {'at': round(t_middly, 3), 'type': 'sting'},
    {'at': round(t_third + 0.42, 3), 'type': 'glitch'}, {'at': round(t_comment, 3), 'type': 'crowd', 'dur': 3.5}, {'at': round(t_left, 3), 'type': 'swish'}, {'at': round(t_right, 3), 'type': 'swish'}]
film = {'look': 'classic', 'slug': 'lefty-righty', 'title': 'Lefty vs Righty', 'engine': 'blocky', 'fps': 30, 'width': 1080, 'height': 1920, 'duration': DUR,
        'teams': {**TEAMS, 'sign': SIGN}, 'cast': cast, 'shots': shots, 'captions': caps, 'overlays': overlays, 'events': events, 'sfx': sfx,
        'music': {'mute': [round(t_sil, 3), round(t_middly, 3)], 'gainDb': -6}, 'vo': 'vo.wav', 'words': words}
(here / 'film.json').write_text(json.dumps(film, indent=1))
lens = [s['t1'] - s['t0'] for s in shots]
print(len(shots), 'shots; avg', round(sum(lens) / len(lens), 2), 'max', round(max(lens), 2), [s['id'] for s in shots if s['t1'] - s['t0'] < 0.3])

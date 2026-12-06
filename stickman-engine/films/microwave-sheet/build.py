import json
X = 1400
def P(x, y, z): return [round(x + X, 3), y, z]
cast = {
  'percy': {'name': 'Percy Spencer', 'bodyW': 1.0, 'bodyH': 1.0, 'color': '#4a5a6e', 'hair': 'side-part', 'hairColor': '#4a4440', 'glasses': True, 'extras': ['lapels', 'tie']},
  'cw': {'name': 'Coworker', 'bodyW': 0.95, 'bodyH': 1.0, 'color': '#eeeae0', 'hair': 'tuft', 'hairColor': '#6b4126', 'extras': ['collar', 'tie', 'nametag:LAB']},
}
shots = []
def shot(id, i, cam, actors, light='lab', grade='lab', **kw):
    shots.append({'id': id, 't0': i * 1.0, 't1': i * 1.0 + 1.0, 'grade': grade, 'light': light, 'transitionIn': 'cut', 'camera': cam, 'actors': actors, **kw})
def cam(frm, look, lens=28, to=None): return {'move': 'pushIn', 'from': P(*frm), 'to': P(*(to or frm)), 'lookAt': P(*look), 'lens': lens, 'shake': 0}
def A(id, pos, **k): return {'id': id, 'pos': P(*pos), 'tint': '#f4f1ee', 'keys': [{'at': 0, 'pose': 'stand', 'eyes': 'dot', 'brows': 'flat', 'mouth': 'smile', **k}]}
shot('cast', 0, cam([0.4, 1.0, 3.4], [0.4, 0.85, -0.2], 30), [A('percy', [-0.1, 0, 0.0], mouth='smirk'), A('cw', [0.95, 0, 0.1], pose='hand-on-hip')])
shot('lab-wide', 1, cam([3.6, 2.3, 4.6], [-0.4, 1.0, -1.6], 24), [A('percy', [0.2, 0, -0.6], eyes='wide')])
shot('magnetron', 2, cam([-0.6, 1.4, -0.2], [0.15, 1.12, -1.6], 30), [])
shot('popcorn', 3, cam([-0.6, 1.25, -0.25], [-0.65, 1.1, -1.45], 30), [])
shot('egg-swell', 4, cam([-0.3, 1.12, -0.7], [-0.35, 1.05, -1.25], 32), [])
shot('egg-face', 5, cam([0.2, 1.3, 1.7], [0.2, 1.1, 0.4], 34), [A('cw', [0.2, 0, 0.4], pose='hands-up-shield', eyes='squint', brows='angry', mouth='grimace', extras=['egg'])])
shot('choc-hand', 6, cam([0.1, 1.25, 1.5], [0.1, 1.1, 0.2], 34), [A('percy', [0.1, 0, 0.2], pose='show-choc', eyes='wide', brows='raised', mouth='o')])
shot('radarange', 7, cam([3.2, 1.3, 4.4], [5.0, 1.1, 1.4], 28), [A('percy', [4.2, 0, 1.9], pose='point', eyes='happy', mouth='grin-teeth')])
shot('molecules', 8, cam([40, 1.5, 6.5], [40, 1.5, 0], 30), [], light='void', grade='void')
shot('patent-box', 9, cam([-4.25, 1.75, 2.0], [-4.25, 0.9, 1.25], 30), [])
film = {'look': 'classic', 'slug': 'microwave-sheet', 'title': 'sheet', 'fps': 30, 'width': 1080, 'height': 1920, 'duration': 10.0, 'set': 'station', 'extraSets': ['lab'],
        'words': [], 'cast': cast, 'train': {'x0': -200, 'v': 0, 'a': 0}, 'screens': {}, 'shots': shots, 'sfx': [],
        'labEvents': {'magOn': [0, 99], 'waves': [2, 3.0], 'popcorn': [2.6, 99], 'eggTremble': 3.5, 'eggSwell': 4.0, 'eggBurst': 4.9, 'chocMelt': [0, 0.5], 'boxClose': 99, 'stamp': 9.0, 'rrOn': 7.0, 'jiggle': [8.0, 9]}}
json.dump(film, open('film.json', 'w'), indent=1)

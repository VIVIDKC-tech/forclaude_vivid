"""Shot-planning helpers for Rick's-Clips-style films (the engine default look).

Import from a film's build_film.py:
    import sys; sys.path.insert(0, str(Path(__file__).parent.parent / '_lib'))
    from rc_shots import move, settle, MoveCycle, check_plan, react_fx

Every helper returns glide-camera keys as tuples (t, pos, look, lens, roll) in SET-LOCAL coordinates,
the same tuples a film's G(...) helper takes. Rules they encode (from the checker's measured patterns):
  P030  shots start and end in motion: keys begin LEAD s before the cut, so the camera is already moving at frame 0.
  P031  push-ins are only part of the mix: MoveCycle rotates pull / pan / truck / tilt / crane / orbit / push.
  P024  long takes (>= 5 s) carry 26-81 % of the runtime: check_plan warns when they don't.
  P025  open on the subject already moving (camera 9-156 % width/s), first cut early.
  P027  end on a settled picture: settle() eases the last shot to a still frame for its last HOLD s.
  Shot length median 1.8-5.5 s.
"""
import math, statistics

LEAD = 0.45  # s of camera travel before the cut (P030)


def _v(a, b, k): return [a[i] + (b[i] - a[i]) * k for i in range(3)]


def move(kind, t0, t1, subj, dist=4.0, h=1.4, lens=20, side=1, amount=1.0, lead=LEAD, roll=0.0):
    """Camera keys for one shot. subj = [x, y, z] the thing the shot is about (set-local).
    kind: push | pull | pan | truck | tilt | crane | orbit. amount scales how far the move travels."""
    sx, sy, sz = subj
    ta, tb = t0 - lead, t1  # start before the cut so frame 0 is mid-move
    a = amount
    if kind == 'push':
        p0, p1 = [sx + side * dist * 0.35, sy + h, sz + dist * 1.25], [sx + side * dist * 0.25, sy + h * 0.9, sz + dist * (1.25 - 0.4 * a)]
        l0 = l1 = [sx, sy + 0.9, sz]; L0, L1 = lens, lens + 3 * a
    elif kind == 'pull':
        p0, p1 = [sx + side * dist * 0.25, sy + h * 0.9, sz + dist * 0.85], [sx + side * dist * 0.4, sy + h * 1.15, sz + dist * (0.85 + 0.5 * a)]
        l0 = l1 = [sx, sy + 0.9, sz]; L0, L1 = lens + 3 * a, lens
    elif kind == 'pan':
        p0 = p1 = [sx + side * dist * 0.3, sy + h, sz + dist]
        l0, l1 = [sx - side * 1.6 * a, sy + 0.9, sz], [sx + side * 0.4 * a, sy + 0.9, sz]; L0 = L1 = lens
    elif kind == 'truck':
        p0, p1 = [sx - side * 1.8 * a, sy + h, sz + dist], [sx + side * 1.2 * a, sy + h, sz + dist]
        l0, l1 = [sx - side * 1.2 * a, sy + 0.9, sz], [sx + side * 0.8 * a, sy + 0.9, sz]; L0 = L1 = lens
    elif kind == 'tilt':
        p0 = p1 = [sx + side * dist * 0.3, sy + h * 0.8, sz + dist]
        l0, l1 = [sx, sy + 2.2 * a, sz], [sx, sy + 0.8, sz]; L0 = L1 = lens
    elif kind == 'crane':
        p0, p1 = [sx + side * dist * 0.3, sy + h * 0.6, sz + dist], [sx + side * dist * 0.3, sy + h + 1.6 * a, sz + dist * 1.1]
        l0 = l1 = [sx, sy + 0.9, sz]; L0 = L1 = lens
    elif kind == 'orbit':
        r = dist; a0, a1 = math.radians(-25 * a * side), math.radians(20 * a * side)
        p0, p1 = [sx + r * math.sin(a0), sy + h, sz + r * math.cos(a0)], [sx + r * math.sin(a1), sy + h, sz + r * math.cos(a1)]
        l0 = l1 = [sx, sy + 0.9, sz]; L0 = L1 = lens
    else:
        raise ValueError(kind)
    mid = (ta + tb) / 2
    keys = [(ta, p0, l0, L0, 0), (mid, _v(p0, p1, 0.5), _v(l0, l1, 0.5), (L0 + L1) / 2, roll * 0.5), (tb + lead, p1, l1, L1, roll)]
    return {'kind': kind, 'keys': keys}


def settle(mv, t_end, hold=0.8):
    """Final shot only (P027): the camera arrives and stops, holding the last HOLD s still."""
    k = [x for x in mv['keys'] if x[0] < t_end - hold]
    last = mv['keys'][-1]
    k.append((t_end - hold, last[1], last[2], last[3], last[4]))
    k.append((t_end + 0.01, last[1], last[2], last[3], last[4]))
    return {**mv, 'keys': k}


class MoveCycle:
    """Hands out camera moves so push-ins never dominate (P031)."""
    ORDER = ['truck', 'push', 'pan', 'pull', 'orbit', 'tilt', 'push', 'crane']

    def __init__(self, start=0): self.i = start

    def next(self, avoid=()):
        for _ in range(len(self.ORDER)):
            k = self.ORDER[self.i % len(self.ORDER)]; self.i += 1
            if k not in avoid: return k
        return 'truck'


def react_fx(words, actor, kinds=('bang', 'sparkle', 'impact')):
    """Effect marks on emphasised words for one actor (cycled), for film['fx']."""
    out = []
    for n, w in enumerate(x for x in words if x.get('emph')):
        out.append({'at': w['t0'], 'type': kinds[n % len(kinds)], 'actor': actor, 'dur': 0.5})
    return out


def check_plan(shots, kinds=None):
    """Prints warnings against the measured Rick's Clips ranges before anything is rendered."""
    d = [s['t1'] - s['t0'] for s in shots]
    tot = sum(d); warn = []
    med = statistics.median(d)
    if not 1.8 <= med <= 5.5: warn.append(f'median shot {med:.2f} s (theirs 1.8-5.5)')
    long = sum(x for x in d if x >= 5) / tot
    if tot > 15 and not 0.26 <= long <= 0.81: warn.append(f'long takes (>=5 s) hold {long:.0%} (theirs 26-81 %)')
    if d[0] > 3.0: warn.append(f'first cut at {d[0]:.1f} s; open on motion and cut early')
    if kinds:
        push = sum(k == 'push' for k in kinds) / len(kinds)
        if push > 0.5: warn.append(f'{push:.0%} push-ins; mix in other moves (P031)')
    for w in warn: print('PLAN WARNING:', w)
    if not warn: print('plan OK: median', round(med, 2), 's; long takes', f'{long:.0%}')
    return warn

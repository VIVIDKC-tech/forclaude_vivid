"""camtrack — watch a reference short and measure its camera language (no GPU, no API).

usage: python3 -I camtrack.py out.json video1.mp4 [video2.mp4 ...]

Per video:
  * cuts: PySceneDetect ContentDetector (hard cuts) + a white/black-flash detector (his glint->white transitions).
  * per frame: dense optical flow (OpenCV DIS) at 240 px wide -> robust similarity fit (RANSAC):
      pan  = image translation (% of frame width per second, + = content moves right = camera pans LEFT)
      zoom = scale change (% per second, + = push-in / zoom-in)
      roll = rotation (deg/s)
      parallax = median flow left over after the fit (% width/s) -> high = real 3D move (dolly/orbit/crane),
                 low = flat pan/zoom.
  * per shot: label (push_in, pull_out, pan, whip, orbit/dolly, crane, hold, shake) + speed stats +
    the easing shape (when in the shot the speed peaks: 0 = burst then settle, 1 = accelerates into the cut).
Summary across videos: shot length distribution, move mix, median speeds -> engine3d/camGrammar.js uses these.
"""
import sys, json, numpy as np, cv2
from scenedetect import detect, ContentDetector

W = 240

def frames(path):
    cap = cv2.VideoCapture(path); fps = cap.get(cv2.CAP_PROP_FPS) or 30
    while True:
        ok, f = cap.read()
        if not ok: break
        h = int(f.shape[0] * W / f.shape[1]); yield fps, cv2.resize(f, (W, h), interpolation=cv2.INTER_AREA)
    cap.release()

def fit(flow, mask):
    h, w = flow.shape[:2]; ys, xs = np.mgrid[8:h - 8:6, 8:w - 8:6]
    m = mask[ys, xs]; xs, ys = xs[m], ys[m]
    if len(xs) < 30: return None
    p0 = np.stack([xs, ys], 1).astype(np.float32); d = flow[ys, xs]; p1 = p0 + d
    M, inl = cv2.estimateAffinePartial2D(p0, p1, method=cv2.RANSAC, ransacReprojThreshold=1.0, maxIters=500)
    if M is None: return None
    s = float(np.hypot(M[0, 0], M[1, 0])); rot = float(np.degrees(np.arctan2(M[1, 0], M[0, 0])))
    c = np.array([w / 2, h / 2]); tc = M[:, :2] @ c + M[:, 2] - c  # translation of the frame centre
    pred = p0 @ M[:, :2].T + M[:, 2]; resid = np.linalg.norm(p1 - pred, axis=1)
    return float(tc[0]), float(tc[1]), s, rot, float(np.median(resid)), float(np.percentile(resid, 90)), float(inl.mean())

def analyse(path):
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    cuts = [int(s[0].get_frames()) for s in detect(path, ContentDetector(threshold=27, min_scene_len=6))][1:]
    rows = []; prev = None; fps = 30; lum = []
    for i, (fps, f) in enumerate(frames(path)):
        g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY); lum.append(float(g.mean()))
        h = g.shape[0]
        mask = np.ones_like(g, bool); mask[int(h * 0.6):int(h * 0.72)] = False; mask[:int(h * 0.06)] = False  # ignore caption band + watermark
        if prev is not None:
            fl = dis.calc(prev, g, None); r = fit(fl, mask)
            rows.append([i] + (list(r) if r else [np.nan] * 7))
        prev = g
    A = np.array(rows, float); n = len(lum); lum = np.array(lum)
    flashes = [int(i) for i in np.where((lum[1:] > 225) & (lum[:-1] <= 225))[0] + 1]
    darks = [int(i) for i in np.where((lum[1:] < 18) & (lum[:-1] >= 18))[0] + 1]
    k = fps / W * 100  # px/frame at W -> % of width per second
    pan = A[:, 1] * k; tilt = A[:, 2] * k; zoom = (A[:, 3] - 1) * fps * 100; roll = A[:, 4] * fps; par = A[:, 5] * k
    bounds = sorted(set([0] + cuts + flashes + [n]))
    shots = []
    for a, b in zip(bounds[:-1], bounds[1:]):
        if b - a < 4: continue
        sl = slice(a + 1, b - 1)  # drop the frames straddling cuts
        P, T, Z, R, X = (np.nan_to_num(v[sl]) for v in (pan, tilt, zoom, roll, par))
        if len(P) < 3: continue
        sp0 = np.hypot(P, T) + np.abs(Z) * 0.3; fastm = sp0 > 60
        hi = 0
        while hi < len(fastm) and fastm[hi]: hi += 1
        ti = len(fastm)
        while ti > hi and fastm[ti - 1]: ti -= 1
        entry, exit_ = hi, len(fastm) - ti  # frames of whip-in / whip-out carried by this shot
        if ti - hi >= 3: P, T, Z, R, X = (v[hi:ti] for v in (P, T, Z, R, X))
        sp = np.hypot(P, T); mp, mz, mx = float(np.median(np.abs(P))), float(np.median(Z)), float(np.median(X))
        robust = np.sort(sp)[-3] if len(sp) >= 3 else np.max(sp)  # 3rd-highest: ignores 1-2 glitch frames
        peak = float(robust); tpk = float(np.argmax(sp + np.abs(Z) * 0.5) / max(1, len(sp) - 1))
        jitter = float(np.std(np.diff(P))) if len(P) > 3 else 0
        fast = sp > 200; runs = []; c = 0
        for v in fast: c = c + 1 if v else 0; runs.append(c)
        whipfr = int(np.sum(fast)) if max(runs) >= 2 else 0
        if whipfr >= 0.4 * len(sp): lab = "whip"
        elif mx > 6 and mp > 8: lab = "orbit/dolly"
        elif abs(float(np.median(T))) > 8 and abs(float(np.median(T))) > mp: lab = "crane/tilt"
        elif mz > 2.5: lab = "push_in"
        elif mz < -2.5: lab = "pull_out"
        elif mp > 8: lab = "pan/track"
        elif jitter > 6 and entry == 0 and exit_ == 0: lab = "shake"
        else: lab = "hold/creep"
        shots.append(dict(t0=round(a / fps, 2), t1=round(b / fps, 2), dur=round((b - a) / fps, 2), move=lab,
                          pan=round(float(np.median(P)), 1), tilt=round(float(np.median(T)), 1), zoom=round(mz, 2),
                          roll=round(float(np.median(R)), 2), parallax=round(mx, 1), peak=round(peak, 1),
                          peak_at=round(tpk, 2), jitter=round(jitter, 1), whip_frames=whipfr, entry_whip=entry, exit_whip=exit_, still_frames=int(np.sum((sp < 1.5) & (np.abs(Z) < 0.5)))))
    curves = dict(pan=np.round(np.nan_to_num(pan), 1).tolist(), tilt=np.round(np.nan_to_num(tilt), 1).tolist(),
                  zoom=np.round(np.nan_to_num(zoom), 2).tolist(), parallax=np.round(np.nan_to_num(par), 1).tolist())
    return dict(fps=fps, frames=n, cuts=cuts, flashes=flashes, fades_to_black=darks, shots=shots, curves=curves)

def summary(res):
    S = [s for r in res.values() for s in r["shots"]]; d = np.array([s["dur"] for s in S])
    mix = {}
    for s in S: mix[s["move"]] = mix.get(s["move"], 0) + s["dur"]
    tot = sum(mix.values()); med = lambda k, sel=None: round(float(np.median([abs(s[k]) for s in S if (sel is None or s["move"] == sel)] or [0])), 2)
    return dict(n_shots=len(S), shot_len=dict(median=round(float(np.median(d)), 2), p25=round(float(np.percentile(d, 25)), 2), p75=round(float(np.percentile(d, 75)), 2)),
                move_share={k: round(v / tot, 3) for k, v in sorted(mix.items(), key=lambda x: -x[1])},
                speed=dict(pan_med=med("pan"), zoom_med=med("zoom"), push_in_zoom=med("zoom", "push_in"), whip_peak=med("peak", "whip"),
                           orbit_pan=med("pan", "orbit/dolly"), orbit_parallax=med("parallax", "orbit/dolly"), roll_med=med("roll")),
                peak_at_med=round(float(np.median([s["peak_at"] for s in S])), 2),
                still_frame_share=round(sum(s["still_frames"] for s in S) / max(1, sum(int(s["dur"] * 30) for s in S)), 3),
                whips_per_min=round(sum(1 for s in S if s["whip_frames"] > 0) / (sum(s["dur"] for s in S) / 60), 1),
                whip_len_frames=round(float(np.median([s["whip_frames"] for s in S if s["whip_frames"] > 0] or [0])), 1),
                entry_whip_share=round(np.mean([s["entry_whip"] > 0 for s in S]), 2), entry_whip_frames=round(float(np.median([s["entry_whip"] for s in S if s["entry_whip"]] or [0])), 1),
                exit_whip_share=round(np.mean([s["exit_whip"] > 0 for s in S]), 2),
                body_creep_zoom=round(float(np.median([s["zoom"] for s in S if s["move"] == "hold/creep"] or [0])), 2),
                flashes_per_video=round(np.mean([len(r["flashes"]) for r in res.values()]), 1),
                cuts_per_video=round(np.mean([len(r["cuts"]) for r in res.values()]), 1))

if __name__ == "__main__":
    out, vids = sys.argv[1], sys.argv[2:]; res = {}
    for v in vids:
        res[v.split("/")[-1][:60]] = r = analyse(v)
        print(v.split("_Media_")[-1][:50], "shots", len(r["shots"]), "cuts", len(r["cuts"]), "flashes", len(r["flashes"]), flush=True)
    res["_summary"] = summary({k: v for k, v in res.items()})
    json.dump(res, open(out, "w"), indent=1); print(json.dumps(res["_summary"], indent=1))

# CAMERA BIBLE — dynamic AND readable

## Engine
`engine3d/heistCam.js`: one Catmull-Rom path through keys `[t, pos, look, fov, roll]`. `pos/look` may be arrays or actor tokens: `S([dx,dy,dz])`, `A(..)`, `R(..)` (actor position + 0.8 m + offset, world axes) and `Hd(f,s,u)` (relative to the moving zip handle: forward, side, up). Look-at tokens make the camera follow the subject.

## 9:16 coverage math (the usual reason subjects get cut)
vertical coverage = 2·dist·tan(fov/2); horizontal coverage = 0.5625 × vertical.
- One actor medium shot: dist 3.5–5 m, fov 40–50 → actor 35–55 % of frame height.
- Two actors 2.2 m apart: need >= 3.5 m horizontal → dist >= 5 m at fov ~56–60.
- Never push in tighter than head+torso except for a deliberate <1 s beat. Extreme face close-ups for seconds = "ajeeb".

## Readability rules (learned the hard way)
1. Every key must show the actor who matters for that beat (see subject table in `auditrep.py`).
2. Before each beat: decide WHO is the subject and put the camera on the side with a clear line of sight.
3. Never film through: raised hatch lids (they hinge up on one side), columns directly in front of statues (view between columns, >=0.7 m clearance), breaker boxes, ropes/poles (keep the rope beside the subject on screen, not across his face), A-frame posts, slabs. Route camera through openings (hatch), not through floors.
4. Hall interiors: stay in the aisle; for statues choose a camera z between column z's.
5. Characters are billboards: a camera "behind" a character still shows his face, so choose SIDE views for aiming/shooting (gun points across the screen).
6. A transit/flythrough shot may show no actor for <= 1 s. Establishing wides are fine if the subject is small but visible.
7. Catmull overshoot: a key far from its neighbours drags the previous 0.3 s. Hold a duplicate key for 0.3–0.5 s before a big swing; make whips short (<0.5 s) and let blur hide them.
8. Roll small (<= 0.04). FOV 28–70; macro only with a purpose (clock/watch/lever), never as filler.

## Shot vocabulary
Macro detail (clock hands, watch dial, lever) → pull-back reveal → drone approach/descent → orbit / bullet-time (slow-mo dart table `warpRate`) → lead & follow chase → profile tracking → crane/hatch swoop → look-up shots (rope, hatch) → whip pan with stateless CSS blur → final hero rise (clock tower + fireworks).

## Mandatory tooling
`node audit.mjs a-b step port` renders per-frame ray tests (subject blocked? in frame? size? camera inside geometry?) → `python3 auditrep.py`. Then render a 0.5 s contact sheet (`tools/contact_sheet.py`) and LOOK at it. Fix runs flagged SUBJ-MISSING / SUBJ-BLOCKED / inside / huge / tiny (ignore intentional transits).

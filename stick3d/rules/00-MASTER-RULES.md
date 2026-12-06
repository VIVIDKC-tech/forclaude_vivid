# 00 — MASTER RULES (everything the user taught; all MUST be obeyed)

## A. Format & deliverable
- 9:16, 720x1280, 30 fps. Burned-in word captions (2 words at a time, bold, outlined). Final mp4 + contact sheet sent to the user with SendUserFile. Be honest about flaws (never claim 10/10).
- Video length as requested (20 s test / 60 s feature). Script is written by you if the user doesn't supply one: strong hook in the first 3 s, one clear story, one punchline/ending image.

## B. Characters (see CHARACTER-BIBLE)
- Created from scratch for EVERY video: different head shape, height, weight, face, eyes, hair, clothing, skin, shoes. Never a template body with swapped clothes. Never re-use a previous video's cast (user caught this: "same characters repeat").
- Competitor-grade look: ink outline, warm shading, real clothing details (collars, buttons, belts, pockets, caps, glasses, scarf…), expressive eyes/brows/mouth, blink, moods.
- Sprites are tinted by scene light (night blue / alarm red / power-cut dim) so they do not look pasted on.

## C. Environment (see ENVIRONMENT-BIBLE)
- 3D cartoon (not toy, not hyper-real): thick outline on large silhouettes, thin on small details, outline tinted dark. Soft shadows, fog, light shafts, DoF, 15–20 props/scene, props that move (train, doors, clock, fireworks).
- Topic-specific, detailed, believable: real interiors (a train has seats/poles/windows; a museum has columns, paintings, plinths). Never "generic box with colour".

## D. Camera (see CAMERA-BIBLE)
- ONE continuous dynamic take: micro zooms, macros, drone flythroughs, orbits, follow/lead shots, crane, door/hatch swoops. No plain pan/zoom, no hard jump cuts; locations connect by camera flight.
- But READABLE: the viewer must always understand what is happening. Subject in frame, unobstructed, correct size, held long enough. The user's #1 complaint on v1 heist: "har chez mein aar a raha hai, action dekhne nahi deta, camera diwaron ke paar".
- Never inside geometry, never behind walls/columns/hatch lids, never crossing slabs/ropes/posts.

## E. Acting & physics (see ACTING-PHYSICS-BIBLE)
- Natural walk/run: IK legs, no foot sliding, lean, bob, arm swing, jelly/squash-stretch, head lag. Reactions follow the words.
- Feet on surfaces, nothing clipping (platform, wall, floor, hatch), hands truly grip props (broom, rope, lever, zip bar, mug, blaster), debris is ballistic and bounces (cannon-es), doors/trains/clocks really move, objects keep scale and orientation.
- Clocks must tick (visible second hand) from the first frame when shown.

## F. Audio (see SFX-STUDIO)
- Voice: vsub API (api.vsub.io) male voice; VO leads. Final -14 LUFS, true-peak <= -1.5 dB.
- SFX: sparse, specific, studio-grade (declick, pan, reverb, compression, ducking). Not generic whooshes everywhere. Every SFX is tied to an on-screen event.

## G. Process (see PIPELINE-CHECKLIST)
- Rules summary → topic/script → VO + word timing → characters → world → choreography → camera → AUDIT → sample frames → full render → mix → verify contact sheets (0.5 s grid) → deliver → log new mistakes into MISTAKES-TO-AVOID.md.
- Fix only the broken seconds; re-render only changed ranges.

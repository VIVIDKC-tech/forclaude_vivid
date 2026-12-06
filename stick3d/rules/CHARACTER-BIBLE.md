# CHARACTER BIBLE
Rig: `engine3d/rig/char.js` (SVG, buildCharacter(P)), `motion.js` (gaits, idle), definitions in `rig/defs*.js` (see `defs3.js` = heist cast, `defs.js` = original approved trio). Add a NEW `defsN.js` per video.

## Per-video design brief (write it down before coding)
For each character choose ALL of: role/personality; head shape (headW/headH, chinTaper, chinDrop: round, long oval, square-jaw, pear); height (torsoH + leg) and weight (torsoProfile widths); skin; eyes (style ring/solid, rx/pr, lids, lashes, sp spacing, brows thickness/colour); mouth width; face extras (scar, freckles, moustache, glasses); hair/headwear (beanie with cuff, peaked cap with badge, curly bob, balding comb-over…); clothing with real details (collar, tie, buttons, belt, pockets, straps, harness, jacket lapels); shoes/sole colours; signature prop.
Cast must be mutually distinct at a glance in silhouette AND colour. Colours: pick a palette per video that contrasts the environment (e.g. red jacket vs night blue).

## Rules
- Never reuse a previous cast; never one body with swapped clothes. Names may repeat only if the VO is already fixed — appearance must still be new.
- Keep proportions in a workable range so IK/gait/grips hold: leg 150–240, torsoH 195–300, headW 205–270.
- Arms: define arm rest poses; props are gripped via `placeByHand` (hand position of the sprite is placed at a world target).
- Verify with `charkit/render.mjs` (turnaround + expressions) or a debug frame, not only in code.
- Light-tint sprites per scene (see heistVideo.js: out/in, alarm, power-cut).

## Honest limit
Sprites are flat 2D billboards in a 3D world. For next-level volume, build skinned 3D meshes (skeleton, cloth, PBR) — a separate big project; until then hide flatness with lighting tint, soft contact shadows, camera never orbiting past ~60° from the sprite normal.

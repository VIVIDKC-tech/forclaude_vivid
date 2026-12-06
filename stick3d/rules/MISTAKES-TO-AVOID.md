# MISTAKES THE USER CAUGHT (never repeat; check every one before delivering a video)
## Props / world quality
- Generic, low-quality hero prop (e.g. the opening wall clock): every HERO prop needs real design (ornate frame, crisp dial texture, glass, proper hands) not a flat disc.
- Props must never intersect walls/signs/buildings. Free-standing or on a clear bracket; check from the actual camera angle.
- Needles/hands/parts must stay INSIDE the object and INSIDE the frame; macro shots must be frontal (camera on the dial axis).
- Train must be a structured vehicle: real shell with window/door openings, glass, roof arch, bogies, pantograph, couplers/bellows, and a REAL interior (floor, seats, poles, ceiling lights, passengers). Interior is never "just a colour".
## Physics
- Debris must collide: ground, each other, no sinking/morphing into the stall or floor. Use a real physics engine (cannon-es), box/sphere colliders sized to the visible mesh. No overlapping start positions.
- Falling food must BOUNCE (multiple visible bounces) with cartoon squash/stretch; bounce sounds synced to real contact events.
- Characters never inside the platform/walls (ramp outside, sill at platform height), feet on the surface, held objects really gripped (broom/orange), tools stand on the ground when not held.
## Acting
- Jump/dive at the train must be natural (running leap over the platform gap with forward lean, then stumble/catch the pole), NOT a flying superman dive.
- A character who enters a vehicle/room must stay visible and acting (through glass/door), never vanish.
## Camera / framing
- Camera never inside geometry; platform shots add the platform height; keep subject framed above the caption zone.

## Heist video lessons
- Never reuse an approved cast in a new video: design new faces/hair/clothes each time (heist cast = rig/defs3.js).
- Camera "behind" a moving rider (Hd f<0) can land inside the tower: always check wall clearance.
- Dark/unlit sprites look pasted: tint actors by scene light (night blue / alarm red / power-cut dim).
- Camera readability: portrait 9:16 has horizontal coverage = 56% of vertical; two actors need dist >= 5 m at fov ~55. Always run audit.mjs (raycast occlusion per frame) + a 0.5 s contact sheet before final render.
- Never put the camera on the side of a raised hatch lid / behind columns that sit directly in front of statues; never route a camera path through slabs, rope, A-frame posts.

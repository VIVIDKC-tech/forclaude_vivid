# ACTING & PHYSICS BIBLE
- Segment tables (`heistAnim.js`: SAM/AMA/RAS) with modes (walk, sneak, limbo, flip, slip, ropeDown, ropeUp, ropeSwing, stairs, zip…). Positions are analytic functions of t → camera tokens can follow actors. Gait phase is precomputed from speed (no foot sliding).
- Acting (`heistActing.js`): pose + mood + props + grip per mode. Reactions land ON the VO word times (table in script notes). Anticipation → action → follow-through (squash on landing, lean on turns).
- Walk/run: IK feet pinned during stance, bob, lean into speed, arm swing, head lag, jelly squash-stretch. Never "puppet" glide.
- Grips: use `placeByHand(actor, hand, target)`; targets: lever knob (world-transformed), zip bar (handle ± offset), rope (x,0.5 offset), mug/blaster from `handW`. Hands above head on the bar (ARMS_UP) so arms do not cross faces.
- Physics: debris and fruit with cannon-es (bounce, friction, sleep); darts with ballistic/bullet-time warp (`warpRate`, `tauTable`); blaster drop falls with gravity; no sinking, no passing through floors. Bounce SFX derive from real contact events.
- Clock realism: discrete ticking second hand, minute/hour advance correctly relative to the story time ("midnight" = strike).
- Zipline: handle accel then vmax along cable direction; riders hang under the bar, legs dangle; camera uses `Hd` tokens.
- Always render single frames at critical beats (grip, landing, impact) and inspect for clipping before the full render.

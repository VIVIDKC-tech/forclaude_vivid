# USER DIRECTIVES (approved, MUST follow when the pack is rebuilt)
1. Characters are created from scratch by the AI for every video: new head shape, height, weight, face, hair, clothing. NEVER one body with swapped clothes / templated figures. Style approved: charkit/ (competitor-grade 2D rig, ink outline, warm shading, real clothing).
2. Environments: cartoon-3D (not toy, not hyper-real), thick+thin outlines (thick on large silhouettes, thin on small details, tinted dark), soft real lights/shadows, depth of field, fog, light shafts, 15-20 props per scene, props that move (train, doors, clock, fruit).
3. Camera: one continuous take. Macro detail shots, lead-follow chase, profile tracking, orbit bullet-time, crane, drone transit between locations, door/macro closes. No plain pan/zoom, no hard cuts; scenes connect through camera flight.
4. Acting: natural walk/run (IK legs, no foot sliding, lean, bob, arm swing, jelly/squash-stretch, head lag), reactions follow the words.
5. Physics: feet on a surface, nothing inside walls/platforms, objects really gripped by hands (broom, orange), debris ballistic with bounce, doors/trains move.
6. SFX sparse and real-sounding only where needed; voice leads (-14 LUFS). VO: api.vsub.io /v1/text-to-speech {text, voiceId}; male voice used: Lucan Rook 15CVCzDByBinCIoCblXo (alt: Alex expressive esa8TQQk3kSsotMxPNgj, Kael RxsTyZQJnPygpas5IyzL).
7. Render: Three.js + 2D rig sprites in Chromium (swangle), ~1.3 s/frame at 720x1280, 4 parallel workers (video-engine/rshot.mjs). Code is in video-engine/.

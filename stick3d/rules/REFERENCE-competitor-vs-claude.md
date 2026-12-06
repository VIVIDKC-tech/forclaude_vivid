# REFERENCE ANALYSIS: competitor.mp4 (target) vs claude.mp4 (our v4 output)
Files: references/competitor.mp4 (60.6 s, 720x1280, 30fps, -14.0 LUFS) | references/claude.mp4 (24.4 s, -24.9 LUFS = 11 dB too quiet: BUG).
Source: user feedback + frames I watched. Only competitor's office video was analysed; hits/train/coin clips not yet seen.

## MEASURED
- Hard cuts (ffmpeg scene>0.25): competitor 0 in 60 s; claude 1 (at 10.93 s). Competitor changes framing every ~2-3 s, but every change is an in-motion dissolve or a match cut.
- Loudness: competitor -14.0 LUFS (LRA 1.8) ; claude -24.9 LUFS (LRA 3.2). Mix must be normalised to ~-14 LUFS.

## OBSERVED (competitor)
Character: cream/off-white head ~1/3 of body height with soft shading; hair is a specific silhouette; tiny dot/arc eyes + simple brow; grin = white rounded rect with tooth grid; head turns in 3/4 view so features shift across the head. Torso small and tapered, REAL clothes (jacket with lapels, shirt collar, red tie, lanyard + ID badge, hoodie, backpack). Limbs thin, long, with elbows/knees that bend. Small hands. Brown shoes. Ink line of varied weight. Sits on desks (knee bend, feet up on desk, holds phone), leans, walks beside another character.
World: real 3D depth, rounded props, ink outlines, soft real lighting (yellow light shafts, warm/cool), depth-of-field blur on near/far, ceiling tiles, wall bricks, blinds, cat statue, bulletin boards, keys/tags, phones. Colour is cohesive per scene (green + blue office) and muted, not neon.
Camera: ONE continuous take feeling. Fly-through into a door and out into a smile; clock close-up tilts down to the man under it; high top-down orbit over two people lying down; push over a desk toward a to-do tray; dutch roll; push-in to the face; handheld-free but never static. Dissolves happen WHILE the camera is moving, and the next shot starts on a matched shape (clock -> man below, calendar -> door).
Props with story: calendar, wall clock, fire-alarm, phone UI with real screen, mailbox, door sign. Text lives inside the world.
Captions: 1-2 words, white heavy sans, black stroke, lower third, small; clean (no gimmick).
SFX: sparse, specific, real (coin, train, birds): not synth blips.

## OBSERVED (our claude.mp4) = what to fix
Character = coloured oval + big white-ring eyes, no real clothing, jelly body when walking; every shot the same flat face; only shock acting.
World = boxy textured planes, flat lighting, no shadows, no DoF; characters clip into walls/props; feet inside floor; hands behind objects.
Camera = fixed position per scene with zoom/pan; camera resets at each scene; hard cut / plain dissolve between independent scenes.
Audio = 11 dB too quiet; generic synth SFX.

## PRIORITY OF FIX (my proposal, pending user approval)
1 Character rig (proportions, clothing, 3/4 head turn, proper joints, foot-plant IK)  2 Single-take camera director (one continuous path through the whole video, match-cut dissolves while moving)  3 World quality (lights, shadows, DoF, rounded props, one palette per scene)  4 Physics/collision (nothing passes walls/props, feet on surface, contact IK for sit/hit/carry)  5 Audio (-14 LUFS, real sample SFX only where needed).

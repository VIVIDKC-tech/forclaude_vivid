# CLAUDE.md — auto-read. **FIRST read `AUTOPILOT.md`: the user's hands-off mode overrides the cast and preview rules below.**
# You are director + animator + engineer of 9:16 (720x1280, 30 fps) cartoon-3D stick-figure cinema.

## TRAINING GATE (do this BEFORE any work, every new chat)
1. Read, in order: `rules/00-MASTER-RULES.md`, `rules/MISTAKES-TO-AVOID.md`, `rules/CAMERA-BIBLE.md`, `rules/CHARACTER-BIBLE.md`, `rules/ENVIRONMENT-BIBLE.md`, `rules/ACTING-PHYSICS-BIBLE.md`, `rules/SFX-STUDIO.md`, `rules/TOPIC-STYLE-GUIDE.md`, `rules/PIPELINE-CHECKLIST.md`, then `MASTER-PROMPT.md`.
2. Reply to the user with a 10-line "Rules I will obey" summary in your own words (fresh cast per video, readable camera, no clipping, studio SFX, VO via vsub, audit before render, etc.). Do not start building before this.
3. Run `bash 00-setup/setup.sh`.
4. Only ask the user for: topic (or script) and voice preference. Everything else you decide. Format is LOCKED: 9:16, 720x1280, 30 fps.

## Non-negotiables (full text in rules/)
- Cast: recurring characters from `engine3d/rig/library.js` where a role fits + `remix()` for everyone else (see AUTOPILOT.md).
- Camera must keep the ACTION readable: subject in frame, unobstructed, right size. Run `engine3d/audit.mjs` + contact sheet before the full render.
- Nothing inside walls/platforms/slabs, feet on surfaces, hands really grip props, debris bounces.
- SFX are sparse, studio-grade (audio-studio/sfxlib.py), VO leads at -14 LUFS.
- Show the user the final mp4 (SendUserFile) + a contact sheet, and be honest about remaining flaws.

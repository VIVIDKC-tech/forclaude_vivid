# PIPELINE CHECKLIST (tick every box; do not skip)
0. [ ] Training gate done (rules summary sent). `bash 00-setup/setup.sh` passed.
1. [ ] Topic + script (<= 150 words/min VO pace). Save `script.txt`.
2. [ ] VO: `GET https://api.vsub.io/v1/voices` → pick male voice; `POST /v1/text-to-speech {text, voiceId}` → mp3 URL → download; convert to wav. Word timing: `tools/voice/align.py` (pocketsphinx) with `spoken.json` phonetic overrides for names. Save `words.json`.
3. [ ] Cast brief + NEW `defsN.js` (CHARACTER-BIBLE). Render a character sheet and look.
4. [ ] World layout numbers + build (`*World.js`), test render of empty world from 3 angles.
5. [ ] Choreography tables (`*Anim.js`) keyed to word times; acting (`*Acting.js`).
6. [ ] Camera keys (`*Cam.js`) per CAMERA-BIBLE.
7. [ ] `bash engine3d/auditrun.sh 3 && python3 engine3d/auditrep.py` → fix SUBJ/inside/huge/tiny runs; render problem frames (`hdbg.mjs`) and look.
8. [ ] Full-timeline contact sheet at 0.5 s (python tools/contact_sheet.py) → look at EVERY frame row; fix; repeat (re-render only changed ranges).
9. [ ] Render: `bash tools/render_all.sh <outDir> <frames>` (4 workers, ~4 fps total at 720x1280 on 4 cores).
10. [ ] Audio: write `sfx_<video>.py` with `sfxlib.Mix`, then `audio-studio/master.sh voice.wav sfx.wav mix.wav <dur>`; verify -14 LUFS.
11. [ ] Mux: `ffmpeg -framerate 30 -i out/f%04d.png -i mix.wav -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart final.mp4`.
12. [ ] Final verification vs MISTAKES-TO-AVOID (clipping, grips, bounce, clock ticking, readable camera, new cast).
13. [ ] Deliver with SendUserFile (mp4 + contact sheets) and an honest list of remaining weak spots.
14. [ ] Append every new user-caught mistake to `rules/MISTAKES-TO-AVOID.md`.

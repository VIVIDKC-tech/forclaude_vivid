---
name: rc-short
description: The user's saved house format for faceless YouTube Shorts in the Rick's Clips style, made with stickman-engine. Use whenever the user gives a script, approves a video idea ("yes, do it", "go ahead", "make the video"), sends a voiceover, or asks for a new short, preview or full video on any topic. Runs the whole pipeline without re-asking settings: script, voiceover cleanup, word timing, shot plan with moving cameras and effects, render, voice-first mix, the Rick's Clips check and delivery.
---

# Rick's Clips-style short: the saved format

The user approved this format on 2026-12-06 with the airplane video ("why plane windows are round"). Apply everything below by default: do not ask the user to restate any of it. Topics change from video to video; the format does not.

## What the user expects
- **Their side:** they give a script or say yes to an idea, then record the voiceover in Google AI Studio.
- **Your side:** you do everything else and come back with a finished MP4, the checker scores and UPLOAD.md.
- **Previews:** 5 s only (`build_film.py 5.0`, `--range 0,150`). Make one only when they ask, before the full video.
- **When you ask anything:** keep it short. When you report, be direct: what is wrong, the number, the fix.

## 1. Script (when you write it)
- **Length and pace:** 130–170 words (about 45–55 s).
- **Hook:** the first sentence is the answer, stated as a surprise. Example: "Plane windows are round, because square ones tore planes apart."
- **"You see,"** opens the explanation, once, right after the hook.
- **Openers:** 30–50 % of sentences start with So / But / And / Then.
- **No years or dates:** write "back in the fifties", never "1952" (checker pattern P013).
- **People:** call them by role, never by name, and use at most three of them.
- **No narrator voice:** no "I" or "we", no call to action, no question at the end.
- **Last line:** a punchy statement that loops back to the hook.
- **Save** to `films/<slug>/script.txt`. Give the user an AI Studio style prompt: "Fast, punchy, curious storyteller, slight smirk, no pauses between sentences; hit <key words> harder."

## 2. Voiceover (when the user sends it)
- Never modify the user's files.
- Check the take against the script before building anything:
  1. Transcribe it with whisper.
  2. If a line is missing (it happened with the hook), ask for that line alone and splice it in.
- Then run, in the stickman-engine folder:
  1. `python3 tools/make_vo.py <slug> <take1.wav> [take2.wav ...]` gain-matches the takes, cuts pauses over 0.2 s to 0.12 s and speeds up ×1.05 with pitch kept.
  2. `python3 tools/align_words.py <slug>` writes words.json and prints where the recording differs from the script.
- Aim for 205–235 words/min overall.

## 3. Plan the film (`films/<slug>/build_film.py` from `films/_template/`)
The engine already gives the look: soft ink outlines with no sharpening, rc characters, no shake, grain or vignette, idle sway, linear dissolves, held stills late in shots, a settled last frame, light drift within shots, surface detail texture, auto pop-and-hop on emphasised words and the grade. Old films stay on `look: 'classic'`. **You plan:**

- **Shots:** 10–22 in total, with a median length of 2–3.5 s. Include 2–3 long takes (5 s or more) that carry 40–50 % of the runtime. Use dissolves (0.25 s) on most joins. Open on the main character in motion, first cut within about 1.3 s. The final shot settles (the engine holds its last 0.45 s).
- **The camera always moves, with purpose:**
  - Fly-arounds of the subject, crane swoops, trucks along things, and push-ins with a lens change (18 → 30+ mm) onto the detail being talked about.
  - Target camera speed is about 27 % of frame width per second (reference median); 12 is too slow. Zoom about 10 %/s.
  - Never sit on a tiny subject in a big empty frame. Never crawl along a flat surface.
  - Camera key lists start 0.45 s before the cut and end 0.45 s after it.
  - Watch wings, posts and ladders between the camera and the subject: check stills.
- **Something on screen every second.** A character reacting, a prop doing something, or an effect mark:
  - `bang` for "!" or "?" over heads
  - `impact` on hits and cracks
  - `puff` for smoke and splashes
  - `sparkle` on "beautiful" and "slides"
  - `ring` and `arrow` to point at the detail
  - `label` for numbers
  - `streak` for speed
- **Explainer beats get a diagram rig.** Example: the stress panels with animated flow lines in the plane set. Build one for the topic when the script explains a mechanism.
- **Lighting:**
  - Include one dark, moody shot (`lightKeys` k about 0.35 → 0.55), so shot brightness swings by 70 levels or more.
  - Rooms get visible bulbs and lamps.
- **Sets are dense:** dress every surface.
  - Rugs and runners, floor markings, stains, puddles, hoses and cables, crates, barrels, lockers, wall windows, posters.
  - Seen from above, the ground shows towns with roofs, roads, a river, trees and fields. Never plain patches.
  - Reuse the sets in `engine/sets/` (station, office, rural, sub, lab, plane with its hangar) or add a new set file that follows the same pattern.
- **Characters:** expressive keys on every beat. Poses: tap, thumb, point, point-up, shrug, cheer, hands-up-shield, hand-on-hip, lap, sit. Eyes: wide, lid, happy, squint, sleep, side. Mouths: smirk, grin-teeth, open-shout, o, smile.
- **Before rendering:**
  1. `check_plan()` must print "plan OK".
  2. Render stills at the start, middle and end of every shot (`node export.mjs <slug> --stills ...`).
  3. Look at them and fix blocked or empty framings.

## 4. Sound (`python3 audio.py <slug>`, automatic for new films)
- **The voice comes first.** Measured against the voice:
  - **While speaking:** ambience beds about −27 dB, effects about −24 dB, music about −28 dB.
  - **In pauses:** the bed rises to about −17 dB, so the mix never goes silent.
- No compressor on the full mix. The mix is mastered with two-pass loudnorm to −14 LUFS, true peak −1.5.
- **Report** the "levels during speech vs voice" line every time. You cannot listen, so measure.
- **SFX:**
  - Hits go on actions: crack, tap, ding, pop, whoosh, clang, splat.
  - Beds go under scenes: jet, cabin, hum, rattle, rumble.

## 5. Render, check, deliver
1. **Render:** `node export.mjs <slug> --range 0,<frames> --workers 4`. Run it in the background: it takes about 10 minutes for 45 s.
2. **Check:** `tools/check.sh <slug>` muxes final.mp4, runs the ricks-clips-check skill with transcription and makes 2 fps contact sheets.
3. **Look at the contact sheets.** Any stretch of more than about 1.5 s that is static or empty gets fixed before delivery.
4. **Scores:** report three counts: checks out of 24, measured patterns out of 30 and judged patterns. Never give one percentage.
   - **Targets:** 23/24 or better, 28/30 or better.
   - **Ranges:** treat a value at the very edge of a range as a warning, not a pass.
5. **Deliver:** send `out/<slug>/final.mp4` with SendUserFile. Write `out/<slug>/UPLOAD.md`: titles, description with hashtags, tags, pinned comment, posting time, and a fact check that names any simplification a commenter could catch.
6. **Save:** commit and push to the session branch. Draft renders, mix_*.wav and stills are git-ignored.

## Never
- Sharpen the image or use hard, crisp outlines.
- Leave long pauses in the voiceover.
- Let ambience or music cover the voice.
- Make 10 s previews.
- Copy Rick's Clips' characters or stories. Take their style only.
- Delete or rewrite files the user did not ask about. "Undo" means restore, not delete.
- Write the Gemini key or any secret anywhere.

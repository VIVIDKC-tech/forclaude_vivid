# AUTOPILOT — the user's hands-off mode (decided 2026-12-06, overrides older pack rules where they conflict)

The user sends **a script + a voiceover file**. Claude makes the whole video and delivers it. No preview stop.

**Format and style: `rules/VIRAL-FORMULA.md`** (measured 2026-12-08 from the reference channel the user wants to match):
55–62 s, 220–250 words at 4.0 words/s, 11-beat script, small punctuated captions, diegetic signs, eye-macro on the
realisation beat, title + cover formula. When the user asks for a script, write it to that formula.

## The only things Claude may ask, all in ONE message right after the script arrives (and only if unclear)
1. A specific recurring character you want in this video (e.g. "use Kay as the narrator-host")? Default: Claude decides.
2. Anything in the script that can't be shown without a decision from you (a real logo, a real person's face) — Claude
   never fakes those; it uses a generic stand-in unless told otherwise.
If nothing is unclear, ask nothing and start.

## Overrides of older rules
| Old rule | Now |
|---|---|
| Brand-new cast every video | **Both**: recurring cast from `engine3d/rig/library.js` (`RECURRING`) where a role fits, everyone else remixed with `remix()` / `castFor()` — still fresh faces. |
| 5 s preview + wait for approval | **No stop.** Claude runs its own checks (audit, 0.5 s contact sheet, loudness) and delivers only the final. User asks for fixes after. |

## Reuse (characters only)
- **Characters** — `engine3d/rig/library.js`: 13 originals (v1–v4) + unlimited remixes. Add every new `defsN.js` to `SOURCES`.
- **Locations — built fresh for every video** (user rule 2026-12-06). Do not reuse old sets/worlds; design new ones
  for the story, the same way the Play-Doh sets were built.
- **Video driver template** — copy `bubbleVideo.js` / `bubbleCam.js` / `bubbleAnim.js` / `bubble.html` (newest: small
  punctuated hard-swap captions, `?nocap` clean frames); older equivalent `playdoh*` (shot list
  with in-motion dissolves, captions, overlay canvas, audit hooks). Render tools take `PAGE=<video>.html`.
- **Sound** — copy `audio-studio/sfx_playdoh.py` (cue list tied to beats) and `audio-studio/mix_playdoh.py`
  (voice-first: amb −34 / fx −24 / music −30 dB vs voice in speech, music ducks under words, −14.0 LUFS, no compressor).

## Run order (no user stops)
1. Align VO (`tools/voice/align.py`, `spoken.json` for names) → trim pauses `tools/voice/trim.py --tight`.
2. Cast with `castFor(seed, spec)`; render a cast sheet and look at it.
3. Build NEW sets for this story; write anim + camera keyed to word times (strong motion, no static/empty frames).
4. Audit (`audit.mjs`, 4 workers) → fix subject-missing runs → full render (4 workers, ~5 min for 45 s).
5. 0.5 s contact sheet → look at every frame → re-render only fixed ranges.
6. SFX + mix to −14.0 LUFS (the limiter eats ~0.5 dB: aim gain at about −13.3).
7. Mux. Cover: clean frame (`NOCAP=1`) → `tools/cover.py` (1–3 word white/yellow text + red ring).
8. Commit + push, SendUserFile mp4 + cover + contact sheet, with title (formula), description, hashtags, honest weak-spot list.

Expected time: ~2–3 h of Claude's work per ~60 s video.

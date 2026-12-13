# Vivid KC channel: standing instructions

## Audio (always)
- Process every Vivid KC voiceover with the voice chain from *The Dekosophy Method* (p.16 "Sound"), as tuned in
  `vividkc-channel/kit/AUDIO-SETTINGS.md` (run `vividkc-channel/kit/tools/voice_chain.sh`), in this exact order:
  LIGHT noise reduction (60%, never robotic) → high-pass 80 Hz → −4 dB at 280 Hz → (KC: presence lift) →
  3:1 then 4:1 compression → de-ess → limiter at −1 dB.
- Never speed up KC's voice. Cut dead air and retakes instead.
- Music sits ~16 dB under the voice (viewers: 15–20 dB; 8 dB was distracting on #01), ducked under speech and rising in pauses; public domain or licensed only.
- Final mix −14 LUFS, peaks ≤ −1 dBTP (Dekosophy's guide).

## Every video delivery (always)
- When a video is delivered, also deliver its upload kit: title, full description with chapters (timestamps from the
  final edit, first at 0:00, 3+ chapters, each ≥10 s), and tags. Save it as `vividkc-channel/scripts/NN-upload.md`.
- KC's link (use in every description): https://linktr.ee/vivid_kc
- Credit music in the description (e.g. public-domain recordings with their source).

## Scripts (always)
- Script only after KC has his clips and a rough idea; don't draft first.
- Read `vividkc-channel/kit/LESSONS.md` before any script: the hook teases, the body adds (never re-tell the hook),
  no bio/intro in the 0:30–1:00 zone, every line must add new information, shorter beats padded.

## Packaging (always)
- Roblox-first: title and thumbnail lead with Roblox + money/the game; KC's backstory goes in the body, never the hook.
- Thumbnail uses KC's own face or avatar plus our game's visuals. Never a stranger's face.

## Video
- Edit style: Dekosophy's look (KC chose "very close"): off-white set, window light, Montserrat with occasional italic
  highlights, red accent, cards with shadows, constant camera push, whip-pans. Never copy his assets (loop icon, his memes, his footage).
- Reaction clips: no burned-in captions; check 4 frames per clip (`vividkc-channel/kit/tools/klipy.py`).
- Prefer KC's own photos/footage over drawn graphics or GIFs. Ask for them.
- Break the white canvas with full-frame game footage (Studio timelapse, map fly-through) every 30–45 s.
- Show literal screen footage of whatever KC is talking about at that moment (the map when he says map, the tool when he says tool). Graphics only fill gaps.
- The #01 video builds from `vividkc-channel/vividkc-hf/tools/build_video.py` (word-aligned to the VO) and `tools/score.py`.

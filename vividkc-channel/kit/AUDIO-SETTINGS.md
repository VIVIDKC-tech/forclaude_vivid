# KC audio settings (Dekosophy's method, tuned for KC's mic)

Source: **The Dekosophy Method** (PDF), page 16 "Sound", checked word for word on 2026-12-11.
(His *Creativity Guide* is about ideas only; it has no audio settings.)

> "People will forgive average visuals. They won't forgive bad audio."

## Recording (do this before any editing)
- Quiet, soft room (curtains, bed, clothes absorb echo). Fan **off** while recording: it sits in the same band as your voice.
- Mic about **a fist away**. Loudest words peak around **−12 dB** in your recorder.
- Leave **3 s of silence** at the start of every take: that's the noise sample.
- Talk like you're telling a friend at 2 a.m. Aim for ~150–167 words a minute. Never rely on speed-up in the edit.

## Voice chain (in this order; run `tools/voice_chain.sh`)
| Step | Dekosophy | KC's setting | Why |
|---|---|---|---|
| 1. Noise reduction | **light**: "just enough to remove background hum. Too much makes you sound robotic" | spectral, from a room sample, **60%** | your fan sits at 100–800 Hz, inside your voice. (v1–v2 used 80%: if it ever sounds robotic, go lower) |
| 2. High-pass | about 80 Hz, "cuts low rumble your voice doesn't need" | 80 Hz | rumble, desk bumps |
| 3. EQ | "cut a little around 200 to 400 Hz if your voice sounds muddy or boxy" | **−4 dB at 280 Hz** | your mic is boomy/muddy there |
| (3b) Presence | not in his chain (KC-specific) | +4 dB at 4.2 kHz, +2 dB shelf at 10 kHz | your raw take is dull up top |
| 4. Compressor | "about 3:1 or 4:1, evens out your loud and quiet words" | 3:1 at −24 dB, then 4:1 at −20 dB | even, close, radio feel |
| 5. De-esser | "tames harsh s sounds" | intensity 0.4 | tames the S's after the presence lift |
| 6. Limiter | "catches peaks so nothing distorts" | ceiling −1 dB | no peak ever clips |
| Final loudness | "export your final mix around −14 LUFS with peaks below −1 dB" | **−14 LUFS, peaks ≤ −1 dBTP** | YouTube turns louder videos down to −14 anyway |

## The mix
- His rule: "Music sits well under your voice. If you notice the music while you're talking, it's too loud. Duck the music under speech, then let it rise in the pauses and transitions."
- Default: ~**12 dB under the voice** while talking, rising in the gaps. (#01 used 8 dB and viewers called it distracting; 15 dB was too quiet for KC.)
- Silence on purpose for the one key line (e.g. "Shortcuts don't exist.").
- Final master: **−14 LUFS, true peak ≤ −1 dBTP**.

## Never
- Never speed the voice up (v1 used 1.18×: it sounded rushed).
- Never use music that isn't public domain or properly licensed (keep the proof, see `vividkc-hf/assets/music/CREDITS.md`).

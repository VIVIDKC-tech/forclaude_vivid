# SFX STUDIO (smooth, studio-level, sparse)
Tool: `audio-studio/sfxlib.py` (numpy). Example: `example_sfx_heist.py` (90 events); mastering: `master.sh`.

## Signal chain
event synth → **declick** (4 ms in / 10 ms out) → gain → **equal-power pan** → **send to stereo plate reverb** (decorrelated L/R IRs, pre-delay 14 ms, RT60 ~0.9 s, highpassed send) → bus **compressor** (2.2:1) → **soft clip** → peak-normalise → `master.sh`: SFX highpass 35 Hz, **sidechain duck under voice**, `alimiter`, `loudnorm` to **-14 LUFS / TP -1.5**. Output stereo.

## Design rules
1. Sparse: only events that the picture shows (lever click, hatch creak, landing thud, laser hum, dart + splat, firework boom + crackle, bell). A quiet low wind bed (-30 dB) is the only continuous layer.
2. Each sound layered: transient (click/noise burst) + body (tone/thump) + tail (reverb). Pitch/level vary slightly per repeat; alternate pan on repeats (darts, splats, booms).
3. Reverb amount by space: dry for close mechanical clicks (0.03–0.05), wet for hall/bell/siren/fireworks (0.25–0.35).
4. Real physical triggers: impacts from the physics engine's contact velocities; times from the choreography tables, not guessed.
5. Voice leads: never mask words; ducking 6:1 with 6 ms attack / 280 ms release. VO normalised to -15 LUFS before the final -14 pass.
6. QC: check loudness (ebur128), no clipping, listen-proxy via spectrogram if you cannot listen. State honestly that you cannot hear the mix.

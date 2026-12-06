# Default look: Rick's Clips style

The full saved workflow (script → voiceover → plan → render → check → deliver) is the project skill `.claude/skills/rc-short/SKILL.md`. New films start from `films/_template/`; the voiceover and timing tools are in `tools/`.

Every new film gets this look automatically. Set `"look": "classic"` in a film to get the engine's original look back; the six pre-December films are pinned to it.

## Built into the engine (no settings needed)

| Area | Default | Override |
|---|---|---|
| Outlines | soft ink pass on, crease lines a bit more sensitive (detail inside shapes) | `post.ink`, `post.inkWidth`, `post.inkCrease` |
| Sharpening / grain / vignette | off | `post.sharpen`, `post.grain`, `post.vignette` |
| Characters | rc style (pill body, round head, offset shadow, grain) | per character `style` |
| Brightness | exposure × 0.9 (theirs 60–129 luma) | `exposureScale` |
| Shadows | lifted floor (+0.012) | `post.shadowLift` |
| Surface detail | fine weave/speckle texture on every untextured set surface (fine detail & crispness checks) | `surfaceDetail: false` |
| Camera shake | none | `camShake` |
| Idle life | slow body sway + head bob | `idleSway` |
| Dissolves | even, linear fade | `dissolveLinear` |
| Reactions | the shot's main actor pops and hops on every emphasised word | `autoReact: false`; per shot `reactor`, `autoReact` |
| Lighting changes within a shot | `shot.lightKeys: [{at, k}]` (multiplier, shot-local time), `shot.flicker: 0–1` | — |
| Effects kit | `film.fx: [{at, type, dur, actor or pos, to, text, color, size}]`; types: `impact`, `puff`, `bang`, `label`, `sparkle`, `sweat`, `streak`, `ring`, `arrow` | — |
| Plane background | clouds stream at 8 (fewer new pictures per second) | `planeEvents.speed` |
| Sound | `audio.py` also writes `mix_norm.wav` at −14 LUFS, true peak −1.5 | — |

## Planning rules (films/_lib/rc_shots.py)

- **Shot length:** median 1.8–5.5 s. Long takes (≥ 5 s) hold 26–81 % of the runtime: 2–3 per film.
- **Opening:** open on the main character already moving; first cut early.
- **Cuts:** every shot starts and ends with the camera moving. `move()` starts its keys 0.45 s before the cut.
- **Variety:** `MoveCycle` rotates truck, push, pan, pull, orbit, tilt and crane. Push-ins stay under half.
- **Ending:** `settle()` brings the last shot to a still picture for its final 0.8 s.
- **Explainer beats:** use a diagram insert, with `ring` + `arrow` + `label` marks over the object.
- **Acting:** a reaction on every emphasised word (automatic), plus `react_fx()` marks.
- **Sets:** dense dressing on every surface, in foreground and background (see the lab's "dressing pass 2").
- **Script:** "You see…" turns, plus sentences that open with So / But / Then.
- **Check before rendering:** `check_plan(shots, kinds)`.
- **Check after rendering:** run the ricks-clips-check skill. Report its three counts, never one percentage.

## Camera and sound targets (approved on the airplane video, 2026-12-06)
- **Camera speed:** about 27 % of frame width per second (reference median). Zoom about 10 %/s. Use fly-arounds, crane swoops and push-ins with a lens change.
- **Frames:** nothing empty. A character, a working prop or an effect mark in every second.
- **Sound, measured against the voice:**
  - During speech: ambience about −27 dB, effects about −24 dB, music about −28 dB.
  - In pauses: bed about −17 dB. The mix never goes silent.
- **Mastering:** no compressor on the full mix; two-pass loudnorm to −14 LUFS.

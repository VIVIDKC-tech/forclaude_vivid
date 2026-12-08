# VIRAL FORMULA: "sounds fake, actually happened" shorts
Measured 2026-12-08 from 5 shorts of a reference channel in this genre (2D cartoon characters in a 3D world, 1–4.6 M
views each), cross-checked with `.claude/skills/cartoon-3d-short/references/` (20 more shorts of the same style, measured).
Learn the PATTERN. Never copy their stories, lines, characters, channel name or shots. Our topics, cast and voice stay ours.

## 1. Numbers (all 5 reference shorts agree)
| what | reference | our Bubble Wrap (before) | rule |
|---|---|---|---|
| length | 53–64 s | 42 s | **55–62 s** |
| words | 212–254 | 121 | **220–250 words** |
| pace | 3.98–4.06 words/s | 2.85 | **4.0 words/s** (TTS speed up / tighter trim) |
| first word | frame 0 | ~0.1 s | **frame 0, no intro, no logo, no CTA** |
| pauses > 0.25 s | 12–16, 4–5 s total | — | breaths only, never dead air |
| loudness | −14.1 to −14.4 LUFS | −14.1 | keep −14 |
| hard cuts | 1–13 per video | ~0 (dissolves) | continuous camera; cuts only on big jumps / punch lines |

## 2. Script formula (fill the blanks; 4 of 5 references follow it beat for beat)
1. **Hook, 0–3 s.** "He [did something that sounds dumb or impossible, with a cost]." No name, no date, no setup.
   It ends on the weird detail. (e.g. *He bolted a giant steel bulb onto his ship, below the waterline.*)
2. **"You see," + the incentive / rule of the world** (who pays for what, what is scarce). 1–2 sentences.
3. **The rival / skeptic laughs**, then the signature joke line: **"Is that a [X] or a [silly Y]?"**
   The silly Y becomes the rival's nickname for the hero for the rest of the video.
4. **The rival wins at first.** "So all summer, [rival's thing] is cheaper / faster / first…"
5. **"Then, one [season] morning," a fair test with numbers.** "[N] stations, [one ration] each, winner gets [prize]."
6. **Three escalating steps:** "At the first… / By the fifth… / By the eighth…". On step 1 the rival **grins because he
   misreads the warning sign** (sparks = "my brakes are strong"). Each step is a visible physical consequence.
7. **The hero is calm** in the background ("hasn't touched its brakes all day", "pulls a lever").
8. **Analogy pivot: "Ever [everyday thing]?"** (roller coaster, socks on a kitchen floor, toy jack in the dark,
   sunset photo). One line, then one line that maps it to the story.
9. **Mechanism in one sentence**, plain words, no jargon.
10. **Payoff:** the hero wins without effort while the rival is stuck, and begs or yells one line of dialogue.
11. **Deadpan callback quip, last line:** "Sorry, [it's just the silly Y]." The video ends on that word.
- Alternative mode, "Imagine you're…" (2nd person, for history aces/spies): hook = rule or paradox → "Imagine you're…" →
  commander/peer mocks → impossible result → "How is that possible?" → "You see, think about the last time you…" analogy →
  one-line mechanism → ironic last line.
- Sentences 8–16 words, present tense, contractions, **characters are archetypes** ("his rival", "the top engineer",
  "the hedgehog man"), and at most one real name. One short in-character quote per act.
- Every sentence must be **drawable**: a person, an object and a visible action. Numbers go on in-world signs.

## 3. Title + cover (the click)
- **Title** (≤ 50 chars), three templates:
  - "Why [everyday thing] [does strange thing]": *Why Every Train Carries Sand*
  - "Why Can't [strong thing] [beat] This [small thing]": *Why Can't a Tank Crush This…*
  - "The [ordinary thing] That [secretly did the big thing]" / "[Number] [wins] in a [thing] Nobody Could [see]"
- **Cover text: 1–3 words, ALL CAPS, line 1 white, line 2 yellow**, heavy black outline, top of frame:
  "DEAD WEIGHT?", "ON PURPOSE", "JUST A HEDGEHOG", "WASTED COAL", "12 ENGINES FAILED", "PAID TO PRESS".
  It names the paradox, never the answer.
- **A red ring around the key object** (the sand dome, the bulb, the coal), plus a character with a strong face.
- Make it with `python3 -I stick3d/tools/cover.py clean_frame.png cover.jpg "LINE1" "LINE2" cx,cy,r`.
  Render a clean frame with `NOCAP=1 PAGE=<video>.html node hrshot.mjs <dir> 1.5 <frame> <port>`.
- Description: the hook sentence + one question to the viewer + 3–5 hashtags. No channel names of others.

## 4. Picture rules (what makes it look like the genre)
- **Captions:** 1–2 words, sentence case with punctuation kept, white Inter ExtraBold ~46 px at 720 w, thin dark
  stroke + soft shadow, top ≈ 66 % of height, **hard swap per chunk (no pop/scale)**. (Template: `bubble.html` #cap.)
- **Diegetic text carries the facts:** painted signs, labels and boards in the world ("No. 2", "HILL LINE /
  FLAT LINE", "1 RATION / DAY", "10 STATIONS"). A map insert for geography.
- **Floating label pills DO exist (correction):** dark-navy rounded pill, coloured rim, icon + 1–2 words ("1 TON",
  "$ PAID", "GRIP ✗", "HILL 2"). Attached to the object in 3D (whips with the camera), pop in with overshoot on the
  word, stack upward on number/money words. Max 2–3 on screen. `engine3d/fx/genreFx.js` → `labelPill`, `numberChip`.
- **Progress HUD** for any race/route/countdown: small dark card top-centre, route profile, numbered stops, yellow
  fill + marker. `ProgressHud`.
- **X-ray cutaway** for the mechanism beat: object turns cyan hologram (fresnel + grid + scan line), the key part
  glows yellow, yellow flow lines grow along the path. `toXray`, `flowLine`.
- **Glint transition** (his signature place change): 4-point star slides along metal → starburst → white flash →
  next scene opens on "You see,". `glint` (+ white flash on the HUD canvas). Spark burst on frame 0 of the hook.
- **Analogy cutaway** ("Ever…?"): a totally different small set (checkerboard kitchen, bedroom at night), 3–5 s.
- **Camera:** 80 % of frames are a slow creeping push-in (never a dead hold ≥ 4 frames); moves are ease-out bursts;
  place changes are **continuous moves** (follow an object, whip pan with motion blur, fly through a window/porthole)
  or a 6–8 frame dissolve; hard cuts only on punch lines. Low camera heights, 4–5° dutch tilt on drama.
- **Measured camera grammar** (`tools/camtrack.py` on all 5 references, 110 shots; use `engine3d/camGrammar.js`):
  shots last median 1.4 s (0.5–3.1 s) → ~20 shot changes a minute. **48 % of shots open with a 7-frame motion-blurred
  WHIP-PAN** (~260 %w/s) that brakes hard into the shot; 35 % leave with a whip-out. The camera holds its spot during a
  whip (it pans, it doesn't fly). Shot bodies: push-in 32 % (~6 %/s zoom), hold/creep 31 % (~0.6 %/s, the SUBJECT
  carries the motion), orbit/dolly 14 % (~15 %w/s), pull-out 5 %, crane 2 %. Only 4 % of frames are fully still. No
  handheld shake. `planShots(beats)` builds this automatically; `motionBlur()` renders true streak blur on whips.
- **Shot vocabulary per video:** wide establishing with a sign, rival close-up laughing, **extreme face/eye macro on
  the realisation beat**, prop macro (coal bunker, sand pipe, gauge), POV/cockpit shot, aerial of the "race".
- **Light tells the story:** bright noon for the setup, golden/sunset for the test, night-blue or dim for the
  explanation, back to warm for the payoff.
- **Effects are flat 2D cards in 3D:** sparks, dust puffs, speed lines, steam, stars, flashes on impacts.
- Detail details: dense set dressing (grass, flowers, barrels, posts), DoF on close-ups only, wides sharp.
  World kit he repeats: painted company signs ("SAND CO", "PAID BY THE TON"), water tower, striped border barriers +
  sentry box, flags, barbed wire, hanging bulbs, rags/sacks, autumn trees + falling leaves, steam. Season/light shifts.
- **Characters (wardrobe):** pale egg heads (#f4eee2), costume fills the body, thin stick limbs. One readable HAT per
  role (engineer cap + goggles, kepi, helmet, boater, top hat, aviator, flat cap) + one face prop (handlebar
  mustache, monocle, stubble) + one outfit (stripes, tunic + flag patch, overalls, coat). Use
  `remix(..., {egg:true, hat:'kepi', outfit:'tunic', patch:[...], face:['handlebar']})` (`engine3d/rig/wardrobe.js`;
  preview `rig/wardrobe_sheet.html`). End card: red "Subscribe for more" pill + small brand watermark.
- Deeper measured look values (ink thickness, colour stats, DoF px, motion px/frame): `.claude/skills/cartoon-3d-short/`
  `SKILL.md` "Final look values" + `references/reports/*.md`.

## 5. Sound
Measured with Demucs (voice/bed split) + CLAP tagging + spectral stats on all 5 references:
- Voice from frame 0, steady, fast (4 words/s), −14 LUFS master.
- **Hits are tonal and bright**: plinks, bubbly pops, glockenspiel dings, shimmer twinkles (flatness ≈ 0, centroid
  1.7–8 kHz, pitch 700–2800 Hz). Very little noisy foley. **70–90 % of hits land on the start of the word they
  illustrate** (±0.12 s). Rising pop runs (5 pops in 0.8 s) on number/money words = pills/coins stacking.
- **Density 20–35 hits/min** in his best ones (one video ran 124/min — too busy, don't copy).
- Music: light electronic / lo-fi bed, 106–137 BPM, not orchestral.
- Bed level: his music+SFX sits **15–19 dB under the voice**; ours sat ~23 dB under. New targets (still voice-first):
  fx −18, music −24, amb −30 relative to a −14 LUFS voice.
- Palette: `audio-studio/genre_sfx.py` (pill, stack, twinkle, glint, flash, whoosh, swish, sparks, coin, ding,
  boing, slide_up/down, plink, thud, riser, buzz_wrong, check_right) — driven by a cue JSON keyed to word times.

## 6. Checklist before delivery
- [ ] 220–250 words, 4.0 w/s, 55–62 s, first word at frame 0
- [ ] beats 1–11 present; "Is that a X or a Y?" line; "Ever…?" analogy; deadpan last line
- [ ] every sentence has a drawable action; numbers on signs or label pills (≤ 3 on screen)
- [ ] SFX: 20–35 tonal hits/min, each on its word start; glint+flash on the main place change; bed 15–19 dB under VO
- [ ] eye-macro on the realisation beat; no static hold; ≤ 13 hard cuts
- [ ] title from the 3 templates; cover with 1–3 word yellow/white text + red ring; description + 3–5 hashtags

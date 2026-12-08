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
  FLAT LINE", "1 RATION / DAY", "10 STATIONS"). A map insert for geography. No floating infographic text.
- **Camera:** 80 % of frames are a slow creeping push-in (never a dead hold ≥ 4 frames); moves are ease-out bursts;
  place changes are **continuous moves** (follow an object, whip pan with motion blur, fly through a window/porthole)
  or a 6–8 frame dissolve; hard cuts only on punch lines. Low camera heights, 4–5° dutch tilt on drama.
- **Shot vocabulary per video:** wide establishing with a sign, rival close-up laughing, **extreme face/eye macro on
  the realisation beat**, prop macro (coal bunker, sand pipe, gauge), POV/cockpit shot, aerial of the "race".
- **Light tells the story:** bright noon for the setup, golden/sunset for the test, night-blue or dim for the
  explanation, back to warm for the payoff.
- **Effects are flat 2D cards in 3D:** sparks, dust puffs, speed lines, steam, stars, flashes on impacts.
- Detail details: dense set dressing (grass, flowers, barrels, posts), DoF on close-ups only, wides sharp.
- Deeper measured look values (ink thickness, colour stats, DoF px, motion px/frame): `.claude/skills/cartoon-3d-short/`
  `SKILL.md` "Final look values" + `references/reports/*.md`.

## 5. Sound
- Voice from frame 0, steady, fast (4 words/s). Music is a light march/pizzicato bed. SFX on every physical action
  (sparks, shovel scrape, brakes, crowd laugh). Keep our user rule: voice clearly on top (mix_playdoh targets).

## 6. Checklist before delivery
- [ ] 220–250 words, 4.0 w/s, 55–62 s, first word at frame 0
- [ ] beats 1–11 present; "Is that a X or a Y?" line; "Ever…?" analogy; deadpan last line
- [ ] every sentence has a drawable action; numbers on signs
- [ ] eye-macro on the realisation beat; no static hold; ≤ 13 hard cuts
- [ ] title from the 3 templates; cover with 1–3 word yellow/white text + red ring; description + 3–5 hashtags

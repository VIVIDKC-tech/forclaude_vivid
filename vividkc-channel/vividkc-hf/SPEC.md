# SPEC: Vivid KC #01 "Last Year Broke", hook (0–35 s)

GOAL:    In 35 s the viewer recognises their own hype → grind → quit loop, watches KC take three hits,
         laughs at the "Lol.", and needs to know what the one boring thing was. Then they keep watching.
OUTPUT:  HyperFrames, 1920 x 1080, 30 fps. Style source: ../VIVIDKC-EDIT-STYLE.md ("Life is the run").
TIME:    35 s x 30 = 1050 frames. Timed to an ESTIMATED VO (script v2 at ~167 wpm). Retime to the real VO
         by transcribing it and moving each beat's data-start onto its anchor word (table below).

LOOK:    ground #0E0F12 + 48 px grid at 4% white + 10% vignette. One world: a game menu at 2 a.m.
         ink #F2F2F0, muted #7C818B, window fill #15171C, window line #2A2D34 (2 px).
         accent ACID LIME #C8FF3D only on: YOU, the loop's runner dot, MONETIZED (before it dies), WORKED,
         the locked quest's border, BROKE, the XP fill. Never on losses: losses are grey and white.
         display: Inter Tight 900, ALL CAPS, tracking -2%. Slam words 200–260 px; lines 96–120 px; quiet lines 44 px Inter 700 #7C818B.
         HUD: JetBrains Mono 500, 26 px caps, only where it carries state (RUN count, HP, XP, window names).
OBJECTS: RUN counter (top-left, number 64 px), HP bar (top-right, 5 cells 34x22), a channel card
         (avatar disc, two blurred name bars, MONETIZED badge), a termination notice (white sheet,
         black type, a stamped TERMINATED), a DM window (3 bubbles, sender names blurred), a chat-alert
         window holding the meme, a fake chat column, a quest log with 3 struck items + 1 locked item, an XP bar.
MOTION:  slam = scale 1.18 → 1 in 5 frames, expo.out, blur 10 → 0 px; exits 3 frames, power3.in.
         windows: arrive y +40 → 0 in 10 frames expo.out; leave by hard glitch cut (2 frames of x-split).
         damage numbers: rise 70 px over 24 frames power2.out, fade the last 8 frames.
         words stagger 3 frames. Landed text is dead still.
SHOTS:   (anchor word in quotes; t = estimated VO time)
  0.00–0.90  grid draws in, "IF YOU'VE EVER" (quiet), RUN #01 lands top-left           | pop
  0.95       "all in" → ALL IN slam                                                       | impact
  2.30       "hyped" → HYPED                                                               |
  3.30       "grinded" → GRINDED                                                           |
  4.60       "quit" → QUIT. drops 30 px and greys; RUN 01→02                               | error
  5.20       "right before it worked" quiet line under it                                  |
  6.60       "about you" → THIS VIDEO'S ABOUT / YOU. (YOU lime)                            | whoosh
  8.00       "Because" → loop diagram HYPE→GRIND→NOTHING→QUIT; lime dot laps it, RUN 02→07 by 10.3
 10.60       "lost" → channel card + MONETIZED badge; HP bar arrives full                   | notification
 12.00       "monetized channel" → badge dies grey, −1 CHANNEL, HP 5→4                      | impact
 13.20       "terminated" → glitch cut to termination notice, stamp, −1 CHANNEL, HP 4→3     | glitch
 15.00       "paid people" → DM window, bubbles at 15.3 / 16.3 / 17.3                        | click ×3
 18.60–19.10 half a second of nothing (the beat before "scammed")
 19.10       "scammed" → SCAMMED. slam over grey DMs, −20K NAIRA, HP 3→1                          | impact-2 + glitch
 20.60       "Lol." → chat-alert window with the smile-in-pain meme (2 s); chat column roasts | notification
 22.20       "But" → respawn: hard white flash 2 frames; BUT THE ONE THING / THAT ACTUALLY WORKED (WORKED lime)
 25.50       "It wasn't" → quest log: A CHANNEL / A COURSE / A STRATEGY each struck on its word (25.8 / 26.6 / 27.4)
 28.30       "way more boring" → locked quest ??? with lime border                           | pop
 30.40       "And it's the reason" quiet line
 31.60       "2026" → 2026 = slam; 32.30 "last year being broke" → LAST YEAR BROKE. (BROKE lime); XP bar 0%, LVL 01
 32.3–35.0   hold the final card (≥ 2 s)
SOUND:   VO is the clock. SFX only on reveals (table above), 3–6 dB under the voice, transients one frame after the picture.
         Music bed: NOT YET (no music source available). Planned: dark minimal trap, ~100 bpm, OUT from 18.6 to 22.2.
BANNED:  his look (off-white, window light, serif, red, loop icon, note-paper chips, white-bordered tilted cards);
         glow/bloom/neon; corner brackets; HUD elements that carry no state; floating idle loops; text that moves while read;
         every element fading up; emoji as icons; real names, handles or logos of the scammers, partners or platforms.
QA:      0.5 s topic on screen · 4.7 QUIT greyed + RUN 02 · 7.2 YOU lime · 10.2 RUN 07 · 12.4 HP 4 · 13.6 TERMINATED ·
         19.4 SCAMMED + HP 1 · 21.2 meme playing · 23.5 WORKED · 28.0 three struck · 29.0 locked quest · 33.5 final card.

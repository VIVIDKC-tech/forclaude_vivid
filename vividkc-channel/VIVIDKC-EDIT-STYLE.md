# Vivid KC edit style: "Life is the run"

Dekosophy is the **outlier we study, not the look we wear.** We keep the mechanics
that make his videos retain viewers (measured in `DEKOSOPHY-EDIT-STYLE.md`) and build our own surface on top of them.

**The idea:** KC is a gamer and a streamer, so the channel looks like **a live run of a game called "KC's life"**.
Every video is a stream of one attempt: deaths, loot, achievements, a quest log and chat reacting.
It's the only look that is (a) true to who you are, (b) not his, and (c) makes "broke → building" feel like a game you want to watch someone beat.

---

## 1. What we steal (mechanics, invisible to viewers)

| Mechanic | Number | Why it works |
|---|---|---|
| First word at 0.0 s, topic on screen in second 1 | 0.0 s | No delay hook killer |
| Something changes every ~2 s | ≤ 2 s, hook ×2 | Eyes never get bored |
| Nothing frozen longer than 4 s | ≤ 4 s | |
| Dead air cut | gaps ≤ 0.75 s | |
| One accent colour, used only for what matters | 1 colour | Viewers learn "accent = important" |
| One symbol that opens, returns at each chapter and closes the video | 1 per video | Gives the video a spine |
| On-screen open loop for future chapters | always visible | Curiosity keeps people to the end |
| Memes and clips 1–3 s, punchlines only | never wallpaper | |
| Music bed ~14 dB under the voice, dropped for the key line | −14 LUFS, peaks < −1 dB | |
| End on something built | | Proof, not talk |

## 2. What we never copy (his surface)

Off-white canvas · window-blind light · light serif type (Bodoni / Playfair / Instrument Serif) · red accent ·
the red dot / loop icon · note-paper chapter chips · white-bordered tilted cards · his specific memes (I'm-bored monkey, Harold, the Kinder kid).
If a frame could be mistaken for a Dekosophy frame, redo it.

---

## 3. Our surface

**Canvas:** dark, not white. Charcoal `#0E0F12` with a faint 40 px grid and slow scanline shimmer, like a game menu at 2 a.m.
Real footage (facecam, Roblox Studio, B-roll) sits on top in **HUD windows**: thin 2 px frames with corner brackets, a mono label at the top left (`CAM_01`, `EVIDENCE.PNG`, `ROBLOX_STUDIO`).

**Colour:** one accent, **acid lime `#C8FF3D`**. Lime marks key words, XP, wins and the symbol.
Losses get the **absence** of colour: desaturate the frame to grey. No second accent; red stays his.

**Type**
- Display: **Inter Tight 900, ALL CAPS**, tight tracking, punchy. Words **slam in** (scale 1.15 → 1, 80 ms) synced to Whisper timestamps.
- HUD labels: **JetBrains Mono 500**, small, uppercase: `RUN 2026 · CH 01/04 · HP ▮▮▮▯▯`.
- Both fonts are already in `kit/fonts/`.

**Recurring HUD (replaces his tracker and progress bar)**
- **Quest log** (top right) instead of chapter chips. Future quests show as `🔒 ???` (locked, not blurred). A finished quest gets `✓ COMPLETE` and an XP burst.
- **XP bar** (bottom) instead of his progress bar. It fills as the video goes; each chapter ends with a small `LVL UP`.
- **Run counter** (top left): `RUN #07`. Every time you restarted something this year, the counter goes up. That *is* the hype → grind → quit loop, shown instead of said.

**Game-language devices**
| Story beat | Device |
|---|---|
| A loss (demonetized, terminated, scammed) | Frame desaturates, a damage number floats up (`−1 CHANNEL`, `−$[AMOUNT]`), HP drops, 2-frame glitch |
| A win (the laptop) | **Achievement toast** slides in: `🏆 ACHIEVEMENT: FIRST GOAL ACTUALLY HIT` + lime flash |
| A low point | `GAME OVER`-style screen, then `CONTINUE? 9…8…` and you hit continue |
| A new section | Loading screen with a "tip": `TIP: SHORTCUTS DON'T EXIST.` |
| A key term | Slams in, lime, with an item-pickup sound |
| The plan / next steps | New quest added to the quest log |

**Memes = stream alerts, not cards.** A meme enters like a donation or raid alert: it slides in from the side in a HUD window, with a mono label
(`⚠ CHAT REACTION`) and an alert blip, holds for 1–3 s and leaves. Same punchline job as his cards, a completely different feel, and native to a streamer.
Fetch with `kit/tools/klipy.py`; skip anything under ~400 px wide (the search list now shows the size).

**Chat as a character.** A slim, original fake chat column (no Twitch or YouTube branding) appears on punchlines with 3–6 lines
(`bro got scammed by the scammers 💀`, `W laptop`, `ratio`). It's your version of his "self-reference" jokes: the audience roasts you before the viewer can.

**Your face is the main asset.** The facecam lives in a `CAM_01` window that moves around the HUD: big for confessions, small in a corner during evidence,
full screen for one-word reactions. Cut-outs of your own reaction (green screen or background removal) replace his stock actors.

**Camera:** constant slow push like his, but transitions are **game-native**: a hard glitch cut on bad news, a fast "menu swipe" (horizontal slide with a whoosh)
between sections, and a respawn flash after low points. No soft whip-pans.

**Sound palette:** UI blips for HUD updates, an item-pickup sound for key terms, a low hit for losses, an achievement chime for wins.
SFX only on reveals, as in the playbook. One family of sounds, used consistently = brand.

---

## 4. Video #01 ("Last Year Broke") with this style: first 30 s

| Time | Line | Screen |
|---|---|---|
| 0.0 | "If you've ever gone all in on something…" | Black → menu grid boots up, `RUN #01` ticks fast to `RUN #07`. Topic in second 1 |
| ~3 s | "…grinded, and then quit right before it worked" | Loop graphic in lime: `HYPE → GRIND → NOTHING → QUIT ↺`, the run counter ticks again |
| ~6 s | "This year I lost a monetized channel." | Desaturate, `−1 CHANNEL` damage number, HP ▮▮▮▮▯ |
| ~8 s | "Got another one terminated." | Glitch cut, termination email in an `EVIDENCE.PNG` window, HP ▮▮▮▯▯ |
| ~11 s | "…paid people to teach me… scammed me." | Blurred DMs, half a second of silence, then `−$[AMOUNT]`, HP ▮▯▯▯▯ |
| ~13 s | "Lol." | Music out, `CAM_01` full screen on your face, a chat alert meme pops |
| ~15 s | "But the one thing that actually worked…" | Respawn flash, colour comes back, quest log appears with 3 locked `🔒 ???` |
| ~22 s | "…2026 is my last year being broke." | Slam: `2026 = LAST YEAR BROKE`, lime, the XP bar appears at 0% |
| ~25 s | "I'm KC…" | `CAM_01` settles small in the corner, the HUD is complete |

About 14 distinct visual changes in 30 s: his density, none of his look.

---

## 5. Guardrails (read before you get excited)
- **The HUD carries story or it goes.** If a HUD element isn't telling the viewer something (HP = how bad it got, quest log = what's coming), cut it. A gimmick for its own sake is cringe.
- **Don't do a parody of one specific game's UI.** Generic game language (HP, XP, achievements, loading tips) belongs to nobody; a copied Fortnite or Minecraft menu does.
- **Lime is rare.** If more than ~15% of a frame is lime, it stops meaning anything.
- **Readable at phone size.** Mono labels are decoration; anything the viewer must read uses the display font at ≥ 64 px (1080p).

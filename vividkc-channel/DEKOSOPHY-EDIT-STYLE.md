# Dekosophy editing style: measured breakdown

Source: "The Invisible Trigger That Makes People Addicted to Your Work" (5:50, 854×480 copy, 30 fps), analysed 2026-12-10:
faster-whisper transcript, PySceneDetect, frame-difference motion analysis, EBU R128 loudness, and contact sheets every 2 s (0.5 s for the hook).
This is his **"now" style** from the Method guide: *UI and motion design in After Effects, real screens, animated text, a moving camera.*

---

## 1. The numbers

| Metric | Value | Meaning |
|---|---|---|
| Length | 5:50 | Short for long-form. No filler |
| Words | 968 → **167 wpm** | Fast, conversational |
| First word | **0.0 s** | No intro, no logo, no "hey guys" |
| Longest pause between words | **0.76 s** (median gap 0.5 s) | Dead air cut everywhere |
| Hard cuts (scene detector) | 46 in 350 s | Low, because it's **one continuous canvas**: elements fly in and out instead of cutting |
| Visual change events | **32.5 / min, one every 1.85 s** | Something moves, pops or swaps about every 2 s |
| Longest frozen frame | **4.5 s** | Nothing sits still longer than that |
| Loudness | **−13.3 LUFS**, LRA 3.7 LU | Loud and heavily compressed, very even |
| Music bed | ~**14 dB under the voice**, never stops | Present in every gap, never noticed |
| Peak | 0.0 dBFS | Ignores his own −1 dB advice. Don't copy that |

---

## 2. The visual system (the "look")

**Canvas**
- Off-white / light-grey background with a soft vignette. Never pure white.
- From ~1:00 on, a **diagonal window-light shadow** falls across the canvas (venetian-blind / gobo light). This is the signature "premium" feel.
- Out-of-focus grey rounded squares float in the background for depth (shallow depth of field).
- One "elegant" dark-background moment: the reveal at 0:29 (trading card on black).

**Colour:** greys, black text and **one accent red** (~#E53935). Red is the only colour he "owns": key words, the loop icon, circles, progress bar, buttons.

**Type**
- Elegant **serif** (Didot / Bodoni-like light serif) for kinetic text, black with **key words in red**.
- Text writes on **word by word in sync with the VO** ("This" → "This is the" → "This is the secret **loop**").
- A previous line shrinks and fades upward as the next line arrives (two-line stack).
- A small cursor-like icon follows the text as it's "typed".
- Big red serif **numbers count up** ("$947,624" → "$1,000,000", "1999", "level **80**").

**Recurring motifs**
- **Red dot → red loop icon:** the brand symbol of the video. Opens it, returns at every chapter, closes it with app icons orbiting.
- **Hand-drawn red ellipse** circling a keyword or UI element ("a ~~manual~~", "this silence is awkward", a YouTube title).
- **Chapter tracker:** a list of note-paper chips `01 the itch / 02 ... / 03 ... / 04 ...` with future items **blurred**. Finished chapters get a red strike-through. It reappears at every chapter change.
- **Persistent progress bar:** bottom-left label `01 · THE ITCH` plus 4 thin segments that fill red as the video progresses.

**Media treatment** (everything is a "card")
- Movie clips, memes and photos sit in **rounded white-bordered cards with a soft drop shadow**, floating and slightly tilted, sometimes in 3D perspective.
- **Memes** used as punchlines (I'm-bored monkey, Hide the Pain Harold, cats, "Yes, I fear women", a sad Kinder Joy kid).
- **Movie / TV clips** 1–3 s, matching the line literally (Interstellar for "loop", American Psycho checking a phone, Steve Jobs at a Mac).
- **Green-screen cutouts:** people (reaction actors) cut out and dropped onto the white canvas, entering from the bottom.
- **Recreated UIs** instead of screen recordings: iPhone lock screen with notifications, Google search, Spotify, YouTube, Tinder, an Amazon lightning-deal card with a countdown, Notes app, macOS window, a "Buy now" button with a cursor click.
- **Self-reference jokes:** a Google autocomplete for "can dekosophy hit 100k subs…", his own video page with real view counts, his "my plans for world domination" notebook. The channel itself becomes a character.

**Camera and transitions**
- A slow constant push or drift on almost every frame (56% of frames are near-still; the rest move).
- Elements **scale-pop in** with overshoot, then drift.
- **Whip-pans with motion blur** between big beats (1:32, 3:14).
- Morph transitions: a photo shrinks into an icon, an icon turns into a phone, a book cover dims as the text "a manual" arrives.
- A hard cut to a full-frame clip only on punchlines.

---

## 3. How the edit follows the script

| Script beat | Edit device |
|---|---|
| Hook (0–30 s) | Densest section: about 15 distinct visuals in 30 s. The topic shows on screen in second 1 (red dot → loop icon) |
| "Four moves" promise | Chapter tracker appears with all 4 chips, 2–4 **blurred** = open loop on screen |
| Chapter start | `MOVE` in red serif → title types on → tracker updates with a strike-through |
| Example / proof | A recreated UI or a real clip in a card |
| Punchline | Meme card or cutout reaction, often a hard cut |
| Number / fact | Big red counting serif number |
| Key term | Typed on screen, the key word in red, sometimes circled |
| Personal confession ("I'm not immune either") | His own YouTube page + the Amazon deal card. Self-deprecating |
| Payoff (5:00+) | A full product mock (the Blind Page app) shown as a real phone UI: the 4 moves combined |
| Outro | The loop icon with app icons orbiting → "Your loop" checklist window → logo stamp. No end screen begging |

---

## 4. Replication recipe for Vivid KC

> **Superseded for the look:** keep the mechanics below, but the Vivid KC surface (canvas, colour, type, symbols, memes) is defined in `VIVIDKC-EDIT-STYLE.md`. Don't copy his look.

1. **Canvas:** off-white + vignette + a diagonal window-light overlay. Pick **one accent colour** and never use a second.
2. **Type:** one elegant serif for kinetic captions, word-synced to the VO from Whisper timestamps; key words in the accent colour.
3. **One symbol per video** (his red loop icon) that opens, returns at each chapter and closes the video.
4. **Chapter tracker + bottom progress bar** with future chapters blurred and done chapters struck through.
5. **Everything lives in cards:** rounded corners, a white border, a soft shadow and a slight tilt.
6. **Change something every ~2 s.** Nothing frozen more than 4 s. The hook gets double density.
7. **Recreate UIs** (YouTube Studio, analytics, Roblox Studio, Discord, bank app) instead of raw screen recordings. You own the look.
8. **Memes and movie clips 1–3 s as punchlines only**, never as wallpaper.
9. **Hand-drawn accent-colour circles** on the one thing that matters in a screenshot.
10. **Self-reference:** your sub count, a Google search about yourself, your notebook. The channel is a character.
11. **Audio:** first word at 0.0 s, no gap over ~0.75 s, music bed ~14 dB under the voice and never silent except for the one key line, about −14 LUFS with peaks under −1 dB.
12. **End on something built** (his app concept). For KC: show the Roblox game progress.

**Where the KC version differs:** Dekosophy is faceless with a voice only. You're a streamer, so your **face is an asset he doesn't have**. Use facecam cutouts (green-screen style, like his reaction actors) of yourself on the same canvas instead of generic actors.

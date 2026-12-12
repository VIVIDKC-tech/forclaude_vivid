# REVIEW: #01 hook v2 (33.5 s), Dekosophy-look rebuild

**Look (KC chose "very close to his look"):** warm off-white set, diagonal window light, blurred depth shapes, grain, vignette;
Bodoni Moda serif typing on word by word from the VO timestamps, previous line shrinking above, red only on key words,
hand-drawn red circles (quit, terminated, worked, boring, broke); white-bordered cards with layered shadows, tilt and 3D;
constant camera push + drift, whip-pans with render motion blur between scenes.
**Never copied from him:** his loop icon, his memes or clips, his footage. KC's symbol is a "Try again" button + attempt counter
(7 attempts -> 1 thing that worked).

**Media:** 7 KLIPY reaction clips, all checked on 4 frames each for burned-in captions (KC: no GIFs with text).
Recreated UIs are generic (no platform logos): monetization toggle, termination notice, DM thread, live chat.

**Voice:** natural speed (v3). v1–v2 were sped to 1.18x to hit 30 s; KC heard it and it sounded rushed.
**Rebuild:** `python3 tools/build_hook.py` regenerates all three scenes from `assets/voice/vo_hook.words.json`.

**Checked:** `hyperframes check` 0 errors. Frames of the actual MP4 looked at. Mix -14.5 LUFS, -1.4 dBTP (measured, not heard).
**Accepted warnings:** chat roast lines and the year roll flash faster than a full read (stream/slot gag, on purpose);
struck chips go grey (intended low contrast).

**Missing:** music. Beethoven 5 mvt 1 (public-domain recording on Wikimedia Commons) is rate-limited (HTTP 429) from this machine.

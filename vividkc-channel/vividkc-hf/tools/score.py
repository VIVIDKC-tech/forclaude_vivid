#!/usr/bin/env python3
"""Score the film with Beethoven 5, mvt 1 (public-domain recording, Wikimedia Commons).

    python3 tools/score.py          (run from vividkc-hf/, after build_video.py)

Each scene gets the passage whose mood fits it; the big moments are pinned to KC's words:
  the opening DUM lands on "terminated", the music dies on "scammed", the QUIT shot and
  "Shortcuts don't exist." are silent, and the final hammer chords land on the last "broke."
The bed is compressed, ducked under the voice (sidechain) and sits ~16 dB under it (viewers: 15-20 dB; 8 dB was distracting on #01).
Writes assets/music/score.mp3.
"""
import contextlib, importlib.util, io, subprocess
from pathlib import Path
import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets/music/beethoven5-1.ogg"
spec = importlib.util.spec_from_file_location("bv", ROOT / "tools/build_video.py")
bv = importlib.util.module_from_spec(spec)
with contextlib.redirect_stdout(io.StringIO()):
    spec.loader.exec_module(bv)          # gives the film's clock: T(), TW(), scene times, END
T, TW, END = bv.T, bv.TW, bv.END
S = {s.sid: s for s in bv.SCENES}

DUM, FINAL = 0.87, 426.33                # recording seconds: the first DUM, the first final hammer chord
broke = TW("b88", "broke")
term = TW("h7", "terminated")
quit_t = TW("b18", "quit")

# (film_in, film_out, recording_in, fade_in, fade_out)   recording_in is where the passage starts
CUES = [
    (0.0,                  term - DUM + 0.15,      6.0,   0.4, 0.15),  # hushed strings building under the hook
    (term - DUM + 0.15,    term + 0.9,             0.15,  0.02, 0.35),  # da-da-da-DUM on "terminated"
    (term + 0.6,           TW("h9", "scammed"),    22.0,  0.4, 0.03),  # quiet suspense under the DMs, dies on "scammed"
    (S["v03"].t0,          S["v04"].t0 + 0.3,      26.0,  0.05, 0.5),  # "But the one thing..." builds to "broke"
    (S["v04"].t0,          S["v05"].t0 + 0.3,      42.0,  0.6, 0.5),  # horn call, soft lyrical theme: "I'm Vivid KC"
    (S["v05"].t0,          S["v06"].t0 + 0.2,      60.0,  0.5, 0.3),  # optimistic build: "this is the year"
    (S["v06"].t0,          S["v07"].t0 + 0.3,      171.0, 0.1, 0.6),  # development hits: demonetized, terminated
    (S["v07"].t0,          quit_t,                 230.0, 0.8, 0.02),  # eerie near-silent chords; cut dead on QUIT
    (quit_t + 1.25,        S["v08"].t0 + 0.4,      270.0, 1.0, 0.6),  # the lonely oboe: bad headspace
    (S["v08"].t0,          S["v09"].t0 + 0.3,      305.0, 0.8, 0.4),  # warm major theme: saving, laptop, achievement
    (S["v09"].t0,          S["v10"].t0 + 0.3,      200.0, 0.3, 0.4),  # agitated development: the cycle, burnout
    (S["v10"].t0,          S["v11"].t0 + 0.3,      91.5,  0.4, 0.4),  # stop-start tension: the scam
    (S["v11"].t0,          T("b50"),               286.0, 0.4, 0.03),  # build to the unlock; silence for "Shortcuts don't exist."
    (TW("b51", "off"),     S["v13"].t0 + 0.3,      362.0, 0.02, 0.4),  # full orchestra back on "off of you", into the new run
    (S["v13"].t0,          S["v14"].t0 + 0.3,      119.0, 0.4, 0.4),  # steady drive under Roblox
    (S["v14"].t0,          S["v15"].t0 + 0.3,      242.1 - (TW("b75", "lead") - S["v14"].t0), 0.4, 0.4),  # eerie (horror) then the recap motif on "lead game dev"
    (S["v15"].t0,          END,                    FINAL - (broke - S["v15"].t0), 0.4, 1.2),  # coda; the pause, then final chords on "broke."
]


def main():
    x, sr = sf.read(str(SRC.with_suffix(".wav"))) if SRC.with_suffix(".wav").exists() else (None, None)
    if x is None:
        tmp = ROOT / "assets/music/.src.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(SRC), "-ar", "48000", "-ac", "2", str(tmp)], check=True)
        x, sr = sf.read(str(tmp)); tmp.unlink()
    out = np.zeros((int(END * sr) + sr, 2))
    for fi, fo, ri, fin, fout in CUES:
        n = int((fo - fi) * sr)
        a = int(max(ri, 0) * sr)
        seg = x[a:a + n].copy()
        if len(seg) < n:
            seg = np.vstack([seg, np.zeros((n - len(seg), 2))])
        ni, no = max(1, int(fin * sr)), max(1, int(fout * sr))
        seg[:ni] *= np.linspace(0, 1, ni)[:, None]
        seg[-no:] *= np.linspace(1, 0, no)[:, None]
        s0 = int(fi * sr)
        out[s0:s0 + n] += seg
    raw = ROOT / "assets/music/.score_raw.wav"
    sf.write(str(raw), out[: int(END * sr)], sr)
    vo = ROOT / "assets/voice/vo_full.wav"
    dst = ROOT / "assets/music/score.mp3"
    # even out the orchestra, duck it under the voice, set the bed ~14 dB under the VO
    fc = ("[0:a]acompressor=threshold=-30dB:ratio=3:attack=20:release=250:makeup=6,loudnorm=I=-24:TP=-1.5:LRA=9[m];"
          "[1:a]aformat=channel_layouts=stereo,volume=1.5[sc];"
          "[m][sc]sidechaincompress=threshold=0.08:ratio=2:attack=30:release=350[out]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-i", str(vo), "-filter_complex", fc, "-map", "[out]",
                    "-ar", "48000", "-c:a", "libmp3lame", "-b:a", "256k", str(dst)], check=True)
    raw.unlink()
    print(f"scored {len(CUES)} cues -> {dst.relative_to(ROOT)}  ({END}s)")
    for c in CUES:
        print(f"  film {c[0]:7.2f}-{c[1]:7.2f}  <- rec {c[2]:7.2f}")


if __name__ == "__main__":
    main()

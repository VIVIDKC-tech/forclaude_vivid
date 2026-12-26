"""#02 music bed: Grieg, "In the Hall of the Mountain King", looped so its build lands on the ending.

    python3 tools/score02.py   -> assets/music/score02.wav (music only, ducked, ~19 dB under the voice (KC asked for his voice louder))

Layout: the quiet opening plays, repeats once at a silent seam, then the full piece runs so the crescendo rises under the
scorecard/CTA and the final chords land on the end card. Silent on the two key beats ("it got me", "waiting is the horror").
"""
import json
import subprocess
from pathlib import Path
import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets/music/mountain-king.mp3"
VO = ROOT / "assets/voice/vo02.wav"
WORDS = ROOT / "assets/voice/vo02.words.json"
DST = ROOT / "assets/music/score02.wav"
SR = 48000
END_CARD = 7.0       # seconds of end card after the last word
XF = 0.4             # crossfade at the seam


def word(prefix, after=0.0):
    for w in json.load(open(WORDS)):
        if w["s"] >= after and w["w"].startswith(prefix):
            return w
    raise KeyError(prefix)


def main():
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(SRC), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    m = np.frombuffer(pcm, dtype=np.float32).reshape(-1, 2).astype(np.float64)
    # loop point: the quietest moment near where the repeat must start so the final chords land on the end card
    vo_len = sf.info(str(VO)).duration
    target = vo_len + END_CARD - len(m) / SR + XF
    mono = m.mean(1)
    win = int(0.05 * SR)
    lo, hi = int((target - 4) * SR), int((target + 4) * SR)
    rms = [np.sqrt((mono[i:i + win] ** 2).mean()) for i in range(lo, hi, win)]
    SEAM = (lo + int(np.argmin(rms)) * win) / SR
    print(f"seam at {SEAM:.2f}s (target {target:.2f}s)")
    n_seam, n_xf = int(SEAM * SR), int(XF * SR)
    head = m[:n_seam].copy()
    fade = np.linspace(1, 0, n_xf)[:, None]
    head[-n_xf:] = head[-n_xf:] * fade + m[:n_xf] * (1 - fade)
    bed = np.concatenate([head, m[n_xf:]])

    tmp = DST.with_suffix(".tmp.wav")
    sf.write(tmp, bed, SR, subtype="PCM_24")
    # tame the piece's 40 dB range (pp opening -> fff climax) so it stays a bed, keeping some of the build
    comp = DST.with_suffix(".comp.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-af",
                    "acompressor=threshold=-38dB:ratio=4:attack=30:release=400:makeup=8,"
                    "loudnorm=I=-29.5:TP=-2:LRA=4", "-ar", str(SR), "-c:a", "pcm_s24le", str(comp)], check=True)
    x, _ = sf.read(comp)

    # silences on the key lines (fade out 0.25 s, back in over 0.8 s)
    g = np.ones(len(x))
    got = word("got", 50)
    wait = word("Waiting", 60) if any(w["w"].startswith("Waiting") for w in json.load(open(WORDS))) else word("horror", 70)
    rule = word("rule.", 70)
    for a, b in [(got["s"] - 0.3, got["e"] + 1.6), (wait["s"] - 0.3, rule["e"] + 0.9)]:
        i0, i1 = int(a * SR), int(b * SR)
        g[i0:i1] = 0
        f = int(0.25 * SR)
        g[i0 - f:i0] = np.minimum(g[i0 - f:i0], np.linspace(1, 0, f))
        r = int(0.8 * SR)
        g[i1:i1 + r] = np.minimum(g[i1:i1 + r], np.linspace(0, 1, r))
    x = x * g[:, None]
    sf.write(tmp, x, SR, subtype="PCM_24")

    # duck under the voice, rise in the pauses
    fc = ("[1:a]aformat=channel_layouts=stereo,apad[sc];"
          "[0:a][sc]sidechaincompress=threshold=0.06:ratio=3:attack=30:release=350[out]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-i", str(VO), "-filter_complex", fc, "-map", "[out]",
                    "-ar", str(SR), "-c:a", "pcm_s24le", str(DST)], check=True)
    tmp.unlink()
    comp.unlink()
    print(f"bed {len(x)/SR:.1f}s -> {DST.relative_to(ROOT)}; silences at {got['s']:.1f}s and {wait['s']:.1f}-{rule['e']:.1f}s")


if __name__ == "__main__":
    main()

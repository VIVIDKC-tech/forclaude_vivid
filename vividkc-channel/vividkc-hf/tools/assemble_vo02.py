"""Assemble #02's VO from KC's WhatsApp voice notes, cut dead air, declip, then run the voice chain.

    python3 tools/assemble_vo02.py            -> assets/voice/vo02_raw.wav, assets/voice/vo02.wav

Takes are cut by whisper word timings (assets/voice/02raw/transcripts.json). Never sped up: only silence is shortened.
Pickups (A-D) are used when their wav exists in 02raw/ (pickupA.wav ... pickupD.wav).
"""
import json
import os
import subprocess
import numpy as np
import soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "assets/voice/02raw")
OUT_RAW = os.path.join(ROOT, "assets/voice/vo02_raw.wav")
OUT = os.path.join(ROOT, "assets/voice/vo02.wav")
CHAIN_SH = os.path.join(ROOT, "..", "kit", "tools", "voice_chain.sh")
SR = 48000
PAD_IN, PAD_OUT = 0.12, 0.22     # around the first/last word of a piece
MAX_GAP, GAP_TO = 0.55, 0.45      # pauses inside a take longer than MAX_GAP shrink to GAP_TO
JOIN, SECTION = 0.45, 0.75        # silence between takes / between sections

# (file, cut_from_word_index_or_None, cut_to_word_index_or_None, gap_after)
# word index = position in transcripts.json; None = from start / to end
PLAN = [
    ("wa239", None, None, JOIN),
    ("wa240", None, None, SECTION),
    ("wa241", None, None, SECTION),
    ("wa242", None, None, JOIN),
    ("wa243", None, None, SECTION),
    ("wa244", None, None, JOIN),
    ("wa245", None, None, JOIN),
    ("pickupA", None, None, SECTION),
    ("wa247", None, None, SECTION),
    ("wa248", None, None, JOIN),
    ("pickupB", None, None, JOIN),
    ("wa250", None, "game.", SECTION),          # drop the unclear tail "So, like, if it was not ... here."
    ("wa251", None, None, JOIN),
    ("wa252", None, "problem.", SECTION),      # KC skipped the pickups: drop the dangling "another promise" line; the Friday deadline goes on screen
    ("pickupC", None, None, SECTION),
    ("wa253", None, None, JOIN),
    ("wa254", None, None, JOIN),
    ("wa256", None, "early,", JOIN),            # drop "so I guess this is the end of the devlog, bye!" (pickup D replaces it)
    ("pickupD", None, None, 0.0),
]


def load(name):
    a, sr = sf.read(os.path.join(RAW, name + ".wav"), dtype="float64")
    if a.ndim > 1:
        a = a.mean(axis=1)
    assert sr == SR, (name, sr)
    return a


def words_for(name, tr):
    return tr.get(name + ".wav")


def piece(name, upto, tr):
    a = load(name)
    w = words_for(name, tr)
    if not w:  # pickups without a transcript: trim silence by energy
        env = np.convolve(np.abs(a), np.ones(480) / 480, "same")
        on = np.where(env > 0.01)[0]
        return a[max(0, on[0] - int(PAD_IN * SR)): min(len(a), on[-1] + int(PAD_OUT * SR))]
    if upto:
        idx = max(i for i, x in enumerate(w) if x["w"] == upto)
        w = w[: idx + 1]
    # speech spans, shrinking long pauses
    spans = []
    s, e = w[0]["s"], w[0]["e"]
    for x in w[1:]:
        if x["s"] - e > MAX_GAP:
            spans.append((s, e))
            s = x["s"]
        e = x["e"]
    spans.append((s, e))
    out = []
    for i, (s, e) in enumerate(spans):
        a0 = int(max(0, s - PAD_IN) * SR)
        a1 = int(min(len(a) / SR, e + PAD_OUT) * SR)
        seg = a[a0:a1].copy()
        f = int(0.01 * SR)  # 10 ms fades so cuts never click
        seg[:f] *= np.linspace(0, 1, f)
        seg[-f:] *= np.linspace(1, 0, f)
        out.append(seg)
        if i < len(spans) - 1:
            out.append(np.zeros(int(max(0.05, GAP_TO - PAD_IN - PAD_OUT) * SR)))
    return np.concatenate(out)


def main():
    tr = json.load(open(os.path.join(RAW, "transcripts.json")))
    for p in ["pickupA", "pickupB", "pickupC", "pickupD"]:
        if os.path.exists(os.path.join(RAW, p + ".wav")):
            tr.pop(p + ".wav", None)
    parts, log, t = [np.zeros(int(0.3 * SR))], [], 0.3
    for name, _, upto, gap in PLAN:
        if not os.path.exists(os.path.join(RAW, name + ".wav")):
            log.append(f"  (missing {name}: skipped)")
            continue
        p = piece(name, upto, tr)
        log.append(f"  {t:7.2f}s  {name}  {len(p)/SR:5.2f}s")
        parts += [p, np.zeros(int(gap * SR))]
        t += len(p) / SR + gap
    x = np.concatenate(parts + [np.zeros(int(0.6 * SR))])
    sf.write(OUT_RAW, x, SR, subtype="PCM_24")
    print("\n".join(log))
    print(f"raw assembly {len(x)/SR:.1f}s -> {OUT_RAW}")

    # noise sample: the quietest 50 ms frames of the takes (room tone between words)
    pool = []
    for name, *_ in PLAN:
        fp = os.path.join(RAW, name + ".wav")
        if os.path.exists(fp):
            a = load(name)
            fr = a[: len(a) // 2400 * 2400].reshape(-1, 2400)
            rms = np.sqrt((fr ** 2).mean(1))
            pool += [f for f, r in zip(fr, rms) if 0 < r < np.percentile(rms[rms > 0], 15)]
    noise = np.concatenate(pool[:80]) if pool else np.zeros(SR)
    nfile = os.path.join(RAW, "_noise.wav")
    sf.write(nfile, noise, SR)

    # declip (phone mic peaked at 0 dBFS), then the standing voice chain
    dec = os.path.join(RAW, "_declipped.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", OUT_RAW, "-af", "volume=-3dB,adeclip=w=55:o=75:a=8:t=10:n=1000",
                    "-ar", str(SR), "-c:a", "pcm_s24le", dec], check=True)
    # phone mic (WhatsApp): boxier 200-800 Hz and darker than KC's desk mic, codec stops ~12 kHz
    env = dict(os.environ, VC_EQ="highpass=f=110,equalizer=f=250:t=q:w=1.6:g=-10,equalizer=f=550:t=q:w=1.0:g=-4,equalizer=f=3000:t=q:w=1.0:g=4,equalizer=f=5000:t=q:w=1.0:g=3,highshelf=f=8000:g=4",
                    # de-ess at 0.4 removed 9-16 dB of the 3-12 kHz clarity band on the phone takes; 0.2 keeps the S's tame
                    VC_DEESS="0.2")
    subprocess.run(["bash", CHAIN_SH, dec, nfile, OUT], check=True, env=env)
    print("->", OUT)


if __name__ == "__main__":
    main()

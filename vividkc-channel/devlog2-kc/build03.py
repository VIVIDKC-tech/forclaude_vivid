"""#03 (Devlog 2) final build: KC's cut + his VO -> 1440p, -14 LUFS / -1 dBTP.

    python3 devlog2-kc/build03.py KC_VO.wav [--offset 0.0] [--out devlog2-kc/03-final.mp4] [--seconds N]

- VO: voice chain (kit/tools/voice_chain.sh) with the desk-mic settings from #02 (low-mid cut, de-ess 0.2),
  leading silence trimmed, then placed at --offset seconds into the cut (never sped up).
- Picture: "It hunts by sound" (0:53.5-0:56.0, a Watcher-rules spoiler) is removed by a 1.19x punch-in on that
  shot only, so the caption falls out of frame (a paint-out smeared the claws). The end card is held 8 s longer
  for the outro line. Then hqdn3d=1:1:2:2, lanczos to 2560x1440, unsharp 1.1, x264 CRF 16.
- Music/bed: KC's own mixed audio, -10 dB, sidechain-ducked under the VO (~16-20 dB under speech, rising
  in pauses), padded with silence-fade over the held end card. Whole mix -> -14 LUFS, -1 dBTP (two-pass loudnorm).
"""
import argparse, json, os, subprocess, tempfile
import numpy as np, soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
CHAIN_SH = os.path.join(HERE, "..", "kit", "tools", "voice_chain.sh")
SRC = os.path.join(HERE, "devlog2-source-hevc.mp4")
CAP0, CAP1 = 53.49, 55.99     # the "It hunts by sound" shot (cuts at 53.50 and 56.00)
HOLD = 8.0                    # extra seconds on the end card
SRC_LEN = 120.0

ap = argparse.ArgumentParser()
ap.add_argument("vo")
ap.add_argument("--offset", type=float, default=0.0, help="where the first word lands in the cut (s)")
ap.add_argument("--out", default=os.path.join(HERE, "03-final.mp4"))
ap.add_argument("--seconds", type=float, default=None, help="render only the first N s (preview)")
a = ap.parse_args()
tmp = tempfile.mkdtemp()

# ---- 1. VO through the chain ----
x, sr = sf.read(a.vo)
if x.ndim > 1:
    x = x.mean(1)
fr = x[: len(x) // 2205 * 2205].reshape(-1, 2205)
rms = np.sqrt((fr ** 2).mean(1)); nz = rms[rms > 1e-5]
pool = [f for f, r in zip(fr, rms) if 1e-5 < r < np.percentile(nz, 10)]
sf.write(f"{tmp}/noise.wav", np.concatenate(pool[:80]), sr)
first = int(np.argmax(np.abs(x) > 10 ** (-45 / 20)))
sf.write(f"{tmp}/raw.wav", x[max(0, first - int(0.05 * sr)):], sr, subtype="PCM_24")
env = dict(os.environ, VC_EQ="equalizer=f=260:t=q:w=1.4:g=-6,equalizer=f=4200:t=q:w=0.8:g=3,highshelf=f=10000:g=2",
           VC_DEESS="0.2")
subprocess.run(["bash", CHAIN_SH, f"{tmp}/raw.wav", f"{tmp}/noise.wav", f"{tmp}/vo.wav"], check=True, env=env)
vo_len = sf.info(f"{tmp}/vo.wav").duration
total = SRC_LEN + HOLD
if a.offset + vo_len > total:
    print(f"WARNING: VO ends at {a.offset + vo_len:.1f}s, video is {total:.1f}s: the tail will be cut")

# ---- 2. picture + mix ----
dur = a.seconds or total
off_ms = int(round(a.offset * 1000))
fc = (
    f"[0:v]split[va][vb];[vb]crop=1616:909:152:0,scale=1920:1080:flags=lanczos[vz];"
    f"[va][vz]overlay=enable='between(t,{CAP0},{CAP1})',tpad=stop_mode=clone:stop_duration={HOLD},"
    f"hqdn3d=1:1:2:2,scale=2560:1440:flags=lanczos,unsharp=5:5:1.1,format=yuv420p[v];"
)
fca = (
    f"[1:a]aresample=48000,pan=stereo|c0=c0|c1=c0,adelay={off_ms}|{off_ms},apad=whole_dur={total},asplit[vo][sc];"
    f"[0:a]aresample=48000,volume=-10dB,afade=t=out:st={SRC_LEN + 2}:d={HOLD - 2},apad=whole_dur={total}[bed0];"
    f"[bed0][sc]sidechaincompress=threshold=0.02:ratio=6:attack=40:release=450:makeup=1[bed];"
    f"[vo][bed]amix=inputs=2:normalize=0:duration=first[mix]"
)
base = ["ffmpeg", "-hide_banner", "-y", "-i", SRC, "-i", f"{tmp}/vo.wav", "-filter_complex"]
# pass 1: measure the mix
res = subprocess.run(base + [fca + ";[mix]loudnorm=I=-14:TP=-1:LRA=9:print_format=json[m]", "-map", "[m]", "-t", str(dur),
                   "-f", "null", "-"], capture_output=True, text=True); j = res.stderr
if "{" not in j: raise SystemExit(j[-2000:])
m = json.loads(j[j.rindex("{"): j.rindex("}") + 1])
ln = (f"loudnorm=I=-14:TP=-1:LRA=9:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
      f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
# pass 2: render
subprocess.run(base + [fc + fca + f";[mix]{ln},aresample=48000[m]", "-map", "[v]", "-map", "[m]", "-t", str(dur),
                       "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-c:a", "aac", "-b:a", "320k",
                       "-movflags", "+faststart", a.out], check=True)
r = subprocess.run(["ffmpeg", "-hide_banner", "-i", a.out, "-af", "ebur128=peak=true", "-f", "null", "-"],
                   capture_output=True, text=True).stderr
print("\n".join(l for l in r.splitlines()[-12:] if l.strip().startswith(("I:", "Peak:", "LRA:"))))
print(f"-> {a.out}  ({dur:.1f}s, VO {vo_len:.1f}s at +{a.offset}s)")

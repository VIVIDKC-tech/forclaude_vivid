#!/usr/bin/env bash
# KC's voice chain: Dekosophy's recommended order, with the values tuned on KC's mic and room.
#
#   kit/tools/voice_chain.sh raw_take.mp3 noise_sample.wav out.wav
#
#   raw_take       the recording (any format ffmpeg reads)
#   noise_sample   2-4 s of the same room with nobody talking (cut it from a pause in the take)
#   out.wav        48 kHz mono, -14 LUFS, peaks -1 dBTP
#
# Order (Dekosophy, Method guide): light noise reduction -> high-pass ~80 Hz -> EQ dip 200-400 Hz if boxy
#                                  -> compressor 3:1-4:1 -> de-esser -> limiter.
# KC's mic: energy piles up at 100-800 Hz (boomy, muffled) and a fan sits in the same band, so a plain
# low-cut is not enough: spectral noise reduction from a room sample, a -4 dB cut at 280 Hz, and a
# +4 dB presence lift at 4.2 kHz for clarity.
# Dead air and retakes are cut separately (word timings) and the voice is never sped up.
set -euo pipefail
in="$1"; noise="$2"; out="$3"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT

ffmpeg -v error -y -i "$in" -ac 1 -ar 48000 "$tmp/in.wav"
ffmpeg -v error -y -i "$noise" -ac 1 -ar 48000 "$tmp/noise.wav"

# 1. LIGHT noise reduction (Dekosophy: "just enough to remove background hum; too much makes you sound robotic"): 60%
python3 -I - "$tmp/in.wav" "$tmp/noise.wav" "$tmp/dn.wav" <<'EOF'
import sys, soundfile as sf, noisereduce as nr
x, sr = sf.read(sys.argv[1]); n, _ = sf.read(sys.argv[2])
sf.write(sys.argv[3], nr.reduce_noise(y=x, sr=sr, y_noise=n, stationary=True, prop_decrease=0.6), sr, subtype="PCM_24")
EOF

# 2-6. high-pass, EQ, compression, de-ess, limit, then loudness to -14 LUFS (Dekosophy's guide: final mix around -14 LUFS, peaks below -1 dB)
# EQ: KC's desk mic by default; set VC_EQ to override for another mic (e.g. phone voice notes)
EQ="${VC_EQ:-equalizer=f=280:t=q:w=1.0:g=-4,equalizer=f=4200:t=q:w=0.8:g=4,highshelf=f=10000:g=2}"
CHAIN="highpass=f=80,\
$EQ,\
acompressor=threshold=-24dB:ratio=3:attack=5:release=90:makeup=4,\
acompressor=threshold=-20dB:ratio=4:attack=8:release=120:makeup=3,\
deesser=i=${VC_DEESS:-0.4},\
alimiter=limit=0.89:attack=5:release=50:level=false"
J=$(ffmpeg -hide_banner -i "$tmp/dn.wav" -af "$CHAIN,loudnorm=I=-14:TP=-1:LRA=5:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
g(){ echo "$J" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -v error -y -i "$tmp/dn.wav" -af "$CHAIN,loudnorm=I=-14:TP=-1:LRA=5:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true" \
  -ar 48000 -c:a pcm_s16le "$out"
ffmpeg -hide_banner -i "$out" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|LRA|Peak):"

#!/usr/bin/env bash
# usage: master.sh voice.wav sfx_studio.wav out.wav [duration]
# VO leads (-14 LUFS final), SFX ducked 9 dB under speech (sidechain), 35 Hz HPF, true-peak limited.
set -e
VO="$1"; SFX="$2"; OUT="$3"; DUR="${4:-63}"
ffmpeg -v error -y -i "$VO" -i "$SFX" -filter_complex \
"[0:a]apad=pad_dur=2,atrim=0:$DUR,loudnorm=I=-15:TP=-1.5:LRA=7,aresample=44100,pan=stereo|c0=c0|c1=c0[vo];\
[vo]asplit[vo1][vo2];\
[1:a]atrim=0:$DUR,highpass=f=35,volume=0.9,aresample=44100[sfx];\
[sfx][vo2]sidechaincompress=threshold=0.02:ratio=6:attack=6:release=280[duck];\
[vo1][duck]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.89:level=false,loudnorm=I=-14:TP=-1.5:LRA=8[out]" \
-map "[out]" -ar 44100 -ac 2 "$OUT"
ffmpeg -hide_banner -i "$OUT" -af ebur128 -f null - 2>&1 | grep -E "^\s+I:|LRA:|Peak" | tail -3

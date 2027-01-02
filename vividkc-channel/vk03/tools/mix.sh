#!/usr/bin/env bash
# Devlog 2 final mix: render audio (VO + SFX + stings) + Hall of the Mountain King bed, ducked under KC's VO,
# then loudness to -14 LUFS / -1 dBTP.  Usage: tools/mix.sh renders/full-raw.mp4 renders/devlog2-final.mp4
set -euo pipefail
in="$1"; out="$2"; V=assets/voice/vo-chain.wav; M=assets/music/mountain-king.mp3
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
# VO-only key track on the video timeline (same placement as the composition)
ffmpeg -v error -y -i $V -filter_complex "\
[0]atrim=0:5.42,asetpts=N/SR/TB[a];\
[0]atrim=5.6:10.35,asetpts=N/SR/TB,adelay=8950:all=1[b];\
[0]atrim=10.45:17.95,asetpts=N/SR/TB,adelay=13850:all=1[c];\
[0]atrim=24.55:77.95,asetpts=N/SR/TB,adelay=21500:all=1[e];\
[a][b][c][e]amix=inputs=4:normalize=0,apad=whole_dur=86.2[k]" -map "[k]" -ar 48000 -ac 1 $tmp/key.wav
# bed: starts after the roar (8.72 s), fades out into the end sting (74.2 s); level ~16 dB under the VO, ducked more while KC talks
ffmpeg -v error -y -i $M -af "atrim=0:65.5,asetpts=N/SR/TB,loudnorm=I=-29:TP=-6:LRA=11,afade=t=in:d=1.0,afade=t=out:st=63.5:d=2.0,adelay=8720:all=1,apad=whole_dur=86.2" -ar 48000 -ac 2 $tmp/bed.wav
ffmpeg -v error -y -i $tmp/bed.wav -i $tmp/key.wav -filter_complex "[1]aformat=channel_layouts=stereo[k];[0][k]sidechaincompress=threshold=0.03:ratio=4:attack=30:release=450:makeup=1[d]" -map "[d]" $tmp/bedd.wav
ffmpeg -v error -y -i "$in" -i $tmp/bedd.wav -filter_complex "[0:a][1:a]amix=inputs=2:normalize=0:duration=first[m]" -map 0:v -map "[m]" -c:v copy -c:a pcm_s24le $tmp/mix.mov
ffmpeg -v error -y -i $tmp/mix.mov -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:v copy -c:a aac -b:a 320k -ar 48000 "$out"
ffmpeg -nostats -i "$out" -af ebur128=peak=true -f null - 2>&1 | tail -12 | grep -E "I:|Peak"

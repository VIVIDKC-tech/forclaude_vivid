#!/usr/bin/env bash
# Mux + Rick's Clips check + 2 fps contact sheet for films/<slug>.  Usage: tools/check.sh <slug>
set -e
cd "$(dirname "$0")/.."; S=$1; O=out/$S
N=$(python3 -c "import json;print(round(json.load(open('films/$S/film.json'))['duration']*30))")
SH=$(python3 -c "import json;print(','.join(str(s['t0']) for s in json.load(open('films/$S/film.json'))['shots']))")
ffmpeg -v error -y -i $O/range_0_$N.mp4 -i $O/mix_norm.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest $O/final.mp4
rm -rf $O/gauge-final; mkdir -p $O/sheet
(cd $O && python3 /root/.claude/skills/ricks-clips-check/scripts/measure.py final.mp4 --out gauge-final --shots $SH --transcribe >/dev/null 2>&1 && python3 /root/.claude/skills/ricks-clips-check/scripts/compare.py gauge-final >/dev/null 2>&1)
ffmpeg -v error -y -i $O/final.mp4 -vf "fps=2,scale=180:320,tile=12x8" $O/sheet/contact_%02d.jpg
sed -n '1,20p' $O/gauge-final/report.md; grep -E "\*\*no\*\*" $O/gauge-final/report.md | cut -c1-200 || true

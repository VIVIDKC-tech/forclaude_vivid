#!/usr/bin/env bash
# usage: tools/render_all.sh <outDir> <totalFrames=1890> <workers=4> ; run from anywhere
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT/engine3d"
OUT="${1:-out/final}"; NF="${2:-1890}"; W="${3:-4}"; mkdir -p "$OUT"
per=$(( (NF + W - 1) / W ))
for i in $(seq 0 $((W-1))); do a=$((i*per)); b=$((a+per-1)); [ $b -ge $NF ] && b=$((NF-1)); node hrshot.mjs "$OUT" 1 $a-$b $((8400+i)) > "$OUT/w$i.log" 2>&1 & done; wait
echo "frames: $(ls "$OUT"/f*.png | wc -l)"

#!/usr/bin/env bash
# One-command setup (idempotent). Linux/Mac, CPU only (Chromium swiftshader).
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT/engine3d"
command -v node >/dev/null || { echo "Install Node 18+ first"; exit 1; }
command -v ffmpeg >/dev/null || { echo "Install ffmpeg first (apt-get install -y ffmpeg)"; exit 1; }
python3 -m pip install -q numpy pillow pocketsphinx 2>&1 | tail -1 || python3 -m pip install -q --break-system-packages numpy pillow pocketsphinx 2>&1 | tail -1 || true
npm install --no-audit --no-fund --loglevel=error
npx playwright install chromium >/dev/null 2>&1 || true
[ -z "$CHROMIUM_PATH" ] && for c in /opt/pw-browsers/chromium /usr/bin/chromium /usr/bin/chromium-browser /usr/bin/google-chrome; do [ -x "$c" ] && { export CHROMIUM_PATH="$c"; break; }; done
echo "chromium: ${CHROMIUM_PATH:-playwright default}"
echo "== smoke test: render frame 300 of the heist =="
mkdir -p /tmp/_s3d && node hrshot.mjs /tmp/_s3d 0.5 300 8299 | tail -1 && ls /tmp/_s3d
echo "SETUP OK"

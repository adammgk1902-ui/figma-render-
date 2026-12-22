#!/bin/bash
# Local render (any OS). Slow for 3D (software WebGL): use it for short ranges; render the full film on GitHub Actions.
# usage: bash render.sh [comp=Main] [frames=all|A-B] [concurrency=2]
# ARM Linux: export REMOTION_CHROME=/path/to/arm64 chrome-headless-shell (e.g. from `python3 -m playwright install chromium-headless-shell`)
set -e
COMP=${1:-Main}; FR=${2:-all}; CC=${3:-2}
mkdir -p out
npx remotion bundle src/index.ts --out-dir /tmp/fs2_bundle >/dev/null
ARGS="--gl=swangle --codec=h264 --muted --crf=18 --pixel-format=yuv420p --concurrency=$CC --timeout=180000"
[ "$FR" != "all" ] && ARGS="$ARGS --frames=$FR"
[ -n "$REMOTION_CHROME" ] && ARGS="$ARGS --browser-executable=$REMOTION_CHROME"
npx remotion render /tmp/fs2_bundle "$COMP" out/video_silent.mp4 $ARGS
echo "-> out/video_silent.mp4"; [ -f audio/master.wav ] && bash mux.sh || echo "(no audio/master.wav yet: run the audio pipeline, then bash mux.sh)"

#!/bin/bash
# Mux master audio onto the silent render. Writes to /tmp first (faststart can fail on some network/overlay filesystems).
# usage: bash mux.sh [video=out/video_silent.mp4] [audio=audio/master.wav] [out=out/final.mp4]
set -e
V=${1:-out/video_silent.mp4}; A=${2:-audio/master.wav}; O=${3:-out/final.mp4}
PF=$(ffprobe -v error -select_streams v:0 -show_entries stream=pix_fmt -of default=nw=1:nk=1 "$V" | head -1)
if [ "$PF" = "yuvj420p" ]; then VC="-c:v libx264 -crf 17 -preset slow -vf scale=in_range=full:out_range=tv,format=yuv420p"; else VC="-c:v copy"; fi
ffmpeg -y -loglevel error -i "$V" -i "$A" -map 0:v -map 1:a $VC -c:a aac -b:a 192k -ac 2 -ar 48000 -shortest -movflags +faststart /tmp/_fs2_final.mp4
mkdir -p "$(dirname "$O")"; cp /tmp/_fs2_final.mp4 "$O"; echo "-> $O"

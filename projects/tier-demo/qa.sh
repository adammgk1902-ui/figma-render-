#!/bin/bash
# QA on a finished file: stills every ~2 s + a contact sheet, format probe, loudness, transcript.
# usage: bash qa.sh [video=out/final.mp4] [outdir=qa]
V=${1:-out/final.mp4}; O=${2:-qa}; mkdir -p "$O"
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V"); echo "duration $D s"
python3 - "$V" "$O" "$D" <<'PY'
import subprocess, sys
v, o, d = sys.argv[1], sys.argv[2], float(sys.argv[3]); n = max(12, int(d / 2))
for i in range(n):
    t = 0.3 + (d - 0.6) * i / (n - 1)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{t:.2f}', '-i', v, '-frames:v', '1', '-q:v', '3', f'{o}/f_{t:06.2f}.jpg'])
print(n, 'stills')
PY
ffmpeg -y -loglevel error -i "$V" -vf "fps=12/$D,scale=270:-1,tile=6x2" -frames:v 1 "$O/sheet.jpg" && echo "sheet -> $O/sheet.jpg"
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,pix_fmt,codec_name -of default=nw=1 "$V"
ffprobe -v error -select_streams a:0 -show_entries stream=codec_name,sample_rate,channels -of default=nw=1 "$V"
ffmpeg -hide_banner -i "$V" -af ebur128=peak=true -f null - 2>&1 | grep -A14 Summary | grep -E "I:|Peak:"
python3 - "$V" <<'PY' || echo "(pip install faster-whisper for the transcript check)"
import sys, subprocess, numpy as np
from faster_whisper import WhisperModel
# decode with ffmpeg and pass a numpy array (passing a path breaks on some PyAV versions)
pcm = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', sys.argv[1], '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout
a = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
segs, _ = WhisperModel('small.en', device='cpu', compute_type='int8').transcribe(a, language='en')
print('TRANSCRIPT:', ' '.join(s.text.strip() for s in segs))
PY

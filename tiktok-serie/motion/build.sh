#!/usr/bin/env bash
# Render frames + audio, then mux to MP4 (1080x1920, 60 fps CFR, H.264 yuv420p, AAC 48 kHz).
set -euo pipefail
cd "$(dirname "$0")"
OUT="${1:-out.mp4}"
FR="${FRAMES_DIR:-frames}"
mkdir -p "$FR"
TOTAL=$(python3 -c "import json;e=json.load(open('events.json'));print(round(e['end']*e['fps'])-1)")
Q=$(( (TOTAL+1)/4 ))
for k in 0 1 2 3; do
  A=$((k*Q)); B=$(( k==3 ? TOTAL : (k+1)*Q-1 ))
  SKIP=1 node render.js "$FR" "$A" "$B" 1 > "$FR/../render_$k.log" 2>&1 &
done
wait
if [ -f assets/music.wav ]; then
  python3 mix.py mix_raw.wav assets            # real score + library SFX (see assets/SOURCES.md)
  ffmpeg -v error -y -i mix_raw.wav -af "volume=6.8dB,alimiter=limit=0.89:attack=2:release=60:level=false" mix.wav
else
  python3 audio.py mix.wav                     # fallback: fully synthesized score + foley
fi
ffmpeg -y -framerate 60 -i "$FR/f_%06d.png" -i mix.wav -map 0:v:0 -map 1:a:0 \
  -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -r 60 \
  -c:a aac -b:a 320k -ar 48000 -movflags +faststart "$OUT"

#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../assets/menu"
for name in hero match season; do
  ffmpeg -hide_banner -loglevel error -y -i "source/$name.mp4" -an -vf "fps=20,scale=640:-2:force_original_aspect_ratio=decrease" -c:v libtheora -q:v 6 "motion-$name.ogv"
  test -s "motion-$name.ogv"
done

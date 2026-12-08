#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../assets/menu"
for name in hero match season; do
  ffmpeg -hide_banner -loglevel error -y -i "source/$name.mp4" -an -vf "fps=20,scale=640:-2:force_original_aspect_ratio=decrease" -c:v libtheora -q:v 6 "motion-$name.ogv"
  test -s "motion-$name.ogv"
done

# Package the exact Japanese sans face used by the Linux UI captures.
# The Debian Noto CJK license notice accompanies the font in the APK.
font=/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc
if [ -f "$font" ]; then
  mkdir -p ../generated/menu_font
  cp "$font" ../generated/menu_font/NotoSansCJK-Regular.ttc
  cp /usr/share/doc/fonts-noto-cjk/copyright ../generated/menu_font/LICENSE.txt
fi

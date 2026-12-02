#!/usr/bin/env bash
set -euo pipefail
dir="$1"; mkdir -p "$dir"; cd "$dir"
base=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1
for file in kokoro-v1.0.int8.onnx voices-v1.0.bin; do
 if [[ ! -s "$file" ]]; then curl --fail --location --retry 4 --max-time 240 "$base/$file" -o "$file"; fi
done
sha256sum --check <<'SUMS'
ae315a79b623f244700e4afb9246c46a26066782e049ba174bf3ba433970ee9c  kokoro-v1.0.int8.onnx
bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d  voices-v1.0.bin
SUMS

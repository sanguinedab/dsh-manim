#!/usr/bin/env bash
# Render an example scene and turn the MP4 into a looping GIF for the README.
#
# Usage:
#   scripts/make-gif.sh [scene-file] [SceneClass] [output.gif]
#
# Defaults to examples/welcome.py, class Welcome, docs/demo.gif.
# Requires: manimgx on PATH (or MANIMGX_BIN), ffmpeg (brew install ffmpeg).
set -euo pipefail

cd "$(dirname "$0")/.."

scene_file="${1:-examples/welcome.py}"
scene_class="${2:-Welcome}"
output="${3:-docs/demo.gif}"

manimgx="${MANIMGX_BIN:-manimgx}"
if ! command -v "$manimgx" >/dev/null 2>&1 && [ ! -x "$manimgx" ]; then
  echo "manimgx not found: install it (https://manimgx.academa.ai) or set MANIMGX_BIN." >&2
  exit 1
fi
if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "ffmpeg not found: install it with 'brew install ffmpeg', then re-run." >&2
  exit 1
fi

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

echo "==> rendering $scene_file:$scene_class"
"$manimgx" render "$scene_file" "$scene_class" \
  -o "$work/scene.mp4" -r 960x540 --fps 30 --preset fast >/dev/null

echo "==> converting to GIF ($output)"
mkdir -p "$(dirname "$output")"
ffmpeg -hide_banner -loglevel error -y -i "$work/scene.mp4" \
  -vf "fps=15,scale=640:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128[p];[s1][p]paletteuse=dither=bayer" \
  "$output"

echo "==> wrote $output ($(du -h "$output" | cut -f1))"
echo "    point the README at it with: ![Demo]($output)"

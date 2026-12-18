#!/bin/sh
# Build the Firefox package (unsigned .xpi for AMO submission / testing).
set -eu
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/dist/firefox"
rm -rf "$OUT"; mkdir -p "$OUT"
cp "$ROOT/firefox/manifest.json" "$OUT/manifest.json"
cp "$ROOT/scroll.js" "$ROOT/scroll.css" "$ROOT/options.html" \
   "$ROOT/options.css" "$ROOT/options.js" \
   "$ROOT/icon16.png" "$ROOT/icon32.png" "$ROOT/icon48.png" \
   "$ROOT/icon128.png" "$OUT/"
cp -r "$ROOT/_locales" "$OUT/_locales"
VERSION="$(python3 -c "import json;print(json.load(open('$OUT/manifest.json'))['version'])")"
cd "$OUT" && zip -qr "$ROOT/dist/deviant-pink-scrollbars-firefox-$VERSION.xpi" .
echo "built dist/deviant-pink-scrollbars-firefox-$VERSION.xpi"

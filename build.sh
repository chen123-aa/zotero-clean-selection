#!/bin/sh
set -eu

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

VERSION="$(sed -n 's/.*"version"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' manifest.json | head -n 1)"
OUT_FILE="zotero-clean-selection-${VERSION}.xpi"

rm -f "$OUT_FILE"
zip -r -X "$OUT_FILE" \
  manifest.json \
  bootstrap.js \
  prefs.js \
  icon.svg \
  chrome \
  locale \
  -x "*.DS_Store" "*__MACOSX*" "*.git*" "tests/*" "*.xpi"

echo "Built $SCRIPT_DIR/$OUT_FILE"

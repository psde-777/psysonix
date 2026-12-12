#!/usr/bin/env bash
# Rebuilds the app icon set from branding/icon.svg (full art) and icon-small.svg
# (X + play button only, readable at tray size). Needs inkscape and `npx tauri icon`.
# On Linux the window and tray icon are the first .png in bundle.icon: 32x32.png.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
inkscape branding/icon.svg --export-type=png --export-filename="$tmp/icon1024.png" -w 1024 -h 1024
npx tauri icon "$tmp/icon1024.png" -o "$tmp/out"
for f in 128x128.png 128x128@2x.png icon.png icon.ico icon.icns; do cp "$tmp/out/$f" "src-tauri/icons/$f"; done
for n in 32 64; do
  inkscape branding/icon-small.svg --export-type=png --export-filename="src-tauri/icons/${n}x${n}.png" -w "$n" -h "$n"
done
# In-app images (file names are referenced by the app).
inkscape branding/icon.svg --export-type=png --export-filename=public/logo-psysonic.png -w 300 -h 300
inkscape branding/icon.svg --export-type=png --export-filename=public/psysonic-logo-isolated.png -w 400 -h 400
cp branding/icon-small.svg public/psysonic.svg
rm -rf "$tmp"

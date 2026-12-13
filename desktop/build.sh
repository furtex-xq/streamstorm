#!/bin/sh
# Сборка установщика StreamStorm-Setup.exe на Linux (без Wine). Нужны: npm i, makensis (NSIS 3).
set -e
cd "$(dirname "$0")"
VER=$(node -p "require('./package.json').version")
rm -rf dist
npx electron-builder --win dir --x64
node tools/patch-exe.mjs "dist/win-unpacked/StreamStorm Launcher.exe" build/icon.ico "$VER"
MAKENSIS=${MAKENSIS:-makensis}
"$MAKENSIS" -V2 -DVERSION="$VER" installer.nsi
ls -la dist/StreamStorm-Setup.exe

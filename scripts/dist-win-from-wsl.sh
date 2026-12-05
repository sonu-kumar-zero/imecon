#!/usr/bin/env bash
# Build the Windows installer and portable exe from WSL without wine:
# copy the built app to a Windows temp folder, run Windows Node's electron-builder there,
# and bring the .exe files back into dist/.
set -euo pipefail
cd "$(dirname "$0")/.."
WIN_TEMP=$(cmd.exe /c "echo %TEMP%" 2>/dev/null | tr -d '\r')
WORK_WIN="$WIN_TEMP\\imecon-build"
WORK=$(wslpath "$WORK_WIN")

npm run build
rm -rf "$WORK" && mkdir -p "$WORK/out"
cp -r package.json package-lock.json build resources "$WORK/"
cp -r out/main out/preload out/renderer "$WORK/out/"
(cd "$WORK" && cmd.exe /c "cd /d $WORK_WIN && npm ci --ignore-scripts --no-audit --no-fund && npx electron-builder --win nsis && npx electron-builder --win portable --prepackaged dist\\win-unpacked")
mkdir -p dist
rm -f dist/*.exe
cp "$WORK"/dist/*.exe dist/
rm -rf "$WORK"
ls -la dist/*.exe

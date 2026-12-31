#!/bin/bash
# Build "Glovesky.app" from the Rust Mac hub (Sources/macos) + the web UI.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUILD="$ROOT/.build/macos"
CARGO_TARGET="$ROOT/.build/cargo"
APP="$ROOT/dist/Glovesky.app"

export PATH="$HOME/.cargo/bin:$PATH"
if ! command -v cargo >/dev/null 2>&1; then
  echo "cargo not found. Install the Rust toolchain first: curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh" >&2
  exit 1
fi

mkdir -p "$BUILD" "$APP/Contents/MacOS" "$APP/Contents/Resources"

echo "== building Rust (release) =="
CARGO_TARGET_DIR="$CARGO_TARGET" cargo build --release --manifest-path "$ROOT/Sources/macos/Cargo.toml"

cp "$CARGO_TARGET/release/glovesky" "$APP/Contents/MacOS/Glovesky"
chmod +x "$APP/Contents/MacOS/Glovesky"

rm -rf "$APP/Contents/Resources/web"
mkdir -p "$APP/Contents/Resources/web"
for f in index.html style.css material.css boot.js core.js stations.js qrcode.js material.js app.js icon.png brand-mark.png; do
  cp "$ROOT/web/$f" "$APP/Contents/Resources/web/$f"
done
cp -R "$ROOT/web/fonts" "$APP/Contents/Resources/web/fonts"
cp -R "$ROOT/web/licenses" "$APP/Contents/Resources/web/licenses"

ICON_SRC="$ROOT/Sources/icon/icon-1024.png"
if [ -f "$ICON_SRC" ] && command -v iconutil >/dev/null 2>&1; then
  ICONSET="$BUILD/AppIcon.iconset"
  rm -rf "$ICONSET"
  mkdir -p "$ICONSET"
  for s in 16 32 128 256 512; do
    sips -z "$s" "$s" "$ICON_SRC" --out "$ICONSET/icon_${s}x${s}.png" >/dev/null
    sips -z "$((s * 2))" "$((s * 2))" "$ICON_SRC" --out "$ICONSET/icon_${s}x${s}@2x.png" >/dev/null
  done
  if ! iconutil -c icns "$ICONSET" -o "$APP/Contents/Resources/Glovesky.icns" 2>/dev/null; then
    # iconutil -c icns can reject a valid iconset on newer macOS; pack the PNGs directly.
    python3 - "$ICONSET" "$APP/Contents/Resources/Glovesky.icns" <<'PY'
import os, struct, sys
src, out = sys.argv[1], sys.argv[2]
maps = [("icp4", "icon_16x16.png"), ("icp5", "icon_32x32.png"), ("icp6", "icon_64x64.png"),
        ("ic11", "icon_16x16@2x.png"), ("ic12", "icon_32x32@2x.png"), ("ic07", "icon_128x128.png"),
        ("ic13", "icon_128x128@2x.png"), ("ic08", "icon_256x256.png"), ("ic14", "icon_256x256@2x.png"),
        ("ic09", "icon_512x512.png"), ("ic10", "icon_512x512@2x.png")]
chunks = []
for kind, name in maps:
    path = os.path.join(src, name)
    if not os.path.exists(path):
        continue
    data = open(path, "rb").read()
    chunks.append(kind.encode("ascii") + struct.pack(">I", 8 + len(data)) + data)
body = b"".join(chunks)
open(out, "wb").write(b"icns" + struct.pack(">I", 8 + len(body)) + body)
PY
  fi
  rm -rf "$ICONSET"
fi

cat > "$APP/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key><string>Glovesky</string>
  <key>CFBundleDisplayName</key><string>Glovesky</string>
  <key>CFBundleExecutable</key><string>Glovesky</string>
  <key>CFBundleIdentifier</key><string>com.personal.glovesky</string>
  <key>CFBundleInfoDictionaryVersion</key><string>6.0</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>1.0</string>
  <key>CFBundleVersion</key><string>1</string>
  <key>CFBundleIconFile</key><string>Glovesky</string>
  <key>LSMinimumSystemVersion</key><string>13.0</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSPrincipalClass</key><string>NSApplication</string>
  <key>NSAppTransportSecurity</key>
  <dict>
    <key>NSAllowsLocalNetworking</key><true/>
    <key>NSAllowsArbitraryLoads</key><true/>
  </dict>
  <key>NSLocalNetworkUsageDescription</key>
  <string>Glovesky accepts sync connections from your Android phone on the local network.</string>
</dict>
</plist>
PLIST

codesign --force --deep --sign - "$APP" >/dev/null 2>&1 || echo "note: ad-hoc codesign unavailable"
echo "built: $APP"

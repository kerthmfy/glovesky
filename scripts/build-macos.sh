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
for f in index.html style.css material.css boot.js core.js stations.js qrcode.js material.js app.js icon.png; do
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
  iconutil -c icns "$ICONSET" -o "$APP/Contents/Resources/Glovesky.icns"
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

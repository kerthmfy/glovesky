#!/bin/bash
# Build "Glovesky.app" with the Command Line Tools' swiftc (no Xcode needed).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUILD="$ROOT/.build/macos"
APP="$ROOT/dist/Glovesky.app"

mkdir -p "$BUILD" "$APP/Contents/MacOS" "$APP/Contents/Resources"

echo "== compiling Swift =="
swiftc -O -swift-version 5 \
  -framework AppKit -framework WebKit -framework Network -framework UserNotifications -framework UniformTypeIdentifiers \
  "$ROOT"/Sources/macos/*.swift -o "$BUILD/Glovesky"

cp "$BUILD/Glovesky" "$APP/Contents/MacOS/Glovesky"
chmod +x "$APP/Contents/MacOS/Glovesky"

rm -rf "$APP/Contents/Resources/web"
mkdir -p "$APP/Contents/Resources/web"
for f in index.html style.css core.js app.js; do
  cp "$ROOT/web/$f" "$APP/Contents/Resources/web/$f"
done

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

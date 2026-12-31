#!/bin/bash
# Build "Glovesky.apk" straight from the Android SDK command-line tools:
# aapt2 (resources) + javac (generated R) + kotlinc (app) + d8 (dex) + zipalign + apksigner.
# No Gradle. The Kotlin compiler is cached under .build/kotlin (downloaded once).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
BT_VERSION="${ANDROID_BUILD_TOOLS:-35.0.0}"
PLATFORM_VERSION="${ANDROID_PLATFORM:-android-35}"
BT="$SDK/build-tools/$BT_VERSION"
ANDROID_JAR="$SDK/platforms/$PLATFORM_VERSION/android.jar"
BUILD="$ROOT/.build/android"
DIST="$ROOT/dist"
APK="$DIST/Glovesky.apk"
APP_ID="com.personal.glovesky"

if [ ! -x "$BT/aapt2" ] || [ ! -f "$ANDROID_JAR" ]; then
  echo "Android SDK pieces missing under $SDK (need build-tools;$BT_VERSION and platforms;$PLATFORM_VERSION)." >&2
  exit 1
fi

# Find a JDK that actually has a runtime (macOS' /usr/bin/java stub may have none).
if [ -n "${JAVA_HOME:-}" ] && [ -x "$JAVA_HOME/bin/javac" ]; then
  JDK="$JAVA_HOME"
elif [ -x /opt/homebrew/opt/openjdk@21/bin/javac ]; then
  JDK="/opt/homebrew/opt/openjdk@21"
elif [ -x /opt/homebrew/opt/openjdk@17/bin/javac ]; then
  JDK="/opt/homebrew/opt/openjdk@17"
elif [ -x /opt/homebrew/opt/openjdk/bin/javac ]; then
  JDK="/opt/homebrew/opt/openjdk"
else
  JDK="$(/usr/libexec/java_home 2>/dev/null || true)"
fi
if [ -z "$JDK" ] || [ ! -x "$JDK/bin/javac" ]; then
  echo "No JDK found. Install one (e.g. brew install openjdk@21) or set JAVA_HOME." >&2
  exit 1
fi
export JAVA_HOME="$JDK"
export PATH="$JDK/bin:$PATH"

# Pinned to the Kotlin metadata version build-tools 35.0.0 d8 understands (Kotlin 2.x floods it with warnings).
KOTLIN_VERSION="${KOTLIN_VERSION:-1.9.25}"
KOTLIN_DIR="$ROOT/.build/kotlin/$KOTLIN_VERSION"
KOTLINC="${KOTLINC:-$KOTLIN_DIR/kotlinc/bin/kotlinc}"
if [ ! -x "$KOTLINC" ]; then
  echo "== downloading Kotlin $KOTLIN_VERSION compiler =="
  mkdir -p "$KOTLIN_DIR"
  ZIP="$KOTLIN_DIR/kotlin-compiler-$KOTLIN_VERSION.zip"
  curl -fsSL "https://github.com/JetBrains/kotlin/releases/download/v$KOTLIN_VERSION/kotlin-compiler-$KOTLIN_VERSION.zip" -o "$ZIP"
  rm -rf "$KOTLIN_DIR/kotlinc"
  unzip -q "$ZIP" -d "$KOTLIN_DIR"
  rm -f "$ZIP"
fi
KOTLIN_REAL="$(python3 -c 'import os,sys; print(os.path.realpath(sys.argv[1]))' "$KOTLINC")"
KOTLIN_HOME="$(cd "$(dirname "$KOTLIN_REAL")/.." && pwd)"
KOTLIN_STDLIB="$KOTLIN_HOME/lib/kotlin-stdlib.jar"
if [ ! -x "$KOTLINC" ] || [ ! -f "$KOTLIN_STDLIB" ]; then
  echo "Kotlin compiler or stdlib missing (KOTLINC=$KOTLINC)." >&2
  exit 1
fi

# ZXing core decodes the pairing QR photo on the phone (Apache 2.0, see web/licenses).
ZXING_VERSION="${ZXING_VERSION:-3.5.3}"
ZXING_JAR="$ROOT/.build/zxing/core-$ZXING_VERSION.jar"
if [ ! -f "$ZXING_JAR" ]; then
  echo "== downloading ZXing core $ZXING_VERSION =="
  mkdir -p "$ROOT/.build/zxing"
  curl -fsSL "https://repo1.maven.org/maven2/com/google/zxing/core/$ZXING_VERSION/core-$ZXING_VERSION.jar" -o "$ZXING_JAR"
fi

# CameraX (live preview + frame analysis) and the AndroidX runtime pieces it
# needs. Pinned AAR/JAR files are downloaded once into .build/androidx from
# Google Maven (Maven Central as fallback) - no Gradle involved.
CAMERAX_VERSION="${CAMERAX_VERSION:-1.3.4}"
AX_DIR="$ROOT/.build/androidx"
AX_JARS_DIR="$AX_DIR/jars"
AX_RES_DIR="$AX_DIR/res"
mkdir -p "$AX_JARS_DIR" "$AX_RES_DIR"
# group|artifact|version|packaging
AX_ARTIFACTS=(
  "androidx.camera|camera-core|$CAMERAX_VERSION|aar"
  "androidx.camera|camera-camera2|$CAMERAX_VERSION|aar"
  "androidx.camera|camera-lifecycle|$CAMERAX_VERSION|aar"
  "androidx.camera|camera-view|$CAMERAX_VERSION|aar"
  "androidx.core|core|1.3.2|aar"
  "androidx.lifecycle|lifecycle-common|2.1.0|jar"
  "androidx.lifecycle|lifecycle-runtime|2.1.0|aar"
  "androidx.lifecycle|lifecycle-livedata|2.1.0|aar"
  "androidx.lifecycle|lifecycle-livedata-core|2.1.0|aar"
  "androidx.arch.core|core-common|2.1.0|jar"
  "androidx.arch.core|core-runtime|2.1.0|aar"
  "androidx.concurrent|concurrent-futures|1.0.0|jar"
  "com.google.guava|listenablefuture|1.0|jar"
  "androidx.annotation|annotation|1.2.0|jar"
  "androidx.annotation|annotation-experimental|1.1.0|aar"
  "androidx.collection|collection|1.0.0|jar"
  "androidx.versionedparcelable|versionedparcelable|1.1.0|aar"
  "androidx.exifinterface|exifinterface|1.3.2|aar"
  "com.google.auto.value|auto-value-annotations|1.6.3|jar"
  "org.jetbrains|annotations|13.0|jar"
)
AX_JARS=()
for spec in "${AX_ARTIFACTS[@]}"; do
  IFS='|' read -r g a v p <<< "$spec"
  rel="$(printf '%s' "$g" | tr '.' '/')/$a/$v/$a-$v.$p"
  dl="$AX_DIR/$a-$v.$p"
  jar="$AX_JARS_DIR/$a-$v.jar"
  if [ ! -f "$dl" ]; then
    echo "== downloading AndroidX $a $v =="
    curl -fsSL 2>/dev/null "https://dl.google.com/dl/android/maven2/$rel" -o "$dl" \
      || curl -fsSL "https://repo1.maven.org/maven2/$rel" -o "$dl"
  fi
  if [ ! -f "$jar" ]; then
    if [ "$p" = "jar" ]; then
      cp "$dl" "$jar"
    else
      unzip -p "$dl" classes.jar > "$jar"
      # PreviewView's declare-styleable attrs and androidx.core resources
      unzip -q -o "$dl" 'res/*' -d "$AX_RES_DIR/$a-$v" 2>/dev/null || true
    fi
  fi
  AX_JARS+=("$jar")
done
AX_CP="$(IFS=:; echo "${AX_JARS[*]}")"

rm -rf "$BUILD"
mkdir -p "$BUILD/gen" "$BUILD/classes" "$BUILD/dex" "$BUILD/assets/web" "$BUILD/res" "$BUILD/axres" "$DIST"

echo "== staging web assets =="
for f in index.html style.css material.css boot.js core.js stations.js qrcode.js material.js app.js icon.png brand-mark.png; do
  cp "$ROOT/web/$f" "$BUILD/assets/web/$f"
done
cp -R "$ROOT/web/fonts" "$BUILD/assets/web/fonts"
cp -R "$ROOT/web/licenses" "$BUILD/assets/web/licenses"

echo "== compiling resources (aapt2) =="
"$BT/aapt2" compile --dir "$ROOT/Sources/android/res" -o "$BUILD/res.zip"
AX_RES_ZIPS=()
if [ -d "$AX_RES_DIR" ]; then
  for d in "$AX_RES_DIR"/*; do
    [ -d "$d/res" ] || continue
    out="$BUILD/axres/$(basename "$d").zip"
    "$BT/aapt2" compile --dir "$d/res" -o "$out"
    AX_RES_ZIPS+=("$out")
  done
fi
EXTRA_R=()
for pkg in androidx.camera.view androidx.core; do EXTRA_R+=(--extra-packages "$pkg"); done
"$BT/aapt2" link \
  -I "$ANDROID_JAR" \
  --manifest "$ROOT/Sources/android/AndroidManifest.xml" \
  -A "$BUILD/assets" \
  --java "$BUILD/gen" \
  "${EXTRA_R[@]}" \
  --auto-add-overlay \
  -o "$BUILD/base.apk" \
  "$BUILD/res.zip" "${AX_RES_ZIPS[@]}"

echo "== compiling generated R ($("$JDK/bin/javac" -version 2>&1 | head -1)) =="
R_JAVA=()
while IFS= read -r f; do R_JAVA+=("$f"); done < <(find "$BUILD/gen" -name '*.java')
"$JDK/bin/javac" -source 8 -target 8 -Xlint:-options -encoding UTF-8 \
  -classpath "$ANDROID_JAR" -d "$BUILD/classes" \
  "${R_JAVA[@]}"

echo "== compiling Kotlin (kotlinc $KOTLIN_VERSION) =="
"$KOTLINC" -jvm-target 1.8 -no-reflect \
  -classpath "$ANDROID_JAR:$BUILD/classes:$ZXING_JAR:$AX_CP" \
  -d "$BUILD/classes" \
  "$ROOT/Sources/android/kotlin"

echo "== dexing (d8) =="
CLASS_FILES=()
while IFS= read -r f; do CLASS_FILES+=("$f"); done < <(find "$BUILD/classes" -name '*.class')
"$BT/d8" --lib "$ANDROID_JAR" --min-api 24 --release \
  --output "$BUILD/dex" \
  "${CLASS_FILES[@]}" "$KOTLIN_STDLIB" "$ZXING_JAR" "${AX_JARS[@]}"

echo "== packaging =="
cp "$BUILD/base.apk" "$BUILD/unsigned.apk"
(cd "$BUILD/dex" && zip -q "$BUILD/unsigned.apk" *.dex)
"$BT/zipalign" -f 4 "$BUILD/unsigned.apk" "$BUILD/aligned.apk"

echo "== signing (debug key, kept under .build) =="
# Keep the signing key outside $BUILD (which is wiped each run) so updates install in place.
KS="$ROOT/.build/android-debug.keystore"
if [ ! -f "$KS" ]; then
  "$JDK/bin/keytool" -genkeypair -keystore "$KS" -storepass android -keypass android \
    -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Glovesky, OU=Personal, O=Personal, L=Local, ST=Local, C=US" >/dev/null 2>&1
fi
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:android --key-pass pass:android \
  --out "$APK" "$BUILD/aligned.apk"
rm -f "$APK.idsig"
"$BT/apksigner" verify --print-certs "$APK" | head -3

echo "built: $APK"
ls -lh "$APK"

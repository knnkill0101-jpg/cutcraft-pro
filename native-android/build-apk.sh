#!/usr/bin/env bash
set -euo pipefail

ROOT="/home/antigravity/cutcraft-pro"
AND="$ROOT/native-android"
BUILD="$AND/build"
OUT="$ROOT/release/apps"
BT="/opt/android-sdk/build-tools/35.0.0"
ANDROID_JAR="/opt/android-sdk/platforms/android-34/android.jar"

mkdir -p "$OUT" "$BUILD/compiled_res" "$BUILD/gen" "$BUILD/classes" "$BUILD/dex"

echo "=== 1. Generating Android mipmap icons (mdpi -> xxxhdpi) ==="
python3 - << 'PYEOF'
import os
from PIL import Image, ImageDraw

src = Image.open("/home/antigravity/cutcraft-pro/public/icons/icon-512.png").convert("RGBA")
base_res = "/home/antigravity/cutcraft-pro/native-android/res"

densities = [
    ("mipmap-mdpi", 48),
    ("mipmap-hdpi", 72),
    ("mipmap-xhdpi", 96),
    ("mipmap-xxhdpi", 144),
    ("mipmap-xxxhdpi", 192),
]

for folder, sz in densities:
    dpath = os.path.join(base_res, folder)
    os.makedirs(dpath, exist_ok=True)

    sq = src.resize((sz, sz), Image.LANCZOS)
    sq_mask = Image.new("L", (sz, sz), 0)
    ImageDraw.Draw(sq_mask).rounded_rectangle([0, 0, sz - 1, sz - 1], radius=int(round(sz * 0.22)), fill=255)
    sq.putalpha(sq_mask)
    sq.save(os.path.join(dpath, "ic_launcher.png"), optimize=True)

    rd = src.resize((sz, sz), Image.LANCZOS)
    rd_mask = Image.new("L", (sz, sz), 0)
    ImageDraw.Draw(rd_mask).ellipse([0, 0, sz - 1, sz - 1], fill=255)
    rd.putalpha(rd_mask)
    rd.save(os.path.join(dpath, "ic_launcher_round.png"), optimize=True)

print("Generated Android launcher icons cleanly!")
PYEOF

echo "=== 2. Syncing dist-pwa into native-android/assets/www ==="
rm -rf "$AND/assets/www"
mkdir -p "$AND/assets"
cp -r "$ROOT/dist-pwa" "$AND/assets/www"

echo "=== 3. Compiling Android resources with aapt2 ==="
rm -rf "$BUILD/compiled_res"/* "$BUILD/classes"/* "$BUILD/dex"/*
"$BT/aapt2" compile --dir "$AND/res" -o "$BUILD/res.zip"

echo "=== 4. Linking resources & assets into base APK ==="
"$BT/aapt2" link \
  -o "$BUILD/base.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$AND/AndroidManifest.xml" \
  --java "$BUILD/gen" \
  -A "$AND/assets" \
  -R "$BUILD/res.zip" \
  --min-sdk-version 24 \
  --target-sdk-version 34 \
  --auto-add-overlay

echo "=== 5. Compiling MainActivity.java ==="
find "$BUILD/gen" "$AND/src" -name "*.java" > "$BUILD/sources.txt"
javac -source 8 -target 8 -Xlint:-options -classpath "$ANDROID_JAR" -d "$BUILD/classes" @"$BUILD/sources.txt"

echo "=== 6. Dexing classes with d8 ==="
CLASS_FILES=$(find "$BUILD/classes" -name "*.class")
"$BT/d8" --min-api 24 --lib "$ANDROID_JAR" --output "$BUILD/dex" $CLASS_FILES

echo "=== 7. Packaging classes.dex & running zipalign ==="
cp "$BUILD/base.apk" "$BUILD/unaligned.apk"
(cd "$BUILD/dex" && zip -q "$BUILD/unaligned.apk" classes.dex)
"$BT/zipalign" -f -p 4 "$BUILD/unaligned.apk" "$BUILD/aligned.apk"

echo "=== 8. Signing APK (V1 + V2 + V3) ==="
KEYSTORE="$AND/cutcraft-release.jks"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -v \
    -keystore "$KEYSTORE" \
    -storepass cutcraft2026 \
    -keypass cutcraft2026 \
    -alias cutcraft \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -dname "CN=3DkenArt, OU=Studio, O=CutCraftPro, L=Istanbul, C=TR" >/dev/null 2>&1
fi

FINAL_APK="$OUT/CutCraftPro-Android.apk"
"$BT/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-key-alias cutcraft \
  --ks-pass pass:cutcraft2026 \
  --key-pass pass:cutcraft2026 \
  --v1-signing-enabled true \
  --v2-signing-enabled true \
  --v3-signing-enabled true \
  --out "$FINAL_APK" \
  "$BUILD/aligned.apk"

echo "=== 9. Verifying APK signature & permissions ==="
"$BT/apksigner" verify --verbose "$FINAL_APK"
"$BT/aapt2" dump permissions "$FINAL_APK"
ls -lh "$FINAL_APK"

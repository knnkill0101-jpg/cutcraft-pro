#!/usr/bin/env bash
set -euo pipefail

ROOT="/home/antigravity/cutcraft-pro"
E_DIR="$ROOT/native-electron"
APP_SRC="$E_DIR/app"
STAGE="/tmp/cutcraft_electron_build"
OUT="$ROOT/release/apps"
RCODESIGN="/tmp/tools/apple-codesign-0.29.0-x86_64-unknown-linux-musl/rcodesign"
ELECTRON_VER="35.7.5"

mkdir -p "$OUT" "$STAGE"

echo "=== 1. Rebuilding CutCraft Pro web assets ==="
cd "$ROOT"
npm run build
mkdir -p "$ROOT/release"
cp dist-single/index.html "$ROOT/release/CutCraft-Pro.html"
rm -rf "$APP_SRC/www"
cp -r "$ROOT/dist-pwa" "$APP_SRC/www"

echo "=== 2. Generating 11-slot macOS AppIcon.icns & Windows CutCraftPro.ico ==="
python3 - << 'PYEOF'
import struct, io
from PIL import Image, ImageDraw

src = Image.open("/home/antigravity/cutcraft-pro/public/icons/icon-512.png").convert("RGBA")

def make_squircle(size):
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    pad = int(round(size * 0.095))
    inner = max(1, size - pad * 2)
    resized = src.resize((inner, inner), Image.LANCZOS)
    mask = Image.new("L", (inner, inner), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, inner - 1, inner - 1], radius=max(2, int(round(inner * 0.225))), fill=255)
    canvas.paste(resized, (pad, pad), mask)
    return canvas

types = [
    (b'icp4', 16), (b'icp5', 32), (b'icp6', 64),
    (b'ic07', 128), (b'ic08', 256), (b'ic09', 512), (b'ic10', 1024),
    (b'ic11', 32), (b'ic12', 64), (b'ic13', 256), (b'ic14', 512),
]
chunks = []
for code, sz in types:
    buf = io.BytesIO()
    make_squircle(sz).save(buf, format="PNG", optimize=True)
    data = buf.getvalue()
    chunks.append(code + struct.pack(">I", len(data) + 8) + data)
body = b"".join(chunks)
icns = b"icns" + struct.pack(">I", len(body) + 8) + body
with open("/home/antigravity/cutcraft-pro/native-electron/AppIcon.icns", "wb") as f:
    f.write(icns)

ico_path = "/home/antigravity/cutcraft-pro/native-electron/CutCraftPro.ico"
make_squircle(256).save(ico_path, format="ICO", sizes=[(16,16),(32,32),(48,48),(64,64),(128,128),(256,256)])
print("Generated 11-slot AppIcon.icns & multi-res CutCraftPro.ico")
PYEOF

echo "=== 3. Ensuring rcodesign & @electron/packager + resedit ==="
if [ ! -x "$RCODESIGN" ]; then
  mkdir -p /tmp/tools
  curl -fsSL "https://github.com/indygreg/apple-platform-rs/releases/download/apple-codesign%2F0.29.0/apple-codesign-0.29.0-x86_64-unknown-linux-musl.tar.gz" -o /tmp/tools/rcodesign.tar.gz
  tar -xzf /tmp/tools/rcodesign.tar.gz -C /tmp/tools
  chmod +x "$RCODESIGN"
fi

mkdir -p /tmp/packager-tools
cd /tmp/packager-tools
if [ ! -d node_modules/@electron/packager ]; then
  npm init -y >/dev/null 2>&1 || true
  npm install --no-audit --no-fund @electron/packager@18.4.4 resedit@1.7.2 >/dev/null
fi

cat > /tmp/packager-tools/pack_cutcraft.mjs << 'JSEOF'
import fs from 'node:fs';
import path from 'node:path';
import { packager } from '@electron/packager';
import * as ResEdit from 'resedit';

const appDir = '/home/antigravity/cutcraft-pro/native-electron/app';
const outDir = '/tmp/cutcraft_electron_build';
const icnsPath = '/home/antigravity/cutcraft-pro/native-electron/AppIcon.icns';
const icoPath = '/home/antigravity/cutcraft-pro/native-electron/CutCraftPro.ico';
const electronVersion = '35.7.5';

const common = {
  dir: appDir,
  name: 'CutCraftPro',
  out: outDir,
  overwrite: true,
  asar: false,
  electronVersion,
  appVersion: '1.0.0',
  buildVersion: '1.0.0',
  appBundleId: 'com.cutcraft.pro',
  appCategoryType: 'public.app-category.video',
  darwinDarkModeSupport: true,
  prune: false,
};

function patchWindowsExeIcon(exePath) {
  const data = fs.readFileSync(exePath);
  const exe = ResEdit.NtExecutable.from(data, { ignoreCert: true });
  const res = ResEdit.NtExecutableResource.from(exe);
  const icoFile = ResEdit.Data.IconFile.from(fs.readFileSync(icoPath));
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(
    res.entries,
    1,
    1033,
    icoFile.icons.map((item) => item.data),
  );
  const viList = ResEdit.Resource.VersionInfo.fromEntries(res.entries);
  if (viList.length > 0) {
    const vi = viList[0];
    vi.setFileVersion(1, 0, 0, 0, 1033);
    vi.setProductVersion(1, 0, 0, 0, 1033);
    vi.setStringValues(
      { lang: 1033, codepage: 1200 },
      {
        ProductName: 'CutCraft Pro',
        FileDescription: 'CutCraft Pro — Video Editör & Canlı AI Stüdyosu (by @3DkenArt)',
        CompanyName: '@3DkenArt',
        OriginalFilename: 'CutCraftPro.exe',
      },
    );
    vi.outputToResourceEntries(res.entries);
  }
  res.outputResource(exe);
  fs.writeFileSync(exePath, Buffer.from(exe.generate()));
  console.log('Patched Windows PE icon & VersionInfo:', exePath);
}

console.log('--> Packaging macOS Apple Silicon (darwin-arm64)...');
await packager({
  ...common,
  platform: 'darwin',
  arch: 'arm64',
  icon: icnsPath,
  extendInfo: {
    NSMicrophoneUsageDescription: 'Videolara seslendirme eklemek için mikrofon kullanılır.',
    CFBundleDocumentTypes: [
      {
        CFBundleTypeName: 'Media',
        CFBundleTypeRole: 'Editor',
        LSItemContentTypes: ['public.movie', 'public.video', 'public.audio', 'public.image'],
      },
    ],
  },
});

console.log('--> Packaging macOS Intel (darwin-x64)...');
await packager({
  ...common,
  platform: 'darwin',
  arch: 'x64',
  icon: icnsPath,
});

console.log('--> Packaging Windows 64-bit (win32-x64)...');
const [win64Out] = await packager({
  ...common,
  platform: 'win32',
  arch: 'x64',
});
patchWindowsExeIcon(path.join(win64Out, 'CutCraftPro.exe'));

console.log('--> Packaging Windows 32-bit (win32-ia32)...');
const [win32Out] = await packager({
  ...common,
  platform: 'win32',
  arch: 'ia32',
});
patchWindowsExeIcon(path.join(win32Out, 'CutCraftPro.exe'));

console.log('--> Packaging Linux 64-bit (linux-x64)...');
await packager({
  ...common,
  platform: 'linux',
  arch: 'x64',
});

console.log('ALL 5 ELECTRON TARGETS PACKAGED!');
JSEOF

node /tmp/packager-tools/pack_cutcraft.mjs

echo "=== 4. Signing macOS .app bundles with rcodesign ==="
"$RCODESIGN" sign "$STAGE/CutCraftPro-darwin-arm64/CutCraftPro.app"
"$RCODESIGN" verify "$STAGE/CutCraftPro-darwin-arm64/CutCraftPro.app" 2>&1 | tail -n 10 || true

"$RCODESIGN" sign "$STAGE/CutCraftPro-darwin-x64/CutCraftPro.app"
"$RCODESIGN" verify "$STAGE/CutCraftPro-darwin-x64/CutCraftPro.app" 2>&1 | tail -n 10 || true

echo "=== 5. Zipping macOS bundles (preserving symlinks with -qry) ==="
rm -f "$OUT/CutCraftPro-macOS-AppleSilicon.zip" "$OUT/CutCraftPro-macOS-Intel.zip"
(cd "$STAGE/CutCraftPro-darwin-arm64" && zip -qry "$OUT/CutCraftPro-macOS-AppleSilicon.zip" CutCraftPro.app)
(cd "$STAGE/CutCraftPro-darwin-x64" && zip -qry "$OUT/CutCraftPro-macOS-Intel.zip" CutCraftPro.app)

echo "=== 6. Packaging Windows 64-bit & 32-bit Kits ==="
pack_win() {
  local SRC_DIR="$1"
  local LABEL="$2"
  local FOLDER="CutCraftPro-Windows-${LABEL}"
  local WSTAGE="/tmp/cc_win_${LABEL}"
  rm -rf "$WSTAGE"
  mkdir -p "$WSTAGE"
  cp -r "$SRC_DIR" "$WSTAGE/$FOLDER"
  cp "$E_DIR/CutCraftPro.ico" "$WSTAGE/$FOLDER/cutcraftpro.ico"
  printf '@echo off\r\npowershell -NoProfile -ExecutionPolicy Bypass -Command "$ws=New-Object -ComObject WScript.Shell; $s=$ws.CreateShortcut([Environment]::GetFolderPath(\x27Desktop\x27)+\x27\\CutCraft Pro.lnk\x27); $s.TargetPath=\x27%%~dp0CutCraftPro.exe\x27; $s.WorkingDirectory=\x27%%~dp0\x27; $s.IconLocation=\x27%%~dp0cutcraftpro.ico\x27; $s.Save(); Write-Host \x27CutCraft Pro masaustu kisayolu olusturuldu!\x27"\r\npause\r\n' > "$WSTAGE/$FOLDER/Masaustune-Kur.bat"
  cat > "$WSTAGE/$FOLDER/KURULUM-WINDOWS.txt" << 'WINTXT'
CutCraft Pro v1.0.0 — Bağımsız Windows Video Editör & Canlı AI Stüdyosu (by @3DkenArt)
======================================================================================

1. Bu klasörü bilgisayarınızda istediğiniz yere çıkarın (ör: C:\CutCraftPro).
2. Masaüstüne simge eklemek için "Masaustune-Kur.bat" dosyasına 1 kez çift tıklayın.
3. "CutCraftPro.exe" dosyasına çift tıklayarak programı açın.
   (İlk açılışta SmartScreen uyarısı çıkarsa: "Ek Bilgi" -> "Yine de çalıştır".)
4. Tüm düzenleme araçları %100 cihazınızda çalışır. İsterseniz AI Stüdyo -> AI Bağla bölümünden
   Gemini, OpenAI, Claude veya yerel Ollama bağlayıp canlı izleyebilirsiniz.
WINTXT
  rm -f "$OUT/CutCraftPro-Windows-${LABEL}.zip"
  (cd "$WSTAGE" && zip -qr "$OUT/CutCraftPro-Windows-${LABEL}.zip" "$FOLDER")
  rm -rf "$WSTAGE"
}
pack_win "$STAGE/CutCraftPro-win32-x64" "64bit-x64"
pack_win "$STAGE/CutCraftPro-win32-ia32" "32bit-x86"

echo "=== 7. Packaging Linux .deb ==="
DEB_STAGE="/tmp/cc_deb"
rm -rf "$DEB_STAGE"
mkdir -p "$DEB_STAGE/DEBIAN" \
         "$DEB_STAGE/opt/cutcraft-pro" \
         "$DEB_STAGE/usr/bin" \
         "$DEB_STAGE/usr/share/applications" \
         "$DEB_STAGE/usr/share/icons/hicolor/512x512/apps"

cp -r "$STAGE/CutCraftPro-linux-x64/"* "$DEB_STAGE/opt/cutcraft-pro/"
chmod 755 "$DEB_STAGE/opt/cutcraft-pro/CutCraftPro"
ln -sf /opt/cutcraft-pro/CutCraftPro "$DEB_STAGE/usr/bin/cutcraft-pro"
cp "$ROOT/public/icons/icon-512.png" "$DEB_STAGE/usr/share/icons/hicolor/512x512/apps/cutcraft-pro.png"

cat > "$DEB_STAGE/usr/share/applications/cutcraft-pro.desktop" << 'DESKTOPFILE'
[Desktop Entry]
Name=CutCraft Pro
Comment=CapCut-Grade Multi-Track Video Editor & Live AI Studio (by @3DkenArt)
Exec=/opt/cutcraft-pro/CutCraftPro %U
Icon=cutcraft-pro
Terminal=false
Type=Application
Categories=AudioVideo;Video;AudioVideoEditing;
StartupNotify=true
DESKTOPFILE

INSTALLED_KB=$(du -sk "$DEB_STAGE/opt" | awk '{print $1}')
cat > "$DEB_STAGE/DEBIAN/control" << CONTROL
Package: cutcraft-pro
Version: 1.0.0
Section: video
Priority: optional
Architecture: amd64
Installed-Size: ${INSTALLED_KB}
Maintainer: @3DkenArt <support@cutcraft.local>
Description: CutCraft Pro — Video Editor & Live AI Studio
 Standalone browser-free multi-track video editor with live AI integration.
CONTROL

dpkg-deb --root-owner-group --build "$DEB_STAGE" "$OUT/CutCraftPro-Linux-amd64.deb"
rm -rf "$DEB_STAGE"

echo "=== 8. Packaging iOS Offline Xcode SwiftUI Project ==="
IOS_DIR="$ROOT/native-ios/CutCraftPro-iOS-Cevrimdisi-Xcode"
rm -rf "$IOS_DIR/www"
cp -r "$ROOT/dist-pwa" "$IOS_DIR/www"
mkdir -p "$IOS_DIR/Icons"
cp "$ROOT/public/icons/apple-touch-icon.png" "$IOS_DIR/Icons/cutcraft-180.png"
cp "$ROOT/public/icons/icon-512.png" "$IOS_DIR/Icons/cutcraft-512.png"
cp "$ROOT/public/icons/icon-1024.png" "$IOS_DIR/Icons/cutcraft-1024.png"
rm -f "$OUT/CutCraftPro-iOS-Cevrimdisi-Xcode.zip"
(cd "$ROOT/native-ios" && zip -qry "$OUT/CutCraftPro-iOS-Cevrimdisi-Xcode.zip" CutCraftPro-iOS-Cevrimdisi-Xcode)
cp "$ROOT/dist-single/index.html" "$OUT/CutCraft-Pro-iOS-Cevrimdisi.html"

echo "=== 9. Building Android Signed APK ==="
chmod +x "$ROOT/native-android/build-apk.sh"
"$ROOT/native-android/build-apk.sh"

ls -lh "$OUT"

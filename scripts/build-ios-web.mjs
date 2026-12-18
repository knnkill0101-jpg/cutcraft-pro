import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST_PWA = path.join(ROOT, 'dist-pwa');
const DIST_GHP = path.join(ROOT, 'dist-gh-pages');
const RELEASE_APPS = path.join(ROOT, 'release', 'apps');
const ICON_512_PATH = path.join(ROOT, 'public', 'icons', 'icon-512.png');

const LIVE_BASE_URL = 'https://knnkill0101-jpg.github.io/cutcraft-pro/';
const MOBILECONFIG_FILENAME = 'CutCraftPro-iPhone-Kur.mobileconfig';

if (!fs.existsSync(path.join(DIST_PWA, 'index.html'))) {
  throw new Error('dist-pwa/index.html not found. Run `npm run build` first.');
}
if (!fs.existsSync(ICON_512_PATH)) {
  throw new Error('public/icons/icon-512.png not found.');
}

function collectFiles(dir, baseDir = dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(full, baseDir));
    } else if (entry.isFile()) {
      const rel = path.relative(baseDir, full).split(path.sep).join('/');
      out.push(rel);
    }
  }
  return out.sort();
}

function wrapBase64(b64, lineLen = 76) {
  const lines = [];
  for (let i = 0; i < b64.length; i += lineLen) {
    lines.push(b64.slice(i, i + lineLen));
  }
  return lines.join('\n');
}

// 1. Recreate clean dist-gh-pages/ from dist-pwa/
fs.rmSync(DIST_GHP, { recursive: true, force: true });
fs.cpSync(DIST_PWA, DIST_GHP, { recursive: true });

// 2. Compute deterministic 10-char SHA-256 cache digest across built assets
const relFiles = collectFiles(DIST_PWA);
const hash = crypto.createHash('sha256');
for (const rel of relFiles) {
  hash.update(rel);
  hash.update(fs.readFileSync(path.join(DIST_PWA, rel)));
}
const digest10 = hash.digest('hex').slice(0, 10);
const cacheName = `cutcraft-v2-${digest10}`;

const precacheUrls = ['./', ...relFiles.map((f) => `./${f}`)];

// 3. Write offline-first sw.js (never intercepts .mobileconfig, ios-kur.html, or external AI origins)
const swCode = `const CACHE_NAME = '${cacheName}';
const PRECACHE_URLS = ${JSON.stringify(precacheUrls, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).catch(() => {}),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
    ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const lowerPath = url.pathname.toLowerCase();
  if (lowerPath.endsWith('.mobileconfig') || lowerPath.endsWith('/ios-kur.html')) {
    return;
  }

  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cachedIndex =
          (await cache.match('./index.html')) ||
          (await cache.match('./'));

        const networkFetch = fetch(req)
          .then((res) => {
            if (res && res.status === 200) {
              cache.put('./index.html', res.clone()).catch(() => {});
            }
            return res;
          })
          .catch(() => undefined);

        if (cachedIndex) {
          event.waitUntil(networkFetch);
          return cachedIndex;
        }
        const net = await networkFetch;
        return net || Response.error();
      })(),
    );
    return;
  }

  const isImmutableAsset =
    lowerPath.includes('/assets/') || lowerPath.includes('/icons/');

  if (isImmutableAsset) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(req);
        if (cached) return cached;
        const res = await fetch(req);
        if (res && res.status === 200) {
          cache.put(req, res.clone()).catch(() => {});
        }
        return res;
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(req, { ignoreSearch: true });
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            cache.put(req, res.clone()).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || (await networkFetch) || Response.error();
    })(),
  );
});
`;
fs.writeFileSync(path.join(DIST_GHP, 'sw.js'), swCode, 'utf8');

// 4. Generate Apple iOS .mobileconfig WebClip Configuration Profile
const iconB64 = wrapBase64(fs.readFileSync(ICON_512_PATH).toString('base64'));
const mobileconfigXml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>FullScreen</key>
      <true/>
      <key>Icon</key>
      <data>
${iconB64}
      </data>
      <key>IgnoreManifestScope</key>
      <false/>
      <key>IsRemovable</key>
      <true/>
      <key>Label</key>
      <string>CutCraft Pro</string>
      <key>PayloadDescription</key>
      <string>CutCraft Pro v1.0 — Tam Ekran Çevrimdışı Video Editörü &amp; Canlı AI Stüdyosu</string>
      <key>PayloadDisplayName</key>
      <string>CutCraft Pro</string>
      <key>PayloadIdentifier</key>
      <string>com.cutcraft.webclip.A7C4E912-3B8D-5F1A-9C2E-4D6F8A1B3C5E</string>
      <key>PayloadType</key>
      <string>com.apple.webClip.managed</string>
      <key>PayloadUUID</key>
      <string>A7C4E912-3B8D-5F1A-9C2E-4D6F8A1B3C5E</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>Precomposed</key>
      <true/>
      <key>URL</key>
      <string>${LIVE_BASE_URL}?client=iphone</string>
    </dict>
  </array>
  <key>PayloadDescription</key>
  <string>CutCraft Pro v1.0 çok katmanlı video editörü ve canlı AI stüdyosunu iPhone/iPad ana ekranına tam ekran uygulama olarak kurar (%100 cihaz içi, çevrimdışı çalışır — by @3DkenArt).</string>
  <key>PayloadDisplayName</key>
  <string>CutCraft Pro v1.0 (iPhone / iPad)</string>
  <key>PayloadIdentifier</key>
  <string>com.cutcraft.profile.D2F8B410-6E9C-5A3D-8B7F-1E3A5C7D9F20</string>
  <key>PayloadOrganization</key>
  <string>CutCraft Pro Studio (@3DkenArt)</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>D2F8B410-6E9C-5A3D-8B7F-1E3A5C7D9F20</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>
`;

fs.writeFileSync(path.join(DIST_GHP, MOBILECONFIG_FILENAME), mobileconfigXml, 'utf8');
fs.mkdirSync(RELEASE_APPS, { recursive: true });
fs.writeFileSync(path.join(RELEASE_APPS, MOBILECONFIG_FILENAME), mobileconfigXml, 'utf8');

// 5. Generate Safari 1-Tap iOS installer page (ios-kur.html)
const iosKurHtml = `<!doctype html>
<html lang="tr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#0B0D12" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="CutCraft Pro" />
    <title>CutCraft Pro v1.0 — iOS (iPhone / iPad) Tek Tıkla Kurulum</title>
    <link rel="icon" type="image/png" href="./icons/favicon-64.png" />
    <link rel="apple-touch-icon" href="./icons/apple-touch-icon.png" />
    <style>
      :root {
        --bg: #0B0D12;
        --card: #141822;
        --subtle: #1B2130;
        --ink: #F1F5F9;
        --muted: #94A3B8;
        --accent: #00E5FF;
        --accent-ink: #05111A;
        --violet: #8B5CF6;
        --border: #252E42;
        --warn-bg: rgba(245, 158, 11, 0.14);
        --warn-border: #F59E0B;
        --warn-ink: #FDE68A;
      }
      * {
        box-sizing: border-box;
      }
      body {
        margin: 0;
        min-height: 100vh;
        background: radial-gradient(circle at top, #171E2E 0%, var(--bg) 55%);
        color: var(--ink);
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif;
        line-height: 1.5;
        padding: calc(18px + env(safe-area-inset-top, 0px)) 16px calc(30px + env(safe-area-inset-bottom, 0px));
        -webkit-font-smoothing: antialiased;
      }
      .wrap {
        max-width: 560px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .card {
        background: var(--card);
        border: 1px solid var(--border);
        border-radius: 18px;
        padding: 20px;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35);
      }
      .hero {
        display: flex;
        align-items: center;
        gap: 14px;
      }
      .hero img {
        width: 68px;
        height: 68px;
        border-radius: 16px;
        border: 1px solid var(--border);
        flex-shrink: 0;
      }
      .hero h1 {
        margin: 0 0 4px;
        font-size: 20px;
        font-weight: 800;
        letter-spacing: -0.02em;
      }
      .hero p {
        margin: 0;
        font-size: 13.5px;
        color: var(--muted);
      }
      .badge-row {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 12px;
      }
      .badge {
        display: inline-block;
        padding: 4px 10px;
        border-radius: 999px;
        background: rgba(139, 92, 246, 0.16);
        border: 1px solid rgba(139, 92, 246, 0.35);
        color: #DDD6FE;
        font-size: 12px;
        font-weight: 600;
      }
      .warn-box {
        display: none;
        background: var(--warn-bg);
        border: 1.5px solid var(--warn-border);
        color: var(--warn-ink);
        border-radius: 14px;
        padding: 14px 16px;
        font-size: 13.5px;
      }
      .warn-box.show {
        display: block;
      }
      .warn-box strong {
        display: block;
        margin-bottom: 4px;
        font-size: 14px;
      }
      .btn-col {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-top: 14px;
      }
      .btn {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        width: 100%;
        padding: 14px 16px;
        border-radius: 13px;
        border: 1px solid transparent;
        font-size: 15px;
        font-weight: 700;
        text-decoration: none;
        text-align: center;
        cursor: pointer;
        transition: transform 0.08s ease, box-shadow 0.15s ease;
      }
      .btn:active {
        transform: scale(0.985);
      }
      .btn-primary {
        background: linear-gradient(135deg, var(--accent), #00B8E6);
        color: var(--accent-ink);
        box-shadow: 0 6px 20px rgba(0, 229, 255, 0.28);
      }
      .btn-secondary {
        background: var(--subtle);
        color: var(--ink);
        border-color: var(--border);
      }
      .btn-copy {
        margin-top: 8px;
        padding: 9px 12px;
        font-size: 13px;
        background: #1F2937;
        color: #FEF3C7;
        border: 1px solid var(--warn-border);
      }
      h2 {
        margin: 0 0 10px;
        font-size: 16px;
        font-weight: 800;
      }
      .steps {
        margin: 0;
        padding-left: 20px;
        display: flex;
        flex-direction: column;
        gap: 9px;
        font-size: 14px;
      }
      .steps li strong {
        color: var(--accent);
      }
      .tip {
        margin-top: 12px;
        padding: 11px 13px;
        border-radius: 12px;
        background: var(--subtle);
        border: 1px solid var(--border);
        font-size: 13px;
        color: var(--muted);
      }
      .links-grid {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 8px;
        margin-top: 8px;
      }
      .link-pill {
        display: inline-block;
        padding: 6px 11px;
        border-radius: 999px;
        background: var(--subtle);
        border: 1px solid var(--border);
        color: var(--accent);
        text-decoration: none;
        font-size: 12.5px;
        font-weight: 600;
      }
      .footer {
        text-align: center;
        font-size: 12.5px;
        color: var(--muted);
        padding-top: 4px;
      }
    </style>
  </head>
  <body>
    <main class="wrap">
      <section class="card">
        <div class="hero">
          <img src="./icons/apple-touch-icon.png" alt="CutCraft Pro" />
          <div>
            <h1>CutCraft Pro v1.0 — iOS Kurulumu</h1>
            <p>CapCut Düzeyinde Çok Katmanlı Video Editörü &amp; Canlı AI Stüdyosu</p>
          </div>
        </div>
        <div class="badge-row">
          <span class="badge">%100 Cihaz İçi</span>
          <span class="badge">Uçak Modunda Çevrimdışı</span>
          <span class="badge">Ücretsiz (Free) • @3DkenArt</span>
        </div>

        <div class="btn-col">
          <a class="btn btn-primary" href="./${MOBILECONFIG_FILENAME}">
            <span>📲 iPhone / iPad'e Tek Tıkla Kur (.mobileconfig)</span>
          </a>
          <a class="btn btn-secondary" href="./?client=iphone">
            <span>🚀 Uygulamayı Aç (Safari → Paylaş → Ana Ekrana Ekle)</span>
          </a>
        </div>
      </section>

      <section id="webview-warn" class="warn-box" role="alert">
        <strong>Google Drive veya Uygulama İçi Tarayıcıdasınız</strong>
        iPhone'un kurulum profilini başlatabilmesi için bu sayfayı <b>Safari</b> içinde açmanız gerekir. Sağ alttaki pusula/Safari simgesine dokunun veya linki kopyalayıp Safari'ye yapıştırın.
        <button id="copy-url-btn" type="button" class="btn btn-copy">📋 Kurulum Linkini Kopyala</button>
      </section>

      <section class="card">
        <h2>3 Adımda Doğrudan Ana Ekrana Kurulum</h2>
        <ol class="steps">
          <li>
            Safari'de yukarıdaki <strong>"iPhone / iPad'e Tek Tıkla Kur"</strong> butonuna dokunun ve çıkan uyarıda <strong>İzin Ver</strong> seçin.
          </li>
          <li>
            iPhone <strong>Ayarlar</strong> uygulamasını açın → en üstteki <strong>Profil İndirildi</strong> satırına dokunun → sağ üstten <strong>Yükle</strong> deyin ve cihaz parolanızı girin.
          </li>
          <li>
            Ana ekrana gelen <strong>CutCraft Pro</strong> ikonunu internet açıkken <strong>1 kez (2 saniye)</strong> açın. Service Worker tüm video editörü, efekt, LUT, ses ve Dahili Akıllı AI modüllerini cihaza önbellekler; sonrasında <strong>Uçak Modunda bile %100 çevrimdışı</strong> çalışır (bulut AI modelleri için yalnızca AI kullanırken internet gerekir).
          </li>
        </ol>
        <div class="tip">
          Alternatif olarak alttaki <b>Uygulamayı Aç</b> butonuyla CutCraft Pro'yu Safari'de açıp <b>Paylaş (kare+ok) → Ana Ekrana Ekle</b> seçeneğini de kullanabilirsiniz.
        </div>
      </section>

      <footer class="footer">
        <div>CutCraft Pro v1.0 • by @3DkenArt • Ücretsiz (Free) • Satılamaz</div>
        <div class="links-grid">
          <a class="link-pill" href="https://cardlynfcscanner.com" target="_blank" rel="noopener noreferrer">CardlyNFCScanner</a>
          <a class="link-pill" href="https://runner.cardlynfcscanner.com" target="_blank" rel="noopener noreferrer">RunnerDownloader</a>
          <a class="link-pill" href="https://buymeacoffee.com/knnkill" target="_blank" rel="noopener noreferrer">Buy Me a Coffee</a>
        </div>
      </footer>
    </main>

    <script>
      (function () {
        var ua = navigator.userAgent || '';
        var isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        var isEmbeddedOrAlt = /CriOS|FxiOS|EdgiOS|GSA|FBAN|FBAV|Instagram|Line|MicroMessenger|wv\\)/i.test(ua) ||
          (isIOS && !/Safari/i.test(ua));
        var warn = document.getElementById('webview-warn');
        if (warn && (isEmbeddedOrAlt || !/Safari/i.test(ua))) {
          warn.classList.add('show');
        }
        var copyBtn = document.getElementById('copy-url-btn');
        if (copyBtn) {
          copyBtn.addEventListener('click', function () {
            var url = window.location.href;
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(url).then(function () {
                copyBtn.textContent = '✅ Link Kopyalandı — Safari’ye Yapıştırın';
              }).catch(function () {});
            } else {
              window.prompt('Safari’de açmak için kopyalayın:', url);
            }
          });
        }
      })();
    </script>
  </body>
</html>
`;
fs.writeFileSync(path.join(DIST_GHP, 'ios-kur.html'), iosKurHtml, 'utf8');

// 6. Write .nojekyll so GitHub Pages serves everything cleanly
fs.writeFileSync(path.join(DIST_GHP, '.nojekyll'), '', 'utf8');

console.log(`Built iOS/Web GitHub Pages bundle cleanly:`);
console.log(`- Cache Name: ${cacheName} (${precacheUrls.length} precached URLs)`);
console.log(`- Output Dir: ${DIST_GHP}`);
console.log(`- MobileConfig Copy: ${path.join(RELEASE_APPS, MOBILECONFIG_FILENAME)}`);

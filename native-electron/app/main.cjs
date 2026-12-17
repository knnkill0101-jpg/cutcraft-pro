'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const https = require('node:https');
const crypto = require('node:crypto');
const { app, BrowserWindow, Menu, dialog, protocol, session, ipcMain, shell } = require('electron');

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'cutcraft',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

const WWW_ROOT = path.join(__dirname, 'www');
let mainWindow = null;
const pendingOpenFiles = [];
const saveSessions = new Map();

// Optional External AI Local Live Bridge (127.0.0.1 only, bearer-authenticated)
let bridgeServer = null;
let bridgePort = 47821;
const bridgeToken = crypto.randomBytes(12).toString('hex');
const pendingExternalAI = new Map();
let latestStateSnapshot = {};

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.ttf': 'font/ttf',
  '.wasm': 'application/wasm',
};

function guessMime(filePath) {
  return MIME_MAP[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
}

function sendFileToRenderer(filePath) {
  if (!mainWindow || mainWindow.isDestroyed()) {
    pendingOpenFiles.push(filePath);
    return;
  }
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) return;
    const data = fs.readFileSync(filePath);
    mainWindow.webContents.send('cutcraft:open-native-file', {
      name: path.basename(filePath),
      bytes: data,
    });
  } catch {
    // ignore unreadable file
  }
}

function createAppMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              {
                label: 'CutCraft Pro Hakkında (by @3DkenArt)',
                click: () => mainWindow?.webContents.send('cutcraft:open-about'),
              },
              { type: 'separator' },
              { role: 'hide', label: 'CutCraft Pro’yu Gizle' },
              { role: 'hideOthers', label: 'Diğerlerini Gizle' },
              { role: 'unhide', label: 'Tümünü Göster' },
              { type: 'separator' },
              { role: 'quit', label: 'CutCraft Pro’dan Çık' },
            ],
          },
        ]
      : []),
    {
      label: 'Dosya',
      submenu: [
        {
          label: 'Medya İçe Aktar...',
          accelerator: 'CmdOrCtrl+O',
          click: async () => {
            if (!mainWindow) return;
            const res = await dialog.showOpenDialog(mainWindow, {
              title: 'Video, Görsel, Ses veya Altyazı Seçin',
              properties: ['openFile', 'multiSelections'],
              filters: [
                {
                  name: 'Medya Dosyaları',
                  extensions: ['mp4', 'mov', 'webm', 'mkv', 'm4v', 'png', 'jpg', 'jpeg', 'webp', 'mp3', 'wav', 'm4a', 'aac', 'srt', 'vtt'],
                },
                { name: 'Tüm Dosyalar', extensions: ['*'] },
              ],
            });
            if (!res.canceled && res.filePaths.length > 0) {
              for (const fp of res.filePaths) sendFileToRenderer(fp);
            }
          },
        },
        { type: 'separator' },
        isMac ? { role: 'close', label: 'Pencereyi Kapat' } : { role: 'quit', label: 'Çıkış' },
      ],
    },
    {
      label: 'Düzenle',
      submenu: [
        { role: 'undo', label: 'Geri Al' },
        { role: 'redo', label: 'Yinele' },
        { type: 'separator' },
        { role: 'cut', label: 'Kes' },
        { role: 'copy', label: 'Kopyala' },
        { role: 'paste', label: 'Yapıştır' },
        { role: 'selectAll', label: 'Tümünü Seç' },
      ],
    },
    {
      label: 'Görünüm',
      submenu: [
        { role: 'reload', label: 'Yenile' },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Gerçek Boyut' },
        { role: 'zoomIn', label: 'Yakınlaştır' },
        { role: 'zoomOut', label: 'Uzaklaştır' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Tam Ekran' },
      ],
    },
    {
      label: 'Yardım',
      submenu: [
        {
          label: 'Hakkında & Lisans (by @3DkenArt)',
          click: () => mainWindow?.webContents.send('cutcraft:open-about'),
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createMainWindow() {
  const iconPng = path.join(WWW_ROOT, 'icons', 'icon-512.png');

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 960,
    minHeight: 620,
    title: 'CutCraft Pro — Video Editör & Canlı AI Stüdyosu',
    backgroundColor: '#090B10',
    icon: fs.existsSync(iconPng) ? iconPng : undefined,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  mainWindow.webContents.session.on('will-download', (_event, item) => {
    item.setSaveDialogOptions({
      title: 'Dışa Aktarılan Dosyayı Kaydet',
      defaultPath: path.join(app.getPath('downloads'), item.getFilename()),
    });
  });

  mainWindow.once('ready-to-show', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  mainWindow.webContents.once('did-finish-load', () => {
    while (pendingOpenFiles.length > 0) {
      const fp = pendingOpenFiles.shift();
      if (fp) sendFileToRenderer(fp);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  void mainWindow.loadURL('cutcraft://app/index.html');
}

function startExternalBridge(port) {
  stopExternalBridge();
  bridgePort = port || 47821;
  bridgeServer = http.createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    const auth = req.headers.authorization || '';
    if (auth !== `Bearer ${bridgeToken}`) {
      res.statusCode = 401;
      res.end(JSON.stringify({ ok: false, error: 'Unauthorized: invalid Bearer token' }));
      return;
    }

    if (req.method === 'GET' && req.url === '/state') {
      res.end(JSON.stringify({ ok: true, state: latestStateSnapshot }));
      return;
    }

    if (req.method === 'POST' && req.url === '/execute') {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
        if (body.length > 2 * 1024 * 1024) req.destroy();
      });
      req.on('end', () => {
        try {
          const parsed = JSON.parse(body || '{}');
          const requestId = `ext_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
          pendingExternalAI.set(requestId, (result) => {
            res.end(JSON.stringify(result));
          });
          setTimeout(() => {
            if (pendingExternalAI.has(requestId)) {
              pendingExternalAI.delete(requestId);
              res.statusCode = 504;
              res.end(JSON.stringify({ ok: false, error: 'Editor timeout' }));
            }
          }, 15000);
          mainWindow?.webContents.send('cutcraft:external-ai-cmd', { requestId, ...parsed });
        } catch (err) {
          res.statusCode = 400;
          res.end(JSON.stringify({ ok: false, error: String(err) }));
        }
      });
      return;
    }

    res.statusCode = 404;
    res.end(JSON.stringify({ ok: false, error: 'Not found' }));
  });
  bridgeServer.listen(bridgePort, '127.0.0.1');
}

function stopExternalBridge() {
  if (bridgeServer) {
    try {
      bridgeServer.close();
    } catch {
      // ignore
    }
    bridgeServer = null;
  }
}

function performNodeFetch(req) {
  return new Promise((resolve) => {
    try {
      const parsed = new URL(req.url);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        resolve({ ok: false, status: 400, body: '', error: 'Desteklenmeyen protokol' });
        return;
      }
      const mod = parsed.protocol === 'https:' ? https : http;
      const clientReq = mod.request(
        parsed,
        {
          method: req.method || 'POST',
          headers: req.headers || {},
          timeout: 45000,
        },
        (resp) => {
          const chunks = [];
          resp.on('data', (c) => chunks.push(c));
          resp.on('end', () => {
            const text = Buffer.concat(chunks).toString('utf8');
            const code = resp.statusCode || 0;
            resolve({
              ok: code >= 200 && code < 300,
              status: code,
              body: text,
              error: code >= 200 && code < 300 ? undefined : `HTTP ${code}`,
            });
          });
        }
      );
      clientReq.on('error', (err) => {
        resolve({ ok: false, status: 0, body: '', error: err.message });
      });
      clientReq.on('timeout', () => {
        clientReq.destroy();
        resolve({ ok: false, status: 408, body: '', error: 'Bağlantı zaman aşımı' });
      });
      if (req.body && req.method !== 'GET') {
        clientReq.write(req.body);
      }
      clientReq.end();
    } catch (err) {
      resolve({ ok: false, status: 0, body: '', error: String(err) });
    }
  });
}

app.on('open-file', (event, filePath) => {
  event.preventDefault();
  if (app.isReady() && mainWindow) {
    sendFileToRenderer(filePath);
  } else {
    pendingOpenFiles.push(filePath);
  }
});

if (process.platform !== 'darwin') {
  for (const arg of process.argv.slice(1)) {
    if (!arg.startsWith('-') && fs.existsSync(arg)) {
      pendingOpenFiles.push(arg);
    }
  }
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', (_event, argv) => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
    for (const arg of argv.slice(1)) {
      if (!arg.startsWith('-') && fs.existsSync(arg)) {
        sendFileToRenderer(arg);
      }
    }
  });

  app.whenReady().then(() => {
    // Renderer session stays strictly offline/sandboxed; AI API calls go cleanly through user-triggered IPC cutcraft:ai-fetch
    session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
      const u = details.url || '';
      if (
        u.startsWith('cutcraft://') ||
        u.startsWith('blob:') ||
        u.startsWith('data:') ||
        u.startsWith('devtools://')
      ) {
        callback({ cancel: false });
      } else {
        callback({ cancel: true });
      }
    });

    protocol.handle('cutcraft', (request) => {
      try {
        const parsed = new URL(request.url);
        let rel = decodeURIComponent(parsed.pathname || '/index.html');
        if (rel === '/' || rel === '') rel = '/index.html';
        const resolved = path.normalize(path.join(WWW_ROOT, rel));
        if (!resolved.startsWith(WWW_ROOT) || !fs.existsSync(resolved)) {
          return new Response('Not Found', { status: 404 });
        }
        const data = fs.readFileSync(resolved);
        return new Response(data, {
          status: 200,
          headers: {
            'Content-Type': guessMime(resolved),
            'Cache-Control': 'no-store',
          },
        });
      } catch {
        return new Response('Internal Error', { status: 500 });
      }
    });

    ipcMain.handle('cutcraft:open-external', async (_evt, url) => {
      if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
        await shell.openExternal(url);
        return true;
      }
      return false;
    });

    ipcMain.handle('cutcraft:save-begin', async (_evt, { filename }) => {
      if (!mainWindow) return null;
      const res = await dialog.showSaveDialog(mainWindow, {
        title: 'Videoyu / Dosyayı Kaydet',
        defaultPath: path.join(app.getPath('downloads'), filename || 'CutCraft_Video.mp4'),
      });
      if (res.canceled || !res.filePath) return null;
      const sessionId = `sv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const fd = fs.openSync(res.filePath, 'w');
      saveSessions.set(sessionId, { fd, filePath: res.filePath });
      return { sessionId };
    });

    ipcMain.handle('cutcraft:save-chunk', async (_evt, { sessionId, chunkBase64 }) => {
      const sess = saveSessions.get(sessionId);
      if (!sess) return false;
      const buf = Buffer.from(chunkBase64, 'base64');
      fs.writeSync(sess.fd, buf);
      return true;
    });

    ipcMain.handle('cutcraft:save-finish', async (_evt, { sessionId }) => {
      const sess = saveSessions.get(sessionId);
      if (!sess) return { ok: false };
      fs.closeSync(sess.fd);
      saveSessions.delete(sessionId);
      return { ok: true, path: sess.filePath };
    });

    ipcMain.handle('cutcraft:save-small', async (_evt, { bytes, filename }) => {
      if (!mainWindow) return false;
      const res = await dialog.showSaveDialog(mainWindow, {
        title: 'Dosyayı Kaydet',
        defaultPath: path.join(app.getPath('downloads'), filename || 'cutcraft_export'),
      });
      if (res.canceled || !res.filePath) return false;
      fs.writeFileSync(res.filePath, Buffer.from(bytes));
      return true;
    });

    ipcMain.handle('cutcraft:ai-fetch', async (_evt, req) => performNodeFetch(req));

    ipcMain.handle('cutcraft:bridge-status', async () => ({
      running: Boolean(bridgeServer),
      port: bridgePort,
      token: bridgeToken,
      url: `http://127.0.0.1:${bridgePort}`,
    }));

    ipcMain.handle('cutcraft:bridge-toggle', async (_evt, { enabled, port }) => {
      if (enabled) startExternalBridge(port || 47821);
      else stopExternalBridge();
      return {
        running: Boolean(bridgeServer),
        port: bridgePort,
        token: bridgeToken,
        url: `http://127.0.0.1:${bridgePort}`,
      };
    });

    ipcMain.on('cutcraft:external-ai-result', (_evt, { requestId, ok, data }) => {
      const cb = pendingExternalAI.get(requestId);
      if (cb) {
        pendingExternalAI.delete(requestId);
        cb({ ok, data });
      }
    });

    ipcMain.on('cutcraft:bridge-snapshot', (_evt, snap) => {
      latestStateSnapshot = snap || {};
    });

    createAppMenu();
    createMainWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
    });
  });

  app.on('window-all-closed', () => {
    stopExternalBridge();
    if (process.platform !== 'darwin') app.quit();
  });
}

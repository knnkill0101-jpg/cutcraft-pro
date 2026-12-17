'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('CutCraftDesktop', {
  isDesktop: true,
  platform: process.platform,
  openExternalUrl: (url) => ipcRenderer.invoke('cutcraft:open-external', url),
  pickSaveBegin: (filename, mime) => ipcRenderer.invoke('cutcraft:save-begin', { filename, mime }),
  pickSaveChunk: (sessionId, chunkBase64) => ipcRenderer.invoke('cutcraft:save-chunk', { sessionId, chunkBase64 }),
  pickSaveFinish: (sessionId) => ipcRenderer.invoke('cutcraft:save-finish', { sessionId }),
  saveSmallFile: (bytes, filename) => ipcRenderer.invoke('cutcraft:save-small', { bytes, filename }),
  aiFetch: (req) => ipcRenderer.invoke('cutcraft:ai-fetch', req),
  getBridgeStatus: () => ipcRenderer.invoke('cutcraft:bridge-status'),
  setBridgeEnabled: (enabled, port) => ipcRenderer.invoke('cutcraft:bridge-toggle', { enabled, port }),
  onOpenNativeFile: (cb) => {
    ipcRenderer.on('cutcraft:open-native-file', (_event, payload) => cb(payload));
  },
  onOpenAboutModal: (cb) => {
    ipcRenderer.on('cutcraft:open-about', () => cb());
  },
  onExternalAICommand: (cb) => {
    ipcRenderer.on('cutcraft:external-ai-cmd', (_event, payload) => cb(payload));
  },
  sendExternalAIResult: (requestId, ok, data) => {
    ipcRenderer.send('cutcraft:external-ai-result', { requestId, ok, data });
  },
  pushBridgeStateSnapshot: (snapshot) => {
    ipcRenderer.send('cutcraft:bridge-snapshot', snapshot);
  },
});

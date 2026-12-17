import type { MediaAsset, ProjectMeta, ProjectState } from '../types/editor';
import { uid } from './Keyframes';
import { analyzeMediaWaveform, defaultWaveform } from './AudioEngine';

const DB_NAME = 'cutcraft_pro_db_v1';
const STORE_PROJECTS = 'projects';
const STORE_BLOBS = 'media_blobs';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: 'meta.id' });
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveProjectToStore(project: ProjectState): Promise<void> {
  try {
    const db = await openDb();
    const cleanAssets = project.assets.map((a) => ({
      ...a,
      objectUrl: a.objectUrl.startsWith('data:') ? a.objectUrl : '',
      blobData: undefined,
    }));

    const tx = db.transaction([STORE_PROJECTS, STORE_BLOBS], 'readwrite');
    const pStore = tx.objectStore(STORE_PROJECTS);
    const bStore = tx.objectStore(STORE_BLOBS);

    const serialized: ProjectState = {
      ...project,
      meta: { ...project.meta, updatedAt: Date.now() },
      assets: cleanAssets,
    };
    pStore.put(serialized);

    for (const a of project.assets) {
      if (a.blobData) {
        bStore.put(a.blobData, a.id);
      }
    }
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    // Graceful fallback in private browsing / restricted storage
  }
}

export async function listProjectsFromStore(): Promise<ProjectMeta[]> {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_PROJECTS, 'readonly');
    const store = tx.objectStore(STORE_PROJECTS);
    const all: ProjectState[] = await new Promise((resolve) => {
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as ProjectState[]) || []);
      req.onerror = () => resolve([]);
    });
    db.close();
    return all
      .map((p) => p.meta)
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch {
    return [];
  }
}

export async function loadProjectFromStore(projectId: string): Promise<ProjectState | null> {
  try {
    const db = await openDb();
    const tx = db.transaction([STORE_PROJECTS, STORE_BLOBS], 'readonly');
    const pStore = tx.objectStore(STORE_PROJECTS);
    const bStore = tx.objectStore(STORE_BLOBS);
    const proj: ProjectState | undefined = await new Promise((resolve) => {
      const req = pStore.get(projectId);
      req.onsuccess = () => resolve(req.result as ProjectState | undefined);
      req.onerror = () => resolve(undefined);
    });
    if (!proj) {
      db.close();
      return null;
    }

    for (const asset of proj.assets) {
      if (!asset.isSample || asset.kind === 'audio') {
        const blob: Blob | undefined = await new Promise((resolve) => {
          const req = bStore.get(asset.id);
          req.onsuccess = () => resolve(req.result as Blob | undefined);
          req.onerror = () => resolve(undefined);
        });
        if (blob) {
          asset.blobData = blob;
          asset.objectUrl = URL.createObjectURL(blob);
        }
      }
    }
    db.close();
    return proj;
  } catch {
    return null;
  }
}

export async function deleteProjectFromStore(projectId: string): Promise<void> {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_PROJECTS, 'readwrite');
    tx.objectStore(STORE_PROJECTS).delete(projectId);
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    // ignore
  }
}

/**
 * Imports a user File / Blob (video, image, audio) and extracts thumbnails, resolution, duration & waveform.
 */
export async function importMediaFile(file: File | { name: string; bytes: Uint8Array }): Promise<MediaAsset> {
  const name = file.name;
  const blob =
    file instanceof File
      ? file
      : new Blob([new Uint8Array(file.bytes)], { type: guessMimeFromName(name) });
  const mime = blob.type || guessMimeFromName(name);
  const ext = name.toLowerCase().split('.').pop() || '';
  const isImage = mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'svg'].includes(ext);
  const isAudio = mime.startsWith('audio/') || ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'flac'].includes(ext);
  const kind: MediaAsset['kind'] = isImage ? 'image' : isAudio ? 'audio' : 'video';

  const objectUrl = URL.createObjectURL(blob);

  if (kind === 'image') {
    const dims = await new Promise<{ w: number; h: number; thumb: string }>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = 160;
        c.height = 90;
        const ctx = c.getContext('2d')!;
        ctx.drawImage(img, 0, 0, 160, 90);
        resolve({ w: img.naturalWidth || 1080, h: img.naturalHeight || 1080, thumb: c.toDataURL('image/jpeg', 0.72) });
      };
      img.onerror = () => resolve({ w: 1080, h: 1080, thumb: '' });
      img.src = objectUrl;
    });
    return {
      id: uid('asset'),
      name,
      kind: 'image',
      mime,
      duration: 5.0,
      width: dims.w,
      height: dims.h,
      sizeBytes: blob.size,
      objectUrl,
      thumbnails: dims.thumb ? [dims.thumb] : [],
      waveform: [],
      blobData: blob,
    };
  }

  if (kind === 'audio') {
    const { waveform, duration } = await analyzeMediaWaveform(blob, 100);
    const finalDur = duration > 0 ? duration : await probeAudioDuration(objectUrl);
    return {
      id: uid('asset'),
      name,
      kind: 'audio',
      mime,
      duration: Math.max(0.5, finalDur || 5),
      width: 0,
      height: 0,
      sizeBytes: blob.size,
      objectUrl,
      thumbnails: [],
      waveform: waveform.length ? waveform : defaultWaveform(80),
      blobData: blob,
    };
  }

  // Video probe + thumbnail strip
  const probe = await probeVideoMetadataAndThumbs(objectUrl);
  const audioCheck = await analyzeMediaWaveform(blob, 90);
  return {
    id: uid('asset'),
    name,
    kind: 'video',
    mime,
    duration: Math.max(0.5, probe.duration || audioCheck.duration || 5),
    width: probe.w || 1280,
    height: probe.h || 720,
    sizeBytes: blob.size,
    objectUrl,
    thumbnails: probe.thumbs,
    waveform: audioCheck.waveform.length ? audioCheck.waveform : defaultWaveform(70),
    blobData: blob,
  };
}

function guessMimeFromName(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith('.mp4') || lower.endsWith('.m4v')) return 'video/mp4';
  if (lower.endsWith('.mov')) return 'video/quicktime';
  if (lower.endsWith('.webm')) return 'video/webm';
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.m4a')) return 'audio/mp4';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'application/octet-stream';
}

function probeAudioDuration(url: string): Promise<number> {
  return new Promise((resolve) => {
    const a = document.createElement('audio');
    a.preload = 'metadata';
    a.onloadedmetadata = () => resolve(Number.isFinite(a.duration) ? a.duration : 5);
    a.onerror = () => resolve(5);
    a.src = url;
  });
}

function probeVideoMetadataAndThumbs(url: string): Promise<{ duration: number; w: number; h: number; thumbs: string[] }> {
  return new Promise((resolve) => {
    const v = document.createElement('video');
    v.preload = 'auto';
    v.muted = true;
    v.playsInline = true;
    v.src = url;
    let settled = false;

    const done = (duration: number, w: number, h: number, thumbs: string[]) => {
      if (settled) return;
      settled = true;
      resolve({ duration, w, h, thumbs });
    };

    const timer = setTimeout(() => done(5, 1280, 720, []), 3500);

    v.onloadedmetadata = async () => {
      const dur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 5;
      const vw = v.videoWidth || 1280;
      const vh = v.videoHeight || 720;
      const thumbs: string[] = [];
      const c = document.createElement('canvas');
      c.width = 160;
      c.height = 90;
      const ctx = c.getContext('2d');
      if (ctx) {
        const count = 4;
        for (let i = 0; i < count; i++) {
          const targetT = Math.min(dur - 0.05, (i + 0.2) * (dur / count));
          await new Promise<void>((res) => {
            const onSeek = () => res();
            v.addEventListener('seeked', onSeek, { once: true });
            try {
              v.currentTime = Math.max(0, targetT);
            } catch {
              res();
            }
            setTimeout(res, 400);
          });
          try {
            ctx.drawImage(v, 0, 0, 160, 90);
            thumbs.push(c.toDataURL('image/jpeg', 0.7));
          } catch {
            // ignore
          }
        }
      }
      clearTimeout(timer);
      done(dur, vw, vh, thumbs);
    };

    v.onerror = () => {
      clearTimeout(timer);
      done(5, 1280, 720, []);
    };
  });
}

export async function exportPortableProjectJson(project: ProjectState): Promise<Blob> {
  const assetsOut = await Promise.all(
    project.assets.map(async (a) => {
      let embeddedDataUrl = '';
      if (a.blobData && a.blobData.size <= 15 * 1024 * 1024) {
        embeddedDataUrl = await new Promise<string>((resolve) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ''));
          r.onerror = () => resolve('');
          r.readAsDataURL(a.blobData!);
        });
      } else if (a.objectUrl.startsWith('data:')) {
        embeddedDataUrl = a.objectUrl;
      }
      return {
        ...a,
        objectUrl: embeddedDataUrl,
        blobData: undefined,
      };
    })
  );
  const payload = JSON.stringify({ format: 'cutcraft-project-v1', project: { ...project, assets: assetsOut } }, null, 2);
  return new Blob([payload], { type: 'application/json' });
}

export async function importPortableProjectJson(rawText: string): Promise<ProjectState> {
  const parsed = JSON.parse(rawText) as { project?: ProjectState } & Partial<ProjectState>;
  const proj = (parsed.project || parsed) as ProjectState;
  if (!proj || !Array.isArray(proj.tracks) || !Array.isArray(proj.clips)) {
    throw new Error('Geçersiz CutCraft proje dosyası');
  }
  for (const a of proj.assets) {
    if (a.objectUrl && a.objectUrl.startsWith('data:')) {
      const res = await fetch(a.objectUrl);
      const blob = await res.blob();
      a.blobData = blob;
      a.objectUrl = URL.createObjectURL(blob);
    }
  }
  proj.meta.id = uid('proj');
  proj.meta.updatedAt = Date.now();
  return proj;
}

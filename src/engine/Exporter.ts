import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import type { ProjectState } from '../types/editor';
import { getResolutionForAspect, VideoCompositor } from './Compositor';
import { computeSourceTimeForClip } from './SpeedEngine';
import { encodePcmToWavBlob } from './AudioEngine';
import { exportClipsToSrt } from './TextAndStickers';

export interface ExportOptions {
  resolution: '480p' | '720p' | '1080p' | '2k' | '4k';
  fps: 24 | 30 | 50 | 60;
  bitrateMbps: number;
  format: 'mp4' | 'webm' | 'wav' | 'png' | 'srt';
  currentTime?: number;
  onProgress?: (pct: number, stage: string, etaSec: number) => void;
  abortSignal?: { cancelled: boolean };
}

export interface ExportResult {
  blob: Blob;
  filename: string;
  mime: string;
  durationSec: number;
}

export function computeProjectDuration(project: ProjectState): number {
  let maxT = 0;
  for (const c of project.clips) {
    const end = c.startTime + c.duration;
    if (end > maxT) maxT = end;
  }
  return Math.max(0.5, maxT);
}

/**
 * Exports project to real MP4 (WebCodecs VideoEncoder + mp4-muxer), fallback MediaRecorder WebM/MP4,
 * WAV audio mixdown, PNG snapshot, or SRT subtitles.
 */
export async function exportProject(
  project: ProjectState,
  compositor: VideoCompositor,
  opts: ExportOptions
): Promise<ExportResult> {
  const safeName = (project.meta.name || 'CutCraft_Video').replace(/[^\w\u00C0-\u024F-]+/g, '_');

  if (opts.format === 'srt') {
    const srt = exportClipsToSrt(project.clips, false);
    return {
      blob: new Blob([srt], { type: 'text/plain;charset=utf-8' }),
      filename: `${safeName}.srt`,
      mime: 'text/plain',
      durationSec: 0,
    };
  }

  if (opts.format === 'png') {
    const { w, h } = getResolutionForAspect(project.meta.aspectRatio, opts.resolution);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    const t = opts.currentTime ?? 0;
    await compositor.seekAllForExportFrame(project, t);
    compositor.renderFrame(ctx, project, t, { w, h, showGizmos: false });
    const blob = await new Promise<Blob>((resolve) =>
      canvas.toBlob((b) => resolve(b || new Blob()), 'image/png')
    );
    return {
      blob,
      filename: `${safeName}_frame.png`,
      mime: 'image/png',
      durationSec: 0,
    };
  }

  const totalDur = computeProjectDuration(project);
  if (opts.format === 'wav') {
    opts.onProgress?.(10, 'Ses kanalları birleştiriliyor...', 2);
    const wavBlob = await renderAudioMixdownWav(project, totalDur, 44100);
    opts.onProgress?.(100, 'Tamamlandı', 0);
    return {
      blob: wavBlob,
      filename: `${safeName}_audio.wav`,
      mime: 'audio/wav',
      durationSec: totalDur,
    };
  }

  const { w, h } = getResolutionForAspect(project.meta.aspectRatio, opts.resolution);

  // Try deterministic hardware-accelerated WebCodecs MP4 first
  if (opts.format === 'mp4' && typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined') {
    try {
      return await exportWithWebCodecsMp4(project, compositor, w, h, totalDur, safeName, opts);
    } catch {
      // Fall through cleanly to MediaRecorder export
    }
  }

  // Fallback: Canvas.captureStream + MediaRecorder
  return await exportWithMediaRecorder(project, compositor, w, h, totalDur, safeName, opts);
}

async function exportWithWebCodecsMp4(
  project: ProjectState,
  compositor: VideoCompositor,
  w: number,
  h: number,
  totalDur: number,
  safeName: string,
  opts: ExportOptions
): Promise<ExportResult> {
  const fps = opts.fps || 30;
  const bitrate = Math.max(1_000_000, Math.round((opts.bitrateMbps || 8) * 1_000_000));

  const codecCandidates = ['avc1.640028', 'avc1.4d002a', 'avc1.42001f'];
  let chosenCodec = '';
  for (const c of codecCandidates) {
    const sup = await VideoEncoder.isConfigSupported({
      codec: c,
      width: w,
      height: h,
      bitrate,
      framerate: fps,
    });
    if (sup.supported) {
      chosenCodec = c;
      break;
    }
  }
  if (!chosenCodec) {
    throw new Error('H.264 VideoEncoder not supported');
  }

  // Pre-mix audio PCM if AudioEncoder supports AAC
  let pcmAudio: Float32Array | null = null;
  let audioSupported = false;
  const audioSampleRate = 44100;
  if (typeof AudioEncoder !== 'undefined' && typeof AudioData !== 'undefined') {
    try {
      const aSup = await AudioEncoder.isConfigSupported({
        codec: 'mp4a.40.2',
        numberOfChannels: 1,
        sampleRate: audioSampleRate,
        bitrate: 128000,
      });
      if (aSup.supported) {
        pcmAudio = await renderAudioMixdownPcm(project, totalDur, audioSampleRate);
        audioSupported = pcmAudio.length > 0;
      }
    } catch {
      audioSupported = false;
    }
  }

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: { codec: 'avc', width: w, height: h },
    audio: audioSupported ? { codec: 'aac', numberOfChannels: 1, sampleRate: audioSampleRate } : undefined,
    fastStart: 'in-memory',
  });

  const vEnc = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => {
      throw e;
    },
  });
  vEnc.configure({
    codec: chosenCodec,
    width: w,
    height: h,
    bitrate,
    framerate: fps,
  });

  if (audioSupported && pcmAudio) {
    const aEnc = new AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: () => undefined,
    });
    aEnc.configure({
      codec: 'mp4a.40.2',
      numberOfChannels: 1,
      sampleRate: audioSampleRate,
      bitrate: 128000,
    });
    const chunkSize = 4096;
    for (let off = 0; off < pcmAudio.length; off += chunkSize) {
      const slice = pcmAudio.subarray(off, Math.min(pcmAudio.length, off + chunkSize));
      const tsUs = Math.round((off / audioSampleRate) * 1_000_000);
      const ad = new AudioData({
        format: 'f32',
        sampleRate: audioSampleRate,
        numberOfFrames: slice.length,
        numberOfChannels: 1,
        timestamp: tsUs,
        data: new Float32Array(slice),
      });
      aEnc.encode(ad);
      ad.close();
    }
    await aEnc.flush();
    aEnc.close();
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const totalFrames = Math.max(1, Math.ceil(totalDur * fps));
  const startedAt = performance.now();

  for (let i = 0; i < totalFrames; i++) {
    if (opts.abortSignal?.cancelled) {
      vEnc.close();
      throw new Error('EXPORT_CANCELLED');
    }
    const t = i / fps;
    await compositor.seekAllForExportFrame(project, t);
    compositor.renderFrame(ctx, project, t, { w, h, showGizmos: false });

    const frame = new VideoFrame(canvas, {
      timestamp: Math.round((i / fps) * 1_000_000),
      duration: Math.round(1_000_000 / fps),
    });
    vEnc.encode(frame, { keyFrame: i % fps === 0 });
    frame.close();

    if (vEnc.encodeQueueSize > 8) {
      await new Promise((r) => setTimeout(r, 4));
    }

    if (i % 3 === 0 || i === totalFrames - 1) {
      const pct = Math.round(((i + 1) / totalFrames) * 95);
      const elapsed = (performance.now() - startedAt) / 1000;
      const eta = i > 0 ? Math.max(0, (elapsed / (i + 1)) * (totalFrames - i - 1)) : 0;
      opts.onProgress?.(pct, `MP4 kare işleniyor (${i + 1}/${totalFrames})`, Math.round(eta));
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  opts.onProgress?.(97, 'MP4 dosyası mühürleniyor...', 1);
  await vEnc.flush();
  vEnc.close();
  muxer.finalize();

  const blob = new Blob([target.buffer], { type: 'video/mp4' });
  opts.onProgress?.(100, 'Tamamlandı', 0);
  return {
    blob,
    filename: `${safeName}.mp4`,
    mime: 'video/mp4',
    durationSec: totalDur,
  };
}

async function exportWithMediaRecorder(
  project: ProjectState,
  compositor: VideoCompositor,
  w: number,
  h: number,
  totalDur: number,
  safeName: string,
  opts: ExportOptions
): Promise<ExportResult> {
  const fps = Math.min(30, opts.fps || 30);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const mimeCandidates =
    opts.format === 'mp4'
      ? ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8', 'video/webm']
      : ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8', 'video/webm'];
  const chosenMime = mimeCandidates.find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) || 'video/webm';
  const ext = chosenMime.includes('mp4') ? 'mp4' : 'webm';

  const stream = canvas.captureStream(fps);
  const chunks: Blob[] = [];
  const recorder = new MediaRecorder(stream, {
    mimeType: chosenMime,
    videoBitsPerSecond: Math.max(1_000_000, Math.round((opts.bitrateMbps || 6) * 1_000_000)),
  });
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopped = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });

  recorder.start(100);
  const frameStepMs = Math.max(16, Math.round(1000 / fps));
  const startedAt = performance.now();

  while (true) {
    if (opts.abortSignal?.cancelled) {
      recorder.stop();
      throw new Error('EXPORT_CANCELLED');
    }
    const elapsedSec = (performance.now() - startedAt) / 1000;
    const t = Math.min(totalDur, elapsedSec);
    compositor.renderFrame(ctx, project, t, { w, h, showGizmos: false });
    const pct = Math.min(96, Math.round((t / Math.max(0.1, totalDur)) * 96));
    const eta = Math.max(0, Math.ceil(totalDur - t));
    opts.onProgress?.(pct, `Video kaydediliyor (${t.toFixed(1)}s / ${totalDur.toFixed(1)}s)`, eta);
    if (elapsedSec >= totalDur) break;
    await new Promise((r) => setTimeout(r, frameStepMs));
  }

  recorder.stop();
  await stopped;

  const blob = new Blob(chunks, { type: chosenMime });
  opts.onProgress?.(100, 'Tamamlandı', 0);
  return {
    blob,
    filename: `${safeName}.${ext}`,
    mime: chosenMime,
    durationSec: totalDur,
  };
}

async function renderAudioMixdownPcm(project: ProjectState, totalDur: number, sampleRate: number): Promise<Float32Array> {
  const totalSamples = Math.max(1, Math.ceil(totalDur * sampleRate));
  const mix = new Float32Array(totalSamples);
  const trackMap = new Map(project.tracks.map((t) => [t.id, t]));
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return mix;
  const decCtx = new AudioCtx();

  for (const clip of project.clips) {
    if (!clip.assetId || clip.muted) continue;
    const track = trackMap.get(clip.trackId);
    if (track?.muted) continue;
    const asset = project.assets.find((a) => a.id === clip.assetId);
    if (!asset || !asset.blobData) continue;

    try {
      const buf = await asset.blobData.arrayBuffer();
      const decoded = await decCtx.decodeAudioData(buf.slice(0));
      const ch = decoded.getChannelData(0);
      const startIdx = Math.max(0, Math.floor(clip.startTime * sampleRate));
      const endIdx = Math.min(totalSamples, Math.floor((clip.startTime + clip.duration) * sampleRate));
      for (let outIdx = startIdx; outIdx < endIdx; outIdx++) {
        const localTime = (outIdx - startIdx) / sampleRate;
        const srcTime = computeSourceTimeForClip(clip, localTime, decoded.duration);
        const srcSample = Math.floor(srcTime * decoded.sampleRate);
        if (srcSample >= 0 && srcSample < ch.length) {
          let gain = clip.volume;
          if (clip.fadeIn > 0 && localTime < clip.fadeIn) gain *= localTime / clip.fadeIn;
          if (clip.fadeOut > 0 && clip.duration - localTime < clip.fadeOut) gain *= (clip.duration - localTime) / clip.fadeOut;
          mix[outIdx] = Math.max(-0.98, Math.min(0.98, mix[outIdx] + ch[srcSample] * gain));
        }
      }
    } catch {
      // skip undecodable media
    }
  }

  void decCtx.close();
  return mix;
}

async function renderAudioMixdownWav(project: ProjectState, totalDur: number, sampleRate: number): Promise<Blob> {
  const pcm = await renderAudioMixdownPcm(project, totalDur, sampleRate);
  return encodePcmToWavBlob(pcm, sampleRate);
}

/**
 * Chunked Cross-Platform Native File Save Bridge:
 * Works safely for large MP4/WAV/Project exports on macOS, Windows, Linux, Android, iOS, and Browser.
 */
export async function saveExportedBlob(
  blob: Blob,
  filename: string,
  mime: string,
  shareOnMobile = false
): Promise<boolean> {
  const CHUNK_BYTES = 512 * 1024; // 512 KB base64-safe chunks

  // 1. Desktop Electron Native Save Dialog
  if (window.CutCraftDesktop?.isDesktop) {
    const begin = await window.CutCraftDesktop.pickSaveBegin(filename, mime);
    if (!begin) return false;
    const total = blob.size;
    for (let off = 0; off < total; off += CHUNK_BYTES) {
      const buf = new Uint8Array(await blob.slice(off, Math.min(total, off + CHUNK_BYTES)).arrayBuffer());
      const b64 = uint8ToBase64(buf);
      const ok = await window.CutCraftDesktop.pickSaveChunk(begin.sessionId, b64);
      if (!ok) return false;
    }
    const res = await window.CutCraftDesktop.pickSaveFinish(begin.sessionId);
    return !!res?.ok;
  }

  // 2. Android Native MediaStore.Downloads / Share Sheet
  if (window.CutCraftAndroid?.saveFileBegin && window.CutCraftAndroid.saveFileChunk && window.CutCraftAndroid.saveFileFinish) {
    const sessionId = window.CutCraftAndroid.saveFileBegin(filename, mime || 'video/mp4');
    if (sessionId) {
      const total = blob.size;
      for (let off = 0; off < total; off += CHUNK_BYTES) {
        const buf = new Uint8Array(await blob.slice(off, Math.min(total, off + CHUNK_BYTES)).arrayBuffer());
        window.CutCraftAndroid.saveFileChunk(sessionId, uint8ToBase64(buf));
      }
      return window.CutCraftAndroid.saveFileFinish(sessionId, shareOnMobile);
    }
  }

  // 3. iOS SwiftUI WKWebView Bridge (Save to Files / Photos / Share)
  if (window.webkit?.messageHandlers?.cutcraftFile) {
    const transferId = `ios_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const total = blob.size;
    const totalChunks = Math.max(1, Math.ceil(total / CHUNK_BYTES));
    for (let idx = 0; idx < totalChunks; idx++) {
      const start = idx * CHUNK_BYTES;
      const buf = new Uint8Array(await blob.slice(start, Math.min(total, start + CHUNK_BYTES)).arrayBuffer());
      window.webkit.messageHandlers.cutcraftFile.postMessage({
        action: 'chunk',
        transferId,
        filename,
        mime,
        index: idx,
        totalChunks,
        base64: uint8ToBase64(buf),
      });
    }
    return true;
  }

  // 4. Browser / Standalone HTML fallback download
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1500);
  return true;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let bin = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    const sub = bytes.subarray(i, Math.min(bytes.length, i + step));
    bin += String.fromCharCode(...sub);
  }
  return btoa(bin);
}

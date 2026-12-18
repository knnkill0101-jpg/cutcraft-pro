import type { MediaAsset, ProjectState } from '../types/editor';
import { createBaseClip, createDefaultTracks, uid } from './Keyframes';
import { synthesizePresetWav } from './AudioEngine';
import { defaultTextStyle, buildKaraokeWords } from './TextAndStickers';

/**
 * Generates vibrant procedural demo images/canvases and audio tracks 100% offline
 * so users can immediately test editing, effects, keyframes, export & AI live control.
 */
export function renderDemoSceneToCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: string,
  timeSec: number
): void {
  const t = timeSec;
  ctx.save();

  if (theme === 'cyber_city') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#070b1a');
    g.addColorStop(0.55, '#19103c');
    g.addColorStop(1, '#09182c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Neon sun
    const sunR = Math.min(w, h) * 0.22;
    const sunG = ctx.createLinearGradient(0, h * 0.2, 0, h * 0.55);
    sunG.addColorStop(0, '#ffbe0b');
    sunG.addColorStop(0.5, '#ff006e');
    sunG.addColorStop(1, '#7c5cff');
    ctx.fillStyle = sunG;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.42, sunR, 0, Math.PI * 2);
    ctx.fill();

    // Horizon perspective grid
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.45)';
    ctx.lineWidth = Math.max(1.5, w * 0.002);
    const horizon = h * 0.62;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + i * w * 0.04, horizon);
      ctx.lineTo(w * 0.5 + i * w * 0.22, h);
      ctx.stroke();
    }
    const scroll = (t * 0.8) % 1;
    for (let r = 0; r < 10; r++) {
      const f = Math.pow((r + scroll) / 10, 2);
      const y = horizon + f * (h - horizon);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Skyline silhouettes
    ctx.fillStyle = '#070a14';
    const bars = 18;
    for (let i = 0; i < bars; i++) {
      const bw = w / bars;
      const bh = (0.08 + ((i * 37) % 11) * 0.018) * h;
      ctx.fillRect(i * bw, horizon - bh, bw * 0.9, bh);
      // Glowing windows
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,229,255,0.65)' : 'rgba(255,0,127,0.6)';
      ctx.fillRect(i * bw + bw * 0.2, horizon - bh + 12, bw * 0.16, 8);
      ctx.fillStyle = '#070a14';
    }

    // Floating holographic orb
    const ox = w * (0.5 + 0.25 * Math.sin(t * 1.4));
    const oy = h * (0.38 + 0.08 * Math.cos(t * 2.1));
    const orbG = ctx.createRadialGradient(ox, oy, 2, ox, oy, w * 0.11);
    orbG.addColorStop(0, '#ffffff');
    orbG.addColorStop(0.25, '#00e5ff');
    orbG.addColorStop(1, 'rgba(0,229,255,0)');
    ctx.fillStyle = orbG;
    ctx.beginPath();
    ctx.arc(ox, oy, w * 0.11, 0, Math.PI * 2);
    ctx.fill();
  } else if (theme === 'sunset_ocean') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1d2b64');
    g.addColorStop(0.42, '#f86d70');
    g.addColorStop(0.62, '#ffbe76');
    g.addColorStop(1, '#0c2461');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Sun reflection
    ctx.fillStyle = 'rgba(255,245,200,0.88)';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.48, Math.min(w, h) * 0.13, 0, Math.PI * 2);
    ctx.fill();

    // Animated ocean waves
    for (let layer = 0; layer < 5; layer++) {
      ctx.fillStyle = `rgba(12, 36, 97, ${(0.25 + layer * 0.14).toFixed(2)})`;
      ctx.beginPath();
      const baseY = h * (0.58 + layer * 0.075);
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 24) {
        const y = baseY + Math.sin(x * 0.015 + t * (1.8 + layer * 0.4) + layer) * h * 0.018;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }
  } else if (theme === 'gaming_arena') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#14081f');
    g.addColorStop(0.55, '#2b0f3e');
    g.addColorStop(1, '#091124');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Hexagon battle floor lines
    ctx.strokeStyle = 'rgba(255, 59, 107, 0.35)';
    ctx.lineWidth = Math.max(1.5, w * 0.0025);
    const shift = (t * 60) % 64;
    for (let y = h * 0.55; y < h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let x = -shift; x < w + 64; x += 64) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + (x - w * 0.5) * 0.4, h * 0.55);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    // Rotating energy reticle
    ctx.save();
    ctx.translate(w * 0.5, h * 0.42);
    ctx.rotate(t * 0.9);
    const r = Math.min(w, h) * 0.22;
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = Math.max(3, w * 0.004);
    ctx.setLineDash([r * 0.45, r * 0.2]);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ff3b6b';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (theme === 'space_galaxy') {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
    g.addColorStop(0, '#3b0764');
    g.addColorStop(0.45, '#1e1b4b');
    g.addColorStop(1, '#020617');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Starfield parallax
    for (let i = 0; i < 65; i++) {
      const sx = (((Math.sin(i * 91.7) * 43758.5) % 1 + 1) % 1) * w;
      const sy = (((Math.cos(i * 47.3) * 23421.1 + t * 0.08 * (1 + (i % 3))) % 1 + 1) % 1) * h;
      const sr = (1 + (i % 3) * 1.1) * (w / 1080);
      ctx.fillStyle = i % 5 === 0 ? '#00e5ff' : '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(1, sr), 0, Math.PI * 2);
      ctx.fill();
    }
    // Glowing planet ring
    ctx.save();
    ctx.translate(w * 0.5, h * 0.46);
    const pg = ctx.createRadialGradient(-20, -20, 4, 0, 0, Math.min(w, h) * 0.16);
    pg.addColorStop(0, '#38bdf8');
    pg.addColorStop(0.7, '#7c3aed');
    pg.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(0, 0, Math.min(w, h) * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(-0.28 + Math.sin(t * 0.6) * 0.05);
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.75)';
    ctx.lineWidth = Math.max(3, w * 0.005);
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.min(w, h) * 0.28, Math.min(w, h) * 0.065, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (theme === 'golden_mountains') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0f172a');
    g.addColorStop(0.42, '#f97316');
    g.addColorStop(0.68, '#fde047');
    g.addColorStop(1, '#451a03');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const sx = w * 0.5;
    const sy = h * (0.42 - Math.sin(t * 0.3) * 0.02);
    ctx.fillStyle = 'rgba(255, 251, 235, 0.9)';
    ctx.beginPath();
    ctx.arc(sx, sy, Math.min(w, h) * 0.12, 0, Math.PI * 2);
    ctx.fill();
    // Parallax mountain ridges
    const ridges = [
      { y: 0.56, col: '#7c2d12', spd: 12 },
      { y: 0.66, col: '#431407', spd: 20 },
      { y: 0.78, col: '#1c0a00', spd: 30 },
    ];
    ridges.forEach((rg, idx) => {
      ctx.fillStyle = rg.col;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w + 40; x += 40) {
        const py = h * rg.y - Math.abs(Math.sin(x * 0.008 + idx * 1.4 + t * 0.08 * (idx + 1))) * h * 0.14;
        ctx.lineTo(x, py);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    });
  } else {
    // Studio Motion Abstract ('neon_studio')
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#0b1020');
    g.addColorStop(0.5, '#13243e');
    g.addColorStop(1, '#1d1136');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 6; i++) {
      const ang = t * (0.5 + i * 0.12) + i;
      const cx = w * (0.5 + 0.3 * Math.cos(ang));
      const cy = h * (0.5 + 0.25 * Math.sin(ang * 1.3));
      const r = Math.min(w, h) * (0.12 + (i % 3) * 0.07);
      const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      const c = i % 2 === 0 ? 'rgba(0,229,255,0.42)' : 'rgba(124,92,255,0.42)';
      rg.addColorStop(0, c);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center geometric subject card
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(Math.sin(t * 0.9) * 0.08);
    ctx.strokeStyle = 'rgba(0,229,255,0.8)';
    ctx.lineWidth = Math.max(3, w * 0.004);
    ctx.beginPath();
    ctx.roundRect(-w * 0.16, -h * 0.18, w * 0.32, h * 0.36, 20);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export interface StockPresetDef {
  id: string;
  nameTr: string;
  kind: 'video' | 'image';
  sampleTheme?: string;
  duration: number;
  swatch: string;
}

export const STOCK_PRESETS: StockPresetDef[] = [
  { id: 'stk_cyber', nameTr: 'Siber Şehir Döngü', kind: 'video', sampleTheme: 'cyber_city', duration: 5, swatch: 'linear-gradient(135deg,#00e5ff,#7c5cff)' },
  { id: 'stk_gaming', nameTr: 'Oyun Arenası HUD', kind: 'video', sampleTheme: 'gaming_arena', duration: 5, swatch: 'linear-gradient(135deg,#ff3b6b,#7c3aed)' },
  { id: 'stk_space', nameTr: 'Uzay & Gezegen', kind: 'video', sampleTheme: 'space_galaxy', duration: 5, swatch: 'linear-gradient(135deg,#38bdf8,#3b0764)' },
  { id: 'stk_mountain', nameTr: 'Altın Dağlar', kind: 'video', sampleTheme: 'golden_mountains', duration: 5, swatch: 'linear-gradient(135deg,#f97316,#fde047)' },
  { id: 'stk_ocean', nameTr: 'Gün Batımı Okyanus', kind: 'video', sampleTheme: 'sunset_ocean', duration: 5, swatch: 'linear-gradient(135deg,#f86d70,#1d2b64)' },
  { id: 'stk_neon', nameTr: 'Neon Stüdyo', kind: 'video', sampleTheme: 'neon_studio', duration: 4, swatch: 'linear-gradient(135deg,#00e5ff,#1d1136)' },
  { id: 'stk_chroma', nameTr: 'Yeşil Ekran Rozet', kind: 'image', duration: 4, swatch: 'linear-gradient(135deg,#00d246,#00e5ff)' },
];

export function createStockMediaAsset(stockId: string): MediaAsset {
  const def = STOCK_PRESETS.find((s) => s.id === stockId) || STOCK_PRESETS[0];
  if (def.kind === 'image') {
    const url = createGreenScreenSampleDataUrl();
    return {
      id: uid('asset'),
      name: def.nameTr,
      kind: 'image',
      mime: 'image/png',
      duration: def.duration,
      width: 360,
      height: 360,
      sizeBytes: url.length,
      objectUrl: url,
      thumbnails: [url],
      waveform: [],
      isSample: true,
    };
  }
  return {
    id: uid('asset'),
    name: def.nameTr,
    kind: 'video',
    mime: 'video/procedural',
    duration: def.duration,
    width: 1280,
    height: 720,
    sizeBytes: 0,
    objectUrl: '',
    thumbnails: createThumbnailForTheme(def.sampleTheme || 'cyber_city'),
    waveform: [],
    isSample: true,
    sampleTheme: def.sampleTheme || 'cyber_city',
  };
}

export function createThumbnailForTheme(theme: string): string[] {
  const thumbs: string[] = [];
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 90;
  const ctx = c.getContext('2d');
  if (!ctx) return thumbs;
  for (let i = 0; i < 4; i++) {
    renderDemoSceneToCanvas(ctx, 160, 90, theme, i * 1.2);
    thumbs.push(c.toDataURL('image/jpeg', 0.72));
  }
  return thumbs;
}

export function createGreenScreenSampleDataUrl(): string {
  const c = document.createElement('canvas');
  c.width = 360;
  c.height = 360;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#00d246';
  ctx.fillRect(0, 0, 360, 360);
  // Crisp subject badge in center
  const grad = ctx.createLinearGradient(90, 90, 270, 270);
  grad.addColorStop(0, '#00e5ff');
  grad.addColorStop(1, '#7c5cff');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(180, 165, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PRO', 180, 179);
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.roundRect(80, 270, 200, 46, 23);
  ctx.fill();
  ctx.fillStyle = '#00e5ff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('CHROMA DEMO', 180, 300);
  return c.toDataURL('image/png');
}

export function createDemoProject(): ProjectState {
  const tracks = createDefaultTracks();

  const cyberAsset: MediaAsset = {
    id: uid('asset'),
    name: 'Siber Şehir (Demo 5s)',
    kind: 'video',
    mime: 'video/procedural',
    duration: 5.0,
    width: 1280,
    height: 720,
    sizeBytes: 0,
    objectUrl: '',
    thumbnails: createThumbnailForTheme('cyber_city'),
    waveform: [],
    isSample: true,
    sampleTheme: 'cyber_city',
  };

  const oceanAsset: MediaAsset = {
    id: uid('asset'),
    name: 'Gün Batımı Okyanus (Demo 5s)',
    kind: 'video',
    mime: 'video/procedural',
    duration: 5.0,
    width: 1280,
    height: 720,
    sizeBytes: 0,
    objectUrl: '',
    thumbnails: createThumbnailForTheme('sunset_ocean'),
    waveform: [],
    isSample: true,
    sampleTheme: 'sunset_ocean',
  };

  const studioAsset: MediaAsset = {
    id: uid('asset'),
    name: 'Neon Stüdyo (Demo 4s)',
    kind: 'video',
    mime: 'video/procedural',
    duration: 4.0,
    width: 1280,
    height: 720,
    sizeBytes: 0,
    objectUrl: '',
    thumbnails: createThumbnailForTheme('neon_studio'),
    waveform: [],
    isSample: true,
    sampleTheme: 'neon_studio',
  };

  const chromaDataUrl = createGreenScreenSampleDataUrl();
  const chromaAsset: MediaAsset = {
    id: uid('asset'),
    name: 'Yeşil Ekran Rozet (Chroma)',
    kind: 'image',
    mime: 'image/png',
    duration: 4.0,
    width: 360,
    height: 360,
    sizeBytes: chromaDataUrl.length,
    objectUrl: chromaDataUrl,
    thumbnails: [chromaDataUrl],
    waveform: [],
    isSample: true,
  };

  const synthBeat = synthesizePresetWav('lofi_beat');
  const beatUrl = URL.createObjectURL(synthBeat.blob);
  const audioAsset: MediaAsset = {
    id: uid('asset'),
    name: 'Lo-Fi Chill Beat (Demo)',
    kind: 'audio',
    mime: 'audio/wav',
    duration: synthBeat.duration,
    width: 0,
    height: 0,
    sizeBytes: synthBeat.blob.size,
    objectUrl: beatUrl,
    thumbnails: [],
    waveform: synthBeat.waveform,
    isSample: true,
    blobData: synthBeat.blob,
  };

  const c1 = createBaseClip({
    trackId: 'track_video',
    assetId: cyberAsset.id,
    type: 'video',
    name: 'Siber Şehir',
    startTime: 0,
    duration: 4.5,
    sourceDuration: 5.0,
    transitionOut: { id: 'whip_left', duration: 0.6 },
  });

  const c2 = createBaseClip({
    trackId: 'track_video',
    assetId: oceanAsset.id,
    type: 'video',
    name: 'Gün Batımı',
    startTime: 4.5,
    duration: 4.5,
    sourceDuration: 5.0,
    transitionIn: { id: 'whip_left', duration: 0.6 },
    filter: { id: 'golden_hour', intensity: 80 },
  });

  const c3 = createBaseClip({
    trackId: 'track_video',
    assetId: studioAsset.id,
    type: 'video',
    name: 'Neon Final',
    startTime: 9.0,
    duration: 3.5,
    sourceDuration: 4.0,
    transitionIn: { id: 'iris_circle', duration: 0.7 },
  });

  const titleStyle = defaultTextStyle('CUTCRAFT PRO');
  titleStyle.fontSize = 72;
  titleStyle.color = '#ffffff';
  titleStyle.glowColor = '#00e5ff';
  titleStyle.glowSize = 18;
  titleStyle.karaokeMode = true;
  titleStyle.karaokeWords = buildKaraokeWords('CUTCRAFT PRO', 3.5);

  const t1 = createBaseClip({
    trackId: 'track_text',
    type: 'text',
    name: 'CUTCRAFT PRO',
    startTime: 0.3,
    duration: 3.5,
    animationIn: { id: 'pop_up', duration: 0.5 },
    animationOut: { id: 'fade_out', duration: 0.4 },
    textStyle: titleStyle,
  });
  t1.transform.y = -0.26;

  const subStyle = defaultTextStyle('Yapay Zeka ile Canlı Video Kurgu');
  subStyle.fontSize = 44;
  subStyle.bgColor = '#000000';
  subStyle.bgOpacity = 0.65;
  subStyle.bgRadius = 14;
  subStyle.bgPadding = 14;
  subStyle.karaokeMode = true;
  subStyle.karaokeWords = buildKaraokeWords('Yapay Zeka ile Canlı Video Kurgu', 4.0);

  const t2 = createBaseClip({
    trackId: 'track_text',
    type: 'text',
    name: 'Altyazı Demo',
    startTime: 4.8,
    duration: 4.0,
    animationIn: { id: 'slide_up', duration: 0.45 },
    textStyle: subStyle,
  });
  t2.transform.y = 0.33;

  const a1 = createBaseClip({
    trackId: 'track_audio',
    assetId: audioAsset.id,
    type: 'audio',
    name: 'Lo-Fi Chill Beat',
    startTime: 0,
    duration: 10.0,
    sourceDuration: 10.0,
    volume: 0.85,
    fadeIn: 0.5,
    fadeOut: 1.0,
  });

  return {
    meta: {
      id: uid('proj'),
      name: 'Demo Proje — CutCraft Studio',
      aspectRatio: '16:9',
      fps: 30,
      resolution: '1080p',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      thumbnail: cyberAsset.thumbnails[0],
    },
    background: {
      mode: 'solid',
      color1: '#05070b',
      color2: '#131b2e',
      blurAmount: 24,
      patternId: 'dots',
    },
    tracks,
    clips: [c1, c2, c3, t1, t2, a1],
    assets: [cyberAsset, oceanAsset, studioAsset, chromaAsset, audioAsset],
    markers: [
      { id: uid('mk'), time: 2.0, label: 'Beat 1', color: '#00e5ff', isBeat: true },
      { id: uid('mk'), time: 4.5, label: 'Geçiş', color: '#ffbe0b' },
      { id: uid('mk'), time: 9.0, label: 'Final', color: '#7c5cff', isBeat: true },
    ],
    snapEnabled: true,
    rippleEnabled: false,
    magneticEnabled: true,
    zoomPxPerSec: 85,
  };
}

import type {
  AILiveState,
  AspectRatio,
  Clip,
  MediaAsset,
  ProjectState,
} from '../types/editor';
import { getClipMaskAt, getClipTransformAt } from './Keyframes';
import { computeSourceTimeForClip, getInstantSpeedAtClipTime } from './SpeedEngine';
import { applyPostColorOverlays, buildCssFilterString } from './ColorEngine';
import { applyVideoEffects } from './EffectsEngine';
import { renderTransition } from './TransitionsEngine';
import { applyChromaAndLumaKey, applyMaskToCanvas } from './ChromaAndMask';
import { evaluateClipAnimation } from './AnimationsEngine';
import { renderStickerClip, renderTextClip } from './TextAndStickers';
import { renderDemoSceneToCanvas } from './SampleMediaGenerator';
import { LiveAudioMixer } from './AudioEngine';

export interface GizmoBox {
  clipId: string;
  cx: number;
  cy: number;
  halfW: number;
  halfH: number;
  rotationRad: number;
}

export function getResolutionForAspect(
  aspect: AspectRatio,
  preset: '480p' | '720p' | '1080p' | '2k' | '4k' = '1080p'
): { w: number; h: number } {
  const shortSide =
    preset === '480p'
      ? 480
      : preset === '720p'
        ? 720
        : preset === '2k'
          ? 1440
          : preset === '4k'
            ? 2160
            : 1080;

  let rw = 16;
  let rh = 9;
  switch (aspect) {
    case '9:16':
      rw = 9;
      rh = 16;
      break;
    case '1:1':
      rw = 1;
      rh = 1;
      break;
    case '4:5':
      rw = 4;
      rh = 5;
      break;
    case '4:3':
      rw = 4;
      rh = 3;
      break;
    case '21:9':
      rw = 21;
      rh = 9;
      break;
    default:
      rw = 16;
      rh = 9;
      break;
  }

  if (rw >= rh) {
    const h = shortSide;
    const w = Math.round((h * rw) / rh / 2) * 2;
    return { w, h };
  }
  const w = shortSide;
  const h = Math.round((w * rh) / rw / 2) * 2;
  return { w, h };
}

export class VideoCompositor {
  private mediaElements = new Map<string, HTMLVideoElement | HTMLImageElement | HTMLAudioElement>();
  private clipBufA: HTMLCanvasElement = document.createElement('canvas');
  private clipBufB: HTMLCanvasElement = document.createElement('canvas');
  private transPrevBuf: HTMLCanvasElement = document.createElement('canvas');
  private transNextBuf: HTMLCanvasElement = document.createElement('canvas');
  private blurThumbBuf: HTMLCanvasElement = document.createElement('canvas');
  public audioMixer = new LiveAudioMixer();
  public lastGizmos: GizmoBox[] = [];

  syncAssets(assets: MediaAsset[]): void {
    const validIds = new Set(assets.map((a) => a.id));
    for (const [id, el] of this.mediaElements.entries()) {
      if (!validIds.has(id)) {
        if (el instanceof HTMLMediaElement) {
          el.pause();
          el.src = '';
        }
        this.mediaElements.delete(id);
      }
    }

    for (const asset of assets) {
      if (asset.isSample && asset.kind === 'video') continue; // procedural demo canvas
      if (this.mediaElements.has(asset.id)) continue;
      if (!asset.objectUrl) continue;

      if (asset.kind === 'video') {
        const v = document.createElement('video');
        v.src = asset.objectUrl;
        v.playsInline = true;
        v.setAttribute('playsinline', '');
        v.setAttribute('webkit-playsinline', '');
        v.preload = 'auto';
        v.crossOrigin = 'anonymous';
        v.muted = true; // Audio routed cleanly via WebAudio or unmuted per playback rules
        this.mediaElements.set(asset.id, v);
      } else if (asset.kind === 'image') {
        const img = new Image();
        img.src = asset.objectUrl;
        img.crossOrigin = 'anonymous';
        this.mediaElements.set(asset.id, img);
      } else if (asset.kind === 'audio') {
        const a = document.createElement('audio');
        a.src = asset.objectUrl;
        a.preload = 'auto';
        a.crossOrigin = 'anonymous';
        this.mediaElements.set(asset.id, a);
        this.audioMixer.attachMediaElement(asset.id, a);
      }
    }
  }

  getMediaElement(assetId: string): HTMLVideoElement | HTMLImageElement | HTMLAudioElement | undefined {
    return this.mediaElements.get(assetId);
  }

  /**
   * Synchronizes HTMLMediaElement playback / seeking cleanly for real-time preview or deterministic export.
   */
  syncPlaybackMedia(project: ProjectState, currentTime: number, playing: boolean): void {
    const activeAudioIds = new Set<string>();
    const trackMap = new Map(project.tracks.map((t) => [t.id, t]));

    for (const clip of project.clips) {
      if (!clip.assetId) continue;
      const track = trackMap.get(clip.trackId);
      const asset = project.assets.find((a) => a.id === clip.assetId);
      if (!asset || (asset.isSample && asset.kind === 'video')) continue;

      const el = this.mediaElements.get(asset.id);
      if (!(el instanceof HTMLMediaElement)) continue;

      const inRange = currentTime >= clip.startTime && currentTime < clip.startTime + clip.duration;
      if (!inRange) continue;

      const localTime = currentTime - clip.startTime;
      const targetSrcTime = computeSourceTimeForClip(clip, localTime, asset.duration);

      if (asset.kind === 'audio' || (asset.kind === 'video' && !clip.muted && !(track?.muted))) {
        activeAudioIds.add(asset.id);
        if (el instanceof HTMLVideoElement) {
          if (!this.audioMixer.ensureContext()) {
            el.muted = clip.muted || !!track?.muted;
          } else {
            this.audioMixer.attachMediaElement(asset.id, el);
            el.muted = false;
          }
        }
        this.audioMixer.updateClipAudio(clip, asset, localTime, playing, !!track?.muted);
      }

      if (playing && !clip.frozen && !clip.reversed) {
        const rate = Math.max(0.25, Math.min(4, getInstantSpeedAtClipTime(clip, localTime)));
        if (Math.abs(el.playbackRate - rate) > 0.08) {
          try {
            el.playbackRate = rate;
          } catch {
            // ignore unsupported rate
          }
        }
        if (Math.abs(el.currentTime - targetSrcTime) > 0.35 && el.readyState >= 1) {
          el.currentTime = targetSrcTime;
        }
        if (el.paused) {
          void el.play().catch(() => undefined);
        }
      } else {
        if (!el.paused) el.pause();
        if (Math.abs(el.currentTime - targetSrcTime) > 0.04 && el.readyState >= 1) {
          el.currentTime = targetSrcTime;
        }
      }
    }

    if (!playing) {
      for (const el of this.mediaElements.values()) {
        if (el instanceof HTMLMediaElement && !el.paused) {
          el.pause();
        }
      }
    }
    this.audioMixer.muteUnused(activeAudioIds);
  }

  /**
   * Seeks every active video element deterministically and awaits seeked for frame-accurate MP4 export.
   */
  async seekAllForExportFrame(project: ProjectState, currentTime: number): Promise<void> {
    const promises: Promise<void>[] = [];
    for (const clip of project.clips) {
      if (!clip.assetId || clip.type === 'audio') continue;
      const inRange = currentTime >= clip.startTime - 0.05 && currentTime <= clip.startTime + clip.duration + 0.05;
      if (!inRange) continue;
      const asset = project.assets.find((a) => a.id === clip.assetId);
      if (!asset || asset.isSample) continue;
      const el = this.mediaElements.get(asset.id);
      if (el instanceof HTMLVideoElement && el.readyState >= 1) {
        const localTime = Math.max(0, Math.min(clip.duration, currentTime - clip.startTime));
        const target = computeSourceTimeForClip(clip, localTime, asset.duration);
        if (Math.abs(el.currentTime - target) > 0.025) {
          promises.push(
            new Promise<void>((resolve) => {
              let done = false;
              const finish = () => {
                if (done) return;
                done = true;
                el.removeEventListener('seeked', finish);
                resolve();
              };
              el.addEventListener('seeked', finish, { once: true });
              el.currentTime = target;
              setTimeout(finish, 90);
            })
          );
        }
      }
    }
    if (promises.length > 0) await Promise.all(promises);
  }

  renderFrame(
    ctx: CanvasRenderingContext2D,
    project: ProjectState,
    currentTime: number,
    options: {
      w: number;
      h: number;
      selectedClipId?: string | null;
      showGizmos?: boolean;
      aiLiveState?: AILiveState | null;
    }
  ): void {
    const { w, h, selectedClipId, showGizmos = false, aiLiveState = null } = options;
    this.lastGizmos = [];

    // 1. Paint Canvas Background
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    const bg = project.background;
    if (bg.mode === 'gradient') {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, bg.color1 || '#0b0f19');
      g.addColorStop(1, bg.color2 || '#1b1035');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (bg.mode === 'pattern') {
      ctx.fillStyle = bg.color1 || '#0b0d14';
      ctx.fillRect(0, 0, w, h);
      const pid = bg.patternId || 'dots';
      if (pid === 'grid') {
        ctx.strokeStyle = 'rgba(0, 229, 255, 0.14)';
        ctx.lineWidth = Math.max(1, w * 0.0015);
        const step = Math.max(24, Math.round(w / 22));
        for (let x = 0; x < w; x += step) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
        }
        for (let y = 0; y < h; y += step) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }
      } else if (pid === 'stripes') {
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        const step = Math.max(18, Math.round(w / 24));
        for (let x = -h; x < w + h; x += step * 2) {
          ctx.beginPath();
          ctx.moveTo(x, 0); ctx.lineTo(x + step, 0); ctx.lineTo(x + step + h, h); ctx.lineTo(x + h, h);
          ctx.closePath(); ctx.fill();
        }
      } else if (pid === 'neon') {
        const g = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.05, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
        g.addColorStop(0, bg.color2 || '#1b1035');
        g.addColorStop(1, '#05070b');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(0,229,255,0.28)';
        ctx.lineWidth = Math.max(3, w * 0.004);
        ctx.strokeRect(w * 0.03, h * 0.03, w * 0.94, h * 0.94);
      } else if (pid === 'vignette') {
        const g = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.2, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
        g.addColorStop(0, bg.color2 || '#1f2937');
        g.addColorStop(1, '#020408');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      } else if (pid === 'film') {
        ctx.fillStyle = '#090b10';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        const step = Math.max(24, Math.round(h / 18));
        for (let y = 10; y < h; y += step) {
          ctx.fillRect(w * 0.02, y, w * 0.025, step * 0.55);
          ctx.fillRect(w * 0.955, y, w * 0.025, step * 0.55);
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        const step = Math.max(18, Math.round(w / 28));
        for (let y = step / 2; y < h; y += step) {
          for (let x = step / 2; x < w; x += step) {
            ctx.beginPath();
            ctx.arc(x, y, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    } else {
      ctx.fillStyle = bg.color1 || '#05070b';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();

    // 2. Explicit visual Z-order: video (bottom) -> overlay -> sticker -> text -> effect/adjustment (top)
    const LAYER_RANK: Record<string, number> = { video: 0, overlay: 1, sticker: 2, text: 3, effect: 4 };
    const tracksSorted = [...project.tracks].sort((a, b) => {
      const ra = LAYER_RANK[a.type] ?? 2;
      const rb = LAYER_RANK[b.type] ?? 2;
      return ra !== rb ? ra - rb : a.order - b.order;
    });
    const trackMap = new Map(project.tracks.map((t) => [t.id, t]));

    for (const track of tracksSorted) {
      if (track.hidden || track.type === 'audio') continue;

      if (track.type === 'effect') {
        // Apply global track-level effects & Adjustment Layers
        const activeFxClips = project.clips.filter(
          (c) => c.trackId === track.id && c.visible !== false && currentTime >= c.startTime && currentTime < c.startTime + c.duration
        );
        for (const fxClip of activeFxClips) {
          const cssAdj = buildCssFilterString(fxClip.colorAdjust, fxClip.filter.id, fxClip.filter.intensity);
          if (cssAdj !== 'none' || fxClip.type === 'adjustment') {
            this.prepareBuffer(this.clipBufA, w, h);
            this.clipBufA.getContext('2d')!.drawImage(ctx.canvas, 0, 0, w, h);
            ctx.save();
            ctx.clearRect(0, 0, w, h);
            if (cssAdj !== 'none') ctx.filter = cssAdj;
            ctx.drawImage(this.clipBufA, 0, 0, w, h);
            ctx.filter = 'none';
            ctx.restore();
          }
          if (fxClip.effects.length > 0) {
            applyVideoEffects(ctx, w, h, fxClip.effects, currentTime);
          }
          if (fxClip.filter.id !== 'none' || fxClip.type === 'adjustment') {
            applyPostColorOverlays(ctx, w, h, fxClip);
          }
        }
        continue;
      }

      const trackClips = project.clips
        .filter((c) => c.trackId === track.id && c.visible !== false)
        .sort((a, b) => a.startTime - b.startTime);

      // Handle clips with transitions on main video/overlay track
      const handledIds = new Set<string>();

      for (let i = 0; i < trackClips.length; i++) {
        const clip = trackClips[i];
        if (handledIds.has(clip.id)) continue;

        const nextClip = trackClips[i + 1];
        // Check active transition seam between clip and nextClip
        if (
          nextClip &&
          Math.abs(clip.startTime + clip.duration - nextClip.startTime) < 0.08 &&
          (clip.transitionOut || nextClip.transitionIn)
        ) {
          const trans = nextClip.transitionIn || clip.transitionOut!;
          const half = Math.min(trans.duration / 2, clip.duration * 0.45, nextClip.duration * 0.45);
          const seam = nextClip.startTime;
          if (currentTime >= seam - half && currentTime <= seam + half) {
            handledIds.add(clip.id);
            handledIds.add(nextClip.id);
            const p = (currentTime - (seam - half)) / Math.max(0.001, half * 2);

            this.prepareBuffer(this.transPrevBuf, w, h);
            this.prepareBuffer(this.transNextBuf, w, h);
            const pCtx = this.transPrevBuf.getContext('2d')!;
            const nCtx = this.transNextBuf.getContext('2d')!;
            pCtx.clearRect(0, 0, w, h);
            nCtx.clearRect(0, 0, w, h);

            this.renderClipToCanvas(pCtx, project, clip, Math.min(clip.duration, currentTime - clip.startTime), w, h);
            this.renderClipToCanvas(nCtx, project, nextClip, Math.max(0, currentTime - nextClip.startTime), w, h);

            const tBuf = this.prepareBuffer(this.clipBufA, w, h);
            const tCtx = tBuf.getContext('2d')!;
            renderTransition(tCtx, this.transPrevBuf, this.transNextBuf, w, h, trans.id, p);
            ctx.drawImage(tBuf, 0, 0);
            continue;
          }
        }

        if (currentTime >= clip.startTime && currentTime < clip.startTime + clip.duration) {
          const localTime = currentTime - clip.startTime;
          const gizmo = this.renderClipComposite(ctx, project, clip, localTime, w, h, track.type === 'video');
          if (gizmo) this.lastGizmos.push(gizmo);
        }
      }
    }

    // 3. Draw Selection Gizmo Handles (never shown during export)
    if (showGizmos && selectedClipId) {
      const selClip = project.clips.find((c) => c.id === selectedClipId);
      const selTrack = selClip ? trackMap.get(selClip.trackId) : undefined;
      if (selClip && selTrack && !selTrack.hidden && currentTime >= selClip.startTime && currentTime < selClip.startTime + selClip.duration) {
        const g = this.lastGizmos.find((item) => item.clipId === selectedClipId);
        if (g) {
          this.drawSelectionGizmo(ctx, g);
        }
      }
    }

    // 4. Draw Live AI Visual Tracking Overlay (Canlı Takip) when AI agent is actively editing!
    if (aiLiveState && aiLiveState.running && aiLiveState.highlightClipId) {
      const targetGizmo = this.lastGizmos.find((g) => g.clipId === aiLiveState.highlightClipId);
      this.drawAILiveTrackingOverlay(ctx, w, h, targetGizmo || null, aiLiveState.highlightBadge);
    }
  }

  private prepareBuffer(canvas: HTMLCanvasElement, w: number, h: number): HTMLCanvasElement {
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return canvas;
  }

  private renderClipToCanvas(
    targetCtx: CanvasRenderingContext2D,
    project: ProjectState,
    clip: Clip,
    localTime: number,
    w: number,
    h: number
  ): void {
    this.renderClipComposite(targetCtx, project, clip, localTime, w, h, true);
  }

  private renderClipComposite(
    destCtx: CanvasRenderingContext2D,
    project: ProjectState,
    clip: Clip,
    localTime: number,
    w: number,
    h: number,
    isMainVideo: boolean
  ): GizmoBox | null {
    const tr = getClipTransformAt(clip, localTime);
    const mask = getClipMaskAt(clip, localTime);

    const buf = this.prepareBuffer(this.clipBufB, w, h);
    const bctx = buf.getContext('2d')!;
    bctx.clearRect(0, 0, w, h);

    let boxW = w * 0.65;
    let boxH = h * 0.65;

    if (clip.type === 'text') {
      bctx.save();
      bctx.translate(w / 2, h / 2);
      renderTextClip(bctx, clip, w, h, localTime);
      bctx.restore();
      boxW = Math.min(w * 0.85, Math.max(w * 0.35, (clip.textStyle?.text.length || 6) * (h / 1080) * 32));
      boxH = Math.max(h * 0.16, ((clip.textStyle?.text.split('\n').length || 1) * (clip.textStyle?.fontSize || 54) * 1.45 * h) / 1080);
    } else if (clip.type === 'sticker') {
      bctx.save();
      bctx.translate(w / 2, h / 2);
      renderStickerClip(bctx, clip, w, h);
      bctx.restore();
      boxW = Math.min(w, h) * 0.36;
      boxH = boxW;
    } else if (clip.assetId) {
      const asset = project.assets.find((a) => a.id === clip.assetId);
      if (!asset) return null;

      bctx.save();
      const cssFilter = buildCssFilterString(clip.colorAdjust, clip.filter.id, clip.filter.intensity);
      if (cssFilter !== 'none') bctx.filter = cssFilter;

      if (asset.isSample && asset.kind === 'video') {
        const srcTime = computeSourceTimeForClip(clip, localTime, asset.duration);
        const crop = tr.crop;
        const hasCrop = crop.left > 0.001 || crop.top > 0.001 || crop.right > 0.001 || crop.bottom > 0.001;
        if (hasCrop) {
          this.prepareBuffer(this.clipBufA, w, h);
          const aCtx = this.clipBufA.getContext('2d')!;
          aCtx.clearRect(0, 0, w, h);
          renderDemoSceneToCanvas(aCtx, w, h, asset.sampleTheme || 'cyber_city', srcTime);
          const sx = w * crop.left;
          const sy = h * crop.top;
          const cw = Math.max(1, w * (1 - crop.left - crop.right));
          const ch = Math.max(1, h * (1 - crop.top - crop.bottom));
          const fitRatio = Math.min(w / cw, h / ch);
          const scaleFactor = isMainVideo ? fitRatio : fitRatio * 0.55;
          const dw = cw * scaleFactor;
          const dh = ch * scaleFactor;
          boxW = dw;
          boxH = dh;
          bctx.drawImage(this.clipBufA, sx, sy, cw, ch, (w - dw) / 2, (h - dh) / 2, dw, dh);
        } else {
          renderDemoSceneToCanvas(bctx, w, h, asset.sampleTheme || 'cyber_city', srcTime);
          boxW = isMainVideo ? w : w * 0.55;
          boxH = isMainVideo ? h : h * 0.55;
          if (!isMainVideo) {
            // Re-render scaled PIP procedural scene neatly centered
            this.prepareBuffer(this.clipBufA, w, h);
            this.clipBufA.getContext('2d')!.drawImage(buf, 0, 0, w, h);
            bctx.clearRect(0, 0, w, h);
            bctx.drawImage(this.clipBufA, (w - boxW) / 2, (h - boxH) / 2, boxW, boxH);
          }
        }
      } else {
        const el = this.mediaElements.get(asset.id);
        let sw = 0;
        let sh = 0;
        if (el instanceof HTMLVideoElement && el.readyState >= 2) {
          sw = el.videoWidth;
          sh = el.videoHeight;
        } else if (el instanceof HTMLImageElement && el.complete && el.naturalWidth > 0) {
          sw = el.naturalWidth;
          sh = el.naturalHeight;
        }

        if (sw > 0 && sh > 0 && el && !(el instanceof HTMLAudioElement)) {
          const crop = tr.crop;
          const sx = sw * crop.left;
          const sy = sh * crop.top;
          const cw = Math.max(1, sw * (1 - crop.left - crop.right));
          const ch = Math.max(1, sh * (1 - crop.top - crop.bottom));
          const fitRatio = Math.min(w / cw, h / ch);
          const scaleFactor = isMainVideo ? fitRatio : fitRatio * 0.55;
          const dw = cw * scaleFactor;
          const dh = ch * scaleFactor;
          boxW = dw;
          boxH = dh;
          bctx.drawImage(el, sx, sy, cw, ch, (w - dw) / 2, (h - dh) / 2, dw, dh);
        }
      }

      bctx.filter = 'none';
      bctx.restore();

      // Fast downscaled blur background fill mode when main video leaves backdrop visible
      const scaledW = boxW * Math.abs(tr.scaleX);
      const scaledH = boxH * Math.abs(tr.uniformScale ? tr.scaleX : tr.scaleY);
      if (isMainVideo && project.background.mode === 'blur' && (scaledW < w - 4 || scaledH < h - 4 || Math.abs(tr.x) > 0.01 || Math.abs(tr.y) > 0.01)) {
        this.prepareBuffer(this.blurThumbBuf, 96, 96);
        const btCtx = this.blurThumbBuf.getContext('2d')!;
        btCtx.clearRect(0, 0, 96, 96);
        btCtx.save();
        const blurPx = Math.max(2, Math.round((project.background.blurAmount || 24) * 0.35));
        btCtx.filter = `blur(${blurPx}px) brightness(0.72)`;
        btCtx.drawImage(buf, 0, 0, 96, 96);
        btCtx.restore();
        destCtx.save();
        destCtx.drawImage(this.blurThumbBuf, -w * 0.14, -h * 0.14, w * 1.28, h * 1.28);
        destCtx.restore();
      }

      // Color overlays (temperature, tint, fade, vignette, grain, selective HSL)
      applyPostColorOverlays(bctx, w, h, clip);

      // Clip-level Video Effects
      if (clip.effects.length > 0) {
        applyVideoEffects(bctx, w, h, clip.effects, localTime + clip.startTime);
      }

      // Chroma / Luma Key
      if (clip.chromaKey.enabled || clip.lumaKey.enabled) {
        applyChromaAndLumaKey(buf, clip.chromaKey, clip.lumaKey);
      }

      // Mask
      if (mask.type !== 'none') {
        applyMaskToCanvas(buf, mask);
      }
    }

    // Apply Keyframed Transform + CapCut Clip Animations onto destCtx
    const anim = clip.type !== 'text' ? evaluateClipAnimation(clip, localTime) : null;
    const cx = w * (0.5 + tr.x + (anim?.dx ?? 0));
    const cy = h * (0.5 + tr.y + (anim?.dy ?? 0));
    const finalScaleX = tr.scaleX * (anim?.scaleX ?? 1);
    const finalScaleY = (tr.uniformScale ? tr.scaleX : tr.scaleY) * (anim?.scaleY ?? 1);
    const sx = (tr.flipH ? -1 : 1) * finalScaleX;
    const sy = (tr.flipV ? -1 : 1) * finalScaleY;
    const rotRad = ((tr.rotation + (anim?.rotation ?? 0)) * Math.PI) / 180;

    destCtx.save();
    destCtx.globalCompositeOperation = clip.blendMode === 'normal' ? 'source-over' : clip.blendMode;
    destCtx.globalAlpha = Math.max(0, Math.min(1, tr.opacity * (anim?.opacity ?? 1)));
    destCtx.translate(cx, cy);
    destCtx.rotate(rotRad);
    destCtx.scale(sx, sy);
    destCtx.drawImage(buf, -w / 2, -h / 2, w, h);
    destCtx.restore();

    return {
      clipId: clip.id,
      cx,
      cy,
      halfW: (boxW * Math.abs(finalScaleX)) / 2,
      halfH: (boxH * Math.abs(finalScaleY)) / 2,
      rotationRad: rotRad,
    };
  }

  private drawSelectionGizmo(ctx: CanvasRenderingContext2D, g: GizmoBox): void {
    ctx.save();
    ctx.translate(g.cx, g.cy);
    ctx.rotate(g.rotationRad);

    const hw = Math.max(24, g.halfW);
    const hh = Math.max(20, g.halfH);

    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 4]);
    ctx.strokeRect(-hw, -hh, hw * 2, hh * 2);
    ctx.setLineDash([]);

    // Corner handles
    const corners: Array<[number, number]> = [
      [-hw, -hh],
      [hw, -hh],
      [hw, hh],
      [-hw, hh],
    ];
    for (const [x, y] of corners) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Rotation knob
    ctx.beginPath();
    ctx.moveTo(0, -hh);
    ctx.lineTo(0, -hh - 26);
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#00e5ff';
    ctx.beginPath();
    ctx.arc(0, -hh - 28, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawAILiveTrackingOverlay(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    g: GizmoBox | null,
    badgeText: string
  ): void {
    const t = performance.now() * 0.004;
    ctx.save();

    if (g) {
      ctx.save();
      ctx.translate(g.cx, g.cy);
      ctx.rotate(g.rotationRad);
      const hw = Math.max(40, g.halfW);
      const hh = Math.max(30, g.halfH);
      const pulse = 0.55 + 0.45 * Math.sin(t * 2);
      ctx.strokeStyle = `rgba(0, 229, 255, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 4;
      ctx.strokeRect(-hw - 6, -hh - 6, (hw + 6) * 2, (hh + 6) * 2);

      // Animated corner brackets
      const br = 22;
      ctx.strokeStyle = '#7c5cff';
      ctx.lineWidth = 5;
      const pts: Array<[number, number, number, number]> = [
        [-hw - 8, -hh - 8, 1, 1],
        [hw + 8, -hh - 8, -1, 1],
        [hw + 8, hh + 8, -1, -1],
        [-hw - 8, hh + 8, 1, -1],
      ];
      for (const [x, y, dx, dy] of pts) {
        ctx.beginPath();
        ctx.moveTo(x, y + dy * br);
        ctx.lineTo(x, y);
        ctx.lineTo(x + dx * br, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Floating live AI action pill in top-left of preview canvas
    const label = `✦ AI CANLI: ${badgeText}`;
    ctx.font = `bold ${Math.max(14, Math.round(h * 0.025))}px system-ui, sans-serif`;
    const tw = ctx.measureText(label).width;
    const px = 22;
    const py = 20;
    const bh = Math.max(36, Math.round(h * 0.055));
    const bw = tw + 34;

    ctx.fillStyle = 'rgba(11, 13, 20, 0.86)';
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(px, py, bw, bh, bh / 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#00e5ff';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, px + 17, py + bh / 2);

    ctx.restore();
  }
}

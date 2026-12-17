import type {
  Clip,
  ColorAdjustProps,
  HslAdjustMap,
  HslColorBand,
  Keyframe,
  KeyframeableProp,
  EasingType,
  TransformProps,
  MaskProps,
  ChromaKeyProps,
  LumaKeyProps,
  AudioEQ,
  Track,
  TrackType,
} from '../types/editor';

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
}

export function defaultTransform(): TransformProps {
  return {
    x: 0,
    y: 0,
    scaleX: 1,
    scaleY: 1,
    uniformScale: true,
    rotation: 0,
    opacity: 1,
    flipH: false,
    flipV: false,
    crop: { left: 0, top: 0, right: 0, bottom: 0 },
  };
}

export function defaultChromaKey(): ChromaKeyProps {
  return {
    enabled: false,
    color: '#00d246',
    strength: 32,
    shadow: 15,
    feather: 22,
  };
}

export function defaultLumaKey(): LumaKeyProps {
  return {
    enabled: false,
    threshold: 18,
    tolerance: 24,
    invert: false,
  };
}

export function defaultMask(): MaskProps {
  return {
    type: 'none',
    x: 0,
    y: 0,
    width: 0.72,
    height: 0.72,
    rotation: 0,
    feather: 8,
    invert: false,
    cornerRadius: 12,
  };
}

export function defaultColorAdjust(): ColorAdjustProps {
  return {
    brightness: 0,
    contrast: 0,
    saturation: 0,
    exposure: 0,
    highlights: 0,
    shadows: 0,
    temperature: 0,
    tint: 0,
    hue: 0,
    vignette: 0,
    sharpen: 0,
    fade: 0,
    grain: 0,
    clarity: 0,
  };
}

export function defaultHsl(): HslAdjustMap {
  const bands: HslColorBand[] = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'magenta'];
  const map = {} as HslAdjustMap;
  for (const b of bands) {
    map[b] = { hue: 0, saturation: 0, luminance: 0 };
  }
  return map;
}

export function defaultAudioEQ(): AudioEQ {
  return { band60: 0, band230: 0, band910: 0, band3600: 0, band14k: 0 };
}

export function createBaseClip(partial: Partial<Clip> & Pick<Clip, 'trackId' | 'type' | 'name'>): Clip {
  return {
    id: partial.id || uid('clip'),
    trackId: partial.trackId,
    assetId: partial.assetId,
    type: partial.type,
    name: partial.name,
    startTime: partial.startTime ?? 0,
    duration: partial.duration ?? 5,
    sourceStart: partial.sourceStart ?? 0,
    sourceDuration: partial.sourceDuration ?? (partial.duration ?? 5),
    speed: partial.speed ?? 1,
    speedCurvePreset: partial.speedCurvePreset ?? 'none',
    speedCurve: partial.speedCurve ?? [],
    reversed: partial.reversed ?? false,
    frozen: partial.frozen ?? false,
    volume: partial.volume ?? 1,
    muted: partial.muted ?? false,
    fadeIn: partial.fadeIn ?? 0,
    fadeOut: partial.fadeOut ?? 0,
    pan: partial.pan ?? 0,
    eq: partial.eq ?? defaultAudioEQ(),
    voiceEffect: partial.voiceEffect ?? 'none',
    noiseReduction: partial.noiseReduction ?? false,
    transform: partial.transform ?? defaultTransform(),
    blendMode: partial.blendMode ?? 'normal',
    chromaKey: partial.chromaKey ?? defaultChromaKey(),
    lumaKey: partial.lumaKey ?? defaultLumaKey(),
    mask: partial.mask ?? defaultMask(),
    colorAdjust: partial.colorAdjust ?? defaultColorAdjust(),
    hsl: partial.hsl ?? defaultHsl(),
    filter: partial.filter ?? { id: 'none', intensity: 85 },
    effects: partial.effects ?? [],
    transitionIn: partial.transitionIn,
    transitionOut: partial.transitionOut,
    animationIn: partial.animationIn,
    animationOut: partial.animationOut,
    animationCombo: partial.animationCombo,
    keyframes: partial.keyframes ?? {},
    textStyle: partial.textStyle,
    stickerId: partial.stickerId,
    linkedClipId: partial.linkedClipId,
    locked: partial.locked ?? false,
    visible: partial.visible ?? true,
  };
}

export function createDefaultTracks(): Track[] {
  const defs: Array<{ id: string; name: string; type: TrackType; order: number; height: number }> = [
    { id: 'track_effect', name: 'Efekt & Filtre', type: 'effect', order: 0, height: 38 },
    { id: 'track_text', name: 'Metin & Altyazı', type: 'text', order: 1, height: 42 },
    { id: 'track_sticker', name: 'Çıkartmalar', type: 'sticker', order: 2, height: 38 },
    { id: 'track_overlay', name: 'Bindirme (PIP)', type: 'overlay', order: 3, height: 50 },
    { id: 'track_video', name: 'Ana Video', type: 'video', order: 4, height: 64 },
    { id: 'track_audio', name: 'Ses & Müzik', type: 'audio', order: 5, height: 48 },
  ];
  return defs.map((d) => ({ ...d, muted: false, hidden: false, locked: false }));
}

export function applyEasing(t: number, easing: EasingType): number {
  const x = Math.max(0, Math.min(1, t));
  switch (easing) {
    case 'easeIn':
      return x * x * x;
    case 'easeOut':
      return 1 - Math.pow(1 - x, 3);
    case 'easeInOut':
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case 'bounce': {
      const n1 = 7.5625;
      const d1 = 2.75;
      let v = x;
      if (v < 1 / d1) return n1 * v * v;
      if (v < 2 / d1) return n1 * (v -= 1.5 / d1) * v + 0.75;
      if (v < 2.5 / d1) return n1 * (v -= 2.25 / d1) * v + 0.9375;
      return n1 * (v -= 2.625 / d1) * v + 0.984375;
    }
    case 'elastic': {
      if (x === 0 || x === 1) return x;
      const c4 = (2 * Math.PI) / 3;
      return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * c4) + 1;
    }
    case 'spring': {
      return 1 - Math.exp(-6 * x) * Math.cos(10 * x);
    }
    default:
      return x;
  }
}

export function evaluateKeyframes(
  kfs: Keyframe[] | undefined,
  localTime: number,
  fallbackValue: number
): number {
  if (!kfs || kfs.length === 0) return fallbackValue;
  const sorted = [...kfs].sort((a, b) => a.time - b.time);
  if (localTime <= sorted[0].time) return sorted[0].value;
  if (localTime >= sorted[sorted.length - 1].time) return sorted[sorted.length - 1].value;

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (localTime >= a.time && localTime <= b.time) {
      const span = Math.max(0.0001, b.time - a.time);
      const u = (localTime - a.time) / span;
      const e = applyEasing(u, b.easing || 'easeInOut');
      return a.value + (b.value - a.value) * e;
    }
  }
  return fallbackValue;
}

export function upsertKeyframe(
  clip: Clip,
  prop: KeyframeableProp,
  localTime: number,
  value: number,
  easing: EasingType = 'easeInOut'
): void {
  const t = Math.max(0, Math.min(clip.duration, Math.round(localTime * 100) / 100));
  const list = clip.keyframes[prop] ? [...clip.keyframes[prop]!] : [];
  const existingIdx = list.findIndex((k) => Math.abs(k.time - t) < 0.05);
  if (existingIdx >= 0) {
    list[existingIdx] = { ...list[existingIdx], time: t, value, easing };
  } else {
    list.push({ id: uid('kf'), time: t, value, easing });
  }
  list.sort((a, b) => a.time - b.time);
  clip.keyframes[prop] = list;
}

export function removeKeyframeNear(clip: Clip, prop: KeyframeableProp, localTime: number): boolean {
  const list = clip.keyframes[prop];
  if (!list || list.length === 0) return false;
  const idx = list.findIndex((k) => Math.abs(k.time - localTime) < 0.08);
  if (idx < 0) return false;
  const next = list.filter((_, i) => i !== idx);
  if (next.length === 0) {
    delete clip.keyframes[prop];
  } else {
    clip.keyframes[prop] = next;
  }
  return true;
}

export function getClipTransformAt(clip: Clip, localTime: number): TransformProps {
  return {
    ...clip.transform,
    x: evaluateKeyframes(clip.keyframes.x, localTime, clip.transform.x),
    y: evaluateKeyframes(clip.keyframes.y, localTime, clip.transform.y),
    scaleX: evaluateKeyframes(clip.keyframes.scaleX, localTime, clip.transform.scaleX),
    scaleY: evaluateKeyframes(clip.keyframes.scaleY, localTime, clip.transform.scaleY),
    rotation: evaluateKeyframes(clip.keyframes.rotation, localTime, clip.transform.rotation),
    opacity: Math.max(0, Math.min(1, evaluateKeyframes(clip.keyframes.opacity, localTime, clip.transform.opacity))),
  };
}

export function getClipMaskAt(clip: Clip, localTime: number): MaskProps {
  return {
    ...clip.mask,
    x: evaluateKeyframes(clip.keyframes.maskX, localTime, clip.mask.x),
    y: evaluateKeyframes(clip.keyframes.maskY, localTime, clip.mask.y),
    width: Math.max(0.05, evaluateKeyframes(clip.keyframes.maskWidth, localTime, clip.mask.width)),
    height: Math.max(0.05, evaluateKeyframes(clip.keyframes.maskHeight, localTime, clip.mask.height)),
    rotation: evaluateKeyframes(clip.keyframes.maskRotation, localTime, clip.mask.rotation),
  };
}

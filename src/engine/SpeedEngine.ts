import type { Clip, SpeedCurvePoint } from '../types/editor';

export interface SpeedCurvePresetDef {
  id: string;
  nameTr: string;
  nameEn: string;
  points: SpeedCurvePoint[];
}

export const SPEED_CURVE_PRESETS: SpeedCurvePresetDef[] = [
  {
    id: 'none',
    nameTr: 'Normal (Sabit)',
    nameEn: 'Normal (Uniform)',
    points: [],
  },
  {
    id: 'montage',
    nameTr: 'Montaj',
    nameEn: 'Montage',
    points: [
      { t: 0, speed: 0.7 },
      { t: 0.2, speed: 1.8 },
      { t: 0.45, speed: 0.5 },
      { t: 0.7, speed: 3.0 },
      { t: 1, speed: 0.8 },
    ],
  },
  {
    id: 'hero',
    nameTr: 'Kahraman (Hero)',
    nameEn: 'Hero Time',
    points: [
      { t: 0, speed: 1.0 },
      { t: 0.25, speed: 3.2 },
      { t: 0.5, speed: 0.35 },
      { t: 0.75, speed: 2.8 },
      { t: 1, speed: 1.0 },
    ],
  },
  {
    id: 'bullet',
    nameTr: 'Mermi (Bullet)',
    nameEn: 'Bullet',
    points: [
      { t: 0, speed: 4.0 },
      { t: 0.35, speed: 4.5 },
      { t: 0.5, speed: 0.3 },
      { t: 0.7, speed: 0.4 },
      { t: 1, speed: 3.2 },
    ],
  },
  {
    id: 'jump',
    nameTr: 'Zıplamalı Kesim',
    nameEn: 'Jump Cut',
    points: [
      { t: 0, speed: 0.5 },
      { t: 0.3, speed: 3.5 },
      { t: 0.5, speed: 0.5 },
      { t: 0.8, speed: 3.5 },
      { t: 1, speed: 0.6 },
    ],
  },
  {
    id: 'flashIn',
    nameTr: 'Hızlı Giriş',
    nameEn: 'Flash In',
    points: [
      { t: 0, speed: 4.2 },
      { t: 0.35, speed: 1.2 },
      { t: 1, speed: 0.85 },
    ],
  },
  {
    id: 'flashOut',
    nameTr: 'Hızlı Çıkış',
    nameEn: 'Flash Out',
    points: [
      { t: 0, speed: 0.85 },
      { t: 0.65, speed: 1.2 },
      { t: 1, speed: 4.2 },
    ],
  },
];

export function evaluateSpeedAtProgress(points: SpeedCurvePoint[], u: number, baseSpeed: number): number {
  if (!points || points.length === 0) return Math.max(0.1, baseSpeed);
  const x = Math.max(0, Math.min(1, u));
  if (x <= points[0].t) return points[0].speed;
  if (x >= points[points.length - 1].t) return points[points.length - 1].speed;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (x >= a.t && x <= b.t) {
      const span = Math.max(0.0001, b.t - a.t);
      const frac = (x - a.t) / span;
      // smoothstep interpolation
      const s = frac * frac * (3 - 2 * frac);
      return a.speed + (b.speed - a.speed) * s;
    }
  }
  return baseSpeed;
}

/**
 * Integrates speed curve (or uniform speed) to compute source media timestamp for a given clip localTime.
 */
export function computeSourceTimeForClip(clip: Clip, localTime: number, totalAssetDuration: number): number {
  const safeDur = Math.max(0.05, totalAssetDuration || clip.sourceDuration || clip.duration);
  const clampedLocal = Math.max(0, Math.min(clip.duration, localTime));

  if (clip.frozen) {
    return Math.max(0, Math.min(safeDur - 0.02, clip.sourceStart));
  }

  let offset = 0;
  if (clip.speedCurve && clip.speedCurve.length >= 2) {
    const steps = 24;
    const progress = clampedLocal / Math.max(0.001, clip.duration);
    const dt = clampedLocal / steps;
    for (let i = 0; i < steps; i++) {
      const uMid = ((i + 0.5) / steps) * progress;
      offset += evaluateSpeedAtProgress(clip.speedCurve, uMid, clip.speed) * dt;
    }
  } else {
    offset = clampedLocal * Math.max(0.1, clip.speed);
  }

  if (clip.reversed) {
    const raw = clip.sourceStart + clip.duration * Math.max(0.1, clip.speed) - offset;
    return Math.max(0, Math.min(safeDur - 0.02, raw));
  }

  const raw = clip.sourceStart + offset;
  if (safeDur > 0.05) {
    return raw % safeDur;
  }
  return Math.max(0, raw);
}

export function getInstantSpeedAtClipTime(clip: Clip, localTime: number): number {
  if (clip.frozen) return 0;
  if (clip.speedCurve && clip.speedCurve.length >= 2) {
    const u = localTime / Math.max(0.001, clip.duration);
    return evaluateSpeedAtProgress(clip.speedCurve, u, clip.speed);
  }
  return Math.max(0.1, clip.speed);
}

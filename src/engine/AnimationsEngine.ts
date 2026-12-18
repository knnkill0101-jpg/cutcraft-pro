import type { Clip } from '../types/editor';

export interface ClipAnimationDef {
  id: string;
  nameTr: string;
  nameEn: string;
  group: 'in' | 'out' | 'combo';
  badgeColor: string;
}

export const CLIP_ANIMATIONS: ClipAnimationDef[] = [
  // IN (14)
  { id: 'fade_in', nameTr: 'Belir (Fade In)', nameEn: 'Fade In', group: 'in', badgeColor: '#00e5ff' },
  { id: 'zoom_in', nameTr: 'Yakınlaş (Zoom In)', nameEn: 'Zoom In', group: 'in', badgeColor: '#38bdf8' },
  { id: 'mini_zoom', nameTr: 'Mini Zoom Giriş', nameEn: 'Mini Zoom', group: 'in', badgeColor: '#22d3ee' },
  { id: 'slide_up', nameTr: 'Aşağıdan Kaydır', nameEn: 'Slide Up', group: 'in', badgeColor: '#818cf8' },
  { id: 'slide_down', nameTr: 'Yukarıdan İndir', nameEn: 'Slide Down', group: 'in', badgeColor: '#a78bfa' },
  { id: 'slide_left', nameTr: 'Sağdan Gir', nameEn: 'Slide Left', group: 'in', badgeColor: '#34d399' },
  { id: 'slide_right', nameTr: 'Soldan Gir', nameEn: 'Slide Right', group: 'in', badgeColor: '#2dd4bf' },
  { id: 'spin_in', nameTr: 'Dönerek Gir', nameEn: 'Spin In', group: 'in', badgeColor: '#f472b6' },
  { id: 'shake_in', nameTr: 'Sarsıntılı Giriş', nameEn: 'Shake In', group: 'in', badgeColor: '#fb7185' },
  { id: 'bounce_in', nameTr: 'Zıplama Giriş', nameEn: 'Bounce In', group: 'in', badgeColor: '#fbbf24' },
  { id: 'rock_vert', nameTr: 'Dikey Sallanma', nameEn: 'Rock Vertically', group: 'in', badgeColor: '#60a5fa' },
  { id: 'rock_horiz', nameTr: 'Yatay Sallanma', nameEn: 'Rock Horizontally', group: 'in', badgeColor: '#c084fc' },
  { id: 'swing_left', nameTr: 'Sola Salınım', nameEn: 'Swing Left', group: 'in', badgeColor: '#f97316' },
  { id: 'glitch_in', nameTr: 'Glitch Giriş', nameEn: 'Glitch In', group: 'in', badgeColor: '#ec4899' },

  // OUT (10)
  { id: 'fade_out', nameTr: 'Kaybol (Fade Out)', nameEn: 'Fade Out', group: 'out', badgeColor: '#94a3b8' },
  { id: 'zoom_out', nameTr: 'Uzaklaş (Zoom Out)', nameEn: 'Zoom Out', group: 'out', badgeColor: '#38bdf8' },
  { id: 'slide_out_up', nameTr: 'Yukarı Çık', nameEn: 'Slide Out Up', group: 'out', badgeColor: '#818cf8' },
  { id: 'slide_out_down', nameTr: 'Aşağı Çık', nameEn: 'Slide Out Down', group: 'out', badgeColor: '#a78bfa' },
  { id: 'slide_out_left', nameTr: 'Sola Çık', nameEn: 'Slide Out Left', group: 'out', badgeColor: '#34d399' },
  { id: 'slide_out_right', nameTr: 'Sağa Çık', nameEn: 'Slide Out Right', group: 'out', badgeColor: '#2dd4bf' },
  { id: 'spin_out', nameTr: 'Dönerek Çık', nameEn: 'Spin Out', group: 'out', badgeColor: '#f472b6' },
  { id: 'shrink_out', nameTr: 'Küçülerek Çık', nameEn: 'Shrink Out', group: 'out', badgeColor: '#fbbf24' },
  { id: 'blur_out', nameTr: 'Süzülerek Silin', nameEn: 'Smooth Dissolve', group: 'out', badgeColor: '#60a5fa' },
  { id: 'glitch_out', nameTr: 'Glitch Çıkış', nameEn: 'Glitch Out', group: 'out', badgeColor: '#ec4899' },

  // COMBO (12)
  { id: 'pendulum_1', nameTr: 'Sarkaç 1', nameEn: 'Pendulum 1', group: 'combo', badgeColor: '#00e5ff' },
  { id: 'pendulum_2', nameTr: 'Sarkaç 2', nameEn: 'Pendulum 2', group: 'combo', badgeColor: '#7c5cff' },
  { id: 'wobble', nameTr: 'Jöle Salınım', nameEn: 'Wobble', group: 'combo', badgeColor: '#f43f5e' },
  { id: 'zoom_pulse', nameTr: 'Ritim Zoom Nabzı', nameEn: 'Zoom Pulse', group: 'combo', badgeColor: '#10b981' },
  { id: 'distort_lr', nameTr: 'Sağ-Sol Esneme', nameEn: 'Distort L-R', group: 'combo', badgeColor: '#f59e0b' },
  { id: 'bounce_loop', nameTr: 'Sürekli Zıplama', nameEn: 'Bounce Loop', group: 'combo', badgeColor: '#eab308' },
  { id: 'train_zoom', nameTr: 'Tren Zoom', nameEn: 'Zoom Train', group: 'combo', badgeColor: '#06b6d4' },
  { id: 'flip_3d', nameTr: '3D Perspektif Dönüş', nameEn: '3D Spin Flip', group: 'combo', badgeColor: '#8b5cf6' },
  { id: 'vortex_spin', nameTr: 'Girdap Dönüşü', nameEn: 'Vortex Spin', group: 'combo', badgeColor: '#ec4899' },
  { id: 'stretch_pop', nameTr: 'Elastik Patlama', nameEn: 'Stretch Pop', group: 'combo', badgeColor: '#22c55e' },
  { id: 'flash_pulse', nameTr: 'Flaş Çakma', nameEn: 'Flash Pulse', group: 'combo', badgeColor: '#f97316' },
  { id: 'tilt_shake', nameTr: 'Aksiyon Sarsıntısı', nameEn: 'Tilt Shake', group: 'combo', badgeColor: '#ef4444' },
];

export interface EvaluatedClipAnimation {
  dx: number;
  dy: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
  opacity: number;
}

function easeOutCubic(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - t, 3);
}

function easeInCubic(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return t * t * t;
}

function easeOutBack(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/**
 * Evaluates In, Out, and Combo CapCut clip animations into additive transform deltas.
 */
export function evaluateClipAnimation(clip: Clip, localTime: number): EvaluatedClipAnimation {
  let dx = 0;
  let dy = 0;
  let scaleX = 1;
  let scaleY = 1;
  let rotation = 0;
  let opacity = 1;

  // 1. IN animation
  if (clip.animationIn && clip.animationIn.id && clip.animationIn.id !== 'none') {
    const dur = Math.max(0.12, Math.min(clip.duration * 0.85, clip.animationIn.duration || 0.5));
    if (localTime < dur) {
      const p = Math.max(0, Math.min(1, localTime / dur));
      const e = easeOutCubic(p);
      const k = 1 - e;
      switch (clip.animationIn.id) {
        case 'fade_in':
          opacity *= e;
          break;
        case 'zoom_in':
          scaleX *= 0.35 + 0.65 * easeOutBack(p);
          scaleY *= 0.35 + 0.65 * easeOutBack(p);
          opacity *= Math.min(1, p * 2.2);
          break;
        case 'mini_zoom':
          scaleX *= 1.35 - 0.35 * e;
          scaleY *= 1.35 - 0.35 * e;
          opacity *= Math.min(1, p * 2.5);
          break;
        case 'slide_up':
          dy += 0.72 * k;
          opacity *= Math.min(1, p * 2.5);
          break;
        case 'slide_down':
          dy -= 0.72 * k;
          opacity *= Math.min(1, p * 2.5);
          break;
        case 'slide_left':
          dx += 0.85 * k;
          opacity *= Math.min(1, p * 2.5);
          break;
        case 'slide_right':
          dx -= 0.85 * k;
          opacity *= Math.min(1, p * 2.5);
          break;
        case 'spin_in':
          rotation -= 360 * k;
          scaleX *= 0.2 + 0.8 * e;
          scaleY *= 0.2 + 0.8 * e;
          opacity *= Math.min(1, p * 2);
          break;
        case 'shake_in':
          dx += Math.sin(p * 32) * 0.06 * k;
          dy += Math.cos(p * 26) * 0.04 * k;
          rotation += Math.sin(p * 28) * 9 * k;
          opacity *= Math.min(1, p * 3);
          break;
        case 'bounce_in': {
          const b = easeOutBack(p);
          scaleX *= Math.max(0.2, b);
          scaleY *= Math.max(0.2, b);
          opacity *= Math.min(1, p * 2.5);
          break;
        }
        case 'rock_vert':
          dy += Math.sin(p * Math.PI * 3) * 0.14 * k;
          scaleY *= 1 + Math.cos(p * Math.PI * 3) * 0.15 * k;
          break;
        case 'rock_horiz':
          dx += Math.sin(p * Math.PI * 3) * 0.18 * k;
          rotation += Math.sin(p * Math.PI * 2) * 14 * k;
          break;
        case 'swing_left':
          rotation += -42 * k;
          dx += 0.25 * k;
          opacity *= Math.min(1, p * 2.2);
          break;
        case 'glitch_in':
          dx += Math.sin(p * 65) * 0.07 * k;
          scaleX *= 1 + Math.sin(p * 45) * 0.16 * k;
          opacity *= p < 0.18 || (p > 0.32 && p < 0.44) ? 0.35 : 1;
          break;
      }
    }
  }

  // 2. OUT animation
  if (clip.animationOut && clip.animationOut.id && clip.animationOut.id !== 'none') {
    const dur = Math.max(0.12, Math.min(clip.duration * 0.85, clip.animationOut.duration || 0.45));
    const rem = clip.duration - localTime;
    if (rem < dur) {
      const p = Math.max(0, Math.min(1, 1 - rem / dur)); // 0 -> 1 leaving
      const e = easeInCubic(p);
      switch (clip.animationOut.id) {
        case 'fade_out':
        case 'blur_out':
          opacity *= 1 - e;
          scaleX *= 1 + 0.08 * e;
          scaleY *= 1 + 0.08 * e;
          break;
        case 'zoom_out':
          scaleX *= 1 + 0.85 * e;
          scaleY *= 1 + 0.85 * e;
          opacity *= 1 - e;
          break;
        case 'shrink_out':
          scaleX *= Math.max(0.05, 1 - 0.9 * e);
          scaleY *= Math.max(0.05, 1 - 0.9 * e);
          opacity *= 1 - e;
          break;
        case 'slide_out_up':
          dy -= 0.78 * e;
          opacity *= 1 - e * 0.8;
          break;
        case 'slide_out_down':
          dy += 0.78 * e;
          opacity *= 1 - e * 0.8;
          break;
        case 'slide_out_left':
          dx -= 0.88 * e;
          opacity *= 1 - e * 0.8;
          break;
        case 'slide_out_right':
          dx += 0.88 * e;
          opacity *= 1 - e * 0.8;
          break;
        case 'spin_out':
          rotation += 360 * e;
          scaleX *= Math.max(0.08, 1 - e);
          scaleY *= Math.max(0.08, 1 - e);
          opacity *= 1 - e;
          break;
        case 'glitch_out':
          dx += Math.sin(p * 65) * 0.09 * e;
          scaleX *= 1 + Math.sin(p * 48) * 0.22 * e;
          opacity *= p > 0.7 ? Math.max(0, (1 - p) * 3.3) : 0.7;
          break;
      }
    }
  }

  // 3. COMBO continuous / full-clip animation
  if (clip.animationCombo && clip.animationCombo.id && clip.animationCombo.id !== 'none') {
    const p = clip.duration > 0 ? Math.max(0, Math.min(1, localTime / clip.duration)) : 0;
    const t = localTime;
    switch (clip.animationCombo.id) {
      case 'pendulum_1':
        rotation += Math.sin(t * Math.PI * 1.8) * 14;
        dx += Math.sin(t * Math.PI * 1.8) * 0.05;
        break;
      case 'pendulum_2':
        rotation += Math.sin(t * Math.PI * 3.0) * 20;
        scaleX *= 1.06 + 0.06 * Math.cos(t * Math.PI * 3.0);
        scaleY *= 1.06 + 0.06 * Math.cos(t * Math.PI * 3.0);
        break;
      case 'wobble':
        scaleX *= 1 + Math.sin(t * 7.5) * 0.12;
        scaleY *= 1 - Math.sin(t * 7.5) * 0.12;
        rotation += Math.cos(t * 5) * 5;
        break;
      case 'zoom_pulse': {
        const beat = Math.pow(Math.abs(Math.sin(t * Math.PI * 2.2)), 3);
        const s = 1 + 0.14 * beat;
        scaleX *= s;
        scaleY *= s;
        break;
      }
      case 'distort_lr':
        scaleX *= 1 + Math.sin(t * 6.5) * 0.16;
        dx += Math.cos(t * 6.5) * 0.04;
        break;
      case 'bounce_loop':
        dy -= Math.abs(Math.sin(t * Math.PI * 2.5)) * 0.11;
        break;
      case 'train_zoom': {
        const cycle = (t * 0.85) % 1;
        const s = cycle < 0.25 ? 0.75 + (cycle / 0.25) * 0.35 : 1.1 - ((cycle - 0.25) / 0.75) * 0.18;
        scaleX *= s;
        scaleY *= s;
        break;
      }
      case 'flip_3d':
        scaleX *= Math.cos(t * Math.PI * 1.5);
        break;
      case 'vortex_spin':
        rotation += p * 360;
        scaleX *= 1 + Math.sin(p * Math.PI) * 0.22;
        scaleY *= 1 + Math.sin(p * Math.PI) * 0.22;
        break;
      case 'stretch_pop': {
        const env = Math.sin(p * Math.PI);
        scaleX *= 1 + env * 0.18;
        scaleY *= 1 - env * 0.08 + Math.sin(t * 8) * 0.06;
        break;
      }
      case 'flash_pulse':
        opacity *= 0.65 + 0.35 * Math.cos(t * Math.PI * 6);
        break;
      case 'tilt_shake':
        dx += Math.sin(t * 22) * 0.02;
        dy += Math.cos(t * 19) * 0.015;
        rotation += Math.sin(t * 16) * 4;
        break;
    }
  }

  return { dx, dy, scaleX, scaleY, rotation, opacity };
}

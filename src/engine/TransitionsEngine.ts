export interface TransitionDef {
  id: string;
  nameTr: string;
  nameEn: string;
  category: 'basic' | 'camera' | 'mg' | 'light' | 'mask';
}

export const TRANSITIONS: TransitionDef[] = [
  { id: 'dissolve', nameTr: 'Çapraz Erime', nameEn: 'Cross Dissolve', category: 'basic' },
  { id: 'fade_black', nameTr: 'Siyaha Karar', nameEn: 'Fade Black', category: 'basic' },
  { id: 'fade_white', nameTr: 'Beyaz Flaş', nameEn: 'White Flash', category: 'basic' },
  { id: 'pull_in', nameTr: 'Yakınlaşarak Geç', nameEn: 'Pull In', category: 'camera' },
  { id: 'pull_out', nameTr: 'Uzaklaşarak Geç', nameEn: 'Pull Out', category: 'camera' },
  { id: 'whip_left', nameTr: 'Sola Savur', nameEn: 'Whip Left', category: 'camera' },
  { id: 'whip_right', nameTr: 'Sağa Savur', nameEn: 'Whip Right', category: 'camera' },
  { id: 'whip_up', nameTr: 'Yukarı Savur', nameEn: 'Whip Up', category: 'camera' },
  { id: 'whip_down', nameTr: 'Aşağı Savur', nameEn: 'Whip Down', category: 'camera' },
  { id: 'spin_cw', nameTr: 'Saat Yönü Dönüş', nameEn: 'Spin CW', category: 'camera' },
  { id: 'spin_ccw', nameTr: 'Ters Dönüş', nameEn: 'Spin CCW', category: 'camera' },
  { id: 'shake_cut', nameTr: 'Sarsıntı Kesim', nameEn: 'Shake Cut', category: 'camera' },
  { id: 'slide_left', nameTr: 'Sola Kaydır', nameEn: 'Slide Left', category: 'basic' },
  { id: 'slide_right', nameTr: 'Sağa Kaydır', nameEn: 'Slide Right', category: 'basic' },
  { id: 'slide_up', nameTr: 'Yukarı Kaydır', nameEn: 'Slide Up', category: 'basic' },
  { id: 'slide_down', nameTr: 'Aşağı Kaydır', nameEn: 'Slide Down', category: 'basic' },
  { id: 'glitch_cut', nameTr: 'Glitch Kesim', nameEn: 'Glitch Cut', category: 'mg' },
  { id: 'rgb_warp', nameTr: 'RGB Bükülme', nameEn: 'RGB Warp', category: 'mg' },
  { id: 'blur_cross', nameTr: 'Bulanık Geçiş', nameEn: 'Blur Cross', category: 'light' },
  { id: 'burn_light', nameTr: 'Işık Patlaması', nameEn: 'Light Burn', category: 'light' },
  { id: 'iris_circle', nameTr: 'Daire İris', nameEn: 'Circle Iris', category: 'mask' },
  { id: 'diamond_wipe', nameTr: 'Elmas Silme', nameEn: 'Diamond Wipe', category: 'mask' },
  { id: 'curtain_split', nameTr: 'Perde Açılış', nameEn: 'Curtain Split', category: 'mask' },
  { id: 'blinds', nameTr: 'Jaluzi Geçiş', nameEn: 'Venetian Blinds', category: 'mask' },
  { id: 'pixel_dissolve', nameTr: 'Piksel Erime', nameEn: 'Pixel Dissolve', category: 'mg' },
];

/**
 * Renders transition between prevCanvas (outgoing) and nextCanvas (incoming) into targetCtx at progress p (0..1).
 */
export function renderTransition(
  targetCtx: CanvasRenderingContext2D,
  prevCanvas: HTMLCanvasElement,
  nextCanvas: HTMLCanvasElement,
  w: number,
  h: number,
  transitionId: string,
  progress: number
): void {
  const p = Math.max(0, Math.min(1, progress));
  const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;

  targetCtx.save();
  targetCtx.clearRect(0, 0, w, h);

  switch (transitionId) {
    case 'fade_black': {
      if (p < 0.5) {
        targetCtx.drawImage(prevCanvas, 0, 0, w, h);
        targetCtx.fillStyle = `rgba(0,0,0,${(p * 2).toFixed(3)})`;
        targetCtx.fillRect(0, 0, w, h);
      } else {
        targetCtx.drawImage(nextCanvas, 0, 0, w, h);
        targetCtx.fillStyle = `rgba(0,0,0,${((1 - p) * 2).toFixed(3)})`;
        targetCtx.fillRect(0, 0, w, h);
      }
      break;
    }

    case 'fade_white':
    case 'burn_light': {
      if (p < 0.5) {
        targetCtx.drawImage(prevCanvas, 0, 0, w, h);
        targetCtx.fillStyle = transitionId === 'burn_light'
          ? `rgba(255,190,90,${(p * 2).toFixed(3)})`
          : `rgba(255,255,255,${(p * 2).toFixed(3)})`;
        targetCtx.fillRect(0, 0, w, h);
      } else {
        targetCtx.drawImage(nextCanvas, 0, 0, w, h);
        targetCtx.fillStyle = transitionId === 'burn_light'
          ? `rgba(255,190,90,${((1 - p) * 2).toFixed(3)})`
          : `rgba(255,255,255,${((1 - p) * 2).toFixed(3)})`;
        targetCtx.fillRect(0, 0, w, h);
      }
      break;
    }

    case 'pull_in':
    case 'pull_out': {
      const zPrev = transitionId === 'pull_in' ? 1 + ease * 0.8 : 1 - ease * 0.45;
      const zNext = transitionId === 'pull_in' ? 0.5 + ease * 0.5 : 1.6 - ease * 0.6;
      targetCtx.globalAlpha = 1 - ease;
      targetCtx.save();
      targetCtx.translate(w / 2, h / 2);
      targetCtx.scale(zPrev, zPrev);
      targetCtx.drawImage(prevCanvas, -w / 2, -h / 2, w, h);
      targetCtx.restore();

      targetCtx.globalAlpha = ease;
      targetCtx.save();
      targetCtx.translate(w / 2, h / 2);
      targetCtx.scale(zNext, zNext);
      targetCtx.drawImage(nextCanvas, -w / 2, -h / 2, w, h);
      targetCtx.restore();
      break;
    }

    case 'whip_left':
    case 'slide_left': {
      targetCtx.drawImage(prevCanvas, -w * ease, 0, w, h);
      targetCtx.drawImage(nextCanvas, w * (1 - ease), 0, w, h);
      break;
    }
    case 'whip_right':
    case 'slide_right': {
      targetCtx.drawImage(prevCanvas, w * ease, 0, w, h);
      targetCtx.drawImage(nextCanvas, -w * (1 - ease), 0, w, h);
      break;
    }
    case 'whip_up':
    case 'slide_up': {
      targetCtx.drawImage(prevCanvas, 0, -h * ease, w, h);
      targetCtx.drawImage(nextCanvas, 0, h * (1 - ease), w, h);
      break;
    }
    case 'whip_down':
    case 'slide_down': {
      targetCtx.drawImage(prevCanvas, 0, h * ease, w, h);
      targetCtx.drawImage(nextCanvas, 0, -h * (1 - ease), w, h);
      break;
    }

    case 'spin_cw':
    case 'spin_ccw': {
      const dir = transitionId === 'spin_cw' ? 1 : -1;
      targetCtx.globalAlpha = 1 - ease;
      targetCtx.save();
      targetCtx.translate(w / 2, h / 2);
      targetCtx.rotate(dir * ease * Math.PI * 0.75);
      targetCtx.scale(1 + ease * 0.5, 1 + ease * 0.5);
      targetCtx.drawImage(prevCanvas, -w / 2, -h / 2, w, h);
      targetCtx.restore();

      targetCtx.globalAlpha = ease;
      targetCtx.save();
      targetCtx.translate(w / 2, h / 2);
      targetCtx.rotate(-dir * (1 - ease) * Math.PI * 0.75);
      targetCtx.scale(0.5 + ease * 0.5, 0.5 + ease * 0.5);
      targetCtx.drawImage(nextCanvas, -w / 2, -h / 2, w, h);
      targetCtx.restore();
      break;
    }

    case 'shake_cut':
    case 'glitch_cut':
    case 'rgb_warp': {
      const base = p < 0.5 ? prevCanvas : nextCanvas;
      const intensity = Math.sin(p * Math.PI);
      const dx = Math.sin(p * 42) * w * 0.045 * intensity;
      const dy = Math.cos(p * 37) * h * 0.03 * intensity;
      targetCtx.drawImage(base, dx, dy, w, h);
      if (transitionId !== 'shake_cut') {
        targetCtx.globalCompositeOperation = 'screen';
        targetCtx.globalAlpha = 0.65 * intensity;
        targetCtx.drawImage(base, -dx * 1.8, 0, w, h);
        targetCtx.drawImage(base, dx * 1.8, 0, w, h);
      }
      break;
    }

    case 'blur_cross': {
      const b = Math.round(Math.sin(p * Math.PI) * 18);
      targetCtx.filter = `blur(${b}px)`;
      targetCtx.globalAlpha = 1 - ease;
      targetCtx.drawImage(prevCanvas, 0, 0, w, h);
      targetCtx.globalAlpha = ease;
      targetCtx.drawImage(nextCanvas, 0, 0, w, h);
      targetCtx.filter = 'none';
      break;
    }

    case 'iris_circle': {
      targetCtx.drawImage(prevCanvas, 0, 0, w, h);
      const maxR = Math.hypot(w / 2, h / 2);
      targetCtx.beginPath();
      targetCtx.arc(w / 2, h / 2, maxR * ease, 0, Math.PI * 2);
      targetCtx.clip();
      targetCtx.drawImage(nextCanvas, 0, 0, w, h);
      break;
    }

    case 'diamond_wipe': {
      targetCtx.drawImage(prevCanvas, 0, 0, w, h);
      const rx = w * ease;
      const ry = h * ease;
      targetCtx.beginPath();
      targetCtx.moveTo(w / 2, h / 2 - ry);
      targetCtx.lineTo(w / 2 + rx, h / 2);
      targetCtx.lineTo(w / 2, h / 2 + ry);
      targetCtx.lineTo(w / 2 - rx, h / 2);
      targetCtx.closePath();
      targetCtx.clip();
      targetCtx.drawImage(nextCanvas, 0, 0, w, h);
      break;
    }

    case 'curtain_split': {
      targetCtx.drawImage(nextCanvas, 0, 0, w, h);
      const open = (w / 2) * (1 - ease);
      targetCtx.drawImage(prevCanvas, 0, 0, w / 2, h, -w / 2 + open, 0, w / 2, h);
      targetCtx.drawImage(prevCanvas, w / 2, 0, w / 2, h, w - open, 0, w / 2, h);
      break;
    }

    case 'blinds': {
      targetCtx.drawImage(prevCanvas, 0, 0, w, h);
      const bands = 10;
      const bw = w / bands;
      targetCtx.beginPath();
      for (let i = 0; i < bands; i++) {
        targetCtx.rect(i * bw, 0, bw * ease, h);
      }
      targetCtx.clip();
      targetCtx.drawImage(nextCanvas, 0, 0, w, h);
      break;
    }

    case 'pixel_dissolve': {
      const cells = 16;
      const cw = w / cells;
      const ch = h / cells;
      targetCtx.drawImage(prevCanvas, 0, 0, w, h);
      targetCtx.beginPath();
      for (let gy = 0; gy < cells; gy++) {
        for (let gx = 0; gx < cells; gx++) {
          const threshold = ((gx * 37 + gy * 73) % (cells * cells)) / (cells * cells);
          if (ease >= threshold) {
            targetCtx.rect(gx * cw, gy * ch, cw + 0.8, ch + 0.8);
          }
        }
      }
      targetCtx.clip();
      targetCtx.drawImage(nextCanvas, 0, 0, w, h);
      break;
    }

    default: {
      // Cross dissolve
      targetCtx.globalAlpha = 1 - ease;
      targetCtx.drawImage(prevCanvas, 0, 0, w, h);
      targetCtx.globalAlpha = ease;
      targetCtx.drawImage(nextCanvas, 0, 0, w, h);
      break;
    }
  }

  targetCtx.restore();
}

import type { AppliedEffect } from '../types/editor';

export interface VideoEffectDef {
  id: string;
  nameTr: string;
  nameEn: string;
  category: 'trending' | 'opening' | 'glitch' | 'lens' | 'retro' | 'party' | 'nature' | 'cinema';
  defaultColor: string;
  badgeColor: string;
}

export const VIDEO_EFFECTS: VideoEffectDef[] = [
  // Trending & Opening (12)
  { id: 'zoom_pulse', nameTr: 'Ritim Zoom', nameEn: 'Beat Zoom', category: 'trending', defaultColor: '#00e5ff', badgeColor: '#00e5ff' },
  { id: 'prism', nameTr: 'Prizma Yansıma', nameEn: 'Prism Split', category: 'trending', defaultColor: '#7c5cff', badgeColor: '#7c5cff' },
  { id: 'ghost_trail', nameTr: 'Hayalet İzi', nameEn: 'Ghost Trail', category: 'trending', defaultColor: '#00e5ff', badgeColor: '#38bdf8' },
  { id: 'speed_lines', nameTr: 'Anime Hız Çizgisi', nameEn: 'Anime Speed Lines', category: 'trending', defaultColor: '#ffffff', badgeColor: '#f59e0b' },
  { id: 'split_3way', nameTr: '3lü Ekran Bölme', nameEn: '3-Way Screen Split', category: 'trending', defaultColor: '#00e5ff', badgeColor: '#6366f1' },
  { id: 'heart_float', nameTr: 'Uçan Kalpler', nameEn: 'Floating Hearts', category: 'trending', defaultColor: '#ff4d8d', badgeColor: '#ec4899' },
  { id: 'starlight', nameTr: 'Yıldız Tozu', nameEn: 'Starlight', category: 'trending', defaultColor: '#ffe066', badgeColor: '#eab308' },
  { id: 'diamond_zoom', nameTr: 'Elmas Açılış', nameEn: 'Diamond Opening', category: 'opening', defaultColor: '#00e5ff', badgeColor: '#06b6d4' },
  { id: 'curtain_open', nameTr: 'Perde Açılışı', nameEn: 'Curtain Open', category: 'opening', defaultColor: '#000000', badgeColor: '#475569' },
  { id: 'spotlight', nameTr: 'Sahne Spot Işığı', nameEn: 'Stage Spotlight', category: 'opening', defaultColor: '#fde047', badgeColor: '#f59e0b' },
  { id: 'focus_pull', nameTr: 'Odak Vurgusu', nameEn: 'Focus Vignette', category: 'opening', defaultColor: '#000000', badgeColor: '#64748b' },

  // Glitch (12)
  { id: 'rgb_split', nameTr: 'RGB Ayrışım', nameEn: 'RGB Split', category: 'glitch', defaultColor: '#00e5ff', badgeColor: '#ff2a6d' },
  { id: 'anaglyph_3d', nameTr: '3D Kırmızı-Mavi', nameEn: '3D Anaglyph', category: 'glitch', defaultColor: '#00e5ff', badgeColor: '#ef4444' },
  { id: 'chromatic', nameTr: 'Kromatik Sapma', nameEn: 'Chromatic', category: 'glitch', defaultColor: '#00f5d4', badgeColor: '#00bbf9' },
  { id: 'digital_glitch', nameTr: 'Dijital Glitch', nameEn: 'Digital Glitch', category: 'glitch', defaultColor: '#ff007f', badgeColor: '#f72585' },
  { id: 'scanlines', nameTr: 'Tarama Çizgisi', nameEn: 'Scanlines', category: 'glitch', defaultColor: '#00e5ff', badgeColor: '#4cc9f0' },
  { id: 'pixelate', nameTr: 'Pikselleştirme', nameEn: 'Pixelate', category: 'glitch', defaultColor: '#7c5cff', badgeColor: '#7209b7' },
  { id: 'mosaic_pixel', nameTr: 'Mozaik Blok', nameEn: 'Mosaic Tile', category: 'glitch', defaultColor: '#8b5cf6', badgeColor: '#a855f7' },
  { id: 'crt_retro', nameTr: 'CRT Monitör', nameEn: 'CRT Monitor', category: 'glitch', defaultColor: '#38b000', badgeColor: '#38b000' },
  { id: 'bad_signal', nameTr: 'Bozuk Sinyal', nameEn: 'Bad Signal', category: 'glitch', defaultColor: '#ffffff', badgeColor: '#ff4d6d' },
  { id: 'tv_static', nameTr: 'TV Karıncalanma', nameEn: 'TV Static', category: 'glitch', defaultColor: '#cbd5e1', badgeColor: '#64748b' },
  { id: 'datamosh', nameTr: 'Datamosh Sarsıntı', nameEn: 'Datamosh Shake', category: 'glitch', defaultColor: '#00f5d4', badgeColor: '#9b5de5' },

  // Lens & Light (12)
  { id: 'camera_shake', nameTr: 'Kamera Sarsıntısı', nameEn: 'Camera Shake', category: 'lens', defaultColor: '#ffb703', badgeColor: '#fb8500' },
  { id: 'handheld', nameTr: 'El Kamerası', nameEn: 'Handheld Sway', category: 'lens', defaultColor: '#8ecae6', badgeColor: '#219ebc' },
  { id: 'radial_blur', nameTr: 'Radyal Bulanıklık', nameEn: 'Radial Blur', category: 'lens', defaultColor: '#00e5ff', badgeColor: '#00b4d8' },
  { id: 'motion_blur', nameTr: 'Yatay Hareket Blur', nameEn: 'Motion Blur', category: 'lens', defaultColor: '#a8dadc', badgeColor: '#457b9d' },
  { id: 'vertical_blur', nameTr: 'Dikey Hareket Blur', nameEn: 'Vertical Blur', category: 'lens', defaultColor: '#93c5fd', badgeColor: '#3b82f6' },
  { id: 'bokeh_blur', nameTr: 'Bokeh Işık', nameEn: 'Bokeh Lights', category: 'lens', defaultColor: '#ffd166', badgeColor: '#f77f00' },
  { id: 'heart_bokeh', nameTr: 'Kalp Bokeh', nameEn: 'Heart Bokeh', category: 'lens', defaultColor: '#ff4d8d', badgeColor: '#ec4899' },
  { id: 'light_leak', nameTr: 'Işık Sızıntısı', nameEn: 'Light Leak', category: 'lens', defaultColor: '#ff7b00', badgeColor: '#ff5400' },
  { id: 'lens_flare', nameTr: 'Lens Parlaması', nameEn: 'Lens Flare', category: 'lens', defaultColor: '#ffe066', badgeColor: '#ffbe0b' },
  { id: 'bloom_glow', nameTr: 'Bloom Parıltı', nameEn: 'Bloom Glow', category: 'lens', defaultColor: '#ffffff', badgeColor: '#00e5ff' },
  { id: 'halo_blur', nameTr: 'Halo Rüya', nameEn: 'Halo Dream', category: 'lens', defaultColor: '#ffafcc', badgeColor: '#ff8fab' },
  { id: 'fisheye', nameTr: 'Balık Gözü', nameEn: 'Fisheye', category: 'lens', defaultColor: '#00f5d4', badgeColor: '#00bbf9' },

  // Retro (6)
  { id: 'vhs_tape', nameTr: 'VHS Kaset', nameEn: 'VHS Tape', category: 'retro', defaultColor: '#ff3366', badgeColor: '#e83e8c' },
  { id: 'vhs_datestamp', nameTr: 'VHS REC Damgası', nameEn: 'VHS Datestamp', category: 'retro', defaultColor: '#f59e0b', badgeColor: '#f59e0b' },
  { id: 'cctv_cam', nameTr: 'Güvenlik Kamerası', nameEn: 'CCTV Cam', category: 'retro', defaultColor: '#22c55e', badgeColor: '#16a34a' },
  { id: 'polaroid_frame', nameTr: 'Polaroid Çerçeve', nameEn: 'Polaroid Frame', category: 'retro', defaultColor: '#ffffff', badgeColor: '#94a3b8' },
  { id: 'halftone_dots', nameTr: 'Nokta Baskı (Halftone)', nameEn: 'Halftone Dots', category: 'retro', defaultColor: '#f43f5e', badgeColor: '#fb7185' },
  { id: 'old_movie', nameTr: 'Eski Film Çizikleri', nameEn: 'Old Movie', category: 'retro', defaultColor: '#d4a373', badgeColor: '#a16207' },

  // Party & Mirror (11)
  { id: 'neon_edge', nameTr: 'Neon Kenar', nameEn: 'Neon Edge', category: 'party', defaultColor: '#00e5ff', badgeColor: '#00e5ff' },
  { id: 'chromakey_glow', nameTr: 'Gökkuşağı Çerçeve', nameEn: 'Rainbow Glow Frame', category: 'party', defaultColor: '#00e5ff', badgeColor: '#ec4899' },
  { id: 'kaleidoscope', nameTr: 'Kaleydoskop', nameEn: 'Kaleidoscope', category: 'party', defaultColor: '#ff007f', badgeColor: '#bc13fe' },
  { id: 'mirror_2x', nameTr: '2x Ayna', nameEn: '2x Mirror', category: 'party', defaultColor: '#3a86ff', badgeColor: '#3a86ff' },
  { id: 'mirror_4x', nameTr: '4x Grid Ayna', nameEn: '4x Grid Mirror', category: 'party', defaultColor: '#8338ec', badgeColor: '#8338ec' },
  { id: 'split_2x2', nameTr: '2x2 Çoklu Ekran', nameEn: '2x2 Multi-Cam', category: 'party', defaultColor: '#00e5ff', badgeColor: '#06b6d4' },
  { id: 'disco_flash', nameTr: 'Disko Flaşı', nameEn: 'Disco Flash', category: 'party', defaultColor: '#ff006e', badgeColor: '#ff006e' },
  { id: 'strobe', nameTr: 'Strobe Nabız', nameEn: 'Strobe Pulse', category: 'party', defaultColor: '#ffffff', badgeColor: '#f59e0b' },
  { id: 'flash_warn', nameTr: 'Kırmızı Alarm', nameEn: 'Flash Warning', category: 'party', defaultColor: '#ff2a2a', badgeColor: '#ef4444' },
  { id: 'vignette_pulse', nameTr: 'Vinyet Nabzı', nameEn: 'Vignette Pulse', category: 'party', defaultColor: '#000000', badgeColor: '#475569' },
  { id: 'electric_sparks', nameTr: 'Elektrik Kıvılcım', nameEn: 'Electric Sparks', category: 'party', defaultColor: '#00e5ff', badgeColor: '#06b6d4' },
  { id: 'confetti', nameTr: 'Konfeti Yağmuru', nameEn: 'Confetti', category: 'party', defaultColor: '#ffbe0b', badgeColor: '#f97316' },
  { id: 'matrix_rain', nameTr: 'Matrix Yağmuru', nameEn: 'Matrix Rain', category: 'party', defaultColor: '#00ff66', badgeColor: '#10b981' },

  // Nature & Atmosphere (9)
  { id: 'rain_drops', nameTr: 'Yağmur Damlaları', nameEn: 'Rain Drops', category: 'nature', defaultColor: '#a8dadc', badgeColor: '#0ea5e9' },
  { id: 'snowfall', nameTr: 'Kar Yağışı', nameEn: 'Snowfall', category: 'nature', defaultColor: '#ffffff', badgeColor: '#94a3b8' },
  { id: 'snow_blizzard', nameTr: 'Tipi Kar Fırtınası', nameEn: 'Blizzard Storm', category: 'nature', defaultColor: '#e0f2fe', badgeColor: '#38bdf8' },
  { id: 'fire_embers', nameTr: 'Ateş Kıvılcımı', nameEn: 'Fire Embers', category: 'nature', defaultColor: '#ff6b00', badgeColor: '#ea580c' },
  { id: 'lightning_bolt', nameTr: 'Şimşek Çakması', nameEn: 'Lightning Bolt', category: 'nature', defaultColor: '#bae6fd', badgeColor: '#38bdf8' },
  { id: 'aurora', nameTr: 'Kuzey Işıkları', nameEn: 'Aurora Lights', category: 'nature', defaultColor: '#34d399', badgeColor: '#10b981' },
  { id: 'water_ripple', nameTr: 'Su Dalgası Yansıma', nameEn: 'Water Ripple', category: 'nature', defaultColor: '#38bdf8', badgeColor: '#0284c7' },
  { id: 'sunbeams', nameTr: 'Güneş Hüzmeleri', nameEn: 'Sunbeams', category: 'nature', defaultColor: '#fde047', badgeColor: '#eab308' },

  // Cinema & Art (11)
  { id: 'letterbox', nameTr: '2.35:1 Sinema Barı', nameEn: 'Cinema Bars', category: 'cinema', defaultColor: '#000000', badgeColor: '#334155' },
  { id: 'film_burn', nameTr: 'Film Yanığı', nameEn: 'Film Burn', category: 'cinema', defaultColor: '#ff5400', badgeColor: '#f97316' },
  { id: 'red_pop', nameTr: 'Kırmızı Seçici Vurgu', nameEn: 'Red Color Pop', category: 'cinema', defaultColor: '#ef4444', badgeColor: '#dc2626' },
  { id: 'oil_paint', nameTr: 'Yağlı Boya Tablo', nameEn: 'Oil Painting', category: 'cinema', defaultColor: '#f59e0b', badgeColor: '#d97706' },
  { id: 'comic_pop', nameTr: 'Çizgi Roman', nameEn: 'Comic Halftone', category: 'cinema', defaultColor: '#ffbe0b', badgeColor: '#eab308' },
  { id: 'sketch_edge', nameTr: 'Karakalem Eskiz', nameEn: 'Sketch Outline', category: 'cinema', defaultColor: '#ffffff', badgeColor: '#64748b' },
  { id: 'thermal', nameTr: 'Termal Kamera', nameEn: 'Thermal Vision', category: 'cinema', defaultColor: '#ff0055', badgeColor: '#e11d48' },
  { id: 'night_vision', nameTr: 'Gece Görüşü', nameEn: 'Night Vision', category: 'cinema', defaultColor: '#22ff66', badgeColor: '#16a34a' },
  { id: 'xray', nameTr: 'X-Ray Röntgen', nameEn: 'X-Ray', category: 'cinema', defaultColor: '#00e5ff', badgeColor: '#0284c7' },
  { id: 'duotone', nameTr: 'İki Tonlu Sanat', nameEn: 'Duotone', category: 'cinema', defaultColor: '#7c5cff', badgeColor: '#6366f1' },
  { id: 'posterize', nameTr: 'Posterize', nameEn: 'Posterize', category: 'cinema', defaultColor: '#ff007f', badgeColor: '#db2777' },
];

let fxBufA: HTMLCanvasElement | null = null;
let fxBufB: HTMLCanvasElement | null = null;

function ensureBuf(buf: HTMLCanvasElement | null, w: number, h: number): HTMLCanvasElement {
  const c = buf || document.createElement('canvas');
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  return c;
}

function hash01(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function applyVideoEffects(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  effects: AppliedEffect[],
  timeSec: number
): void {
  if (!effects || effects.length === 0) return;
  for (const fx of effects) {
    applySingleEffect(ctx, w, h, fx, timeSec);
  }
}

export function applySingleEffect(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  fx: AppliedEffect,
  timeSec: number
): void {
  const k = Math.max(0.05, Math.min(1, (fx.intensity ?? 70) / 100));
  const spd = Math.max(0.15, ((fx.speed ?? 50) / 50));
  const t = timeSec * spd;
  const col = fx.color || '#00e5ff';

  switch (fx.effectId) {
    case 'rgb_split':
    case 'chromatic':
    case 'prism': {
      fxBufA = ensureBuf(fxBufA, w, h);
      const bctx = fxBufA.getContext('2d')!;
      bctx.clearRect(0, 0, w, h);
      bctx.drawImage(ctx.canvas, 0, 0, w, h);
      const shift = Math.max(3, w * 0.015 * k * (0.65 + 0.35 * Math.sin(t * 7)));
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.55 * k;
      ctx.drawImage(fxBufA, -shift, fx.effectId === 'prism' ? -shift * 0.5 : 0);
      ctx.drawImage(fxBufA, shift, fx.effectId === 'prism' ? shift * 0.5 : 0);
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.08 * k;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      break;
    }

    case 'vhs_tape': {
      fxBufA = ensureBuf(fxBufA, w, h);
      fxBufA.getContext('2d')!.drawImage(ctx.canvas, 0, 0, w, h);
      ctx.save();
      // Chroma bleed + jitter strips
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.35 * k;
      ctx.drawImage(fxBufA, 4 * k, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      const barY = ((t * 140) % (h + 80)) - 40;
      for (let i = 0; i < 6; i++) {
        const y = ((barY + i * 7) % h + h) % h;
        const sh = 4 + (i % 3) * 3;
        const dx = (hash01(Math.floor(t * 30) + i) - 0.5) * 28 * k;
        ctx.drawImage(fxBufA, 0, y, w, sh, dx, y, w, sh);
      }
      ctx.fillStyle = `rgba(0,0,0,${0.25 * k})`;
      for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1.5);
      // VHS timestamp vibe
      ctx.fillStyle = `rgba(255,255,255,${0.65 * k})`;
      ctx.font = `bold ${Math.max(12, Math.round(h * 0.025))}px monospace`;
      ctx.fillText('▶ PLAY  SP  VHS', Math.round(w * 0.05), Math.round(h * 0.09));
      ctx.restore();
      break;
    }

    case 'digital_glitch':
    case 'bad_signal':
    case 'datamosh': {
      fxBufA = ensureBuf(fxBufA, w, h);
      fxBufA.getContext('2d')!.drawImage(ctx.canvas, 0, 0, w, h);
      ctx.save();
      const slices = Math.round(8 + 14 * k);
      const tick = Math.floor(t * 18);
      for (let i = 0; i < slices; i++) {
        const sy = hash01(tick * 13 + i) * h;
        const sh = 6 + hash01(tick * 17 + i) * h * 0.07;
        const dx = (hash01(tick * 23 + i) - 0.5) * w * 0.14 * k;
        ctx.drawImage(fxBufA, 0, sy, w, sh, dx, sy, w, sh);
        if (i % 3 === 0) {
          ctx.fillStyle = i % 2 === 0 ? `rgba(0,229,255,${0.22 * k})` : `rgba(255,0,127,${0.22 * k})`;
          ctx.fillRect(0, sy, w, Math.max(2, sh * 0.35));
        }
      }
      ctx.restore();
      break;
    }

    case 'scanlines':
    case 'crt_retro': {
      ctx.save();
      const step = Math.max(3, Math.round(h / 180));
      ctx.fillStyle = `rgba(0,0,0,${(0.38 * k).toFixed(3)})`;
      for (let y = 0; y < h; y += step * 2) {
        ctx.fillRect(0, y, w, step);
      }
      if (fx.effectId === 'crt_retro') {
        const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.72);
        g.addColorStop(0, 'rgba(0,255,100,0.04)');
        g.addColorStop(1, `rgba(0,0,0,${0.62 * k})`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
      break;
    }

    case 'pixelate': {
      const block = Math.max(4, Math.round(6 + 28 * k));
      const pw = Math.max(8, Math.floor(w / block));
      const ph = Math.max(8, Math.floor(h / block));
      fxBufA = ensureBuf(fxBufA, pw, ph);
      const bctx = fxBufA.getContext('2d')!;
      bctx.imageSmoothingEnabled = false;
      bctx.drawImage(ctx.canvas, 0, 0, pw, ph);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(fxBufA, 0, 0, pw, ph, 0, 0, w, h);
      ctx.restore();
      break;
    }

    case 'tv_static': {
      ctx.save();
      const count = Math.round(2500 * k);
      const tick = Math.floor(t * 30);
      for (let i = 0; i < count; i++) {
        const x = hash01(tick + i * 1.13) * w;
        const y = hash01(tick + i * 2.71) * h;
        const bright = hash01(tick + i * 3.91) > 0.5 ? 255 : 20;
        ctx.fillStyle = `rgba(${bright},${bright},${bright},${(0.45 * k).toFixed(2)})`;
        ctx.fillRect(x, y, 2.5, 2.5);
      }
      ctx.restore();
      break;
    }

    case 'zoom_pulse':
    case 'camera_shake':
    case 'handheld': {
      fxBufA = ensureBuf(fxBufA, w, h);
      fxBufA.getContext('2d')!.drawImage(ctx.canvas, 0, 0, w, h);
      ctx.save();
      ctx.clearRect(0, 0, w, h);
      if (fx.effectId === 'zoom_pulse') {
        const beat = Math.pow(Math.abs(Math.sin(t * Math.PI * 2)), 4);
        const z = 1 + beat * 0.16 * k;
        ctx.translate(w / 2, h / 2);
        ctx.scale(z, z);
        ctx.drawImage(fxBufA, -w / 2, -h / 2);
      } else if (fx.effectId === 'camera_shake') {
        const dx = Math.sin(t * 39) * w * 0.025 * k;
        const dy = Math.cos(t * 47) * h * 0.025 * k;
        const z = 1 + 0.07 * k;
        ctx.translate(w / 2 + dx, h / 2 + dy);
        ctx.scale(z, z);
        ctx.drawImage(fxBufA, -w / 2, -h / 2);
      } else {
        const dx = Math.sin(t * 2.2) * w * 0.015 * k;
        const dy = Math.cos(t * 1.7) * h * 0.015 * k;
        const rot = Math.sin(t * 1.3) * 0.025 * k;
        ctx.translate(w / 2 + dx, h / 2 + dy);
        ctx.rotate(rot);
        ctx.scale(1.06, 1.06);
        ctx.drawImage(fxBufA, -w / 2, -h / 2);
      }
      ctx.restore();
      break;
    }

    case 'radial_blur':
    case 'motion_blur': {
      fxBufA = ensureBuf(fxBufA, w, h);
      fxBufA.getContext('2d')!.drawImage(ctx.canvas, 0, 0, w, h);
      ctx.save();
      const passes = 5;
      ctx.globalAlpha = 0.18 * k;
      for (let i = 1; i <= passes; i++) {
        if (fx.effectId === 'radial_blur') {
          const z = 1 + i * 0.022 * k;
          ctx.save();
          ctx.translate(w / 2, h / 2);
          ctx.scale(z, z);
          ctx.drawImage(fxBufA, -w / 2, -h / 2);
          ctx.restore();
        } else {
          ctx.drawImage(fxBufA, i * 6 * k, 0);
          ctx.drawImage(fxBufA, -i * 6 * k, 0);
        }
      }
      ctx.restore();
      break;
    }

    case 'bokeh_blur': {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const count = Math.round(18 + 20 * k);
      for (let i = 0; i < count; i++) {
        const cx = ((hash01(i * 11) + t * 0.04 * (i % 2 === 0 ? 1 : -1)) % 1.2 - 0.1) * w;
        const cy = ((hash01(i * 19) + Math.sin(t + i) * 0.05) % 1) * h;
        const r = (14 + hash01(i * 31) * 44) * (w / 1080);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        const c = i % 3 === 0 ? col : i % 3 === 1 ? '#ffd166' : '#ff8fab';
        g.addColorStop(0, `${c}55`);
        g.addColorStop(0.7, `${c}22`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case 'light_leak':
    case 'film_burn': {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const pulse = 0.55 + 0.45 * Math.sin(t * 2.6);
      const lx = w * (0.15 + 0.7 * (0.5 + 0.5 * Math.sin(t * 1.1)));
      const g = ctx.createRadialGradient(lx, h * 0.25, 0, lx, h * 0.25, w * 0.72);
      g.addColorStop(0, `rgba(255,140,40,${(0.72 * k * pulse).toFixed(3)})`);
      g.addColorStop(0.45, `rgba(255,50,80,${(0.36 * k * pulse).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      break;
    }

    case 'lens_flare': {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const fxX = w * (0.25 + 0.5 * (0.5 + 0.5 * Math.sin(t * 0.7)));
      const fxY = h * 0.28;
      const g = ctx.createRadialGradient(fxX, fxY, 0, fxX, fxY, w * 0.45);
      g.addColorStop(0, `rgba(255,255,230,${0.9 * k})`);
      g.addColorStop(0.25, `rgba(255,205,90,${0.45 * k})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Anamorphic streak
      ctx.fillStyle = `rgba(0,229,255,${0.32 * k})`;
      ctx.fillRect(0, fxY - 3, w, 6);
      ctx.restore();
      break;
    }

    case 'bloom_glow':
    case 'halo_blur': {
      fxBufA = ensureBuf(fxBufA, Math.max(64, w >> 2), Math.max(64, h >> 2));
      const bctx = fxBufA.getContext('2d')!;
      bctx.clearRect(0, 0, fxBufA.width, fxBufA.height);
      bctx.filter = `blur(${Math.round(8 * k)}px) brightness(1.3)`;
      bctx.drawImage(ctx.canvas, 0, 0, fxBufA.width, fxBufA.height);
      bctx.filter = 'none';
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.58 * k;
      ctx.drawImage(fxBufA, 0, 0, w, h);
      ctx.restore();
      break;
    }

    case 'fisheye': {
      fxBufA = ensureBuf(fxBufA, w, h);
      fxBufA.getContext('2d')!.drawImage(ctx.canvas, 0, 0, w, h);
      ctx.save();
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, h);
      const r = Math.min(w, h) * 0.5;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      ctx.clip();
      const s = 1 + 0.28 * k;
      ctx.drawImage(fxBufA, (w - w * s) / 2, (h - h * s) / 2, w * s, h * s);
      const vig = ctx.createRadialGradient(w / 2, h / 2, r * 0.65, w / 2, h / 2, r);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.85)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      break;
    }

    case 'mirror_2x':
    case 'mirror_4x':
    case 'kaleidoscope': {
      fxBufA = ensureBuf(fxBufA, w, h);
      fxBufA.getContext('2d')!.drawImage(ctx.canvas, 0, 0, w, h);
      ctx.save();
      if (fx.effectId === 'mirror_2x') {
        ctx.drawImage(fxBufA, 0, 0, w / 2, h, 0, 0, w / 2, h);
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(fxBufA, 0, 0, w / 2, h, 0, 0, w / 2, h);
      } else {
        const hw = w / 2;
        const hh = h / 2;
        ctx.drawImage(fxBufA, 0, 0, w, h, 0, 0, hw, hh);
        ctx.save(); ctx.translate(w, 0); ctx.scale(-1, 1); ctx.drawImage(fxBufA, 0, 0, w, h, 0, 0, hw, hh); ctx.restore();
        ctx.save(); ctx.translate(0, h); ctx.scale(1, -1); ctx.drawImage(fxBufA, 0, 0, w, h, 0, 0, hw, hh); ctx.restore();
        ctx.save(); ctx.translate(w, h); ctx.scale(-1, -1); ctx.drawImage(fxBufA, 0, 0, w, h, 0, 0, hw, hh); ctx.restore();
        if (fx.effectId === 'kaleidoscope') {
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = 0.25 * k;
          ctx.translate(w / 2, h / 2);
          ctx.rotate(t * 0.45);
          ctx.drawImage(fxBufA, -w / 2, -h / 2, w, h);
        }
      }
      ctx.restore();
      break;
    }

    case 'neon_edge':
    case 'sketch_edge': {
      const sw = Math.min(360, w);
      const sh = Math.max(1, Math.round((sw / w) * h));
      fxBufA = ensureBuf(fxBufA, sw, sh);
      const bctx = fxBufA.getContext('2d', { willReadFrequently: true })!;
      bctx.drawImage(ctx.canvas, 0, 0, sw, sh);
      const src = bctx.getImageData(0, 0, sw, sh);
      const out = bctx.createImageData(sw, sh);
      const sd = src.data;
      const od = out.data;
      const isNeon = fx.effectId === 'neon_edge';
      const [er, eg, eb] = hexToRgb(col);
      for (let y = 1; y < sh - 1; y++) {
        for (let x = 1; x < sw - 1; x++) {
          const i = (y * sw + x) * 4;
          const rIdx = i + 4;
          const bIdx = i + sw * 4;
          const g1 = (sd[i] + sd[i + 1] + sd[i + 2]) / 3;
          const g2 = (sd[rIdx] + sd[rIdx + 1] + sd[rIdx + 2]) / 3;
          const g3 = (sd[bIdx] + sd[bIdx + 1] + sd[bIdx + 2]) / 3;
          const edge = Math.min(255, (Math.abs(g1 - g2) + Math.abs(g1 - g3)) * (2.2 + k * 2));
          if (isNeon) {
            od[i] = Math.round((er * edge) / 255);
            od[i + 1] = Math.round((eg * edge) / 255);
            od[i + 2] = Math.round((eb * edge) / 255);
            od[i + 3] = 255;
          } else {
            const v = Math.max(0, 255 - edge);
            od[i] = v;
            od[i + 1] = v;
            od[i + 2] = v;
            od[i + 3] = 255;
          }
        }
      }
      bctx.putImageData(out, 0, 0);
      ctx.save();
      if (isNeon) {
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = 0.85 * k;
      } else {
        ctx.globalAlpha = 0.9 * k;
      }
      ctx.drawImage(fxBufA, 0, 0, w, h);
      ctx.restore();
      break;
    }

    case 'disco_flash': {
      ctx.save();
      ctx.globalCompositeOperation = 'overlay';
      const hue = Math.floor((t * 180) % 360);
      ctx.fillStyle = `hsla(${hue}, 95%, 55%, ${(0.35 * k).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      break;
    }

    case 'strobe': {
      const on = Math.sin(t * 28) > 0.35;
      if (on) {
        ctx.save();
        ctx.fillStyle = `rgba(255,255,255,${(0.45 * k).toFixed(2)})`;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
      break;
    }

    case 'flash_warn': {
      const pulse = 0.5 + 0.5 * Math.sin(t * 10);
      ctx.save();
      const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.72);
      g.addColorStop(0, 'rgba(255,0,0,0)');
      g.addColorStop(1, `rgba(255,25,35,${(0.65 * k * pulse).toFixed(3)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      break;
    }

    case 'vignette_pulse': {
      const p = 0.4 + 0.6 * Math.abs(Math.sin(t * 4.5));
      ctx.save();
      const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.7);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, `rgba(0,0,0,${(0.88 * k * p).toFixed(3)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      break;
    }

    case 'rain_drops': {
      ctx.save();
      ctx.strokeStyle = `rgba(190,230,255,${(0.55 * k).toFixed(2)})`;
      ctx.lineWidth = Math.max(1.2, w * 0.002);
      const count = Math.round(90 * k);
      for (let i = 0; i < count; i++) {
        const rx = ((hash01(i * 17) + t * 0.15) % 1) * w;
        const ry = ((hash01(i * 29) + t * (1.2 + hash01(i) * 0.6)) % 1) * h;
        const len = (18 + hash01(i * 43) * 26) * (h / 1080);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - len * 0.18, ry + len);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'snowfall': {
      ctx.save();
      const count = Math.round(80 * k);
      for (let i = 0; i < count; i++) {
        const sx = ((hash01(i * 13) + Math.sin(t * 1.3 + i) * 0.03 + 1) % 1) * w;
        const sy = ((hash01(i * 37) + t * (0.22 + hash01(i) * 0.18)) % 1) * h;
        const r = (2 + hash01(i * 53) * 5) * (w / 1080);
        ctx.fillStyle = `rgba(255,255,255,${(0.75 * k).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case 'fire_embers':
    case 'electric_sparks':
    case 'starlight':
    case 'confetti':
    case 'heart_float':
    case 'matrix_rain': {
      ctx.save();
      const count = Math.round(55 * k);
      const palette = ['#ffbe0b', '#fb5607', '#ff006e', '#8338ec', '#3a86ff', '#00e5ff'];
      for (let i = 0; i < count; i++) {
        const px = ((hash01(i * 23) + Math.sin(t * 1.8 + i) * 0.04 + 1) % 1) * w;
        const dir = fx.effectId === 'confetti' || fx.effectId === 'matrix_rain' ? 1 : -1;
        const rawY = hash01(i * 41) + dir * t * (0.28 + hash01(i) * 0.35);
        const py = (((rawY % 1) + 1) % 1) * h;

        if (fx.effectId === 'matrix_rain') {
          ctx.fillStyle = `rgba(0,255,102,${(0.78 * k).toFixed(2)})`;
          ctx.font = `bold ${Math.max(11, Math.round(h * 0.022))}px monospace`;
          const ch = String.fromCharCode(0x30a0 + ((Math.floor(t * 10 + i * 7)) % 48));
          ctx.fillText(ch, px, py);
        } else if (fx.effectId === 'heart_float') {
          ctx.fillStyle = `rgba(255,77,141,${(0.8 * k).toFixed(2)})`;
          ctx.font = `${Math.max(14, Math.round(h * 0.035))}px sans-serif`;
          ctx.fillText('❤', px, py);
        } else if (fx.effectId === 'confetti') {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(t * 5 + i);
          ctx.fillStyle = palette[i % palette.length];
          ctx.globalAlpha = 0.85 * k;
          ctx.fillRect(-5, -3, 10, 6);
          ctx.restore();
        } else if (fx.effectId === 'starlight') {
          const tw = 0.3 + 0.7 * Math.abs(Math.sin(t * 4 + i * 1.7));
          ctx.fillStyle = `rgba(255,240,150,${(tw * k).toFixed(2)})`;
          const r = (2.5 + hash01(i * 7) * 4) * (w / 1080);
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = fx.effectId === 'electric_sparks' ? col : i % 2 === 0 ? '#ff9e00' : '#ff3c00';
          ctx.globalAlpha = (0.45 + 0.55 * hash01(i * 9)) * k;
          const r = (2 + hash01(i * 5) * 4.5) * (w / 1080);
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      break;
    }

    case 'letterbox': {
      ctx.save();
      const barH = Math.round(h * 0.115 * k);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, barH);
      ctx.fillRect(0, h - barH, w, barH);
      ctx.restore();
      break;
    }

    case 'old_movie': {
      ctx.save();
      ctx.globalCompositeOperation = 'color';
      ctx.fillStyle = `rgba(195,160,115,${0.65 * k})`;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = `rgba(255,255,255,${0.32 * k})`;
      ctx.lineWidth = 1.2;
      const tick = Math.floor(t * 24);
      for (let i = 0; i < 4; i++) {
        const sx = hash01(tick * 11 + i) * w;
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx + (hash01(i + tick) - 0.5) * 14, h);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'comic_pop':
    case 'posterize':
    case 'thermal':
    case 'night_vision':
    case 'xray':
    case 'duotone': {
      const sw = Math.min(360, w);
      const sh = Math.max(1, Math.round((sw / w) * h));
      fxBufB = ensureBuf(fxBufB, sw, sh);
      const bctx = fxBufB.getContext('2d', { willReadFrequently: true })!;
      bctx.drawImage(ctx.canvas, 0, 0, sw, sh);
      const img = bctx.getImageData(0, 0, sw, sh);
      const d = img.data;
      const [dr, dg, db] = hexToRgb(col);
      for (let i = 0; i < d.length; i += 4) {
        const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
        let nr = d[i], ng = d[i + 1], nb = d[i + 2];
        if (fx.effectId === 'xray') {
          nr = Math.round((1 - lum) * 140);
          ng = Math.round((1 - lum) * 235);
          nb = Math.round((1 - lum) * 255);
        } else if (fx.effectId === 'night_vision') {
          nr = Math.round(lum * 55);
          ng = Math.min(255, Math.round(lum * 255 * 1.15));
          nb = Math.round(lum * 90);
        } else if (fx.effectId === 'thermal') {
          if (lum < 0.33) {
            nr = Math.round(lum * 3 * 120); ng = 20; nb = 210;
          } else if (lum < 0.66) {
            const u = (lum - 0.33) * 3;
            nr = Math.round(120 + u * 135); ng = Math.round(u * 80); nb = Math.round(210 * (1 - u));
          } else {
            const u = (lum - 0.66) * 3;
            nr = 255; ng = Math.round(80 + u * 175); nb = Math.round(u * 140);
          }
        } else if (fx.effectId === 'duotone') {
          nr = Math.round(18 + lum * dr);
          ng = Math.round(12 + lum * dg);
          nb = Math.round(34 + lum * db);
        } else {
          const levels = fx.effectId === 'comic_pop' ? 5 : 4;
          nr = Math.round((Math.round(d[i] / 255 * levels) / levels) * 255);
          ng = Math.round((Math.round(d[i + 1] / 255 * levels) / levels) * 255);
          nb = Math.round((Math.round(d[i + 2] / 255 * levels) / levels) * 255);
        }
        d[i] = Math.round(d[i] * (1 - k) + nr * k);
        d[i + 1] = Math.round(d[i + 1] * (1 - k) + ng * k);
        d[i + 2] = Math.round(d[i + 2] * (1 - k) + nb * k);
      }
      bctx.putImageData(img, 0, 0);
      ctx.drawImage(fxBufB, 0, 0, w, h);
      break;
    }

    case 'ghost_trail': {
      fxBufA = ensureBuf(fxBufA, w, h);
      fxBufA.getContext('2d')!.drawImage(ctx.canvas, 0, 0, w, h);
      ctx.save();
      for (let i = 1; i <= 3; i++) {
        ctx.globalAlpha = (0.35 / i) * k;
        const off = i * 16 * k * Math.sin(t * 2.5 + i);
        ctx.drawImage(fxBufA, off, -off * 0.4, w, h);
      }
      ctx.restore();
      break;
    }

    case 'speed_lines': {
      ctx.save();
      const rays = Math.round(28 + 24 * k);
      const inner = Math.min(w, h) * (0.34 - 0.08 * k);
      const outer = Math.hypot(w, h) * 0.6;
      ctx.strokeStyle = col;
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * Math.PI * 2 + Math.floor(t * 14) * 0.13;
        const r1 = inner + hash01(i + Math.floor(t * 12)) * 45;
        ctx.lineWidth = 1.5 + hash01(i * 3) * 3.5;
        ctx.globalAlpha = (0.35 + hash01(i * 7) * 0.5) * k;
        ctx.beginPath();
        ctx.moveTo(w / 2 + Math.cos(a) * r1, h / 2 + Math.sin(a) * r1);
        ctx.lineTo(w / 2 + Math.cos(a) * outer, h / 2 + Math.sin(a) * outer);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'split_3way':
    case 'split_2x2': {
      fxBufA = ensureBuf(fxBufA, w, h);
      fxBufA.getContext('2d')!.drawImage(ctx.canvas, 0, 0, w, h);
      ctx.save();
      ctx.clearRect(0, 0, w, h);
      if (fx.effectId === 'split_2x2') {
        const hw = w / 2;
        const hh = h / 2;
        ctx.drawImage(fxBufA, 0, 0, hw, hh);
        ctx.drawImage(fxBufA, hw, 0, hw, hh);
        ctx.drawImage(fxBufA, 0, hh, hw, hh);
        ctx.drawImage(fxBufA, hw, hh, hw, hh);
      } else {
        const cw = w / 3;
        ctx.drawImage(fxBufA, w * 0.17, 0, w * 0.66, h, 0, 0, cw, h);
        ctx.drawImage(fxBufA, w * 0.17, 0, w * 0.66, h, cw, 0, cw, h);
        ctx.drawImage(fxBufA, w * 0.17, 0, w * 0.66, h, cw * 2, 0, cw, h);
      }
      ctx.restore();
      break;
    }

    case 'diamond_zoom': {
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.5);
      const r = Math.max(w, h) * (0.28 + 0.45 * pulse * k);
      ctx.save();
      ctx.fillStyle = `rgba(0,0,0,${(0.75 * k).toFixed(2)})`;
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.moveTo(w / 2, h / 2 - r);
      ctx.lineTo(w / 2 + r, h / 2);
      ctx.lineTo(w / 2, h / 2 + r);
      ctx.lineTo(w / 2 - r, h / 2);
      ctx.closePath();
      ctx.fill('evenodd');
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2 - r);
      ctx.lineTo(w / 2 + r, h / 2);
      ctx.lineTo(w / 2, h / 2 + r);
      ctx.lineTo(w / 2 - r, h / 2);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'curtain_open': {
      const p = Math.min(1, t * 0.7);
      const cover = (w / 2) * (1 - p) * k;
      ctx.save();
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, cover, h);
      ctx.fillRect(w - cover, 0, cover, h);
      ctx.restore();
      break;
    }

    case 'spotlight':
    case 'focus_pull': {
      const sx = fx.effectId === 'spotlight' ? w * (0.5 + 0.22 * Math.sin(t * 1.4)) : w * 0.5;
      const sy = fx.effectId === 'spotlight' ? h * (0.45 + 0.14 * Math.cos(t * 1.1)) : h * 0.5;
      const r = Math.min(w, h) * (0.28 + (1 - k) * 0.25);
      ctx.save();
      const g = ctx.createRadialGradient(sx, sy, r * 0.5, sx, sy, Math.max(w, h) * 0.65);
      g.addColorStop(0, fx.effectId === 'spotlight' ? `rgba(255,245,190,${0.12 * k})` : 'rgba(0,0,0,0)');
      g.addColorStop(1, `rgba(0,0,0,${(0.86 * k).toFixed(2)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      break;
    }

    case 'anaglyph_3d': {
      fxBufA = ensureBuf(fxBufA, w, h);
      fxBufA.getContext('2d')!.drawImage(ctx.canvas, 0, 0, w, h);
      const off = Math.round(10 * k);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.45 * k;
      ctx.fillStyle = '#ff0033';
      ctx.drawImage(fxBufA, -off, 0);
      ctx.fillStyle = '#00e5ff';
      ctx.drawImage(fxBufA, off, 0);
      ctx.restore();
      break;
    }

    case 'mosaic_pixel': {
      const cell = Math.max(6, Math.round(8 + 22 * k));
      const pw = Math.max(8, Math.floor(w / cell));
      const ph = Math.max(8, Math.floor(h / cell));
      fxBufA = ensureBuf(fxBufA, pw, ph);
      const bctx = fxBufA.getContext('2d')!;
      bctx.imageSmoothingEnabled = false;
      bctx.drawImage(ctx.canvas, 0, 0, pw, ph);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(fxBufA, 0, 0, pw, ph, 0, 0, w, h);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += cell) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y < h; y += cell) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'vertical_blur': {
      fxBufA = ensureBuf(fxBufA, w, h);
      fxBufA.getContext('2d')!.drawImage(ctx.canvas, 0, 0, w, h);
      ctx.save();
      ctx.globalAlpha = 0.2 * k;
      for (let i = 1; i <= 5; i++) {
        ctx.drawImage(fxBufA, 0, i * 6 * k);
        ctx.drawImage(fxBufA, 0, -i * 6 * k);
      }
      ctx.restore();
      break;
    }

    case 'heart_bokeh': {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const count = Math.round(14 + 14 * k);
      for (let i = 0; i < count; i++) {
        const hx = ((hash01(i * 19) + Math.sin(t * 0.7 + i) * 0.05 + 1) % 1) * w;
        const hy = ((hash01(i * 31) - t * 0.12 * (0.5 + hash01(i))) % 1 + 1) % 1 * h;
        const sz = (18 + hash01(i * 41) * 28) * (w / 1080);
        ctx.fillStyle = i % 2 === 0 ? `rgba(255,77,141,${0.48 * k})` : `rgba(0,229,255,${0.36 * k})`;
        ctx.font = `${Math.round(sz)}px sans-serif`;
        ctx.fillText('♥', hx, hy);
      }
      ctx.restore();
      break;
    }

    case 'vhs_datestamp':
    case 'cctv_cam': {
      ctx.save();
      if (fx.effectId === 'cctv_cam') {
        ctx.globalCompositeOperation = 'color';
        ctx.fillStyle = `rgba(34,197,94,${0.65 * k})`;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
      }
      const fs = Math.max(13, Math.round(h * 0.032));
      ctx.font = `bold ${fs}px monospace`;
      const blink = Math.sin(t * 5) > 0;
      ctx.fillStyle = blink ? '#ff2a2a' : 'rgba(255,42,42,0.25)';
      ctx.beginPath();
      ctx.arc(w * 0.06, h * 0.08, fs * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      const secStr = String(Math.floor(t % 60)).padStart(2, '0');
      ctx.fillText(fx.effectId === 'cctv_cam' ? `CAM-01 • 00:${secStr}` : `REC • DEC 18  00:${secStr}`, w * 0.09, h * 0.09);
      // Corner viewfinders
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      const m = w * 0.035;
      const b = Math.min(w, h) * 0.06;
      ctx.beginPath();
      ctx.moveTo(m, m + b); ctx.lineTo(m, m); ctx.lineTo(m + b, m);
      ctx.moveTo(w - m - b, m); ctx.lineTo(w - m, m); ctx.lineTo(w - m, m + b);
      ctx.moveTo(m, h - m - b); ctx.lineTo(m, h - m); ctx.lineTo(m + b, h - m);
      ctx.moveTo(w - m - b, h - m); ctx.lineTo(w - m, h - m); ctx.lineTo(w - m, h - m - b);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'polaroid_frame': {
      ctx.save();
      const padX = w * 0.06 * k;
      const padTop = h * 0.05 * k;
      const padBot = h * 0.16 * k;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, w, padTop);
      ctx.fillRect(0, 0, padX, h);
      ctx.fillRect(w - padX, 0, padX, h);
      ctx.fillRect(0, h - padBot, w, padBot);
      ctx.fillStyle = '#334155';
      ctx.font = `italic bold ${Math.max(14, Math.round(h * 0.04))}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText('CutCraft Pro Moment', w / 2, h - padBot * 0.35);
      ctx.restore();
      break;
    }

    case 'halftone_dots': {
      ctx.save();
      const step = Math.max(8, Math.round(14 - 5 * k));
      ctx.fillStyle = `rgba(0,0,0,${(0.32 * k).toFixed(2)})`;
      for (let y = 0; y < h; y += step) {
        for (let x = (y / step) % 2 === 0 ? 0 : step / 2; x < w; x += step) {
          ctx.beginPath();
          ctx.arc(x, y, step * 0.24 * k, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      break;
    }

    case 'chromakey_glow': {
      ctx.save();
      const hue = Math.floor((t * 120) % 360);
      const bw = Math.max(6, w * 0.015 * k);
      ctx.strokeStyle = `hsl(${hue}, 95%, 60%)`;
      ctx.lineWidth = bw;
      ctx.shadowColor = `hsl(${hue}, 95%, 60%)`;
      ctx.shadowBlur = 24 * k;
      ctx.strokeRect(bw / 2, bw / 2, w - bw, h - bw);
      ctx.restore();
      break;
    }

    case 'snow_blizzard': {
      ctx.save();
      ctx.fillStyle = `rgba(186,230,253,${(0.14 * k).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
      const count = Math.round(110 * k);
      for (let i = 0; i < count; i++) {
        const sx = ((hash01(i * 19) + t * 0.75) % 1) * w;
        const sy = ((hash01(i * 37) + t * (0.45 + hash01(i) * 0.35)) % 1) * h;
        const r = (2 + hash01(i * 13) * 4) * (w / 1080);
        ctx.fillStyle = `rgba(255,255,255,${(0.8 * k).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case 'lightning_bolt': {
      const flash = Math.sin(t * 7.5) > 0.78;
      if (flash) {
        ctx.save();
        ctx.fillStyle = `rgba(224,242,254,${(0.32 * k).toFixed(2)})`;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#ffffff';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 18;
        ctx.lineWidth = 3.5;
        let bx = w * (0.25 + 0.5 * hash01(Math.floor(t * 6)));
        let by = 0;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        for (let seg = 1; seg <= 7; seg++) {
          bx += (hash01(seg * 13 + Math.floor(t * 10)) - 0.5) * w * 0.14;
          by = (seg / 7) * h;
          ctx.lineTo(bx, by);
        }
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'aurora': {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const g = ctx.createLinearGradient(0, 0, w, h * 0.55);
      const shift = 0.5 + 0.5 * Math.sin(t * 1.1);
      g.addColorStop(0, `rgba(16,185,129,${(0.45 * k).toFixed(2)})`);
      g.addColorStop(0.5, `rgba(56,189,248,${(0.38 * k * shift).toFixed(2)})`);
      g.addColorStop(1, 'rgba(139,92,246,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      for (let x = w; x >= 0; x -= 40) {
        ctx.lineTo(x, h * (0.38 + 0.1 * Math.sin(x * 0.01 + t * 1.6)));
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'water_ripple': {
      fxBufA = ensureBuf(fxBufA, w, h);
      fxBufA.getContext('2d')!.drawImage(ctx.canvas, 0, 0, w, h);
      ctx.save();
      const splitY = Math.round(h * 0.65);
      for (let y = splitY; y < h; y += 6) {
        const wave = Math.sin(y * 0.14 - t * 6) * 14 * k;
        const srcY = Math.max(0, splitY - (y - splitY));
        ctx.globalAlpha = 0.65;
        ctx.drawImage(fxBufA, 0, srcY, w, 6, wave, y, w, 6);
      }
      ctx.restore();
      break;
    }

    case 'sunbeams': {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 5; i++) {
        const x = w * (0.1 + i * 0.22 + 0.04 * Math.sin(t + i));
        const g = ctx.createLinearGradient(x, 0, x + w * 0.25, h);
        g.addColorStop(0, `rgba(253,224,71,${(0.34 * k).toFixed(2)})`);
        g.addColorStop(1, 'rgba(253,224,71,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x - w * 0.05, 0);
        ctx.lineTo(x + w * 0.07, 0);
        ctx.lineTo(x + w * 0.35, h);
        ctx.lineTo(x + w * 0.12, h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case 'red_pop':
    case 'oil_paint': {
      const sw = Math.min(320, w);
      const sh = Math.max(1, Math.round((sw / w) * h));
      fxBufB = ensureBuf(fxBufB, sw, sh);
      const bctx = fxBufB.getContext('2d', { willReadFrequently: true })!;
      bctx.drawImage(ctx.canvas, 0, 0, sw, sh);
      const img = bctx.getImageData(0, 0, sw, sh);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        if (fx.effectId === 'red_pop') {
          const isRed = d[i] > d[i + 1] * 1.35 + 25 && d[i] > d[i + 2] * 1.35 + 25;
          if (!isRed) {
            const g = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
            d[i] = Math.round(d[i] * (1 - k) + g * k);
            d[i + 1] = Math.round(d[i + 1] * (1 - k) + g * k);
            d[i + 2] = Math.round(d[i + 2] * (1 - k) + g * k);
          }
        } else {
          // Oil paint rich quantization + warm boost
          d[i] = Math.round((Math.floor(d[i] / 36) * 36) * k + d[i] * (1 - k));
          d[i + 1] = Math.round((Math.floor(d[i + 1] / 36) * 36) * k + d[i + 1] * (1 - k));
          d[i + 2] = Math.round((Math.floor(d[i + 2] / 36) * 36) * k + d[i + 2] * (1 - k));
        }
      }
      bctx.putImageData(img, 0, 0);
      ctx.drawImage(fxBufB, 0, 0, w, h);
      break;
    }
  }
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0');
  const num = parseInt(full, 16) || 0;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

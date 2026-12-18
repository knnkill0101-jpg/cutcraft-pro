import type { Clip, TextStyleProps, KaraokeWord } from '../types/editor';

export interface TextFontDef {
  id: string;
  nameTr: string;
  cssFamily: string;
}

export const TEXT_FONTS: TextFontDef[] = [
  { id: 'modern', nameTr: 'Modern Sans', cssFamily: 'system-ui, -apple-system, sans-serif' },
  { id: 'impact', nameTr: 'Impact Kalın', cssFamily: 'Impact, "Arial Black", sans-serif' },
  { id: 'cinema', nameTr: 'Sinema Serif', cssFamily: 'Georgia, "Times New Roman", serif' },
  { id: 'mono', nameTr: 'Retro Mono', cssFamily: 'ui-monospace, Menlo, Consolas, monospace' },
  { id: 'rounded', nameTr: 'Yuvarlak Pop', cssFamily: '"Trebuchet MS", system-ui, sans-serif' },
  { id: 'script', nameTr: 'El Yazısı', cssFamily: '"Brush Script MT", "Comic Sans MS", cursive' },
  { id: 'tech', nameTr: 'Geometrik Tech', cssFamily: '"Courier New", ui-monospace, monospace' },
  { id: 'heavy', nameTr: 'Ağır Başlık', cssFamily: '"Arial Black", Gadget, sans-serif' },
  { id: 'minimal', nameTr: 'Minimal İnce', cssFamily: '"Helvetica Neue", Arial, sans-serif' },
  { id: 'poster', nameTr: 'Poster Dar', cssFamily: '"Arial Narrow", "Trebuchet MS", sans-serif' },
];

export interface TextTemplateDef {
  id: string;
  nameTr: string;
  nameEn: string;
  style: Partial<TextStyleProps>;
  previewBg: string;
}

export const TEXT_TEMPLATES: TextTemplateDef[] = [
  {
    id: 'viral_bold',
    nameTr: 'TikTok Viral Kalın',
    nameEn: 'Viral Bold',
    previewBg: '#161b26',
    style: {
      fontFamily: 'Impact, "Arial Black", sans-serif',
      fontSize: 64,
      bold: true,
      color: '#ffffff',
      strokeColor: '#000000',
      strokeWidth: 7,
      shadowColor: 'rgba(0,0,0,0.85)',
      shadowBlur: 12,
      shadowOffsetY: 5,
      bgOpacity: 0,
    },
  },
  {
    id: 'hormozi_viral',
    nameTr: 'Hormozi Kanca',
    nameEn: 'Hormozi Hook',
    previewBg: '#0b1120',
    style: {
      fontFamily: '"Arial Black", Impact, sans-serif',
      fontSize: 62,
      bold: true,
      color: '#00ff66',
      strokeColor: '#000000',
      strokeWidth: 9,
      shadowColor: '#000000',
      shadowBlur: 10,
      shadowOffsetY: 6,
      bgOpacity: 0,
    },
  },
  {
    id: 'neon_cyber',
    nameTr: 'Neon Siber',
    nameEn: 'Neon Cyber',
    previewBg: '#0b0e18',
    style: {
      fontFamily: '"Trebuchet MS", system-ui, sans-serif',
      fontSize: 60,
      bold: true,
      color: '#00e5ff',
      strokeColor: '#06283d',
      strokeWidth: 3,
      glowColor: '#00e5ff',
      glowSize: 22,
      bgOpacity: 0,
    },
  },
  {
    id: 'capcut_pill',
    nameTr: 'Beyaz Kapsül',
    nameEn: 'Clean Pill',
    previewBg: '#202636',
    style: {
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: 48,
      bold: true,
      color: '#0c0e14',
      bgColor: '#ffffff',
      bgOpacity: 0.96,
      bgRadius: 18,
      bgPadding: 18,
      strokeWidth: 0,
    },
  },
  {
    id: 'yellow_caption',
    nameTr: 'Reels Sarı Altyazı',
    nameEn: 'Reels Yellow',
    previewBg: '#12151e',
    style: {
      fontFamily: '"Arial Black", system-ui, sans-serif',
      fontSize: 54,
      bold: true,
      color: '#ffe600',
      strokeColor: '#000000',
      strokeWidth: 8,
      shadowColor: '#000000',
      shadowBlur: 8,
      shadowOffsetY: 4,
      bgOpacity: 0,
    },
  },
  {
    id: 'gaming_killfeed',
    nameTr: 'Oyun / PvP Killfeed',
    nameEn: 'Gaming Killfeed',
    previewBg: '#1f0c14',
    style: {
      fontFamily: 'Impact, "Arial Black", sans-serif',
      fontSize: 64,
      bold: true,
      color: '#ff3b6b',
      gradientEnabled: true,
      gradientTo: '#ffbe0b',
      strokeColor: '#000000',
      strokeWidth: 8,
      glowColor: '#ff3b6b',
      glowSize: 16,
      bgOpacity: 0,
    },
  },
  {
    id: 'cinema_title',
    nameTr: 'Sinematik Başlık',
    nameEn: 'Cinema Serif',
    previewBg: '#0a0b0f',
    style: {
      fontFamily: 'Georgia, "Times New Roman", serif',
      fontSize: 58,
      bold: false,
      color: '#f8fafc',
      letterSpacing: 8,
      shadowColor: 'rgba(0,0,0,0.8)',
      shadowBlur: 18,
      strokeWidth: 0,
      bgOpacity: 0,
    },
  },
  {
    id: 'gold_luxury',
    nameTr: 'Altın Lüks',
    nameEn: 'Gold Luxury',
    previewBg: '#1c160d',
    style: {
      fontFamily: 'Georgia, serif',
      fontSize: 60,
      bold: true,
      color: '#ffd166',
      gradientEnabled: true,
      gradientTo: '#ff8800',
      strokeColor: '#3a2200',
      strokeWidth: 4,
      glowColor: '#ffb703',
      glowSize: 12,
      bgOpacity: 0,
    },
  },
  {
    id: 'pink_pop',
    nameTr: 'Pop Pembe',
    nameEn: 'Pop Pink',
    previewBg: '#1b1021',
    style: {
      fontFamily: 'system-ui, sans-serif',
      fontSize: 56,
      bold: true,
      color: '#ffffff',
      gradientEnabled: true,
      gradientTo: '#ff4d8d',
      strokeColor: '#4a0028',
      strokeWidth: 6,
      bgOpacity: 0,
    },
  },
  {
    id: 'news_lower',
    nameTr: 'Haber Alt Bant',
    nameEn: 'Lower Third',
    previewBg: '#111827',
    style: {
      fontFamily: 'system-ui, sans-serif',
      fontSize: 40,
      bold: true,
      color: '#ffffff',
      bgColor: '#dc2626',
      bgOpacity: 0.94,
      bgRadius: 8,
      bgPadding: 14,
      strokeWidth: 0,
    },
  },
  {
    id: 'glass_card',
    nameTr: 'Cam Kart',
    nameEn: 'Glass Card',
    previewBg: '#10212b',
    style: {
      fontFamily: 'system-ui, sans-serif',
      fontSize: 44,
      bold: true,
      color: '#ffffff',
      bgColor: '#000000',
      bgOpacity: 0.56,
      bgRadius: 16,
      bgPadding: 18,
      strokeWidth: 0,
    },
  },
  {
    id: 'karaoke_live',
    nameTr: 'Karaoke Vurgulu',
    nameEn: 'Karaoke Pop',
    previewBg: '#0b0d12',
    style: {
      fontFamily: '"Arial Black", system-ui, sans-serif',
      fontSize: 52,
      bold: true,
      color: '#ffffff',
      strokeColor: '#000000',
      strokeWidth: 6,
      karaokeMode: true,
      karaokeHighlightColor: '#00e5ff',
      bgColor: '#000000',
      bgOpacity: 0.45,
      bgRadius: 14,
      bgPadding: 12,
    },
  },
  {
    id: 'vlog_stamp',
    nameTr: 'Vlog Tarih Damgası',
    nameEn: 'Vlog Mono',
    previewBg: '#171923',
    style: {
      fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
      fontSize: 38,
      bold: true,
      color: '#ff9f1c',
      shadowColor: 'rgba(0,0,0,0.9)',
      shadowBlur: 6,
      strokeWidth: 0,
      bgOpacity: 0,
    },
  },
  {
    id: 'comic_burst',
    nameTr: 'Çizgi Balon',
    nameEn: 'Comic Burst',
    previewBg: '#261b0c',
    style: {
      fontFamily: '"Arial Black", Impact, sans-serif',
      fontSize: 58,
      bold: true,
      color: '#ffbe0b',
      strokeColor: '#000000',
      strokeWidth: 9,
      shadowColor: '#ff006e',
      shadowBlur: 0,
      shadowOffsetY: 6,
      bgOpacity: 0,
    },
  },
  {
    id: 'breaking_live',
    nameTr: 'Son Dakika Bant',
    nameEn: 'Breaking News',
    previewBg: '#1e1b4b',
    style: {
      fontFamily: '"Arial Black", system-ui, sans-serif',
      fontSize: 42,
      bold: true,
      color: '#fde047',
      bgColor: '#b91c1c',
      bgOpacity: 0.96,
      bgRadius: 6,
      bgPadding: 14,
      strokeWidth: 2,
      strokeColor: '#000000',
    },
  },
  {
    id: 'subscribe_cta',
    nameTr: 'Takip / Abone CTA',
    nameEn: 'Subscribe CTA',
    previewBg: '#091926',
    style: {
      fontFamily: 'system-ui, sans-serif',
      fontSize: 46,
      bold: true,
      color: '#061019',
      bgColor: '#00e5ff',
      bgOpacity: 0.96,
      bgRadius: 24,
      bgPadding: 16,
      strokeWidth: 0,
    },
  },
  {
    id: 'polaroid_note',
    nameTr: 'Polaroid El Notu',
    nameEn: 'Polaroid Note',
    previewBg: '#1e293b',
    style: {
      fontFamily: '"Brush Script MT", "Comic Sans MS", cursive',
      fontSize: 54,
      bold: false,
      italic: true,
      color: '#f8fafc',
      strokeColor: '#0f172a',
      strokeWidth: 3,
      bgOpacity: 0,
    },
  },
  {
    id: 'typewriter_doc',
    nameTr: 'Daktilo Belgesel',
    nameEn: 'Typewriter Terminal',
    previewBg: '#052e16',
    style: {
      fontFamily: '"Courier New", ui-monospace, monospace',
      fontSize: 40,
      bold: true,
      color: '#4ade80',
      bgColor: '#020617',
      bgOpacity: 0.8,
      bgRadius: 8,
      bgPadding: 12,
      strokeWidth: 0,
    },
  },
  {
    id: 'arcade_8bit',
    nameTr: '8-Bit Arcade Skor',
    nameEn: 'Arcade Pixel',
    previewBg: '#1e1036',
    style: {
      fontFamily: 'ui-monospace, monospace',
      fontSize: 54,
      bold: true,
      color: '#fde047',
      strokeColor: '#7c3aed',
      strokeWidth: 6,
      glowColor: '#c084fc',
      glowSize: 14,
      bgOpacity: 0,
    },
  },
  {
    id: 'chapter_card',
    nameTr: 'Bölüm Başlığı',
    nameEn: 'Chapter Title',
    previewBg: '#090b10',
    style: {
      fontFamily: '"Helvetica Neue", Arial, sans-serif',
      fontSize: 50,
      bold: true,
      color: '#ffffff',
      letterSpacing: 12,
      underline: true,
      strokeWidth: 0,
      bgOpacity: 0,
    },
  },
  {
    id: 'vaporwave_3d',
    nameTr: 'Vaporwave 80ler',
    nameEn: 'Vaporwave 80s',
    previewBg: '#2e1065',
    style: {
      fontFamily: 'Impact, sans-serif',
      fontSize: 64,
      bold: true,
      italic: true,
      color: '#f472b6',
      gradientEnabled: true,
      gradientTo: '#22d3ee',
      strokeColor: '#3b0764',
      strokeWidth: 5,
      shadowColor: '#22d3ee',
      shadowBlur: 0,
      shadowOffsetY: 5,
      bgOpacity: 0,
    },
  },
  {
    id: 'minimal_whisper',
    nameTr: 'Minimal Altyazı',
    nameEn: 'Minimal Whisper',
    previewBg: '#18181b',
    style: {
      fontFamily: '"Helvetica Neue", Arial, sans-serif',
      fontSize: 38,
      bold: false,
      color: '#e2e8f0',
      letterSpacing: 3,
      shadowColor: 'rgba(0,0,0,0.9)',
      shadowBlur: 10,
      bgOpacity: 0,
      strokeWidth: 0,
    },
  },
  {
    id: 'sale_tag',
    nameTr: 'İndirim / Kampanya',
    nameEn: 'Promo Tag',
    previewBg: '#3f120b',
    style: {
      fontFamily: '"Arial Black", sans-serif',
      fontSize: 50,
      bold: true,
      color: '#ffffff',
      bgColor: '#f97316',
      bgOpacity: 0.96,
      bgRadius: 12,
      bgPadding: 15,
      strokeWidth: 0,
    },
  },
  {
    id: 'neon_purple_tag',
    nameTr: 'Mor Neon Etiket',
    nameEn: 'Violet Neon Pill',
    previewBg: '#160d29',
    style: {
      fontFamily: 'system-ui, sans-serif',
      fontSize: 48,
      bold: true,
      color: '#f5d0fe',
      bgColor: '#6d28d9',
      bgOpacity: 0.9,
      bgRadius: 18,
      bgPadding: 14,
      glowColor: '#a855f7',
      glowSize: 16,
      strokeWidth: 0,
    },
  },
];

export interface TextAnimationDef {
  id: string;
  nameTr: string;
  nameEn: string;
  kind: 'in' | 'out' | 'loop';
}

export const TEXT_ANIMATIONS: TextAnimationDef[] = [
  { id: 'none', nameTr: 'Yok', nameEn: 'None', kind: 'in' },
  { id: 'fade_in', nameTr: 'Belirme', nameEn: 'Fade In', kind: 'in' },
  { id: 'pop_up', nameTr: 'Zıplayarak Açıl', nameEn: 'Pop Up', kind: 'in' },
  { id: 'typewriter', nameTr: 'Daktilo', nameEn: 'Typewriter', kind: 'in' },
  { id: 'slide_up', nameTr: 'Aşağıdan Kay', nameEn: 'Slide Up', kind: 'in' },
  { id: 'slide_left', nameTr: 'Sağdan Kay', nameEn: 'Slide Left', kind: 'in' },
  { id: 'zoom_in', nameTr: 'Yakınlaş', nameEn: 'Zoom In', kind: 'in' },
  { id: 'elastic_drop', nameTr: 'Elastik Düşüş', nameEn: 'Elastic Drop', kind: 'in' },
  { id: 'glitch_in', nameTr: 'Glitch Giriş', nameEn: 'Glitch In', kind: 'in' },
  { id: 'blur_in', nameTr: 'Netleşerek Gel', nameEn: 'Blur Focus', kind: 'in' },

  { id: 'fade_out', nameTr: 'Solarak Çık', nameEn: 'Fade Out', kind: 'out' },
  { id: 'zoom_out', nameTr: 'Küçülerek Çık', nameEn: 'Zoom Out', kind: 'out' },
  { id: 'slide_down_out', nameTr: 'Aşağı Kaybol', nameEn: 'Slide Down Out', kind: 'out' },

  { id: 'pulse_loop', nameTr: 'Nabız (Döngü)', nameEn: 'Pulse Loop', kind: 'loop' },
  { id: 'float_loop', nameTr: 'Yüzen (Döngü)', nameEn: 'Float Loop', kind: 'loop' },
  { id: 'wave_loop', nameTr: 'Dalga Sallanış', nameEn: 'Wave Sway', kind: 'loop' },
  { id: 'neon_flicker', nameTr: 'Neon Titreme', nameEn: 'Neon Flicker', kind: 'loop' },
];

export function defaultTextStyle(text = 'CutCraft Pro'): TextStyleProps {
  return {
    text,
    fontFamily: 'system-ui, -apple-system, sans-serif',
    fontSize: 58,
    bold: true,
    italic: false,
    underline: false,
    align: 'center',
    color: '#ffffff',
    gradientEnabled: false,
    gradientTo: '#00e5ff',
    strokeColor: '#000000',
    strokeWidth: 5,
    shadowColor: 'rgba(0,0,0,0.75)',
    shadowBlur: 10,
    shadowOffsetY: 4,
    bgColor: '#000000',
    bgOpacity: 0,
    bgRadius: 14,
    bgPadding: 14,
    glowColor: '#00e5ff',
    glowSize: 0,
    letterSpacing: 0,
    lineHeight: 1.25,
    templateId: 'viral_bold',
    isSubtitle: false,
    karaokeMode: false,
    karaokeHighlightColor: '#00e5ff',
    karaokeWords: [],
  };
}

export function buildKaraokeWords(text: string, duration: number): KaraokeWord[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const slice = Math.max(0.1, duration / words.length);
  return words.map((w, i) => ({
    word: w,
    startOffset: i * slice,
    endOffset: (i + 1) * slice,
  }));
}

export function renderTextClip(
  ctx: CanvasRenderingContext2D,
  clip: Clip,
  w: number,
  h: number,
  localTime: number
): void {
  const st = clip.textStyle;
  if (!st || !st.text) return;

  const scaleRef = h / 1080;
  const fSize = Math.max(14, Math.round(st.fontSize * scaleRef));

  // Evaluate In / Out / Loop animations
  let animAlpha = 1;
  let animScale = 1;
  let animDx = 0;
  let animDy = 0;
  let animRot = 0;
  let charRevealRatio = 1;

  const inId = clip.animationIn?.id || 'none';
  const inDur = Math.max(0.1, Math.min(clip.duration * 0.6, clip.animationIn?.duration || 0.45));
  if (inId !== 'none' && localTime < inDur) {
    const u = Math.max(0, Math.min(1, localTime / inDur));
    const e = 1 - Math.pow(1 - u, 3);
    if (inId === 'fade_in') animAlpha *= e;
    else if (inId === 'pop_up') {
      const b = 1 - Math.pow(2, -8 * u) * Math.cos(u * Math.PI * 2.5);
      animScale *= Math.max(0.1, b);
      animAlpha *= Math.min(1, u * 3);
    } else if (inId === 'typewriter') {
      charRevealRatio = u;
    } else if (inId === 'slide_up') {
      animDy += (1 - e) * h * 0.14;
      animAlpha *= e;
    } else if (inId === 'slide_left') {
      animDx += (1 - e) * w * 0.22;
      animAlpha *= e;
    } else if (inId === 'zoom_in') {
      animScale *= 0.4 + 0.6 * e;
      animAlpha *= e;
    } else if (inId === 'elastic_drop') {
      animDy -= (1 - e) * h * 0.22;
      animScale *= 0.8 + 0.2 * e;
    } else if (inId === 'glitch_in') {
      animDx += Math.sin(u * 45) * (1 - u) * w * 0.06;
      animAlpha *= u > 0.2 ? 1 : 0.4;
    } else if (inId === 'blur_in') {
      animAlpha *= e;
      animScale *= 1.15 - 0.15 * e;
    }
  }

  const outId = clip.animationOut?.id || 'none';
  const outDur = Math.max(0.1, Math.min(clip.duration * 0.6, clip.animationOut?.duration || 0.4));
  const rem = clip.duration - localTime;
  if (outId !== 'none' && rem < outDur) {
    const u = Math.max(0, Math.min(1, rem / outDur));
    if (outId === 'fade_out') animAlpha *= u;
    else if (outId === 'zoom_out') {
      animScale *= u;
      animAlpha *= u;
    } else if (outId === 'slide_down_out') {
      animDy += (1 - u) * h * 0.14;
      animAlpha *= u;
    }
  }

  const loopId = clip.animationCombo?.id || 'none';
  if (loopId === 'pulse_loop') {
    animScale *= 1 + Math.sin(localTime * 5) * 0.06;
  } else if (loopId === 'float_loop') {
    animDy += Math.sin(localTime * 3) * h * 0.015;
  } else if (loopId === 'wave_loop') {
    animRot += Math.sin(localTime * 3.5) * 0.06;
  } else if (loopId === 'neon_flicker') {
    animAlpha *= Math.sin(localTime * 29) > -0.7 ? 1 : 0.55;
  }

  let displayText = st.text;
  if (charRevealRatio < 0.999) {
    const count = Math.max(1, Math.round(st.text.length * charRevealRatio));
    displayText = st.text.slice(0, count);
  }

  ctx.save();
  ctx.globalAlpha *= animAlpha;
  ctx.translate(animDx, animDy);
  ctx.scale(animScale, animScale);
  ctx.rotate(animRot);

  const fontStyle = `${st.italic ? 'italic ' : ''}${st.bold ? 'bold ' : ''}${fSize}px ${st.fontFamily}`;
  ctx.font = fontStyle;
  ctx.textBaseline = 'middle';
  ctx.textAlign = st.align;

  const lines = displayText.split('\n');
  const lineH = fSize * (st.lineHeight || 1.25);
  const totalH = lines.length * lineH;

  // Measure widest line for optional background box
  let maxW = 0;
  for (const ln of lines) {
    const metrics = ctx.measureText(ln);
    const spacedW = metrics.width + Math.max(0, ln.length - 1) * (st.letterSpacing || 0) * scaleRef;
    if (spacedW > maxW) maxW = spacedW;
  }

  if (st.bgOpacity > 0.01) {
    const padX = (st.bgPadding || 14) * scaleRef * 1.4;
    const padY = (st.bgPadding || 14) * scaleRef * 0.85;
    const boxW = maxW + padX * 2;
    const boxH = totalH + padY * 2;
    let bx = -boxW / 2;
    if (st.align === 'left') bx = -padX;
    if (st.align === 'right') bx = -boxW + padX;
    const by = -totalH / 2 - padY;

    ctx.save();
    ctx.globalAlpha *= st.bgOpacity;
    ctx.fillStyle = st.bgColor || '#000000';
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, (st.bgRadius || 12) * scaleRef);
    ctx.fill();
    ctx.restore();
  }

  // Fill style (solid or gradient)
  let fillStyle: string | CanvasGradient = st.color || '#ffffff';
  if (st.gradientEnabled) {
    const grad = ctx.createLinearGradient(0, -totalH / 2, 0, totalH / 2);
    grad.addColorStop(0, st.color || '#ffffff');
    grad.addColorStop(1, st.gradientTo || '#00e5ff');
    fillStyle = grad;
  }

  const karaokeList = st.karaokeMode
    ? (st.karaokeWords && st.karaokeWords.length > 0 ? st.karaokeWords : buildKaraokeWords(displayText, clip.duration))
    : [];

  let wordCursor = 0;
  lines.forEach((ln, idx) => {
    const y = -totalH / 2 + (idx + 0.5) * lineH;

    if (st.glowSize > 0) {
      ctx.shadowColor = st.glowColor || '#00e5ff';
      ctx.shadowBlur = st.glowSize * scaleRef;
      ctx.shadowOffsetY = 0;
    } else if (st.shadowBlur > 0 || st.shadowOffsetY !== 0) {
      ctx.shadowColor = st.shadowColor || 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = st.shadowBlur * scaleRef;
      ctx.shadowOffsetY = st.shadowOffsetY * scaleRef;
    }

    if (st.karaokeMode && karaokeList.length > 0) {
      const wordsInLine = ln.split(/\s+/).filter(Boolean);
      const spaceW = ctx.measureText(' ').width;
      const totalLineW =
        wordsInLine.reduce((acc, wStr) => acc + ctx.measureText(wStr).width, 0) +
        Math.max(0, wordsInLine.length - 1) * spaceW;
      let wx = -totalLineW / 2;
      if (st.align === 'left') wx = 0;
      if (st.align === 'right') wx = -totalLineW;

      ctx.save();
      ctx.textAlign = 'left';
      for (const wStr of wordsInLine) {
        const kw = karaokeList[wordCursor];
        wordCursor++;
        const isActive = kw ? localTime >= kw.startOffset && localTime <= kw.endOffset : false;
        const ww = ctx.measureText(wStr).width;
        if (st.strokeWidth > 0) {
          ctx.lineJoin = 'round';
          ctx.lineWidth = st.strokeWidth * scaleRef;
          ctx.strokeStyle = st.strokeColor || '#000';
          ctx.strokeText(wStr, wx, y);
        }
        ctx.fillStyle = isActive ? st.karaokeHighlightColor || '#00e5ff' : fillStyle;
        if (isActive) {
          ctx.save();
          ctx.translate(wx + ww / 2, y);
          ctx.scale(1.12, 1.12);
          ctx.fillText(wStr, -ww / 2, 0);
          ctx.restore();
        } else {
          ctx.fillText(wStr, wx, y);
        }
        wx += ww + spaceW;
      }
      ctx.restore();
      return;
    }

    if (st.strokeWidth > 0) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = st.strokeWidth * scaleRef;
      ctx.strokeStyle = st.strokeColor || '#000000';
      ctx.strokeText(ln, 0, y);
    }

    ctx.fillStyle = fillStyle;
    ctx.fillText(ln, 0, y);

    if (st.underline) {
      const mw = ctx.measureText(ln).width;
      const ux = st.align === 'center' ? -mw / 2 : st.align === 'left' ? 0 : -mw;
      ctx.fillRect(ux, y + fSize * 0.44, mw, Math.max(2, fSize * 0.07));
    }
  });

  ctx.restore();
}

export interface StickerDef {
  id: string;
  nameTr: string;
  nameEn: string;
  category: 'social' | 'gaming' | 'emoji' | 'shapes' | 'vfx';
  svg: string;
}

export const STICKERS: StickerDef[] = [
  // Social (8)
  {
    id: 'sub_red',
    nameTr: 'Abone Ol',
    nameEn: 'Subscribe',
    category: 'social',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 86"><rect x="4" y="4" width="252" height="78" rx="39" fill="#ff0033"/><rect x="8" y="8" width="244" height="70" rx="35" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="2"/><polygon points="44,27 44,59 72,43" fill="#fff"/><text x="86" y="53" font-family="Arial Black,sans-serif" font-size="26" font-weight="900" fill="#fff">ABONE OL</text></svg>`,
  },
  {
    id: 'like_pill',
    nameTr: 'Beğen & Kaydet',
    nameEn: 'Like',
    category: 'social',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 86"><rect x="4" y="4" width="212" height="78" rx="22" fill="#0f172a" stroke="#00e5ff" stroke-width="4"/><path d="M56 58 C40 46 32 36 32 27 C32 20 38 15 44 15 C49 15 53 18 56 22 C59 18 63 15 68 15 C74 15 80 20 80 27 C80 36 72 46 56 58Z" fill="#ff2a6d"/><text x="98" y="52" font-family="Arial,sans-serif" font-size="26" font-weight="900" fill="#fff">BEĞEN</text></svg>`,
  },
  {
    id: 'follow_glow',
    nameTr: 'Takip Et',
    nameEn: 'Follow',
    category: 'social',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 230 82"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#00e5ff"/><stop offset="1" stop-color="#7c5cff"/></linearGradient></defs><rect x="4" y="4" width="222" height="74" rx="37" fill="url(#g)"/><text x="115" y="51" text-anchor="middle" font-family="Arial Black,sans-serif" font-size="25" font-weight="900" fill="#090c14">+ TAKİP ET</text></svg>`,
  },
  {
    id: 'bell_notify',
    nameTr: 'Bildirim Zili',
    nameEn: 'Notify Bell',
    category: 'social',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><circle cx="80" cy="80" r="68" fill="#1e293b" stroke="#ffbe0b" stroke-width="6"/><path d="M80 32 C60 32 48 48 48 70 L44 96 L116 96 L112 70 C112 48 100 32 80 32 Z" fill="#ffbe0b"/><circle cx="80" cy="112" r="12" fill="#f97316"/></svg>`,
  },
  {
    id: 'verified_tick',
    nameTr: 'Mavi Tik Onay',
    nameEn: 'Verified Blue',
    category: 'social',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><circle cx="80" cy="80" r="68" fill="#0ea5e9"/><path d="M48 82 L70 104 L114 54" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'share_pill',
    nameTr: 'Paylaş Butonu',
    nameEn: 'Share Badge',
    category: 'social',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 80"><rect x="4" y="4" width="202" height="72" rx="36" fill="#7c3aed"/><text x="105" y="49" text-anchor="middle" font-family="Arial Black,sans-serif" font-size="25" fill="#fff">PAYLAŞ ↗</text></svg>`,
  },
  {
    id: 'comment_cta',
    nameTr: 'Yorum Yap Balon',
    nameEn: 'Comment CTA',
    category: 'social',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 110"><path d="M16 14 H204 V76 H94 L58 102 V76 H16 Z" fill="#ffffff" stroke="#00e5ff" stroke-width="6" stroke-linejoin="round"/><text x="110" y="54" text-anchor="middle" font-family="Arial Black,sans-serif" font-size="24" fill="#0f172a">YORUM YAZ</text></svg>`,
  },
  {
    id: 'live_tag',
    nameTr: 'CANLI Rozeti',
    nameEn: 'LIVE Badge',
    category: 'social',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 72"><rect x="4" y="4" width="172" height="64" rx="16" fill="#e11d48"/><circle cx="34" cy="36" r="10" fill="#fff"/><text x="58" y="46" font-family="Arial Black,sans-serif" font-size="28" fill="#fff">CANLI</text></svg>`,
  },

  // Gaming (8)
  {
    id: 'crosshair',
    nameTr: 'Keskin Nişangah',
    nameEn: 'Crosshair Scope',
    category: 'gaming',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><circle cx="90" cy="90" r="64" fill="none" stroke="#ff2a6d" stroke-width="7"/><circle cx="90" cy="90" r="34" fill="none" stroke="#00e5ff" stroke-width="4"/><line x1="90" y1="10" x2="90" y2="54" stroke="#ff2a6d" stroke-width="7"/><line x1="90" y1="126" x2="90" y2="170" stroke="#ff2a6d" stroke-width="7"/><line x1="10" y1="90" x2="54" y2="90" stroke="#ff2a6d" stroke-width="7"/><line x1="126" y1="90" x2="170" y2="90" stroke="#ff2a6d" stroke-width="7"/><circle cx="90" cy="90" r="6" fill="#fff"/></svg>`,
  },
  {
    id: 'gg_badge',
    nameTr: 'GG WP Rozeti',
    nameEn: 'GG Badge',
    category: 'gaming',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 110"><rect x="6" y="6" width="168" height="98" rx="22" fill="#111827" stroke="#00e5ff" stroke-width="6"/><text x="90" y="72" text-anchor="middle" font-family="Impact,sans-serif" font-size="54" fill="#00e5ff">GG!</text></svg>`,
  },
  {
    id: 'ko_burst',
    nameTr: 'K.O. Nakavt',
    nameEn: 'KO Impact',
    category: 'gaming',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 160"><polygon points="100,8 128,44 182,28 158,76 192,118 140,126 112,154 78,124 22,134 44,86 12,48 64,48" fill="#ef4444" stroke="#fde047" stroke-width="6"/><text x="100" y="102" text-anchor="middle" font-family="Impact,sans-serif" font-size="54" fill="#ffffff">K.O</text></svg>`,
  },
  {
    id: 'trophy_win',
    nameTr: 'Şampiyon Kupa',
    nameEn: 'Winner Trophy',
    category: 'gaming',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><path d="M44 24 H116 V70 C116 92 100 108 80 108 C60 108 44 92 44 70 Z" fill="#ffbe0b" stroke="#000" stroke-width="5"/><rect x="70" y="108" width="20" height="22" fill="#f59e0b"/><rect x="52" y="130" width="56" height="16" rx="6" fill="#000"/><text x="80" y="76" text-anchor="middle" font-family="Arial Black,sans-serif" font-size="30" fill="#000">#1</text></svg>`,
  },
  {
    id: 'crown_vip',
    nameTr: 'PRO Kral Tacı',
    nameEn: 'Pro Crown',
    category: 'gaming',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 140"><polygon points="18,112 18,44 58,76 90,24 122,76 162,44 162,112" fill="#ffbe0b" stroke="#000" stroke-width="6" stroke-linejoin="round"/><rect x="18" y="112" width="144" height="16" rx="6" fill="#ff9f1c"/></svg>`,
  },
  {
    id: 'skull_danger',
    nameTr: 'Boss Kurukafa',
    nameEn: 'Boss Skull',
    category: 'gaming',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><circle cx="80" cy="68" r="50" fill="#f8fafc" stroke="#1e293b" stroke-width="6"/><rect x="56" y="106" width="48" height="28" rx="8" fill="#f8fafc" stroke="#1e293b" stroke-width="6"/><circle cx="60" cy="66" r="13" fill="#ff2a6d"/><circle cx="100" cy="66" r="13" fill="#ff2a6d"/><polygon points="80,80 72,96 88,96" fill="#1e293b"/></svg>`,
  },
  {
    id: 'hp_shield',
    nameTr: 'Kalkan Koruma',
    nameEn: 'Shield',
    category: 'gaming',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><path d="M80 14 L136 36 V78 C136 114 112 138 80 148 C48 138 24 114 24 78 V36 Z" fill="#0ea5e9" stroke="#ffffff" stroke-width="7"/></svg>`,
  },
  {
    id: 'level_badge',
    nameTr: 'LVL UP Etiketi',
    nameEn: 'Level Up',
    category: 'gaming',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 82"><rect x="4" y="4" width="212" height="74" rx="18" fill="#064e3b" stroke="#34d399" stroke-width="5"/><text x="110" y="51" text-anchor="middle" font-family="Arial Black,sans-serif" font-size="26" fill="#34d399">▲ LEVEL UP</text></svg>`,
  },

  // Emoji & Badges (8)
  {
    id: 'fire_hot',
    nameTr: 'Ateşli',
    nameEn: 'Fire',
    category: 'emoji',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><path d="M84 12 C96 42 128 56 128 96 C128 126 106 148 80 148 C54 148 32 126 32 96 C32 72 48 54 58 44 C56 62 66 70 70 64 C72 48 72 26 84 12Z" fill="#ff5400"/><path d="M82 62 C92 80 108 90 108 110 C108 128 96 140 80 140 C64 140 52 128 52 110 C52 94 64 82 82 62Z" fill="#ffbe0b"/></svg>`,
  },
  {
    id: 'star_gold',
    nameTr: 'Altın Yıldız',
    nameEn: 'Gold Star',
    category: 'emoji',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><polygon points="80,10 101,56 150,62 114,96 124,146 80,122 36,146 46,96 10,62 59,56" fill="#ffd166" stroke="#ff9f1c" stroke-width="6" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'heart_neon',
    nameTr: 'Neon Kalp',
    nameEn: 'Neon Heart',
    category: 'emoji',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><path d="M80 138 C36 106 16 80 16 54 C16 32 34 18 54 18 C67 18 75 26 80 34 C85 26 93 18 106 18 C126 18 144 32 144 54 C144 80 124 106 80 138Z" fill="#ff2a6d" stroke="#fff" stroke-width="5"/></svg>`,
  },
  {
    id: 'hundred_pct',
    nameTr: '%100 Efsane',
    nameEn: '100 Percent',
    category: 'emoji',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 120"><text x="90" y="76" text-anchor="middle" font-family="Impact,sans-serif" font-size="72" fill="#ff2a2a" stroke="#fff" stroke-width="4">100</text><line x1="22" y1="94" x2="158" y2="94" stroke="#ff2a2a" stroke-width="10" stroke-linecap="round"/><line x1="28" y1="110" x2="152" y2="110" stroke="#ff2a2a" stroke-width="8" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'rocket_boost',
    nameTr: 'Roket Hızı',
    nameEn: 'Rocket',
    category: 'emoji',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><path d="M80 14 C104 38 112 72 104 106 L56 106 C48 72 56 38 80 14 Z" fill="#f8fafc" stroke="#00e5ff" stroke-width="6"/><polygon points="56,82 32,110 56,106" fill="#ff2a6d"/><polygon points="104,82 128,110 104,106" fill="#ff2a6d"/><circle cx="80" cy="56" r="14" fill="#00e5ff"/><polygon points="66,108 94,108 80,148" fill="#ffbe0b"/></svg>`,
  },
  {
    id: 'music_note',
    nameTr: 'Müzik Notası',
    nameEn: 'Music Note',
    category: 'emoji',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><path d="M62 114 V34 L126 20 V98" fill="none" stroke="#00e5ff" stroke-width="12" stroke-linejoin="round"/><circle cx="46" cy="118" r="20" fill="#ff2a6d"/><circle cx="110" cy="102" r="20" fill="#ff2a6d"/></svg>`,
  },
  {
    id: 'new_star',
    nameTr: 'YENİ / NEW',
    nameEn: 'NEW Burst',
    category: 'emoji',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><polygon points="90,8 112,48 156,30 142,74 176,104 134,122 146,166 102,146 72,176 58,132 14,136 42,96 12,58 58,58" fill="#ffbe0b" stroke="#000" stroke-width="6"/><text x="90" y="106" text-anchor="middle" font-family="Arial Black,sans-serif" font-size="34" fill="#000">YENİ</text></svg>`,
  },
  {
    id: 'check_ok',
    nameTr: 'Onay Tik',
    nameEn: 'Check Mark',
    category: 'emoji',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><circle cx="80" cy="80" r="68" fill="#10b981"/><path d="M46 82 L70 106 L116 54" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },

  // Shapes, Arrows & Frames (8)
  {
    id: 'arrow_cyan',
    nameTr: 'Turkuaz Ok',
    nameEn: 'Cyan Arrow',
    category: 'shapes',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120"><path d="M18 60 L132 60 M102 22 L154 60 L102 98" fill="none" stroke="#00e5ff" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'arrow_curved',
    nameTr: 'Kıvrık İşaret Oku',
    nameEn: 'Curved Pointer',
    category: 'shapes',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 160"><path d="M30 28 Q125 22 130 118" fill="none" stroke="#ffbe0b" stroke-width="14" stroke-linecap="round"/><polygon points="104,104 156,104 130,144" fill="#ffbe0b"/></svg>`,
  },
  {
    id: 'circle_focus',
    nameTr: 'Vurgu Çemberi',
    nameEn: 'Focus Ring',
    category: 'shapes',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><ellipse cx="100" cy="100" rx="84" ry="72" fill="none" stroke="#ff2a2a" stroke-width="12" stroke-dasharray="18 10"/></svg>`,
  },
  {
    id: 'rec_badge',
    nameTr: 'REC Kayıt',
    nameEn: 'REC Live',
    category: 'shapes',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 70"><rect x="4" y="4" width="172" height="62" rx="14" fill="rgba(11,13,18,0.85)" stroke="#ff2a2a" stroke-width="3"/><circle cx="38" cy="35" r="14" fill="#ff2a2a"/><text x="68" y="45" font-family="monospace" font-size="30" font-weight="900" fill="#ffffff">REC</text></svg>`,
  },
  {
    id: 'hud_frame',
    nameTr: 'Kamera Vizör HUD',
    nameEn: 'Camera HUD',
    category: 'shapes',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"><path d="M16 54 L16 16 L54 16 M266 16 L304 16 L304 54 M16 146 L16 184 L54 184 M266 184 L304 184 L304 146" fill="none" stroke="#00e5ff" stroke-width="7" stroke-linecap="round"/><line x1="145" y1="100" x2="175" y2="100" stroke="#00e5ff" stroke-width="3"/><line x1="160" y1="85" x2="160" y2="115" stroke="#00e5ff" stroke-width="3"/></svg>`,
  },
  {
    id: 'battery_low',
    nameTr: 'Pil Uyarı Çerçeve',
    nameEn: 'Battery Hud',
    category: 'shapes',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 90"><rect x="8" y="14" width="146" height="62" rx="10" fill="none" stroke="#ffffff" stroke-width="6"/><rect x="154" y="30" width="14" height="30" rx="4" fill="#ffffff"/><rect x="18" y="24" width="38" height="42" rx="4" fill="#ef4444"/></svg>`,
  },
  {
    id: 'quote_box',
    nameTr: 'Tırnak Alıntı',
    nameEn: 'Quote Box',
    category: 'shapes',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><text x="80" y="94" text-anchor="middle" font-family="Georgia,serif" font-size="110" font-weight="900" fill="#00e5ff">“”</text></svg>`,
  },
  {
    id: 'censored_bar',
    nameTr: 'Sansür Siyah Bant',
    nameEn: 'Censored Bar',
    category: 'shapes',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 76"><rect x="4" y="4" width="252" height="68" rx="6" fill="#000000" stroke="#ffffff" stroke-width="3"/><text x="130" y="49" text-anchor="middle" font-family="Arial Black,sans-serif" font-size="26" fill="#ffffff">CENSORED</text></svg>`,
  },

  // VFX & Decals (8)
  {
    id: 'sparkle_ai',
    nameTr: 'AI Işıltısı',
    nameEn: 'AI Sparkle',
    category: 'vfx',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><polygon points="80,10 98,62 150,80 98,98 80,150 62,98 10,80 62,62" fill="#00e5ff" stroke="#7c5cff" stroke-width="5"/></svg>`,
  },
  {
    id: 'lightning_zap',
    nameTr: 'Şimşek İkon',
    nameEn: 'Lightning',
    category: 'vfx',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 180"><polygon points="82,10 24,96 72,96 52,170 118,78 72,78" fill="#fde047" stroke="#000" stroke-width="5" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'boom_pow',
    nameTr: 'BOOM Patlama',
    nameEn: 'BOOM Comic',
    category: 'vfx',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150"><polygon points="100,10 124,42 174,24 152,70 192,104 140,114 114,142 84,114 26,126 48,78 12,42 66,46" fill="#ffbe0b" stroke="#000" stroke-width="5"/><text x="100" y="92" text-anchor="middle" font-family="Impact,sans-serif" font-size="40" fill="#dc2626">BOOM!</text></svg>`,
  },
  {
    id: 'diamond_gem',
    nameTr: 'Elmas Taş',
    nameEn: 'Diamond Gem',
    category: 'vfx',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 150"><polygon points="40,24 120,24 148,58 80,136 12,58" fill="#38bdf8" stroke="#e0f2fe" stroke-width="5"/><polygon points="40,24 80,58 120,24" fill="#bae6fd"/></svg>`,
  },
  {
    id: 'warn_alert',
    nameTr: 'Dikkat Ünlem',
    nameEn: 'Warning Alert',
    category: 'vfx',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 150"><polygon points="80,14 148,136 12,136" fill="#f59e0b" stroke="#000" stroke-width="6" stroke-linejoin="round"/><rect x="73" y="52" width="14" height="46" rx="6" fill="#000"/><circle cx="80" cy="116" r="9" fill="#000"/></svg>`,
  },
  {
    id: 'gift_box',
    nameTr: 'Hediye Paketi',
    nameEn: 'Gift Box',
    category: 'vfx',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><rect x="28" y="60" width="104" height="82" rx="10" fill="#ec4899" stroke="#fff" stroke-width="4"/><rect x="20" y="42" width="120" height="24" rx="6" fill="#f43f5e" stroke="#fff" stroke-width="4"/><rect x="70" y="42" width="20" height="100" fill="#fde047"/></svg>`,
  },
  {
    id: 'neon_wings',
    nameTr: 'Neon Melek Kanat',
    nameEn: 'Neon Wings',
    category: 'vfx',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 120"><path d="M100 68 C70 20 20 18 14 48 C10 68 48 92 94 82 Z" fill="none" stroke="#00e5ff" stroke-width="8"/><path d="M120 68 C150 20 200 18 206 48 C210 68 172 92 126 82 Z" fill="none" stroke="#00e5ff" stroke-width="8"/></svg>`,
  },
  {
    id: 'timer_clock',
    nameTr: 'Geri Sayım Saati',
    nameEn: 'Timer Badge',
    category: 'vfx',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><circle cx="80" cy="86" r="56" fill="#0f172a" stroke="#00e5ff" stroke-width="8"/><rect x="66" y="16" width="28" height="12" rx="4" fill="#00e5ff"/><line x1="80" y1="86" x2="80" y2="50" stroke="#fff" stroke-width="7" stroke-linecap="round"/><line x1="80" y1="86" x2="108" y2="96" stroke="#ff2a6d" stroke-width="6" stroke-linecap="round"/></svg>`,
  },
];

const stickerImageCache = new Map<string, HTMLImageElement>();

export function getStickerImage(stickerId: string): HTMLImageElement | null {
  if (stickerImageCache.has(stickerId)) {
    const img = stickerImageCache.get(stickerId)!;
    return img.complete && img.naturalWidth > 0 ? img : null;
  }
  const def = STICKERS.find((s) => s.id === stickerId);
  if (!def) return null;
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(def.svg)}`;
  stickerImageCache.set(stickerId, img);
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function renderStickerClip(
  ctx: CanvasRenderingContext2D,
  clip: Clip,
  w: number,
  h: number
): void {
  if (!clip.stickerId) return;
  const img = getStickerImage(clip.stickerId);
  if (!img) return;
  const maxDim = Math.min(w, h) * 0.34;
  const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const dw = aspect >= 1 ? maxDim : maxDim * aspect;
  const dh = aspect >= 1 ? maxDim / aspect : maxDim;
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
}

export interface ParsedSubtitleCue {
  startTime: number;
  endTime: number;
  text: string;
}

export function parseSrtOrVtt(raw: string): ParsedSubtitleCue[] {
  const lines = raw.replace(/\r/g, '').split('\n');
  const cues: ParsedSubtitleCue[] = [];
  const tsRe = /(\d{1,2}:)?\d{2}:\d{2}[.,]\d{3}\s*-->\s*(\d{1,2}:)?\d{2}:\d{2}[.,]\d{3}/;

  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    const m = line.match(tsRe);
    if (m) {
      const [startStr, endStr] = line.split('-->').map((s) => s.trim().split(/\s+/)[0]);
      const startTime = parseTimestamp(startStr);
      const endTime = parseTimestamp(endStr);
      i++;
      const textLines: string[] = [];
      while (i < lines.length && lines[i].trim() !== '') {
        textLines.push(lines[i].replace(/<[^>]+>/g, '').trim());
        i++;
      }
      if (textLines.length > 0 && endTime > startTime) {
        cues.push({ startTime, endTime, text: textLines.join('\n') });
      }
    }
    i++;
  }
  return cues;
}

function parseTimestamp(ts: string): number {
  const clean = ts.replace(',', '.');
  const parts = clean.split(':').map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return Number(clean) || 0;
}

export function exportClipsToSrt(clips: Clip[], vtt = false): string {
  const textClips = clips
    .filter((c) => c.type === 'text' && c.textStyle?.text)
    .sort((a, b) => a.startTime - b.startTime);

  const fmt = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.round((sec - Math.floor(sec)) * 1000);
    const pad = (n: number, d = 2) => String(n).padStart(d, '0');
    const sep = vtt ? '.' : ',';
    return `${pad(h)}:${pad(m)}:${pad(s)}${sep}${pad(ms, 3)}`;
  };

  const blocks = textClips.map(
    (c, idx) => `${idx + 1}\n${fmt(c.startTime)} --> ${fmt(c.startTime + c.duration)}\n${c.textStyle!.text}\n`
  );
  return (vtt ? 'WEBVTT\n\n' : '') + blocks.join('\n');
}

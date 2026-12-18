import type { Clip, ColorAdjustProps, HslAdjustMap, HslColorBand } from '../types/editor';

export interface FilterPreset {
  id: string;
  nameTr: string;
  nameEn: string;
  category: 'life' | 'cinema' | 'food' | 'retro' | 'bw' | 'nature';
  cssFilter: string;
  tintColor?: string;
  tintAlpha?: number;
  tintBlend?: GlobalCompositeOperation;
  vignette?: number;
  swatch: string;
}

export const FILTER_PRESETS: FilterPreset[] = [
  { id: 'none', nameTr: 'Orijinal', nameEn: 'Original', category: 'life', cssFilter: 'none', swatch: '#2c3344' },
  // Life / Vlog / Social (13)
  { id: 'clean_vlog', nameTr: 'Temiz Vlog', nameEn: 'Clean Vlog', category: 'life', cssFilter: 'brightness(1.06) contrast(1.08) saturate(1.14)', swatch: 'linear-gradient(135deg,#48cae4,#90e0ef)' },
  { id: 'fresh_morning', nameTr: 'Taze Sabah', nameEn: 'Fresh Morning', category: 'life', cssFilter: 'brightness(1.1) contrast(1.04) saturate(1.18)', tintColor: '#caf0f8', tintAlpha: 0.14, tintBlend: 'screen', swatch: 'linear-gradient(135deg,#00b4d8,#caf0f8)' },
  { id: 'creamy_skin', nameTr: 'Yumuşak Portre', nameEn: 'Creamy Portrait', category: 'life', cssFilter: 'brightness(1.08) contrast(0.96) saturate(1.06)', tintColor: '#ffddd2', tintAlpha: 0.14, tintBlend: 'soft-light', swatch: 'linear-gradient(135deg,#e29578,#ffddd2)' },
  { id: 'vivid_pop', nameTr: 'Canlı Sosyal', nameEn: 'Vivid Pop', category: 'life', cssFilter: 'contrast(1.18) saturate(1.48) brightness(1.03)', swatch: 'linear-gradient(135deg,#ff4d6d,#ffbe0b)' },
  { id: 'crisp_hd', nameTr: 'Keskin HD', nameEn: 'Crisp HD', category: 'life', cssFilter: 'contrast(1.2) saturate(1.15) brightness(1.02)', swatch: 'linear-gradient(135deg,#00e5ff,#0077b6)' },
  { id: 'opal_glow', nameTr: 'Opal Işıltı', nameEn: 'Opal Glow', category: 'life', cssFilter: 'brightness(1.12) contrast(0.95) saturate(1.18)', tintColor: '#f5d0fe', tintAlpha: 0.16, tintBlend: 'screen', swatch: 'linear-gradient(135deg,#e879f9,#c4b5fd)' },
  { id: 'tokyo_pastel', nameTr: 'Tokyo Pastel', nameEn: 'Tokyo Pastel', category: 'life', cssFilter: 'brightness(1.09) saturate(1.12) contrast(0.94)', tintColor: '#a5f3fc', tintAlpha: 0.16, tintBlend: 'soft-light', swatch: 'linear-gradient(135deg,#67e8f9,#f9a8d4)' },
  { id: 'golden_hour', nameTr: 'Altın Saat', nameEn: 'Golden Hour', category: 'life', cssFilter: 'sepia(0.24) saturate(1.32) brightness(1.06)', tintColor: '#ff9e00', tintAlpha: 0.18, tintBlend: 'soft-light', swatch: 'linear-gradient(135deg,#ff6d00,#ffd166)' },
  { id: 'sunset_glow', nameTr: 'Gün Batımı', nameEn: 'Sunset Glow', category: 'life', cssFilter: 'contrast(1.1) saturate(1.38)', tintColor: '#ff4d6d', tintAlpha: 0.16, tintBlend: 'overlay', swatch: 'linear-gradient(135deg,#ff4d6d,#ff9f1c)' },
  { id: 'honey_amber', nameTr: 'Bal Kehribarı', nameEn: 'Honey Amber', category: 'life', cssFilter: 'sepia(0.28) brightness(1.04) contrast(1.12)', tintColor: '#e09f3e', tintAlpha: 0.15, tintBlend: 'soft-light', swatch: 'linear-gradient(135deg,#9e2a2b,#e09f3e)' },
  { id: 'miami_teal', nameTr: 'Miami Yazı', nameEn: 'Miami Vibe', category: 'life', cssFilter: 'contrast(1.16) saturate(1.38) brightness(1.04)', tintColor: '#14b8a6', tintAlpha: 0.14, tintBlend: 'screen', swatch: 'linear-gradient(135deg,#06b6d4,#fb7185)' },
  { id: 'sunset_blush', nameTr: 'Pembe Şafak', nameEn: 'Sunset Blush', category: 'life', cssFilter: 'brightness(1.06) saturate(1.25)', tintColor: '#fb7185', tintAlpha: 0.15, tintBlend: 'soft-light', swatch: 'linear-gradient(135deg,#f43f5e,#fcd34d)' },

  // Cinema & Cyber (13)
  { id: 'teal_orange', nameTr: 'Turkuaz & Turuncu', nameEn: 'Teal & Orange', category: 'cinema', cssFilter: 'contrast(1.16) saturate(1.22) brightness(0.98)', tintColor: '#ff7a18', tintAlpha: 0.14, tintBlend: 'soft-light', vignette: 24, swatch: 'linear-gradient(135deg,#0d6b7c,#ff7a18)' },
  { id: 'oppenheimer', nameTr: 'Altın Sinema', nameEn: 'Gold Cinema', category: 'cinema', cssFilter: 'contrast(1.22) saturate(0.88) sepia(0.22)', tintColor: '#ffb347', tintAlpha: 0.16, tintBlend: 'overlay', vignette: 35, swatch: 'linear-gradient(135deg,#3b2b18,#d4a04a)' },
  { id: 'blockbuster', nameTr: 'Gişe Filmi', nameEn: 'Blockbuster', category: 'cinema', cssFilter: 'contrast(1.25) saturate(1.12) brightness(0.94)', tintColor: '#1e6091', tintAlpha: 0.18, tintBlend: 'color', vignette: 30, swatch: 'linear-gradient(135deg,#0b2545,#4ea8de)' },
  { id: 'dune_sand', nameTr: 'Çöl Kumu', nameEn: 'Dune Sand', category: 'cinema', cssFilter: 'sepia(0.32) contrast(1.18) saturate(0.92)', tintColor: '#d99b52', tintAlpha: 0.2, tintBlend: 'soft-light', vignette: 22, swatch: 'linear-gradient(135deg,#7f5539,#ddb892)' },
  { id: 'blade_noir', nameTr: 'Neon Noir', nameEn: 'Blade Noir', category: 'cinema', cssFilter: 'contrast(1.32) brightness(0.92) saturate(1.35)', tintColor: '#00c2ff', tintAlpha: 0.18, tintBlend: 'screen', vignette: 40, swatch: 'linear-gradient(135deg,#0f172a,#00e5ff)' },
  { id: 'cyberpunk', nameTr: 'Cyberpunk', nameEn: 'Cyberpunk', category: 'cinema', cssFilter: 'contrast(1.28) saturate(1.55) hue-rotate(-14deg)', tintColor: '#bc13fe', tintAlpha: 0.2, tintBlend: 'screen', vignette: 28, swatch: 'linear-gradient(135deg,#00e5ff,#bc13fe)' },
  { id: 'tokyo_night', nameTr: 'Tokyo Gecesi', nameEn: 'Tokyo Night', category: 'cinema', cssFilter: 'contrast(1.24) saturate(1.35) brightness(0.93)', tintColor: '#ff007f', tintAlpha: 0.16, tintBlend: 'soft-light', vignette: 32, swatch: 'linear-gradient(135deg,#1a1b4b,#ff007f)' },
  { id: 'matrix_green', nameTr: 'Matrix Yeşili', nameEn: 'Matrix Green', category: 'cinema', cssFilter: 'contrast(1.3) saturate(0.9) hue-rotate(42deg)', tintColor: '#00ff66', tintAlpha: 0.18, tintBlend: 'color', vignette: 36, swatch: 'linear-gradient(135deg,#002b11,#00ff66)' },
  { id: 'synthwave', nameTr: 'Synthwave 84', nameEn: 'Synthwave 84', category: 'cinema', cssFilter: 'contrast(1.22) saturate(1.48)', tintColor: '#7209b7', tintAlpha: 0.22, tintBlend: 'overlay', swatch: 'linear-gradient(135deg,#f72585,#7209b7)' },
  { id: 'dark_moody', nameTr: 'Karanlık Atmosfer', nameEn: 'Dark Moody', category: 'cinema', cssFilter: 'brightness(0.86) contrast(1.26) saturate(0.76)', tintColor: '#1b263b', tintAlpha: 0.24, tintBlend: 'multiply', vignette: 44, swatch: 'linear-gradient(135deg,#0d1b2a,#415a77)' },
  { id: 'nordic_cold', nameTr: 'Kuzey Soğuğu', nameEn: 'Nordic Cold', category: 'cinema', cssFilter: 'contrast(1.14) saturate(0.78) brightness(0.97)', tintColor: '#4895ef', tintAlpha: 0.2, tintBlend: 'color', vignette: 26, swatch: 'linear-gradient(135deg,#1d3557,#a8dadc)' },
  { id: 'velvet_wine', nameTr: 'Kadife Bordo', nameEn: 'Velvet Wine', category: 'cinema', cssFilter: 'contrast(1.22) saturate(1.08) brightness(0.94)', tintColor: '#881337', tintAlpha: 0.2, tintBlend: 'soft-light', vignette: 34, swatch: 'linear-gradient(135deg,#4c0519,#e11d48)' },
  { id: 'obsidian_noir', nameTr: 'Obsidyen Sinema', nameEn: 'Obsidian Cinema', category: 'cinema', cssFilter: 'contrast(1.36) brightness(0.88) saturate(0.82)', tintColor: '#312e81', tintAlpha: 0.18, tintBlend: 'multiply', vignette: 42, swatch: 'linear-gradient(135deg,#020617,#312e81)' },

  // Food & Cafe (7)
  { id: 'espresso_rich', nameTr: 'Espresso Kahve', nameEn: 'Rich Espresso', category: 'food', cssFilter: 'contrast(1.18) saturate(1.22) brightness(0.97)', tintColor: '#78350f', tintAlpha: 0.16, tintBlend: 'soft-light', swatch: 'linear-gradient(135deg,#451a03,#b45309)' },
  { id: 'latte_warm', nameTr: 'Krema Latte', nameEn: 'Warm Latte', category: 'food', cssFilter: 'brightness(1.08) sepia(0.14) saturate(1.18)', tintColor: '#fde68a', tintAlpha: 0.14, tintBlend: 'soft-light', swatch: 'linear-gradient(135deg,#d97706,#fef3c7)' },
  { id: 'fresh_salad', nameTr: 'Taze Gurme', nameEn: 'Fresh Gourmet', category: 'food', cssFilter: 'brightness(1.08) contrast(1.12) saturate(1.42)', swatch: 'linear-gradient(135deg,#16a34a,#facc15)' },
  { id: 'dessert_sweet', nameTr: 'Tatlı Vitrini', nameEn: 'Sweet Pastry', category: 'food', cssFilter: 'brightness(1.11) saturate(1.3) contrast(1.04)', tintColor: '#fbcfe8', tintAlpha: 0.16, tintBlend: 'screen', swatch: 'linear-gradient(135deg,#f472b6,#fde047)' },
  { id: 'cafe_morning', nameTr: 'Kafe Sabahı', nameEn: 'Morning Cafe', category: 'food', cssFilter: 'brightness(1.07) sepia(0.12) contrast(1.09)', tintColor: '#fed7aa', tintAlpha: 0.15, tintBlend: 'soft-light', swatch: 'linear-gradient(135deg,#9a3412,#fdba74)' },
  { id: 'spicy_grill', nameTr: 'Sıcak Izgara', nameEn: 'Hot Grill', category: 'food', cssFilter: 'contrast(1.22) saturate(1.44)', tintColor: '#ea580c', tintAlpha: 0.15, tintBlend: 'overlay', swatch: 'linear-gradient(135deg,#991b1b,#fb923c)' },
  { id: 'citrus_punch', nameTr: 'Narenciye Canlı', nameEn: 'Citrus Punch', category: 'food', cssFilter: 'brightness(1.09) contrast(1.15) saturate(1.5)', swatch: 'linear-gradient(135deg,#f97316,#fde047)' },

  // Retro & Film (11)
  { id: 'kodak_portra', nameTr: 'Kodak Portra', nameEn: 'Kodak Portra', category: 'retro', cssFilter: 'contrast(1.06) saturate(1.12) brightness(1.04) sepia(0.09)', tintColor: '#ffd6a5', tintAlpha: 0.12, tintBlend: 'soft-light', swatch: 'linear-gradient(135deg,#e5989b,#ffcdb2)' },
  { id: 'fuji_velvia', nameTr: 'Fuji Velvia', nameEn: 'Fuji Velvia', category: 'retro', cssFilter: 'contrast(1.18) saturate(1.42)', tintColor: '#3a86ff', tintAlpha: 0.08, tintBlend: 'overlay', swatch: 'linear-gradient(135deg,#1d3557,#e63946)' },
  { id: 'cinestill_800', nameTr: 'CineStill 800T', nameEn: 'CineStill 800T', category: 'retro', cssFilter: 'contrast(1.15) saturate(1.18) hue-rotate(-8deg)', tintColor: '#00b4d8', tintAlpha: 0.16, tintBlend: 'soft-light', vignette: 20, swatch: 'linear-gradient(135deg,#03045e,#00b4d8)' },
  { id: 'agfa_vista', nameTr: 'Agfa Vista', nameEn: 'Agfa Vista', category: 'retro', cssFilter: 'contrast(1.12) saturate(1.24) brightness(1.02)', tintColor: '#fb8500', tintAlpha: 0.1, tintBlend: 'screen', swatch: 'linear-gradient(135deg,#fb8500,#ffb703)' },
  { id: 'polaroid_600', nameTr: 'Polaroid 600', nameEn: 'Polaroid 600', category: 'retro', cssFilter: 'sepia(0.18) contrast(0.96) brightness(1.07) saturate(0.95)', tintColor: '#bde0fe', tintAlpha: 0.15, tintBlend: 'lighten', swatch: 'linear-gradient(135deg,#a2d2ff,#ffafcc)' },
  { id: 'vhs_90s', nameTr: '90lar VHS', nameEn: '90s VHS', category: 'retro', cssFilter: 'contrast(1.14) saturate(1.25) sepia(0.16)', tintColor: '#ff006e', tintAlpha: 0.12, tintBlend: 'screen', vignette: 28, swatch: 'linear-gradient(135deg,#8338ec,#ff006e)' },
  { id: 'vintage_sepia', nameTr: 'Eski Sepya', nameEn: 'Vintage Sepia', category: 'retro', cssFilter: 'sepia(0.68) contrast(1.12) brightness(0.96)', vignette: 32, swatch: 'linear-gradient(135deg,#582f0e,#b08968)' },
  { id: 'super8_warm', nameTr: 'Super 8mm', nameEn: 'Super 8mm', category: 'retro', cssFilter: 'sepia(0.35) contrast(1.22) saturate(1.15)', tintColor: '#f77f00', tintAlpha: 0.16, tintBlend: 'overlay', vignette: 36, swatch: 'linear-gradient(135deg,#780000,#f77f00)' },
  { id: 'faded_70s', nameTr: 'Soluk 70ler', nameEn: 'Faded 70s', category: 'retro', cssFilter: 'contrast(0.88) brightness(1.06) sepia(0.26) saturate(0.85)', tintColor: '#e9c46a', tintAlpha: 0.18, tintBlend: 'lighten', swatch: 'linear-gradient(135deg,#e76f51,#e9c46a)' },
  { id: 'mocha_mousse', nameTr: 'Mocha Nostalji', nameEn: 'Mocha Nostalgia', category: 'retro', cssFilter: 'sepia(0.22) contrast(1.05) brightness(0.99)', tintColor: '#92400e', tintAlpha: 0.14, tintBlend: 'soft-light', swatch: 'linear-gradient(135deg,#78350f,#d6d3d1)' },
  { id: 'desert_rose', nameTr: 'Çöl Gülü Film', nameEn: 'Desert Rose', category: 'retro', cssFilter: 'sepia(0.16) saturate(1.18) contrast(1.08)', tintColor: '#e11d48', tintAlpha: 0.12, tintBlend: 'soft-light', swatch: 'linear-gradient(135deg,#be123c,#fda4af)' },

  // B&W (6)
  { id: 'leica_mono', nameTr: 'Leica Siyah-Beyaz', nameEn: 'Leica Mono', category: 'bw', cssFilter: 'grayscale(1) contrast(1.38) brightness(0.98)', vignette: 24, swatch: 'linear-gradient(135deg,#111,#888)' },
  { id: 'silver_noir', nameTr: 'Gümüş Noir', nameEn: 'Silver Noir', category: 'bw', cssFilter: 'grayscale(1) contrast(1.55) brightness(0.9)', vignette: 42, swatch: 'linear-gradient(135deg,#000,#555)' },
  { id: 'soft_bw', nameTr: 'Yumuşak S&B', nameEn: 'Soft B&W', category: 'bw', cssFilter: 'grayscale(1) contrast(1.05) brightness(1.08)', swatch: 'linear-gradient(135deg,#444,#ddd)' },
  { id: 'high_key_bw', nameTr: 'Parlak S&B', nameEn: 'High Key B&W', category: 'bw', cssFilter: 'grayscale(1) brightness(1.18) contrast(1.22)', swatch: 'linear-gradient(135deg,#999,#fff)' },
  { id: 'silver_halide', nameTr: 'Gümüş Baskı', nameEn: 'Silver Halide', category: 'bw', cssFilter: 'grayscale(1) contrast(1.28) brightness(1.02)', vignette: 18, swatch: 'linear-gradient(135deg,#27272a,#d4d4d8)' },

  // Nature (7)
  { id: 'emerald_forest', nameTr: 'Zümrüt Orman', nameEn: 'Emerald Forest', category: 'nature', cssFilter: 'contrast(1.16) saturate(1.12)', tintColor: '#2d6a4f', tintAlpha: 0.18, tintBlend: 'soft-light', vignette: 24, swatch: 'linear-gradient(135deg,#1b4332,#52b788)' },
  { id: 'autumn_leaf', nameTr: 'Sonbahar', nameEn: 'Autumn Leaf', category: 'nature', cssFilter: 'sepia(0.22) saturate(1.28) contrast(1.12)', tintColor: '#bc4749', tintAlpha: 0.16, tintBlend: 'soft-light', swatch: 'linear-gradient(135deg,#bc4749,#f2cc8f)' },
  { id: 'anime_sky', nameTr: 'Anime Gökyüzü', nameEn: 'Anime Sky', category: 'nature', cssFilter: 'brightness(1.08) contrast(1.16) saturate(1.48)', tintColor: '#00bbf9', tintAlpha: 0.12, tintBlend: 'screen', swatch: 'linear-gradient(135deg,#00bbf9,#fee440)' },
  { id: 'nordic_ice', nameTr: 'Buzul Mavisi', nameEn: 'Glacier Blue', category: 'nature', cssFilter: 'brightness(1.05) contrast(1.12) saturate(0.92)', tintColor: '#38bdf8', tintAlpha: 0.16, tintBlend: 'screen', swatch: 'linear-gradient(135deg,#0284c7,#e0f2fe)' },
  { id: 'forest_moss', nameTr: 'Yosun Yeşili', nameEn: 'Deep Moss', category: 'nature', cssFilter: 'contrast(1.2) saturate(1.08) brightness(0.95)', tintColor: '#15803d', tintAlpha: 0.16, tintBlend: 'multiply', vignette: 22, swatch: 'linear-gradient(135deg,#14532d,#4ade80)' },
  { id: 'alpine_breeze', nameTr: 'Alp Esintisi', nameEn: 'Alpine Breeze', category: 'nature', cssFilter: 'contrast(1.14) saturate(1.22) brightness(1.04)', tintColor: '#22d3ee', tintAlpha: 0.1, tintBlend: 'soft-light', swatch: 'linear-gradient(135deg,#0891b2,#a5f3fc)' },
];

export function buildCssFilterString(adjust: ColorAdjustProps, filterId: string, filterIntensity: number): string {
  const parts: string[] = [];

  const expFactor = 1 + adjust.exposure / 120;
  const brightFactor = Math.max(0.1, (1 + adjust.brightness / 100) * expFactor);
  const contrastFactor = Math.max(0.2, 1 + adjust.contrast / 100 + adjust.clarity / 220 - adjust.fade / 250);
  const satFactor = Math.max(0, 1 + adjust.saturation / 100);
  const hueDeg = adjust.hue;

  if (Math.abs(brightFactor - 1) > 0.01) parts.push(`brightness(${brightFactor.toFixed(3)})`);
  if (Math.abs(contrastFactor - 1) > 0.01) parts.push(`contrast(${contrastFactor.toFixed(3)})`);
  if (Math.abs(satFactor - 1) > 0.01) parts.push(`saturate(${satFactor.toFixed(3)})`);
  if (Math.abs(hueDeg) > 0.5) parts.push(`hue-rotate(${hueDeg.toFixed(1)}deg)`);

  if (filterId && filterId !== 'none') {
    const preset = FILTER_PRESETS.find((f) => f.id === filterId);
    if (preset && preset.cssFilter !== 'none') {
      const k = Math.max(0, Math.min(1, filterIntensity / 100));
      if (k >= 0.92) {
        parts.push(preset.cssFilter);
      } else if (k > 0.05) {
        // Blend common filter tokens cleanly
        parts.push(scaleCssFilter(preset.cssFilter, k));
      }
    }
  }

  return parts.length > 0 ? parts.join(' ') : 'none';
}

function scaleCssFilter(css: string, k: number): string {
  return css.replace(/(brightness|contrast|saturate|sepia|grayscale|hue-rotate)\(([-\d.]+)(deg)?\)/g, (_m, fn, val, deg) => {
    const num = parseFloat(val);
    const neutral = fn === 'sepia' || fn === 'grayscale' || fn === 'hue-rotate' ? 0 : 1;
    const blended = neutral + (num - neutral) * k;
    return `${fn}(${blended.toFixed(3)}${deg || ''})`;
  });
}

export function applyPostColorOverlays(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  clip: Clip
): void {
  const adjust = clip.colorAdjust;

  // Filter tint overlay
  if (clip.filter.id && clip.filter.id !== 'none') {
    const preset = FILTER_PRESETS.find((f) => f.id === clip.filter.id);
    const k = Math.max(0, Math.min(1, clip.filter.intensity / 100));
    if (preset?.tintColor && preset.tintAlpha && k > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = preset.tintBlend || 'soft-light';
      ctx.globalAlpha = preset.tintAlpha * k;
      ctx.fillStyle = preset.tintColor;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  // Temperature (warm orange / cool blue)
  if (Math.abs(adjust.temperature) > 2) {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = Math.min(0.45, Math.abs(adjust.temperature) / 180);
    ctx.fillStyle = adjust.temperature > 0 ? '#ff8c2b' : '#2a8cff';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Tint (magenta / green)
  if (Math.abs(adjust.tint) > 2) {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = Math.min(0.38, Math.abs(adjust.tint) / 210);
    ctx.fillStyle = adjust.tint > 0 ? '#ff44cc' : '#35d461';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Fade (matte lift)
  if (adjust.fade > 2) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighten';
    ctx.globalAlpha = Math.min(0.35, adjust.fade / 250);
    ctx.fillStyle = '#2b2d38';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Highlights / Shadows subtle curve overlays
  if (Math.abs(adjust.highlights) > 4) {
    ctx.save();
    ctx.globalCompositeOperation = adjust.highlights > 0 ? 'screen' : 'multiply';
    ctx.globalAlpha = Math.min(0.32, Math.abs(adjust.highlights) / 280);
    ctx.fillStyle = adjust.highlights > 0 ? '#ffffff' : '#6c757d';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  if (Math.abs(adjust.shadows) > 4) {
    ctx.save();
    ctx.globalCompositeOperation = adjust.shadows > 0 ? 'screen' : 'multiply';
    ctx.globalAlpha = Math.min(0.32, Math.abs(adjust.shadows) / 260);
    ctx.fillStyle = adjust.shadows > 0 ? '#2f3542' : '#0b0d12';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Vignette (from manual slider + filter preset)
  const filterPreset = FILTER_PRESETS.find((f) => f.id === clip.filter.id);
  const presetVig = filterPreset?.vignette ? (filterPreset.vignette * clip.filter.intensity) / 100 : 0;
  const totalVig = Math.min(100, adjust.vignette + presetVig);
  if (totalVig > 2) {
    ctx.save();
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.hypot(cx, cy);
    const g = ctx.createRadialGradient(cx, cy, r * 0.35, cx, cy, r * 1.02);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${Math.min(0.92, (totalVig / 100) * 0.85).toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Film Grain
  if (adjust.grain > 3) {
    applyFilmGrain(ctx, w, h, adjust.grain);
  }

  // Selective HSL shift (when any band is modified)
  if (hasActiveHsl(clip.hsl)) {
    applySelectiveHsl(ctx, w, h, clip.hsl);
  }
}

let grainTile: HTMLCanvasElement | null = null;
function applyFilmGrain(ctx: CanvasRenderingContext2D, w: number, h: number, grain: number): void {
  if (!grainTile) {
    grainTile = document.createElement('canvas');
    grainTile.width = 128;
    grainTile.height = 128;
    const gctx = grainTile.getContext('2d');
    if (gctx) {
      const img = gctx.createImageData(128, 128);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.floor(Math.random() * 255);
        img.data[i] = v;
        img.data[i + 1] = v;
        img.data[i + 2] = v;
        img.data[i + 3] = 48;
      }
      gctx.putImageData(img, 0, 0);
    }
  }
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = Math.min(0.55, grain / 130);
  const pat = ctx.createPattern(grainTile, 'repeat');
  if (pat) {
    ctx.translate((Math.random() * 64) | 0, (Math.random() * 64) | 0);
    ctx.fillStyle = pat;
    ctx.fillRect(-64, -64, w + 128, h + 128);
  }
  ctx.restore();
}

export function hasActiveHsl(hsl: HslAdjustMap): boolean {
  for (const key of Object.keys(hsl) as HslColorBand[]) {
    const b = hsl[key];
    if (Math.abs(b.hue) > 1 || Math.abs(b.saturation) > 1 || Math.abs(b.luminance) > 1) {
      return true;
    }
  }
  return false;
}

const BAND_CENTERS: Array<{ band: HslColorBand; hue: number }> = [
  { band: 'red', hue: 0 },
  { band: 'orange', hue: 30 },
  { band: 'yellow', hue: 60 },
  { band: 'green', hue: 120 },
  { band: 'cyan', hue: 180 },
  { band: 'blue', hue: 240 },
  { band: 'purple', hue: 275 },
  { band: 'magenta', hue: 315 },
];

let hslWorkCanvas: HTMLCanvasElement | null = null;
function applySelectiveHsl(ctx: CanvasRenderingContext2D, w: number, h: number, hsl: HslAdjustMap): void {
  // Fast downscaled LUT pass when user changes HSL sliders
  const sw = Math.min(480, w);
  const sh = Math.max(1, Math.round((sw / w) * h));
  if (!hslWorkCanvas) hslWorkCanvas = document.createElement('canvas');
  hslWorkCanvas.width = sw;
  hslWorkCanvas.height = sh;
  const wctx = hslWorkCanvas.getContext('2d', { willReadFrequently: true });
  if (!wctx) return;
  wctx.drawImage(ctx.canvas, 0, 0, sw, sh);
  const img = wctx.getImageData(0, 0, sw, sh);
  const d = img.data;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const r = d[i] / 255;
    const g = d[i + 1] / 255;
    const b = d[i + 2] / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    const delta = max - min;
    if (delta < 0.03) continue;

    const s = delta / (1 - Math.abs(2 * l - 1));
    let hue = 0;
    if (max === r) hue = ((g - b) / delta) % 6;
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
    hue = ((hue * 60) + 360) % 360;

    let dh = 0;
    let ds = 0;
    let dl = 0;
    for (const bc of BAND_CENTERS) {
      let dist = Math.abs(hue - bc.hue);
      if (dist > 180) dist = 360 - dist;
      if (dist < 42) {
        const wgt = 1 - dist / 42;
        const adj = hsl[bc.band];
        dh += (adj.hue * 0.45) * wgt;
        ds += (adj.saturation / 100) * wgt;
        dl += (adj.luminance / 220) * wgt;
      }
    }

    if (Math.abs(dh) > 0.2 || Math.abs(ds) > 0.01 || Math.abs(dl) > 0.01) {
      const nh = ((hue + dh) % 360 + 360) % 360;
      const ns = Math.max(0, Math.min(1, s * (1 + ds)));
      const nl = Math.max(0, Math.min(1, l + dl));
      const [nr, ng, nb] = hslToRgb(nh, ns, nl);
      d[i] = Math.round(nr * 255);
      d[i + 1] = Math.round(ng * 255);
      d[i + 2] = Math.round(nb * 255);
    }
  }
  wctx.putImageData(img, 0, 0);
  ctx.save();
  ctx.drawImage(hslWorkCanvas, 0, 0, w, h);
  ctx.restore();
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [r + m, g + m, b + m];
}

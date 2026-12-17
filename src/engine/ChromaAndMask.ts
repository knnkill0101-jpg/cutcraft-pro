import type { ChromaKeyProps, LumaKeyProps, MaskProps } from '../types/editor';

let chromaBuf: HTMLCanvasElement | null = null;
let maskBuf: HTMLCanvasElement | null = null;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0');
  const num = parseInt(full, 16) || 0;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Applies real pixel-level Chroma Key & Luma Key onto a clip offscreen canvas.
 */
export function applyChromaAndLumaKey(
  canvas: HTMLCanvasElement,
  chroma: ChromaKeyProps,
  luma: LumaKeyProps
): void {
  if (!chroma.enabled && !luma.enabled) return;
  const w = canvas.width;
  const h = canvas.height;
  if (w === 0 || h === 0) return;

  // Keep interactive framerate brisk by processing max 720px wide and upscaling cleanly if larger
  const scale = w > 720 ? 720 / w : 1;
  const pw = Math.max(1, Math.round(w * scale));
  const ph = Math.max(1, Math.round(h * scale));

  if (!chromaBuf) chromaBuf = document.createElement('canvas');
  chromaBuf.width = pw;
  chromaBuf.height = ph;
  const bctx = chromaBuf.getContext('2d', { willReadFrequently: true });
  if (!bctx) return;

  bctx.clearRect(0, 0, pw, ph);
  bctx.drawImage(canvas, 0, 0, pw, ph);
  const img = bctx.getImageData(0, 0, pw, ph);
  const d = img.data;

  const [kr, kg, kb] = hexToRgb(chroma.color);
  const maxDist = 28 + (chroma.strength / 100) * 190;
  const featherSpan = 8 + (chroma.feather / 100) * 75;
  const shadowGuard = (chroma.shadow / 100) * 0.45;

  const lumaThresh = (luma.threshold / 100) * 255;
  const lumaTol = 6 + (luma.tolerance / 100) * 80;

  for (let i = 0; i < d.length; i += 4) {
    let a = d[i + 3];
    if (a === 0) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];

    if (chroma.enabled) {
      const dr = r - kr;
      const dg = g - kg;
      const db = b - kb;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);
      const lum = (r + g + b) / (3 * 255);
      const effectiveDist = dist + (lum < 0.25 ? shadowGuard * 90 : 0);
      if (effectiveDist < maxDist) {
        a = 0;
      } else if (effectiveDist < maxDist + featherSpan) {
        const u = (effectiveDist - maxDist) / featherSpan;
        a = Math.round(a * u);
        // Basic spill suppression near edge
        if (kg >= kr && kg >= kb) {
          d[i + 1] = Math.min(g, Math.round((r + b) * 0.55));
        }
      }
    }

    if (luma.enabled && a > 0) {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const delta = luma.invert ? (255 - lum) : lum;
      if (delta < lumaThresh) {
        a = 0;
      } else if (delta < lumaThresh + lumaTol) {
        a = Math.round(a * ((delta - lumaThresh) / lumaTol));
      }
    }

    d[i + 3] = a;
  }

  bctx.putImageData(img, 0, 0);
  const octx = canvas.getContext('2d');
  if (octx) {
    octx.clearRect(0, 0, w, h);
    octx.drawImage(chromaBuf, 0, 0, w, h);
  }
}

/**
 * Applies geometric / feathered Clipping Mask directly onto canvas content.
 */
export function applyMaskToCanvas(canvas: HTMLCanvasElement, mask: MaskProps): void {
  if (!mask || mask.type === 'none') return;
  const w = canvas.width;
  const h = canvas.height;
  if (w === 0 || h === 0) return;

  if (!maskBuf) maskBuf = document.createElement('canvas');
  maskBuf.width = w;
  maskBuf.height = h;
  const mctx = maskBuf.getContext('2d');
  if (!mctx) return;

  mctx.clearRect(0, 0, w, h);
  mctx.save();
  if (mask.feather > 0) {
    mctx.filter = `blur(${Math.round((mask.feather / 100) * Math.min(w, h) * 0.08)}px)`;
  }

  const cx = w * (0.5 + mask.x);
  const cy = h * (0.5 + mask.y);
  const mw = Math.max(12, w * mask.width);
  const mh = Math.max(12, h * mask.height);

  if (mask.invert) {
    mctx.fillStyle = '#ffffff';
    mctx.fillRect(0, 0, w, h);
    mctx.globalCompositeOperation = 'destination-out';
  } else {
    mctx.fillStyle = '#ffffff';
  }

  mctx.translate(cx, cy);
  mctx.rotate((mask.rotation * Math.PI) / 180);

  mctx.beginPath();
  switch (mask.type) {
    case 'linear': {
      mctx.rect(-w * 2, 0, w * 4, h * 2);
      break;
    }
    case 'mirror': {
      mctx.rect(-mw / 2, -h * 2, mw, h * 4);
      break;
    }
    case 'circle': {
      mctx.ellipse(0, 0, mw / 2, mh / 2, 0, 0, Math.PI * 2);
      break;
    }
    case 'rect': {
      const r = Math.min(mw / 2, mh / 2, (mask.cornerRadius / 100) * Math.min(mw, mh));
      mctx.roundRect(-mw / 2, -mh / 2, mw, mh, r);
      break;
    }
    case 'heart': {
      const s = Math.min(mw, mh) / 2;
      mctx.moveTo(0, s * 0.8);
      mctx.bezierCurveTo(-s * 1.2, s * 0.1, -s * 1.1, -s * 0.85, 0, -s * 0.3);
      mctx.bezierCurveTo(s * 1.1, -s * 0.85, s * 1.2, s * 0.1, 0, s * 0.8);
      mctx.closePath();
      break;
    }
    case 'star': {
      const outer = Math.min(mw, mh) / 2;
      const inner = outer * 0.44;
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const rad = i % 2 === 0 ? outer : inner;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) mctx.moveTo(px, py);
        else mctx.lineTo(px, py);
      }
      mctx.closePath();
      break;
    }
  }
  mctx.fill();
  mctx.restore();

  const octx = canvas.getContext('2d');
  if (octx) {
    octx.save();
    octx.globalCompositeOperation = 'destination-in';
    octx.drawImage(maskBuf, 0, 0);
    octx.restore();
  }
}

export type FilterPresetId =
  | 'original'
  | 'portra'
  | 'velvia'
  | 'cinestill'
  | 'sunset'
  | 'noir'
  | 'matte'
  | 'hdr';

export interface ColorFilterConfig {
  preset: FilterPresetId;
  brightness: number; // -40 to +40
  contrast: number;   // -40 to +40
  saturation: number; // -100 to +60
  warmth: number;     // -40 to +40
  vignette: number;   // 0 to 60 (%)
  grain: number;      // 0 to 40 (%)
  outputFormat: 'image/jpeg' | 'image/png' | 'image/webp';
  quality: number;    // 0.85 to 0.98
}

export interface FilterPresetValues {
  id: FilterPresetId;
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  vignette: number;
  grain: number;
  fadeBlack: number;
}

export const COLOR_FILTER_PRESETS: Record<FilterPresetId, FilterPresetValues> = {
  original: {
    id: 'original',
    brightness: 0,
    contrast: 0,
    saturation: 0,
    warmth: 0,
    vignette: 0,
    grain: 0,
    fadeBlack: 0,
  },
  portra: {
    id: 'portra',
    brightness: 4,
    contrast: -6,
    saturation: 8,
    warmth: 12,
    vignette: 12,
    grain: 8,
    fadeBlack: 8,
  },
  velvia: {
    id: 'velvia',
    brightness: 0,
    contrast: 16,
    saturation: 28,
    warmth: 4,
    vignette: 14,
    grain: 4,
    fadeBlack: 0,
  },
  cinestill: {
    id: 'cinestill',
    brightness: -2,
    contrast: 12,
    saturation: 6,
    warmth: -18,
    vignette: 22,
    grain: 12,
    fadeBlack: 6,
  },
  sunset: {
    id: 'sunset',
    brightness: 5,
    contrast: 8,
    saturation: 18,
    warmth: 24,
    vignette: 18,
    grain: 5,
    fadeBlack: 0,
  },
  noir: {
    id: 'noir',
    brightness: -2,
    contrast: 24,
    saturation: -100,
    warmth: 0,
    vignette: 28,
    grain: 16,
    fadeBlack: 4,
  },
  matte: {
    id: 'matte',
    brightness: 6,
    contrast: -12,
    saturation: -14,
    warmth: 6,
    vignette: 16,
    grain: 10,
    fadeBlack: 20,
  },
  hdr: {
    id: 'hdr',
    brightness: 4,
    contrast: 20,
    saturation: 22,
    warmth: 2,
    vignette: 8,
    grain: 0,
    fadeBlack: 0,
  },
};

export function createDefaultFilterConfig(): ColorFilterConfig {
  return {
    preset: 'original',
    brightness: 0,
    contrast: 0,
    saturation: 0,
    warmth: 0,
    vignette: 0,
    grain: 0,
    outputFormat: 'image/jpeg',
    quality: 0.94,
  };
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

/**
 * Renders a source image/video frame into targetCanvas with cross-browser
 * pixel-accurate color grading, warmth shift, matte black lift, deterministic film grain,
 * and radial optical vignette.
 */
export function renderFilteredFrameToCanvas(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  targetCanvas: HTMLCanvasElement,
  config: ColorFilterConfig,
  maxDimension?: number
): void {
  const scale = maxDimension ? Math.min(1, maxDimension / Math.max(srcW, srcH)) : 1;
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  if (targetCanvas.width !== w) targetCanvas.width = w;
  if (targetCanvas.height !== h) targetCanvas.height = h;

  const ctx = targetCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  ctx.drawImage(source, 0, 0, w, h);

  const presetDef = COLOR_FILTER_PRESETS[config.preset];
  const fadeBlack = presetDef ? presetDef.fadeBlack : 0;

  const hasPixelEdits =
    config.brightness !== 0 ||
    config.contrast !== 0 ||
    config.saturation !== 0 ||
    config.warmth !== 0 ||
    config.grain > 0 ||
    fadeBlack > 0;

  if (hasPixelEdits) {
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    const brightOffset = config.brightness * 1.4;
    const contrastFactor = Math.pow((100 + config.contrast) / 100, 1.35);
    const satFactor = Math.max(0, (100 + config.saturation) / 100);
    const warmR = config.warmth * 0.85;
    const warmB = -config.warmth * 0.85;
    const grainAmp = config.grain * 0.75;

    let seed = 0x9e3779b9;

    for (let i = 0; i < data.length; i += 4) {
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];

      // Brightness + Warmth
      r += brightOffset + warmR;
      g += brightOffset + warmR * 0.12;
      b += brightOffset + warmB;

      // Contrast around mid-gray 128
      r = (r - 128) * contrastFactor + 128;
      g = (g - 128) * contrastFactor + 128;
      b = (b - 128) * contrastFactor + 128;

      // Saturation around Rec.709 luminance
      if (satFactor !== 1) {
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        r = lum + (r - lum) * satFactor;
        g = lum + (g - lum) * satFactor;
        b = lum + (b - lum) * satFactor;
      }

      // Matte shadow lift
      if (fadeBlack > 0) {
        r = fadeBlack + r * ((255 - fadeBlack) / 255);
        g = fadeBlack + g * ((255 - fadeBlack) / 255);
        b = fadeBlack + b * ((255 - fadeBlack) / 255);
      }

      // Subtle monochrome film grain
      if (grainAmp > 0) {
        seed ^= seed << 13;
        seed ^= seed >>> 17;
        seed ^= seed << 5;
        const n = (((seed >>> 0) / 0xffffffff) - 0.5) * grainAmp;
        r += n;
        g += n;
        b += n;
      }

      data[i] = clampByte(r);
      data[i + 1] = clampByte(g);
      data[i + 2] = clampByte(b);
    }

    ctx.putImageData(imgData, 0, 0);
  }

  // Optical radial vignette
  if (config.vignette > 0) {
    const cx = w / 2;
    const cy = h / 2;
    const innerR = Math.min(w, h) * 0.28;
    const outerR = Math.hypot(cx, cy);
    const alpha = Math.min(0.85, (config.vignette / 100) * 1.15);
    const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.65, `rgba(0,0,0,${(alpha * 0.28).toFixed(3)})`);
    grad.addColorStop(1, `rgba(0,0,0,${alpha.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
}

export async function exportCanvasToCleanBlob(
  canvas: HTMLCanvasElement,
  format: 'image/jpeg' | 'image/png' | 'image/webp',
  quality: number
): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to export image from canvas'))),
      format,
      format === 'image/png' ? undefined : quality
    );
  });
}

import type {
  AiDetectionReport,
  AiDetectionSignal,
  AiDetectionVerdict,
  AiKeywordHit,
  AiPlatformMatch,
  DetectedFormat,
  MetadataSegment,
  ParsedExifEntry,
  PixelForensicMetrics,
  StructuredPromptInfo,
} from './types';

const COMMON_AI_RESOLUTIONS = new Set([
  '512x512',
  '512x768',
  '768x512',
  '768x768',
  '768x1024',
  '1024x768',
  '768x1344',
  '1344x768',
  '832x1216',
  '1216x832',
  '896x1152',
  '1152x896',
  '1024x1024',
  '1024x1536',
  '1536x1024',
  '1024x1792',
  '1792x1024',
  '1152x896',
  '1280x720',
  '720x1280',
  '832x480',
  '480x832',
  '960x544',
  '544x960',
  '1408x768',
  '768x1408',
  '1376x768',
  '768x1376',
  '2048x2048',
]);

export function isAiGridGeometry(width: number, height: number): boolean {
  if (width <= 0 || height <= 0) return false;
  if (COMMON_AI_RESOLUTIONS.has(`${width}x${height}`)) return true;
  // Diffusion latent grids are almost always divisible by 64 and <= 2048 on short edge
  if (
    width >= 384 &&
    height >= 384 &&
    width <= 2048 &&
    height <= 2048 &&
    width % 64 === 0 &&
    height % 64 === 0
  ) {
    return true;
  }
  return false;
}

/**
 * Computes fast pixel-level forensic heuristics on RGBA pixel data (up to 512x512).
 * Measures smooth-patch Laplacian residual noise floor, edge energy, color residual
 * cross-correlation (Bayer vs synthetic RGB), and high-saturation distribution.
 */
export function computePixelForensicsFromImageData(
  rgba: Uint8ClampedArray,
  sampledWidth: number,
  sampledHeight: number,
  originalWidth: number,
  originalHeight: number
): PixelForensicMetrics {
  const n = sampledWidth * sampledHeight;
  const lum = new Float32Array(n);
  const rArr = new Float32Array(n);
  const gArr = new Float32Array(n);
  const bArr = new Float32Array(n);

  let highSatCount = 0;
  let clippedCount = 0;

  for (let i = 0; i < n; i++) {
    const idx = i * 4;
    const r = rgba[idx];
    const g = rgba[idx + 1];
    const b = rgba[idx + 2];
    rArr[i] = r;
    gArr[i] = g;
    bArr[i] = b;
    lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;

    const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
    const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
    const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
    if (sat > 0.72 && maxC > 45) highSatCount++;
    if (maxC >= 253 || minC <= 2) clippedCount++;
  }

  // Compute 3x3 Laplacian residuals and local gradient magnitude
  const smoothResiduals: number[] = [];
  let edgeEnergySum = 0;
  let interiorCount = 0;

  let sumRG_R = 0;
  let sumRG_G = 0;
  let sumRG_RR = 0;
  let sumRG_GG = 0;
  let sumRG_Prod = 0;
  let corrCount = 0;

  for (let y = 1; y < sampledHeight - 1; y++) {
    const rowOffset = y * sampledWidth;
    for (let x = 1; x < sampledWidth - 1; x++) {
      const c = rowOffset + x;
      const center = lum[c];
      const top = lum[c - sampledWidth];
      const bot = lum[c + sampledWidth];
      const left = lum[c - 1];
      const right = lum[c + 1];

      const gx = Math.abs(right - left);
      const gy = Math.abs(bot - top);
      const grad = 0.5 * (gx + gy);
      const lap = Math.abs(4 * center - top - bot - left - right);

      edgeEnergySum += grad;
      interiorCount++;

      // Smooth regions have low structural gradient
      if (grad < 4.0) {
        smoothResiduals.push(lap);
      }

      // High-pass residual in R and G channels for cross-channel correlation
      const resR = rArr[c] - 0.25 * (rArr[c - 1] + rArr[c + 1] + rArr[c - sampledWidth] + rArr[c + sampledWidth]);
      const resG = gArr[c] - 0.25 * (gArr[c - 1] + gArr[c + 1] + gArr[c - sampledWidth] + gArr[c + sampledWidth]);
      sumRG_R += resR;
      sumRG_G += resG;
      sumRG_RR += resR * resR;
      sumRG_GG += resG * resG;
      sumRG_Prod += resR * resG;
      corrCount++;
    }
  }

  let smoothNoiseStd = 0;
  if (smoothResiduals.length > 0) {
    let mean = 0;
    for (let i = 0; i < smoothResiduals.length; i++) mean += smoothResiduals[i];
    mean /= smoothResiduals.length;
    let sq = 0;
    for (let i = 0; i < smoothResiduals.length; i++) {
      const d = smoothResiduals[i] - mean;
      sq += d * d;
    }
    smoothNoiseStd = Math.sqrt(sq / smoothResiduals.length);
  }

  const edgeEnergyMean = interiorCount > 0 ? edgeEnergySum / interiorCount : 0;

  let rgResidualCorrelation = 0;
  if (corrCount > 10) {
    const meanR = sumRG_R / corrCount;
    const meanG = sumRG_G / corrCount;
    const varR = sumRG_RR / corrCount - meanR * meanR;
    const varG = sumRG_GG / corrCount - meanG * meanG;
    const cov = sumRG_Prod / corrCount - meanR * meanG;
    const denom = Math.sqrt(Math.max(0, varR * varG));
    if (denom > 1e-6) {
      rgResidualCorrelation = Math.max(-1, Math.min(1, cov / denom));
    }
  }

  return {
    width: originalWidth,
    height: originalHeight,
    sampledWidth,
    sampledHeight,
    smoothNoiseStd: Number(smoothNoiseStd.toFixed(2)),
    edgeEnergyMean: Number(edgeEnergyMean.toFixed(2)),
    highSaturationRatio: Number((highSatCount / Math.max(1, n)).toFixed(3)),
    rgResidualCorrelation: Number(rgResidualCorrelation.toFixed(3)),
    dynamicRangeClippedRatio: Number((clippedCount / Math.max(1, n)).toFixed(3)),
    isAiGridResolution: isAiGridGeometry(originalWidth, originalHeight),
  };
}

/**
 * Worker-compatible image pixel forensic extraction via OffscreenCanvas.
 */
export async function analyzeImagePixelsInWorker(
  blob: Blob
): Promise<PixelForensicMetrics | undefined> {
  if (typeof createImageBitmap === 'undefined' || typeof OffscreenCanvas === 'undefined') {
    return undefined;
  }
  try {
    const bitmap = await createImageBitmap(blob);
    try {
      const origW = bitmap.width;
      const origH = bitmap.height;
      if (origW <= 0 || origH <= 0) return undefined;
      const scale = Math.min(1, 512 / Math.max(origW, origH));
      const sw = Math.max(16, Math.round(origW * scale));
      const sh = Math.max(16, Math.round(origH * scale));
      const canvas = new OffscreenCanvas(sw, sh);
      const ctx = canvas.getContext('2d');
      if (!ctx) return undefined;
      ctx.drawImage(bitmap, 0, 0, sw, sh);
      const imgData = ctx.getImageData(0, 0, sw, sh);
      return computePixelForensicsFromImageData(imgData.data, sw, sh, origW, origH);
    } finally {
      bitmap.close();
    }
  } catch {
    return undefined;
  }
}

export function buildAiDetectionReport(params: {
  format: DetectedFormat;
  exifTags: ParsedExifEntry[];
  aiHits: AiKeywordHit[];
  aiPlatforms: AiPlatformMatch[];
  structuredPrompts: StructuredPromptInfo[];
  segments: MetadataSegment[];
  pixelMetrics?: PixelForensicMetrics;
  warnings?: string[];
}): AiDetectionReport {
  const { format, exifTags, aiHits, aiPlatforms, structuredPrompts, segments, pixelMetrics, warnings } = params;
  const isVideo = format === 'mp4' || format === 'mov' || format === 'webm' || format === 'mkv';
  const signals: AiDetectionSignal[] = [];

  let score = 20; // Neutral baseline

  // 1. Provenance / Explicit AI Manifests & Prompts
  const hasExplicitProvenance =
    aiPlatforms.length > 0 || aiHits.length > 0 || structuredPrompts.length > 0;
  const detectedPlatforms = aiPlatforms.map((p) => p.platform);

  if (hasExplicitProvenance) {
    const summaryParts: string[] = [];
    if (detectedPlatforms.length > 0) summaryParts.push(detectedPlatforms.slice(0, 3).join(', '));
    if (aiHits.length > 0) summaryParts.push(`${aiHits.length} AI tags`);
    if (structuredPrompts.length > 0) summaryParts.push(`${structuredPrompts.length} workflow/prompt`);
    signals.push({
      id: 'provenance',
      direction: 'ai',
      strength: 'strong',
      measuredValue: summaryParts.join(' · '),
    });
    score += 72;
  } else {
    signals.push({
      id: 'provenance',
      direction: 'neutral',
      strength: 'minor',
      measuredValue: '0 C2PA / AIGC / Prompt tags',
    });
  }

  // 2. Hardware Camera EXIF Check
  const tagMap = new Map(exifTags.map((t) => [t.key.toLowerCase(), t.value]));
  const make = tagMap.get('make') || '';
  const model = tagMap.get('model') || '';
  const hasOpticalTriplet =
    tagMap.has('iso') || tagMap.has('fnumber') || tagMap.has('exposuretime') || tagMap.has('focallength');
  const softwareVal = (tagMap.get('software') || '').toLowerCase();
  const hasCameraHardwareExif = Boolean((make || model) && hasOpticalTriplet);

  if (hasCameraHardwareExif) {
    signals.push({
      id: 'hardware-exif',
      direction: 'authentic',
      strength: 'strong',
      measuredValue: `${make} ${model}`.trim(),
    });
    score -= 28;
  } else if (exifTags.length === 0) {
    signals.push({
      id: 'hardware-exif',
      direction: 'ai',
      strength: 'minor',
      measuredValue: '0 EXIF hardware tags',
    });
    score += 12;
  } else {
    signals.push({
      id: 'hardware-exif',
      direction: 'neutral',
      strength: 'minor',
      measuredValue: softwareVal ? `Software: ${softwareVal}` : `${exifTags.length} basic tags`,
    });
  }

  // 3. Container / Synthetic Encoder Check (Lavf, x264, Canvas, Python PIL)
  const syntheticEncoders = ['lavf', 'ffmpeg', 'libx264', 'libx265', 'pillow', 'sharp', 'canvas'];
  const segmentText = [
    ...segments.map((s) => `${s.summary} ${s.details ?? ''}`),
    ...(warnings ?? []),
  ]
    .join(' ')
    .toLowerCase();
  const matchedEncoder = syntheticEncoders.find(
    (enc) => segmentText.includes(enc) || softwareVal.includes(enc)
  );
  if (matchedEncoder) {
    signals.push({
      id: 'encoder-tag',
      direction: 'ai',
      strength: 'moderate',
      measuredValue: matchedEncoder,
    });
    score += 14;
  }

  // 4. Geometry & Latent Grid Resolution
  if (pixelMetrics) {
    const dimLabel = `${pixelMetrics.width}×${pixelMetrics.height}`;
    if (pixelMetrics.isAiGridResolution && !hasCameraHardwareExif) {
      signals.push({
        id: 'geometry',
        direction: 'ai',
        strength: 'moderate',
        measuredValue: `${dimLabel} (latent grid ×64)`,
      });
      score += 18;
    } else {
      signals.push({
        id: 'geometry',
        direction: hasCameraHardwareExif ? 'authentic' : 'neutral',
        strength: 'minor',
        measuredValue: dimLabel,
      });
    }

    // 5. High-frequency smooth noise residual
    if (pixelMetrics.smoothNoiseStd < 1.35 && pixelMetrics.edgeEnergyMean > 2.5) {
      signals.push({
        id: 'noise-residual',
        direction: 'ai',
        strength: 'moderate',
        measuredValue: `Smooth σ=${pixelMetrics.smoothNoiseStd} · Edge=${pixelMetrics.edgeEnergyMean}`,
      });
      score += 14;
    } else if (pixelMetrics.smoothNoiseStd >= 2.1) {
      signals.push({
        id: 'noise-residual',
        direction: 'authentic',
        strength: 'minor',
        measuredValue: `Sensor noise σ=${pixelMetrics.smoothNoiseStd} · Edge=${pixelMetrics.edgeEnergyMean}`,
      });
      score -= 8;
    } else {
      signals.push({
        id: 'noise-residual',
        direction: 'neutral',
        strength: 'minor',
        measuredValue: `σ=${pixelMetrics.smoothNoiseStd} · Edge=${pixelMetrics.edgeEnergyMean}`,
      });
    }

    // 6. Chroma saturation & R-G residual correlation
    if (pixelMetrics.highSaturationRatio > 0.22) {
      signals.push({
        id: 'chroma-correlation',
        direction: 'ai',
        strength: 'minor',
        measuredValue: `High-sat ${(pixelMetrics.highSaturationRatio * 100).toFixed(1)}% · R-G r=${pixelMetrics.rgResidualCorrelation}`,
      });
      score += 8;
    } else {
      signals.push({
        id: 'chroma-correlation',
        direction: pixelMetrics.rgResidualCorrelation > 0.72 ? 'authentic' : 'neutral',
        strength: 'minor',
        measuredValue: `High-sat ${(pixelMetrics.highSaturationRatio * 100).toFixed(1)}% · R-G r=${pixelMetrics.rgResidualCorrelation}`,
      });
    }
  }

  const clampedScore = Math.max(2, Math.min(99, Math.round(score)));

  let verdict: AiDetectionVerdict;
  if (hasExplicitProvenance) {
    verdict = 'confirmed-ai';
  } else if (clampedScore >= 60) {
    verdict = 'likely-ai';
  } else if (hasCameraHardwareExif && clampedScore <= 30) {
    verdict = 'likely-authentic';
  } else {
    verdict = 'inconclusive';
  }

  return {
    verdict,
    aiLikelihoodScore: hasExplicitProvenance ? Math.max(95, clampedScore) : clampedScore,
    signals,
    pixelMetrics,
    detectedPlatforms,
    hasCameraHardwareExif,
    analyzedMediaKind: isVideo ? 'video' : 'image',
  };
}

'use client';

import { computePixelForensicsFromImageData } from './ai-detector';
import type { DetectedFormat, PixelForensicMetrics } from './types';

/**
 * Main-thread HTMLCanvasElement fallback when a Web Worker's OffscreenCanvas
 * cannot decode an exotic format like HEIC/AVIF/GIF.
 * Also extracts PixelForensicMetrics in the same pass.
 */
export async function stripImageViaMainCanvas(
  file: Blob,
  format: DetectedFormat
): Promise<{
  blob: Blob;
  targetMime: 'image/jpeg' | 'image/png' | 'image/webp';
  pixelMetrics?: PixelForensicMetrics;
}> {
  const targetMime: 'image/jpeg' | 'image/png' | 'image/webp' =
    format === 'jpeg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png';

  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error('Trình duyệt không giải mã được định dạng ảnh này để vẽ lại qua Canvas.'));
      el.src = url;
    });

    const origW = img.naturalWidth || img.width;
    const origH = img.naturalHeight || img.height;

    const canvas = document.createElement('canvas');
    canvas.width = origW;
    canvas.height = origH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Không khởi tạo được Canvas 2D context.');
    ctx.drawImage(img, 0, 0);

    // Sample up to 512px for pixel forensics
    let pixelMetrics: PixelForensicMetrics | undefined;
    try {
      const scale = Math.min(1, 512 / Math.max(origW, origH));
      const sw = Math.max(16, Math.round(origW * scale));
      const sh = Math.max(16, Math.round(origH * scale));
      const sampleCanvas = document.createElement('canvas');
      sampleCanvas.width = sw;
      sampleCanvas.height = sh;
      const sctx = sampleCanvas.getContext('2d');
      if (sctx) {
        sctx.drawImage(img, 0, 0, sw, sh);
        const imgData = sctx.getImageData(0, 0, sw, sh);
        pixelMetrics = computePixelForensicsFromImageData(imgData.data, sw, sh, origW, origH);
      }
    } catch {
      // ignore forensic sampling failure
    }

    const quality = targetMime === 'image/jpeg' || targetMime === 'image/webp' ? 0.94 : undefined;
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Không xuất được Blob từ Canvas.'))),
        targetMime,
        quality
      );
    });

    return { blob, targetMime, pixelMetrics };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Extracts a keyframe from a video Blob on the main thread to measure pixel geometry & forensics.
 */
export async function analyzeVideoFrameOnMainThread(
  videoBlob: Blob
): Promise<PixelForensicMetrics | undefined> {
  const url = URL.createObjectURL(videoBlob);
  try {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';

    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout')), 3000);
      video.onloadeddata = () => {
        clearTimeout(timer);
        resolve();
      };
      video.onerror = () => {
        clearTimeout(timer);
        reject(new Error('video decode error'));
      };
      video.src = url;
    });

    const origW = video.videoWidth;
    const origH = video.videoHeight;
    if (origW <= 0 || origH <= 0) return undefined;

    const scale = Math.min(1, 512 / Math.max(origW, origH));
    const sw = Math.max(16, Math.round(origW * scale));
    const sh = Math.max(16, Math.round(origH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    ctx.drawImage(video, 0, 0, sw, sh);
    const imgData = ctx.getImageData(0, 0, sw, sh);
    return computePixelForensicsFromImageData(imgData.data, sw, sh, origW, origH);
  } catch {
    return undefined;
  } finally {
    URL.revokeObjectURL(url);
  }
}

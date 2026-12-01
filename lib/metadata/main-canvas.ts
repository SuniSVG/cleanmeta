'use client';

import type { DetectedFormat } from './types';

/**
 * Main-thread HTMLCanvasElement fallback when a Web Worker's OffscreenCanvas
 * cannot decode an exotic format like HEIC/AVIF/GIF.
 */
export async function stripImageViaMainCanvas(
  file: Blob,
  format: DetectedFormat
): Promise<{ blob: Blob; targetMime: 'image/jpeg' | 'image/png' | 'image/webp' }> {
  const targetMime: 'image/jpeg' | 'image/png' | 'image/webp' =
    format === 'jpeg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png';

  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Trình duyệt không giải mã được định dạng ảnh này để vẽ lại qua Canvas.'));
      el.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Không khởi tạo được Canvas 2D context.');
    ctx.drawImage(img, 0, 0);

    const quality = targetMime === 'image/jpeg' || targetMime === 'image/webp' ? 0.94 : undefined;
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Không xuất được Blob từ Canvas.'))),
        targetMime,
        quality
      );
    });

    return { blob, targetMime };
  } finally {
    URL.revokeObjectURL(url);
  }
}

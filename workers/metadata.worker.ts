/// <reference lib="webworker" />

import { detectFormatByMagicBytes } from '../lib/metadata/magic-bytes';
import { processJpegBytes } from '../lib/metadata/jpeg-processor';
import { processPngBytes } from '../lib/metadata/png-processor';
import { processWebpBytes } from '../lib/metadata/webp-processor';
import { processGifBytes } from '../lib/metadata/gif-processor';
import { processMp4Blob } from '../lib/metadata/mp4-processor';
import { processEbmlBlob } from '../lib/metadata/ebml-processor';
import { parseExifTagsSafe } from '../lib/metadata/exifr-helper';
import { injectCameraMetadataToCleanedBlob } from '../lib/metadata/exif-xmp-builder';
import {
  detectAiPlatformsFromText,
  mergeAiPlatformMatches,
  scanTextForAiKeywords,
} from '../lib/metadata/ai-keywords';
import {
  analyzeImagePixelsInWorker,
  buildAiDetectionReport,
} from '../lib/metadata/ai-detector';
import type {
  AiKeywordHit,
  AiPlatformMatch,
  DetectedFormat,
  MetadataSegment,
  ProcessOptions,
  ProcessReport,
  StructuredPromptInfo,
  VerificationResult,
  WorkerRequest,
  WorkerResponse,
} from '../lib/metadata/types';

function post(msg: WorkerResponse, transfer?: Transferable[]) {
  if (transfer && transfer.length > 0) {
    self.postMessage(msg, transfer);
  } else {
    self.postMessage(msg);
  }
}

function dedupeAiHits(hits: AiKeywordHit[]): AiKeywordHit[] {
  const seen = new Set<string>();
  const result: AiKeywordHit[] = [];
  for (const h of hits) {
    const key = `${h.keyword}::${h.location}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(h);
    }
  }
  return result;
}

async function runCanvasInWorker(file: Blob, targetMime: 'image/jpeg' | 'image/png' | 'image/webp'): Promise<Blob> {
  if (typeof createImageBitmap === 'undefined' || typeof OffscreenCanvas === 'undefined') {
    throw new Error('CANVAS_UNAVAILABLE_IN_WORKER');
  }
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('CANVAS_UNAVAILABLE_IN_WORKER');
    ctx.drawImage(bitmap, 0, 0);
    const quality = targetMime === 'image/jpeg' || targetMime === 'image/webp' ? 0.94 : undefined;
    return await canvas.convertToBlob({ type: targetMime, quality });
  } finally {
    bitmap.close();
  }
}

async function verifyCleanedOutput(
  finalBlob: Blob,
  format: DetectedFormat,
  mimeType: string,
  options: ProcessOptions,
  cameraInjected: boolean
): Promise<VerificationResult> {
  let segmentsAfter: MetadataSegment[] = [];
  const remainingAiSet = new Set<string>();
  const isVideo = format === 'mp4' || format === 'mov' || format === 'webm' || format === 'mkv';

  if (format === 'jpeg') {
    const buf = new Uint8Array(await finalBlob.arrayBuffer());
    const res = processJpegBytes(buf, options);
    segmentsAfter = res.segments;
    for (const h of res.aiHits) remainingAiSet.add(h.keyword);
  } else if (format === 'png') {
    const buf = new Uint8Array(await finalBlob.arrayBuffer());
    const res = await processPngBytes(buf, options);
    segmentsAfter = res.segments;
    for (const h of res.aiHits) remainingAiSet.add(h.keyword);
  } else if (format === 'webp') {
    const buf = new Uint8Array(await finalBlob.arrayBuffer());
    const res = processWebpBytes(buf, options);
    segmentsAfter = res.segments;
    for (const h of res.aiHits) remainingAiSet.add(h.keyword);
  } else if (format === 'gif') {
    const buf = new Uint8Array(await finalBlob.arrayBuffer());
    const res = processGifBytes(buf, options);
    segmentsAfter = res.segments;
    for (const h of res.aiHits) remainingAiSet.add(h.keyword);
  } else if (format === 'mp4' || format === 'mov') {
    const res = await processMp4Blob(finalBlob, mimeType);
    segmentsAfter = res.segments;
    for (const h of res.aiHits) remainingAiSet.add(h.keyword);
  } else if (format === 'webm' || format === 'mkv') {
    const res = await processEbmlBlob(finalBlob, mimeType);
    segmentsAfter = res.segments;
    for (const h of res.aiHits) remainingAiSet.add(h.keyword);
  }

  const exifTagsAfter = isVideo ? [] : await parseExifTagsSafe(finalBlob);
  for (const t of exifTagsAfter) {
    for (const hit of scanTextForAiKeywords(`${t.key}: ${t.value}`, `Output ${t.key}`)) {
      remainingAiSet.add(hit.keyword);
    }
  }

  const remainingMeta = segmentsAfter.filter(
    (s) => s.category === 'metadata' || s.category === 'ai-manifest'
  );

  // If camera metadata was intentionally injected, those new EXIF/XMP/udta/uuid blocks are expected;
  // verify there are 0 AI manifests and 0 AI keywords remaining.
  const aiManifestsLeft = segmentsAfter.filter((s) => s.category === 'ai-manifest').length;
  const verifiedClean = cameraInjected
    ? aiManifestsLeft === 0 && remainingAiSet.size === 0
    : remainingMeta.length === 0 && remainingAiSet.size === 0;

  return {
    cleanBytesCount: finalBlob.size,
    remainingMetadataSegments: cameraInjected ? aiManifestsLeft : remainingMeta.length,
    remainingAiKeywords: Array.from(remainingAiSet),
    segmentsAfter: cameraInjected
      ? segmentsAfter.map((s) =>
          s.category === 'metadata'
            ? {
                ...s,
                action: 'kept',
                summary: `EXIF/XMP thiết bị mới gắn (${options.cameraProfile?.make} ${options.cameraProfile?.model})`,
              }
            : s
        )
      : segmentsAfter,
    exifTagsAfter,
    cameraInjected,
    verifiedClean,
  };
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { id, file, options } = event.data;

  try {
    post({ id, status: 'progress', stage: 'Nhận diện định dạng qua Magic Bytes...', percent: 10 });
    const magic = await detectFormatByMagicBytes(file, file.name);
    const warnings: string[] = [];

    if (magic.extensionMismatch) {
      warnings.push(
        `Đuôi tệp (${file.name.split('.').pop()}) không khớp với Magic Bytes thực tế (${magic.formatLabel}). Đã xử lý theo định dạng thực.`
      );
    }

    const isIsoVideo = magic.format === 'mp4' || magic.format === 'mov';
    const isEbmlVideo = magic.format === 'webm' || magic.format === 'mkv';
    const isVideo = isIsoVideo || isEbmlVideo;
    const largeVideoWarning = isVideo && file.size >= 150 * 1024 * 1024;
    if (largeVideoWarning) {
      warnings.push(
        'Tệp video dung lượng lớn (>150 MB). Chế độ xử lý dùng file.slice() để tiết kiệm RAM nhưng quá trình tải xuống có thể mất vài giây.'
      );
    }

    post({ id, status: 'progress', stage: 'Đọc các thẻ EXIF / XMP / IPTC...', percent: 25 });
    const exifTags = isVideo ? [] : await parseExifTagsSafe(file);
    const exifAiHits: AiKeywordHit[] = [];
    const exifPlatforms: AiPlatformMatch[] = [];
    for (const tag of exifTags) {
      const combined = `${tag.key}: ${tag.value}`;
      exifAiHits.push(...scanTextForAiKeywords(combined, `Tag ${tag.key}`));
      exifPlatforms.push(...detectAiPlatformsFromText(combined, `Tag ${tag.key}`));
    }

    const maybeInjectCamera = async (
      strippedBlob: Blob,
      outFormat: DetectedFormat,
      outMime: string
    ): Promise<{ finalBlob: Blob; injected: boolean }> => {
      if (!options.cameraProfile?.enabled) {
        return { finalBlob: strippedBlob, injected: false };
      }
      post({ id, status: 'progress', stage: 'Đang gắn EXIF/XMP thiết bị mới...', percent: 80 });
      const res = await injectCameraMetadataToCleanedBlob(
        strippedBlob,
        outFormat,
        outMime,
        options.cameraProfile
      );
      if (res.note) warnings.push(res.note);
      return { finalBlob: res.finalBlob, injected: res.injected };
    };

    // 1. MP4 / MOV Video
    if (isIsoVideo) {
      post({ id, status: 'progress', stage: 'Duyệt cấu trúc box MP4/MOV (moov/udta/meta/uuid/jumb)...', percent: 45 });
      const mp4Res = await processMp4Blob(file, magic.mimeType, (p) => {
        post({ id, status: 'progress', stage: 'Đang xóa payload & ghi đè box free...', percent: 45 + Math.round(p * 0.35) });
      });

      if (mp4Res.bitstreamSeiFindings.length > 0) {
        warnings.push(
          `Phát hiện chuỗi SEI trong luồng video nén mdat (${mp4Res.bitstreamSeiFindings[0]}). Xóa mức box giữ nguyên 100% chất lượng khung hình và không sửa mdat.`
        );
      }

      const { finalBlob, injected } = await maybeInjectCamera(mp4Res.cleanedBlob, magic.format, magic.mimeType);

      post({ id, status: 'progress', stage: 'Xác minh lại cấu trúc sau khi xử lý...', percent: 92 });
      const verification = await verifyCleanedOutput(finalBlob, magic.format, magic.mimeType, options, injected);

      const mergedHits = dedupeAiHits([...mp4Res.aiHits, ...exifAiHits]);
      const mergedPlatforms = mergeAiPlatformMatches([...mp4Res.aiPlatforms, ...exifPlatforms]);
      const aiDetection = buildAiDetectionReport({
        format: magic.format,
        exifTags,
        aiHits: mergedHits,
        aiPlatforms: mergedPlatforms,
        structuredPrompts: mp4Res.structuredPrompts,
        segments: mp4Res.segments,
        warnings,
      });

      const report: ProcessReport = {
        format: magic.format,
        formatLabel: magic.formatLabel,
        mimeType: magic.mimeType,
        magicSignatureHex: magic.signatureHex,
        extensionMismatch: magic.extensionMismatch,
        strategyUsed: 'byte-level-mp4',
        originalSize: file.size,
        cleanedSize: finalBlob.size,
        bytesRemoved: Math.max(0, file.size - mp4Res.cleanedBlob.size),
        metadataBytesFound: mp4Res.metadataBytesFound,
        segmentsBefore: mp4Res.segments,
        aiHits: mergedHits,
        aiPlatforms: mergedPlatforms,
        aiDetection,
        structuredPrompts: mp4Res.structuredPrompts,
        exifTags,
        largeVideoWarning,
        verification,
        warnings,
      };

      post({ id, status: 'done', cleanedBlob: finalBlob, report });
      return;
    }

    // 2. WebM / MKV Video (EBML)
    if (isEbmlVideo) {
      post({ id, status: 'progress', stage: 'Duyệt cấu trúc EBML WebM/MKV (Info/Tags)...', percent: 45 });
      const ebmlRes = await processEbmlBlob(file, magic.mimeType, (p) => {
        post({ id, status: 'progress', stage: 'Đang chuyển Tags/MuxingApp thành EBML Void...', percent: 45 + Math.round(p * 0.35) });
      });

      const { finalBlob, injected } = await maybeInjectCamera(ebmlRes.cleanedBlob, magic.format, magic.mimeType);

      post({ id, status: 'progress', stage: 'Xác minh lại cấu trúc sau khi xử lý...', percent: 92 });
      const verification = await verifyCleanedOutput(finalBlob, magic.format, magic.mimeType, options, injected);

      const mergedHits = dedupeAiHits([...ebmlRes.aiHits, ...exifAiHits]);
      const mergedPlatforms = mergeAiPlatformMatches([...ebmlRes.aiPlatforms, ...exifPlatforms]);
      const aiDetection = buildAiDetectionReport({
        format: magic.format,
        exifTags,
        aiHits: mergedHits,
        aiPlatforms: mergedPlatforms,
        structuredPrompts: [],
        segments: ebmlRes.segments,
        warnings,
      });

      const report: ProcessReport = {
        format: magic.format,
        formatLabel: magic.formatLabel,
        mimeType: magic.mimeType,
        magicSignatureHex: magic.signatureHex,
        extensionMismatch: magic.extensionMismatch,
        strategyUsed: 'byte-level-ebml',
        originalSize: file.size,
        cleanedSize: finalBlob.size,
        bytesRemoved: Math.max(0, file.size - ebmlRes.cleanedBlob.size),
        metadataBytesFound: ebmlRes.metadataBytesFound,
        segmentsBefore: ebmlRes.segments,
        aiHits: mergedHits,
        aiPlatforms: mergedPlatforms,
        aiDetection,
        structuredPrompts: [],
        exifTags,
        largeVideoWarning,
        verification,
        warnings,
      };

      post({ id, status: 'done', cleanedBlob: finalBlob, report });
      return;
    }

    // 3. Byte-Level Image Mode (JPEG, PNG, WebP, GIF)
    const supportsByteLevel =
      magic.format === 'jpeg' ||
      magic.format === 'png' ||
      magic.format === 'webp' ||
      magic.format === 'gif';

    if (options.method === 'byte-level' && supportsByteLevel) {
      post({ id, status: 'progress', stage: 'Phân tích chunk / segment ở mức byte...', percent: 45 });
      const bytes = new Uint8Array(await file.arrayBuffer());

      let cleanedBytes: Uint8Array;
      let segments: MetadataSegment[];
      let segHits: AiKeywordHit[];
      let segPlatforms: AiPlatformMatch[];
      let structuredPrompts: StructuredPromptInfo[] = [];
      let metadataBytesFound: number;
      let strategyUsed: ProcessReport['strategyUsed'];

      if (magic.format === 'jpeg') {
        const res = processJpegBytes(bytes, options);
        cleanedBytes = res.cleanedBytes;
        segments = res.segments;
        segHits = res.aiHits;
        segPlatforms = res.aiPlatforms;
        metadataBytesFound = res.metadataBytesFound;
        strategyUsed = 'byte-level-jpeg';
      } else if (magic.format === 'png') {
        const res = await processPngBytes(bytes, options);
        cleanedBytes = res.cleanedBytes;
        segments = res.segments;
        segHits = res.aiHits;
        segPlatforms = res.aiPlatforms;
        structuredPrompts = res.structuredPrompts;
        metadataBytesFound = res.metadataBytesFound;
        strategyUsed = 'byte-level-png';
      } else if (magic.format === 'webp') {
        const res = processWebpBytes(bytes, options);
        cleanedBytes = res.cleanedBytes;
        segments = res.segments;
        segHits = res.aiHits;
        segPlatforms = res.aiPlatforms;
        metadataBytesFound = res.metadataBytesFound;
        strategyUsed = 'byte-level-webp';
      } else {
        const res = processGifBytes(bytes, options);
        cleanedBytes = res.cleanedBytes;
        segments = res.segments;
        segHits = res.aiHits;
        segPlatforms = res.aiPlatforms;
        metadataBytesFound = res.metadataBytesFound;
        strategyUsed = 'byte-level-gif';
      }

      const outCopy = new Uint8Array(cleanedBytes.length);
      outCopy.set(cleanedBytes);
      const strippedBlob = new Blob([outCopy], { type: magic.mimeType });

      const { finalBlob, injected } = await maybeInjectCamera(strippedBlob, magic.format, magic.mimeType);

      post({ id, status: 'progress', stage: 'Quét xác minh tệp đầu ra...', percent: 90 });
      const verification = await verifyCleanedOutput(finalBlob, magic.format, magic.mimeType, options, injected);
      const pixelMetrics = await analyzeImagePixelsInWorker(file);
      const mergedHits = dedupeAiHits([...segHits, ...exifAiHits]);
      const mergedPlatforms = mergeAiPlatformMatches([...segPlatforms, ...exifPlatforms]);
      const aiDetection = buildAiDetectionReport({
        format: magic.format,
        exifTags,
        aiHits: mergedHits,
        aiPlatforms: mergedPlatforms,
        structuredPrompts,
        segments,
        pixelMetrics,
        warnings,
      });

      const report: ProcessReport = {
        format: magic.format,
        formatLabel: magic.formatLabel,
        mimeType: magic.mimeType,
        magicSignatureHex: magic.signatureHex,
        extensionMismatch: magic.extensionMismatch,
        strategyUsed,
        originalSize: file.size,
        cleanedSize: finalBlob.size,
        bytesRemoved: Math.max(0, file.size - strippedBlob.size),
        metadataBytesFound,
        segmentsBefore: segments,
        aiHits: mergedHits,
        aiPlatforms: mergedPlatforms,
        aiDetection,
        structuredPrompts,
        exifTags,
        largeVideoWarning: false,
        verification,
        warnings,
      };

      post({ id, status: 'done', cleanedBlob: finalBlob, report });
      return;
    }

    // 4. Canvas Mode (selected OR fallback for HEIC/AVIF/BMP)
    if (magic.format === 'unknown') {
      throw new Error(`Định dạng tệp không được hỗ trợ (Magic Bytes: ${magic.signatureHex}).`);
    }

    let preSegments: MetadataSegment[] = [];
    let preHits: AiKeywordHit[] = [...exifAiHits];
    let prePlatforms: AiPlatformMatch[] = [...exifPlatforms];
    let prePrompts: StructuredPromptInfo[] = [];

    if (supportsByteLevel) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (magic.format === 'jpeg') {
        const r = processJpegBytes(bytes, options);
        preSegments = r.segments;
        preHits = [...r.aiHits, ...exifAiHits];
        prePlatforms = [...r.aiPlatforms, ...exifPlatforms];
      } else if (magic.format === 'png') {
        const r = await processPngBytes(bytes, options);
        preSegments = r.segments;
        preHits = [...r.aiHits, ...exifAiHits];
        prePlatforms = [...r.aiPlatforms, ...exifPlatforms];
        prePrompts = r.structuredPrompts;
      } else if (magic.format === 'webp') {
        const r = processWebpBytes(bytes, options);
        preSegments = r.segments;
        preHits = [...r.aiHits, ...exifAiHits];
        prePlatforms = [...r.aiPlatforms, ...exifPlatforms];
      } else if (magic.format === 'gif') {
        const r = processGifBytes(bytes, options);
        preSegments = r.segments;
        preHits = [...r.aiHits, ...exifAiHits];
        prePlatforms = [...r.aiPlatforms, ...exifPlatforms];
      }
    }

    const targetMime: 'image/jpeg' | 'image/png' | 'image/webp' =
      magic.format === 'jpeg'
        ? 'image/jpeg'
        : magic.format === 'webp'
          ? 'image/webp'
          : 'image/png';

    post({ id, status: 'progress', stage: 'Vẽ lại điểm ảnh qua Canvas...', percent: 60 });
    try {
      const strippedBlob = await runCanvasInWorker(file, targetMime);
      const outputFormat: DetectedFormat =
        targetMime === 'image/jpeg' ? 'jpeg' : targetMime === 'image/webp' ? 'webp' : 'png';

      const { finalBlob, injected } = await maybeInjectCamera(strippedBlob, outputFormat, targetMime);

      const verification = await verifyCleanedOutput(
        finalBlob,
        outputFormat,
        targetMime,
        { method: 'byte-level', preserveIcc: false, cameraProfile: options.cameraProfile },
        injected
      );

      if (!supportsByteLevel) {
        warnings.push(
          `Định dạng ${magic.formatLabel} đã được xử lý bằng phương án dự phòng Canvas (xuất ra ${targetMime.split('/')[1].toUpperCase()}).`
        );
      } else {
        warnings.push(
          'Chế độ vẽ lại Canvas xóa sạch 100% metadata gốc nhưng mã hóa lại pixel và bỏ hồ sơ màu ICC.'
        );
      }

      const metadataBytesFound = preSegments
        .filter((s) => s.action === 'removed')
        .reduce((acc, s) => acc + s.size, 0);
      const pixelMetrics = await analyzeImagePixelsInWorker(file);
      const mergedHits = dedupeAiHits(preHits);
      const mergedPlatforms = mergeAiPlatformMatches(prePlatforms);
      const aiDetection = buildAiDetectionReport({
        format: magic.format,
        exifTags,
        aiHits: mergedHits,
        aiPlatforms: mergedPlatforms,
        structuredPrompts: prePrompts,
        segments: preSegments,
        pixelMetrics,
        warnings,
      });

      const report: ProcessReport = {
        format: magic.format,
        formatLabel: magic.formatLabel,
        mimeType: targetMime,
        magicSignatureHex: magic.signatureHex,
        extensionMismatch: magic.extensionMismatch,
        strategyUsed: supportsByteLevel ? 'canvas-selected' : 'canvas-fallback',
        originalSize: file.size,
        cleanedSize: finalBlob.size,
        bytesRemoved: Math.max(0, file.size - strippedBlob.size),
        metadataBytesFound,
        segmentsBefore: preSegments.map((s) =>
          s.category === 'color-profile' || s.category === 'metadata' || s.category === 'ai-manifest'
            ? { ...s, action: 'removed' }
            : s
        ),
        aiHits: mergedHits,
        aiPlatforms: mergedPlatforms,
        aiDetection,
        structuredPrompts: prePrompts,
        exifTags,
        largeVideoWarning: false,
        verification,
        warnings,
      };

      post({ id, status: 'done', cleanedBlob: finalBlob, report });
    } catch {
      post({
        id,
        status: 'needs-main-canvas',
        format: magic.format,
        magicSignatureHex: magic.signatureHex,
        extensionMismatch: magic.extensionMismatch,
        exifTags,
        aiHits: dedupeAiHits(preHits),
        aiPlatforms: mergeAiPlatformMatches(prePlatforms),
        structuredPrompts: prePrompts,
        segmentsBefore: preSegments,
        warnings,
      });
    }
  } catch (err) {
    post({
      id,
      status: 'error',
      error: err instanceof Error ? err.message : 'Lỗi không xác định khi xử lý tệp.',
    });
  }
};

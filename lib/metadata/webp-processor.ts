import type { AiKeywordHit, AiPlatformMatch, MetadataSegment, ProcessOptions } from './types';
import {
  detectAiPlatformsFromBytes,
  extractReadableStrings,
  scanBytesForAiKeywords,
} from './ai-keywords';

export interface WebpProcessResult {
  cleanedBytes: Uint8Array;
  segments: MetadataSegment[];
  aiHits: AiKeywordHit[];
  aiPlatforms: AiPlatformMatch[];
  metadataBytesFound: number;
}

function readAscii(bytes: Uint8Array, start: number, len: number): string {
  let s = '';
  for (let i = start; i < start + len; i++) {
    s += String.fromCharCode(bytes[i]);
  }
  return s;
}

const METADATA_FOURCC = new Set(['EXIF', 'XMP ', 'XMP\0', 'C2PA', 'JUMB']);

export function processWebpBytes(
  bytes: Uint8Array,
  options: ProcessOptions
): WebpProcessResult {
  if (
    bytes.length < 12 ||
    readAscii(bytes, 0, 4) !== 'RIFF' ||
    readAscii(bytes, 8, 4) !== 'WEBP'
  ) {
    throw new Error('Tệp không có header RIFF/WEBP hợp lệ.');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const keptChunks: Uint8Array[] = [];
  const segments: MetadataSegment[] = [];
  const aiHits: AiKeywordHit[] = [];
  const aiPlatforms: AiPlatformMatch[] = [];
  let metadataBytesFound = 0;

  const riffHeader = new Uint8Array(12);
  riffHeader.set(bytes.subarray(0, 12), 0);
  keptChunks.push(riffHeader);

  let offset = 12;
  let idx = 0;

  while (offset + 8 <= bytes.length) {
    const fourCC = readAscii(bytes, offset, 4);
    const chunkSize = view.getUint32(offset + 4, true);
    const paddedPayloadSize = chunkSize + (chunkSize % 2);
    const totalChunkSize = 8 + paddedPayloadSize;

    if (offset + 8 + chunkSize > bytes.length) {
      break;
    }

    const actualEnd = Math.min(bytes.length, offset + totalChunkSize);
    const payload = bytes.subarray(offset + 8, offset + 8 + chunkSize);

    const isIccp = fourCC === 'ICCP';
    const isMeta = METADATA_FOURCC.has(fourCC) || (isIccp && !options.preserveIcc);

    if (isMeta) {
      metadataBytesFound += actualEnd - offset;
      const cleanLabel = fourCC.replace(/\0/g, '').trim();
      const label =
        cleanLabel === 'C2PA' || cleanLabel === 'JUMB'
          ? `${cleanLabel} (Content Credentials)`
          : cleanLabel === 'ICCP'
            ? 'ICCP (ICC Profile)'
            : `${cleanLabel} Chunk`;

      const hits = scanBytesForAiKeywords(payload, label);
      const plats = detectAiPlatformsFromBytes(payload, label);
      aiHits.push(...hits);
      aiPlatforms.push(...plats);

      const category: MetadataSegment['category'] =
        cleanLabel === 'C2PA' || cleanLabel === 'JUMB' || plats.length > 0
          ? 'ai-manifest'
          : cleanLabel === 'ICCP'
            ? 'color-profile'
            : 'metadata';

      segments.push({
        id: `webp-${idx++}`,
        label,
        rawType: cleanLabel,
        offset,
        size: actualEnd - offset,
        action: 'removed',
        category,
        summary:
          cleanLabel === 'EXIF'
            ? 'Dữ liệu EXIF nhúng trong WebP'
            : cleanLabel === 'XMP'
              ? 'Dữ liệu XMP / IPTC / AI tags trong WebP'
              : cleanLabel === 'C2PA' || cleanLabel === 'JUMB'
                ? 'Manifest xác thực nguồn gốc C2PA'
                : 'Hồ sơ màu ICC (đã xóa theo tùy chọn)',
        details: extractReadableStrings(payload, 4, 2500) || undefined,
        aiKeywords: hits.length > 0 ? hits.map((h) => h.keyword) : undefined,
      });
    } else if (fourCC === 'VP8X' && chunkSize >= 10) {
      const cloned = new Uint8Array(actualEnd - offset);
      cloned.set(bytes.subarray(offset, actualEnd), 0);
      const oldFlags = cloned[8];
      let newFlags = oldFlags & ~(0x08 | 0x04);
      if (!options.preserveIcc) {
        newFlags &= ~0x20;
      }
      const changed = newFlags !== oldFlags;
      cloned[8] = newFlags;
      keptChunks.push(cloned);

      segments.push({
        id: `webp-${idx++}`,
        label: 'VP8X (Extended Header)',
        rawType: 'VP8X',
        offset,
        size: actualEnd - offset,
        action: changed ? 'modified' : 'kept',
        category: 'container',
        summary: changed
          ? `Đã xóa cờ EXIF/XMP trong VP8X flags (0x${oldFlags.toString(16).padStart(2, '0')} → 0x${newFlags.toString(16).padStart(2, '0')})`
          : 'Header mở rộng WebP (không có cờ metadata)',
      });
    } else {
      keptChunks.push(bytes.subarray(offset, actualEnd));
      if (fourCC === 'VP8 ' || fourCC === 'VP8L' || fourCC === 'ALPH' || fourCC === 'ANIM' || fourCC === 'ICCP') {
        segments.push({
          id: `webp-${idx++}`,
          label: fourCC === 'ICCP' ? 'ICCP (ICC Profile)' : `${fourCC.trim()} (Bitstream)`,
          rawType: fourCC.trim(),
          offset,
          size: actualEnd - offset,
          action: 'kept',
          category: fourCC === 'ICCP' ? 'color-profile' : 'media-data',
          summary:
            fourCC === 'ICCP'
              ? 'Hồ sơ màu ICC (giữ nguyên)'
              : 'Dữ liệu khung hình WebP (giữ nguyên không nén lại)',
        });
      }
    }

    offset = actualEnd;
  }

  const totalOutSize = keptChunks.reduce((acc, c) => acc + c.length, 0);
  const cleanedBytes = new Uint8Array(totalOutSize);
  let cursor = 0;
  for (const chunk of keptChunks) {
    cleanedBytes.set(chunk, cursor);
    cursor += chunk.length;
  }

  const outView = new DataView(cleanedBytes.buffer);
  outView.setUint32(4, totalOutSize - 8, true);

  return {
    cleanedBytes,
    segments,
    aiHits,
    aiPlatforms,
    metadataBytesFound,
  };
}

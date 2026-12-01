import type { AiKeywordHit, AiPlatformMatch, MetadataSegment, ProcessOptions } from './types';
import {
  decodePrintableText,
  detectAiPlatformsFromBytes,
  extractReadableStrings,
  scanBytesForAiKeywords,
} from './ai-keywords';

export interface GifProcessResult {
  cleanedBytes: Uint8Array;
  segments: MetadataSegment[];
  aiHits: AiKeywordHit[];
  aiPlatforms: AiPlatformMatch[];
  metadataBytesFound: number;
}

function skipSubBlocks(bytes: Uint8Array, start: number): number {
  let p = start;
  while (p < bytes.length) {
    const subSize = bytes[p];
    p++;
    if (subSize === 0) break;
    p += subSize;
    if (p > bytes.length) return bytes.length;
  }
  return p;
}

function collectSubBlockBytes(bytes: Uint8Array, start: number): Uint8Array {
  const parts: Uint8Array[] = [];
  let p = start;
  while (p < bytes.length) {
    const subSize = bytes[p];
    p++;
    if (subSize === 0) break;
    const end = Math.min(bytes.length, p + subSize);
    parts.push(bytes.subarray(p, end));
    p = end;
  }
  const total = parts.reduce((acc, a) => acc + a.length, 0);
  const out = new Uint8Array(total);
  let c = 0;
  for (const part of parts) {
    out.set(part, c);
    c += part.length;
  }
  return out;
}

function readAscii(bytes: Uint8Array, start: number, len: number): string {
  let s = '';
  for (let i = start; i < start + len && i < bytes.length; i++) {
    s += String.fromCharCode(bytes[i]);
  }
  return s;
}

export function processGifBytes(bytes: Uint8Array, options: ProcessOptions): GifProcessResult {
  if (bytes.length < 13) {
    throw new Error('Tệp GIF quá ngắn hoặc bị hỏng.');
  }
  const sig = readAscii(bytes, 0, 6);
  if (sig !== 'GIF87a' && sig !== 'GIF89a') {
    throw new Error('Tệp không có header GIF87a/GIF89a hợp lệ.');
  }

  // Logical Screen Descriptor (7 bytes after 6-byte header)
  const packed = bytes[10];
  const hasGct = (packed & 0x80) !== 0;
  const gctSize = hasGct ? 3 * (1 << ((packed & 0x07) + 1)) : 0;
  const headerEnd = Math.min(bytes.length, 13 + gctSize);

  const keptChunks: Uint8Array[] = [bytes.subarray(0, headerEnd)];
  const segments: MetadataSegment[] = [
    {
      id: 'gif-header',
      label: `${sig} Header & GCT`,
      rawType: sig,
      offset: 0,
      size: headerEnd,
      action: 'kept',
      category: 'container',
      summary: 'Header GIF và bảng màu toàn cục',
    },
  ];
  const aiHits: AiKeywordHit[] = [];
  const aiPlatforms: AiPlatformMatch[] = [];
  let metadataBytesFound = 0;

  let offset = headerEnd;
  let idx = 0;
  let frameCount = 0;
  let frameBytesTotal = 0;
  let firstFrameOffset = -1;

  while (offset < bytes.length) {
    const introducer = bytes[offset];

    // Trailer (0x3B)
    if (introducer === 0x3b) {
      keptChunks.push(bytes.subarray(offset, offset + 1));
      break;
    }

    // Extension Introducer (0x21)
    if (introducer === 0x21 && offset + 2 < bytes.length) {
      const labelByte = bytes[offset + 1];

      // Comment Extension (0xFE) -> DROP
      if (labelByte === 0xfe) {
        const end = skipSubBlocks(bytes, offset + 2);
        const payload = collectSubBlockBytes(bytes, offset + 2);
        const size = end - offset;
        metadataBytesFound += size;
        const hits = scanBytesForAiKeywords(payload, 'GIF Comment (0x21FE)');
        const plats = detectAiPlatformsFromBytes(payload, 'GIF Comment (0x21FE)');
        aiHits.push(...hits);
        aiPlatforms.push(...plats);

        segments.push({
          id: `gif-${idx++}`,
          label: 'Comment Extension (0x21FE)',
          rawType: '0x21FE',
          offset,
          size,
          action: 'removed',
          category: 'metadata',
          summary: 'Ghi chú văn bản nhúng trong GIF (thường chứa prompt/nguồn AI)',
          details: decodePrintableText(payload, 2500) || undefined,
          aiKeywords: hits.length > 0 ? hits.map((h) => h.keyword) : undefined,
        });
        offset = end;
        continue;
      }

      // Application Extension (0xFF)
      if (labelByte === 0xff && offset + 3 < bytes.length) {
        const appBlockSize = bytes[offset + 2];
        const appId = readAscii(bytes, offset + 3, Math.min(appBlockSize, 11));
        const end = skipSubBlocks(bytes, offset + 3 + appBlockSize);
        const size = end - offset;

        // Keep NETSCAPE2.0 / ANIMEXTS1.0 loop controller
        if (appId.startsWith('NETSCAPE') || appId.startsWith('ANIMEXTS')) {
          keptChunks.push(bytes.subarray(offset, end));
          segments.push({
            id: `gif-${idx++}`,
            label: `App Extension (${appId.trim()})`,
            rawType: '0x21FF',
            offset,
            size,
            action: 'kept',
            category: 'container',
            summary: 'Điều khiển lặp ảnh động GIF (giữ nguyên)',
          });
        } else if (appId.startsWith('ICCRGBG1') && options.preserveIcc) {
          keptChunks.push(bytes.subarray(offset, end));
          segments.push({
            id: `gif-${idx++}`,
            label: 'ICC Profile (ICCRGBG1)',
            rawType: '0x21FF',
            offset,
            size,
            action: 'kept',
            category: 'color-profile',
            summary: 'Hồ sơ màu ICC trong GIF (giữ nguyên theo tùy chọn)',
          });
        } else {
          // Drop XMP DataXMP, C2PA, etc.
          const payload = bytes.subarray(offset + 3, end);
          metadataBytesFound += size;
          const label = appId.includes('XMP') ? 'XMP Data Extension' : `App Extension (${appId.trim() || 'Unknown'})`;
          const hits = scanBytesForAiKeywords(payload, label);
          const plats = detectAiPlatformsFromBytes(payload, label);
          aiHits.push(...hits);
          aiPlatforms.push(...plats);

          segments.push({
            id: `gif-${idx++}`,
            label,
            rawType: '0x21FF',
            offset,
            size,
            action: 'removed',
            category: appId.includes('C2PA') ? 'ai-manifest' : 'metadata',
            summary: appId.includes('XMP')
              ? 'Gói XMP nhúng trong GIF (chứa CreatorTool / DigitalSourceType)'
              : 'Application Extension chứa metadata ứng dụng',
            details: extractReadableStrings(payload, 4, 2500) || undefined,
            aiKeywords: hits.length > 0 ? hits.map((h) => h.keyword) : undefined,
          });
        }
        offset = end;
        continue;
      }

      // Graphic Control Extension (0xF9) or Plain Text (0x01) -> keep GCE, drop Plain Text? Keep GCE!
      if (labelByte === 0xf9 && offset + 2 < bytes.length) {
        const blockSize = bytes[offset + 2];
        const end = skipSubBlocks(bytes, offset + 3 + blockSize);
        keptChunks.push(bytes.subarray(offset, end));
        offset = end;
        continue;
      }

      // Other extensions
      const end = skipSubBlocks(bytes, offset + 2);
      keptChunks.push(bytes.subarray(offset, end));
      offset = end;
      continue;
    }

    // Image Descriptor (0x2C)
    if (introducer === 0x2c && offset + 10 <= bytes.length) {
      if (firstFrameOffset === -1) firstFrameOffset = offset;
      const imgPacked = bytes[offset + 9];
      const hasLct = (imgPacked & 0x80) !== 0;
      const lctSize = hasLct ? 3 * (1 << ((imgPacked & 0x07) + 1)) : 0;
      const lzwStart = offset + 10 + lctSize;
      if (lzwStart >= bytes.length) break;
      const end = skipSubBlocks(bytes, lzwStart + 1); // +1 for LZW min code size
      keptChunks.push(bytes.subarray(offset, end));
      frameCount++;
      frameBytesTotal += end - offset;
      offset = end;
      continue;
    }

    // Unknown byte -> copy remainder safely
    keptChunks.push(bytes.subarray(offset));
    break;
  }

  if (frameCount > 0) {
    segments.push({
      id: 'gif-frames',
      label: `Image Frames × ${frameCount}`,
      rawType: '0x2C',
      offset: firstFrameOffset,
      size: frameBytesTotal,
      action: 'kept',
      category: 'media-data',
      summary: 'Dữ liệu pixel LZW từng khung hình (giữ nguyên toàn bộ hoạt ảnh)',
    });
  }

  const total = keptChunks.reduce((acc, c) => acc + c.length, 0);
  const cleanedBytes = new Uint8Array(total);
  let cursor = 0;
  for (const chunk of keptChunks) {
    cleanedBytes.set(chunk, cursor);
    cursor += chunk.length;
  }

  return {
    cleanedBytes,
    segments,
    aiHits,
    aiPlatforms,
    metadataBytesFound,
  };
}

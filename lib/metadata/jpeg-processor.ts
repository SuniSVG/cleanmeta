import type { AiKeywordHit, AiPlatformMatch, MetadataSegment, ProcessOptions } from './types';
import {
  decodePrintableText,
  detectAiPlatformsFromBytes,
  extractReadableStrings,
  scanBytesForAiKeywords,
} from './ai-keywords';

export interface JpegProcessResult {
  cleanedBytes: Uint8Array;
  segments: MetadataSegment[];
  aiHits: AiKeywordHit[];
  aiPlatforms: AiPlatformMatch[];
  metadataBytesFound: number;
}

function formatMarkerHex(marker: number): string {
  return `0xFF${marker.toString(16).padStart(2, '0').toUpperCase()}`;
}

function startsWithAscii(bytes: Uint8Array, str: string): boolean {
  if (bytes.length < str.length) return false;
  for (let i = 0; i < str.length; i++) {
    if (bytes[i] !== str.charCodeAt(i)) return false;
  }
  return true;
}

function extractXmpHighlights(xmlText: string): string {
  const tags = [
    'xmp:CreatorTool',
    'photoshop:Credit',
    'dc:creator',
    'Iptc4xmpExt:DigitalSourceType',
    'exif:UserComment',
    'tiff:Software',
    'c2pa:',
  ];
  const found: string[] = [];
  for (const tag of tags) {
    const regex = new RegExp(`<${tag}[^>]*>([^<]+)</${tag}>|${tag}="([^"]+)"`, 'i');
    const m = regex.exec(xmlText);
    if (m) {
      const val = (m[1] || m[2] || '').trim();
      if (val) found.push(`${tag}: ${val}`);
    }
  }
  return found.length > 0 ? `${found.join('\n')}\n\n${xmlText.slice(0, 1800)}` : xmlText.slice(0, 2500);
}

function classifyJpegMarker(
  marker: number,
  payload: Uint8Array,
  preserveIcc: boolean
): {
  label: string;
  keep: boolean;
  category: MetadataSegment['category'];
  summary: string;
  isXmp?: boolean;
} {
  if (marker === 0xe0) {
    return {
      label: 'APP0 (JFIF)',
      keep: true,
      category: 'container',
      summary: 'Thông số mật độ ảnh JFIF chuẩn',
    };
  }
  if (marker === 0xe1) {
    if (startsWithAscii(payload, 'Exif\0\0')) {
      return {
        label: 'APP1 (EXIF)',
        keep: false,
        category: 'metadata',
        summary: 'Dữ liệu EXIF (thiết bị, phần mềm, thời gian, GPS)',
      };
    }
    if (startsWithAscii(payload, 'http://ns.adobe.com/xap/1.0/')) {
      return {
        label: 'APP1 (XMP)',
        keep: false,
        category: 'metadata',
        summary: 'Gói XMP / Adobe / IPTC / DigitalSourceType',
        isXmp: true,
      };
    }
    if (startsWithAscii(payload, 'http://ns.adobe.com/xmp/extension/')) {
      return {
        label: 'APP1 (Extended XMP)',
        keep: false,
        category: 'metadata',
        summary: 'Phần mở rộng XMP dung lượng lớn',
        isXmp: true,
      };
    }
    return {
      label: 'APP1',
      keep: false,
      category: 'metadata',
      summary: 'Segment APP1 mở rộng',
    };
  }
  if (marker === 0xe2) {
    if (startsWithAscii(payload, 'ICC_PROFILE\0')) {
      return {
        label: 'APP2 (ICC Profile)',
        keep: preserveIcc,
        category: 'color-profile',
        summary: preserveIcc
          ? 'Hồ sơ màu ICC (được giữ lại theo tùy chọn)'
          : 'Hồ sơ màu ICC (đã xóa theo tùy chọn)',
      };
    }
    return {
      label: 'APP2 (Mở rộng)',
      keep: false,
      category: 'metadata',
      summary: 'Dữ liệu APP2 không phải ICC (MPF / FlashPix)',
    };
  }
  if (marker === 0xeb) {
    const text = decodePrintableText(payload, 2048);
    const isC2pa = /c2pa|jumb/i.test(text);
    return {
      label: isC2pa ? 'APP11 (JUMBF / C2PA)' : 'APP11 (JUMBF)',
      keep: false,
      category: 'ai-manifest',
      summary: isC2pa
        ? 'Manifest xác thực nội dung C2PA / JUMBF'
        : 'Segment JUMBF trong APP11',
    };
  }
  if (marker === 0xed) {
    return {
      label: 'APP13 (IPTC / Photoshop)',
      keep: false,
      category: 'metadata',
      summary: 'Dữ liệu IPTC / Photoshop IRB',
    };
  }
  if (marker === 0xee) {
    return {
      label: 'APP14 (Adobe)',
      keep: true,
      category: 'color-profile',
      summary: 'Cờ chuyển đổi hệ màu Adobe (cần thiết cho giải mã màu)',
    };
  }
  if ((marker >= 0xe3 && marker <= 0xea) || marker === 0xec || marker === 0xef) {
    const appNum = marker - 0xe0;
    return {
      label: `APP${appNum}`,
      keep: false,
      category: 'metadata',
      summary: `Segment ứng dụng APP${appNum}`,
    };
  }
  if (marker === 0xfe) {
    return {
      label: 'COM (Comment)',
      keep: false,
      category: 'metadata',
      summary: 'Ghi chú văn bản nhúng trong JPEG',
    };
  }

  return {
    label: `Marker ${formatMarkerHex(marker)}`,
    keep: true,
    category: 'container',
    summary: 'Bảng mã hóa / cấu trúc khung ảnh JPEG',
  };
}

export function processJpegBytes(
  bytes: Uint8Array,
  options: ProcessOptions
): JpegProcessResult {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    throw new Error('Tệp không có chữ ký JPEG SOI (0xFFD8) hợp lệ.');
  }

  const keptChunks: Uint8Array[] = [bytes.subarray(0, 2)];
  const segments: MetadataSegment[] = [];
  const aiHits: AiKeywordHit[] = [];
  const aiPlatforms: AiPlatformMatch[] = [];
  let metadataBytesFound = 0;

  let offset = 2;
  let segIndex = 0;

  while (offset < bytes.length) {
    if (bytes[offset] !== 0xff) {
      keptChunks.push(bytes.subarray(offset));
      break;
    }

    const markerStart = offset;
    while (offset < bytes.length && bytes[offset] === 0xff) {
      offset++;
    }
    if (offset >= bytes.length) break;

    const marker = bytes[offset];
    offset++;

    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0xd8) {
      keptChunks.push(bytes.subarray(markerStart, offset));
      continue;
    }

    if (marker === 0xd9) {
      keptChunks.push(bytes.subarray(markerStart, offset));
      break;
    }

    if (marker === 0xda) {
      const rest = bytes.subarray(markerStart);
      keptChunks.push(rest);
      segments.push({
        id: `jpeg-sos-${segIndex++}`,
        label: 'SOS → EOI (Pixel Stream)',
        rawType: '0xFFDA',
        offset: markerStart,
        size: rest.length,
        action: 'kept',
        category: 'media-data',
        summary: 'Dữ liệu nén entropy & pixel ảnh (giữ nguyên 100%, không nén lại)',
      });
      break;
    }

    if (offset + 2 > bytes.length) {
      keptChunks.push(bytes.subarray(markerStart));
      break;
    }

    const segLength = (bytes[offset] << 8) | bytes[offset + 1];
    if (segLength < 2 || offset + segLength > bytes.length) {
      keptChunks.push(bytes.subarray(markerStart));
      break;
    }

    const payloadStart = offset + 2;
    const segEnd = offset + segLength;
    const totalSegmentBytes = segEnd - markerStart;
    const payload = bytes.subarray(payloadStart, segEnd);

    const info = classifyJpegMarker(marker, payload, options.preserveIcc);
    let hits: AiKeywordHit[] = [];
    let plats: AiPlatformMatch[] = [];
    let details: string | undefined;

    if (!info.keep || info.category === 'metadata' || info.category === 'ai-manifest') {
      metadataBytesFound += totalSegmentBytes;
      hits = scanBytesForAiKeywords(payload, info.label);
      plats = detectAiPlatformsFromBytes(payload, info.label);
      aiHits.push(...hits);
      aiPlatforms.push(...plats);
      details = info.isXmp
        ? extractXmpHighlights(decodePrintableText(payload, 8192))
        : extractReadableStrings(payload, 4, 2500);
    }

    if (info.keep) {
      keptChunks.push(bytes.subarray(markerStart, segEnd));
    }

    if (!info.keep || info.category === 'color-profile' || marker === 0xe0 || marker === 0xee) {
      segments.push({
        id: `jpeg-${segIndex++}`,
        label: info.label,
        rawType: formatMarkerHex(marker),
        offset: markerStart,
        size: totalSegmentBytes,
        action: info.keep ? 'kept' : 'removed',
        category: plats.length > 0 && !info.keep ? 'ai-manifest' : info.category,
        summary: info.summary,
        details: details || undefined,
        aiKeywords: hits.length > 0 ? hits.map((h) => h.keyword) : undefined,
      });
    }

    offset = segEnd;
  }

  const totalOutSize = keptChunks.reduce((acc, c) => acc + c.length, 0);
  const cleanedBytes = new Uint8Array(totalOutSize);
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

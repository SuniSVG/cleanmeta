import type {
  AiKeywordHit,
  AiPlatformMatch,
  MetadataSegment,
  ProcessOptions,
  StructuredPromptInfo,
} from './types';
import {
  decodePrintableText,
  detectAiPlatformsFromBytes,
  detectAiPlatformsFromText,
  extractReadableStrings,
  parseStructuredPrompt,
  scanBytesForAiKeywords,
  scanTextForAiKeywords,
} from './ai-keywords';

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const WHITELIST_CORE = new Set([
  'IHDR',
  'PLTE',
  'IDAT',
  'IEND',
  'tRNS',
  'gAMA',
  'cHRM',
  'sRGB',
  'pHYs',
  'acTL',
  'fcTL',
  'fdAT',
]);

export interface PngProcessResult {
  cleanedBytes: Uint8Array;
  segments: MetadataSegment[];
  aiHits: AiKeywordHit[];
  aiPlatforms: AiPlatformMatch[];
  structuredPrompts: StructuredPromptInfo[];
  metadataBytesFound: number;
}

async function inflateZlib(compressed: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined') return null;
  try {
    const ds = new DecompressionStream('deflate');
    const writer = ds.writable.getWriter();
    const copy = new Uint8Array(compressed.length);
    copy.set(compressed);
    void writer.write(copy);
    void writer.close();
    const buf = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

function readAscii(bytes: Uint8Array, start: number, len: number): string {
  let s = '';
  for (let i = start; i < start + len; i++) {
    s += String.fromCharCode(bytes[i]);
  }
  return s;
}

async function decodePngTextChunk(
  chunkType: string,
  data: Uint8Array
): Promise<{ keyword: string; text: string }> {
  const nulIdx = data.indexOf(0);
  const keyword = nulIdx >= 0 ? decodePrintableText(data.subarray(0, nulIdx), 256).trim() : '';

  if (chunkType === 'tEXt') {
    const body = nulIdx >= 0 ? data.subarray(nulIdx + 1) : data;
    return { keyword, text: decodePrintableText(body, 512 * 1024) };
  }

  if (chunkType === 'zTXt') {
    if (nulIdx < 0 || nulIdx + 2 >= data.length) {
      return { keyword, text: '' };
    }
    const compMethod = data[nulIdx + 1];
    const compressed = data.subarray(nulIdx + 2);
    if (compMethod === 0) {
      const inflated = await inflateZlib(compressed);
      if (inflated) {
        return { keyword, text: decodePrintableText(inflated, 512 * 1024) };
      }
    }
    return { keyword, text: extractReadableStrings(compressed) };
  }

  if (chunkType === 'iTXt') {
    if (nulIdx < 0 || nulIdx + 3 >= data.length) {
      return { keyword, text: decodePrintableText(data, 512 * 1024) };
    }
    const compFlag = data[nulIdx + 1];
    const compMethod = data[nulIdx + 2];
    let p = nulIdx + 3;
    const langEnd = data.indexOf(0, p);
    p = langEnd >= 0 ? langEnd + 1 : p;
    const transEnd = data.indexOf(0, p);
    p = transEnd >= 0 ? transEnd + 1 : p;
    const payload = data.subarray(p);

    if (compFlag === 1 && compMethod === 0) {
      const inflated = await inflateZlib(payload);
      if (inflated) {
        return { keyword, text: decodePrintableText(inflated, 512 * 1024) };
      }
    }
    return { keyword, text: decodePrintableText(payload, 512 * 1024) };
  }

  return { keyword: '', text: decodePrintableText(data, 256 * 1024) };
}

export async function processPngBytes(
  bytes: Uint8Array,
  options: ProcessOptions
): Promise<PngProcessResult> {
  if (bytes.length < 8 || !PNG_SIG.every((b, i) => bytes[i] === b)) {
    throw new Error('Tệp không có chữ ký PNG (89 50 4E 47) hợp lệ.');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const keptChunks: Uint8Array[] = [bytes.subarray(0, 8)];
  const segments: MetadataSegment[] = [];
  const aiHits: AiKeywordHit[] = [];
  const aiPlatforms: AiPlatformMatch[] = [];
  const structuredPrompts: StructuredPromptInfo[] = [];
  let metadataBytesFound = 0;

  let offset = 8;
  let chunkIdx = 0;
  let idatCount = 0;
  let idatTotalBytes = 0;
  let idatFirstOffset = -1;

  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset, false);
    const type = readAscii(bytes, offset + 4, 4);
    const totalChunkSize = 12 + length;

    if (offset + totalChunkSize > bytes.length) {
      break;
    }

    const data = bytes.subarray(offset + 8, offset + 8 + length);
    const isIccp = type === 'iCCP';
    const isWhitelisted = WHITELIST_CORE.has(type) || (isIccp && options.preserveIcc);

    if (isWhitelisted) {
      keptChunks.push(bytes.subarray(offset, offset + totalChunkSize));

      if (type === 'IDAT') {
        if (idatFirstOffset === -1) idatFirstOffset = offset;
        idatCount++;
        idatTotalBytes += totalChunkSize;
      } else if (type === 'iCCP' || type === 'sRGB' || type === 'gAMA' || type === 'cHRM' || type === 'IHDR') {
        segments.push({
          id: `png-${chunkIdx++}`,
          label: type === 'iCCP' ? 'iCCP (ICC Profile)' : type,
          rawType: type,
          offset,
          size: totalChunkSize,
          action: 'kept',
          category: type === 'iCCP' || type === 'sRGB' || type === 'gAMA' || type === 'cHRM' ? 'color-profile' : 'container',
          summary:
            type === 'IHDR'
              ? 'Header kích thước & độ sâu màu PNG'
              : type === 'iCCP'
                ? 'Hồ sơ màu ICC nhúng (giữ nguyên)'
                : `Thông số màu/hiển thị chuẩn (${type})`,
        });
      }
    } else {
      metadataBytesFound += totalChunkSize;
      let label = type;
      let summary = `Chunk ${type} không nằm trong whitelist`;
      let category: MetadataSegment['category'] = 'metadata';
      let details = '';
      let hits: AiKeywordHit[] = [];
      let plats: AiPlatformMatch[] = [];

      if (type === 'tEXt' || type === 'iTXt' || type === 'zTXt') {
        const decoded = await decodePngTextChunk(type, data);
        const kw = decoded.keyword;
        label = kw ? `${type} (${kw})` : type;
        if (kw === 'parameters') {
          summary = 'Prompt & thông số sinh ảnh (Stable Diffusion / A1111)';
          category = 'ai-manifest';
        } else if (kw === 'prompt' || kw === 'workflow') {
          summary = `Đồ thị / prompt ComfyUI / Wan (${kw})`;
          category = 'ai-manifest';
        } else if (kw.toLowerCase().includes('xmp')) {
          summary = 'Gói XML XMP nhúng trong PNG';
        } else {
          summary = kw ? `Metadata văn bản key "${kw}"` : 'Metadata văn bản PNG';
        }

        const parsed = parseStructuredPrompt(kw, decoded.text);
        if (parsed) structuredPrompts.push(parsed);

        const combined = `${kw}: ${decoded.text}`.trim();
        details = combined.slice(0, 3500);
        hits = scanTextForAiKeywords(combined, label);
        plats = detectAiPlatformsFromText(combined, label);
      } else if (type === 'caBX') {
        label = 'caBX (C2PA / JUMBF)';
        summary = 'Manifest xác thực nguồn gốc nội dung C2PA nhúng trong PNG';
        category = 'ai-manifest';
        details = extractReadableStrings(data, 4, 2500);
        hits = scanBytesForAiKeywords(data, label);
        plats = detectAiPlatformsFromBytes(data, label);
      } else if (type === 'eXIf') {
        label = 'eXIf (EXIF)';
        summary = 'Dữ liệu EXIF nhúng trong PNG';
        details = extractReadableStrings(data, 4, 2500);
        hits = scanBytesForAiKeywords(data, label);
        plats = detectAiPlatformsFromBytes(data, label);
      } else if (type === 'tIME') {
        label = 'tIME (Timestamp)';
        summary = 'Dấu thời gian chỉnh sửa cuối cùng của tệp PNG';
      } else {
        details = extractReadableStrings(data, 4, 1500);
        hits = scanBytesForAiKeywords(data, label);
        plats = detectAiPlatformsFromBytes(data, label);
      }

      if (plats.length > 0) category = 'ai-manifest';
      aiHits.push(...hits);
      aiPlatforms.push(...plats);

      segments.push({
        id: `png-${chunkIdx++}`,
        label,
        rawType: type,
        offset,
        size: totalChunkSize,
        action: 'removed',
        category,
        summary,
        details: details || undefined,
        aiKeywords: hits.length > 0 ? hits.map((h) => h.keyword) : undefined,
      });
    }

    offset += totalChunkSize;
    if (type === 'IEND') break;
  }

  if (idatCount > 0) {
    segments.push({
      id: `png-idat-summary`,
      label: `IDAT × ${idatCount} (Pixel Data)`,
      rawType: 'IDAT',
      offset: idatFirstOffset,
      size: idatTotalBytes,
      action: 'kept',
      category: 'media-data',
      summary: 'Dữ liệu pixel nén DEFLATE (giữ nguyên 100%, không giải nén/nén lại)',
    });
  }

  segments.sort((a, b) => a.offset - b.offset);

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
    structuredPrompts,
    metadataBytesFound,
  };
}

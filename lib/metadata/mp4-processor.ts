import type { AiKeywordHit, AiPlatformMatch, MetadataSegment, StructuredPromptInfo } from './types';
import {
  decodePrintableText,
  detectAiPlatformsFromBytes,
  extractReadableStrings,
  parseStructuredPrompt,
  scanBytesForAiKeywords,
} from './ai-keywords';

export interface Mp4ProcessResult {
  cleanedBlob: Blob;
  segments: MetadataSegment[];
  aiHits: AiKeywordHit[];
  aiPlatforms: AiPlatformMatch[];
  structuredPrompts: StructuredPromptInfo[];
  metadataBytesFound: number;
  bitstreamSeiFindings: string[];
}

interface BoxHeader {
  offset: number;
  size: number;
  headerSize: number;
  type: string;
}

interface ScrubRange {
  start: number;
  end: number;
  headerSize: number;
}

const CONTAINER_BOXES = new Set(['moov', 'trak', 'mdia', 'edts', 'tref', 'dinf', 'minf']);
const SCRUB_BOXES = new Set(['uuid', 'udta', 'meta', 'jumb', 'c2pa']);
const MAX_INSPECT_BYTES = 2 * 1024 * 1024;

const ITUNES_ATOM_LABELS: Record<string, string> = {
  '\xA9too': 'Encoder / Software (©too)',
  '\xA9cmt': 'Comment (©cmt)',
  '\xA9nam': 'Title (©nam)',
  '\xA9art': 'Artist / Author (©art)',
  '\xA9day': 'Creation Date (©day)',
  '\xA9wrt': 'Writer / Prompt (©wrt)',
  desc: 'Description (desc)',
  cprt: 'Copyright (cprt)',
  aigc: 'AIGC Tag (aigc)',
  XMP_: 'XMP Metadata (XMP_)',
};

function readAscii(bytes: Uint8Array, start: number, len: number): string {
  let s = '';
  for (let i = start; i < start + len; i++) {
    s += String.fromCharCode(bytes[i]);
  }
  return s;
}

function formatUuid(bytes: Uint8Array): string {
  if (bytes.length < 16) return '';
  const hex = Array.from(bytes.subarray(0, 16))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

/**
 * Inspect sub-atoms inside udta/meta/ilst/keys to produce clean readable lines
 * instead of noisy binary dumps.
 */
function parseIsoMetadataAtoms(bytes: Uint8Array, boxType: string): string[] {
  const lines: string[] = [];
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  // FullBox 'meta' starts with 4-byte version/flags
  let offset = boxType === 'meta' && bytes.length >= 4 && bytes[0] === 0 ? 4 : 0;

  while (offset + 8 <= bytes.length && lines.length < 30) {
    const size = view.getUint32(offset, false);
    const type = readAscii(bytes, offset + 4, 4);
    if (size < 8 || offset + size > bytes.length) break;

    const payload = bytes.subarray(offset + 8, offset + size);
    if (type === 'meta' || type === 'ilst') {
      lines.push(...parseIsoMetadataAtoms(payload, type));
    } else if (type === 'keys' && payload.length >= 8) {
      const kView = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
      const count = kView.getUint32(4, false);
      let kp = 8;
      for (let i = 0; i < Math.min(count, 20) && kp + 8 <= payload.length; i++) {
        const kSize = kView.getUint32(kp, false);
        if (kSize < 8 || kp + kSize > payload.length) break;
        const keyStr = decodePrintableText(payload.subarray(kp + 8, kp + kSize), 512).trim();
        if (keyStr) lines.push(`key[${i + 1}]: ${keyStr}`);
        kp += kSize;
      }
    } else if (ITUNES_ATOM_LABELS[type] || type.startsWith('\xA9')) {
      // Look for nested 'data' atom inside iTunes ilst item
      let valText = '';
      if (payload.length >= 16 && readAscii(payload, 4, 4) === 'data') {
        valText = decodePrintableText(payload.subarray(16), 2048).trim();
      } else {
        valText = decodePrintableText(payload, 2048).trim();
      }
      if (valText) {
        lines.push(`${ITUNES_ATOM_LABELS[type] ?? type}: ${valText}`);
      }
    } else if (type !== 'hdlr') {
      const text = decodePrintableText(payload, 1024).trim();
      if (text.length >= 4 && /[\p{L}\p{N}]{3,}/u.test(text)) {
        lines.push(`${type}: ${text}`);
      }
    }

    offset += size;
  }

  return lines;
}

async function readBoxHeader(file: Blob, offset: number, limitEnd: number): Promise<BoxHeader | null> {
  if (offset + 8 > limitEnd) return null;
  const buf = await file.slice(offset, Math.min(offset + 16, limitEnd)).arrayBuffer();
  const bytes = new Uint8Array(buf);
  if (bytes.length < 8) return null;

  const view = new DataView(buf);
  const size32 = view.getUint32(0, false);
  const type = readAscii(bytes, 4, 4);

  let size = size32;
  let headerSize = 8;

  if (size32 === 1) {
    if (bytes.length < 16) return null;
    const bigSize = view.getBigUint64(8, false);
    if (bigSize > BigInt(Number.MAX_SAFE_INTEGER)) return null;
    size = Number(bigSize);
    headerSize = 16;
  } else if (size32 === 0) {
    size = limitEnd - offset;
  }

  if (size < headerSize || offset + size > limitEnd) {
    return null;
  }

  return { offset, size, headerSize, type };
}

function createZeroedFreeBox(size: number, headerSize: number): Uint8Array {
  const header = new Uint8Array(headerSize);
  const view = new DataView(header.buffer);
  if (headerSize === 16) {
    view.setUint32(0, 1, false);
    header.set([0x66, 0x72, 0x65, 0x65], 4);
    view.setBigUint64(8, BigInt(size), false);
  } else {
    view.setUint32(0, size, false);
    header.set([0x66, 0x72, 0x65, 0x65], 4);
  }
  return header;
}

function pushZeroPayloadParts(parts: BlobPart[], payloadByteLength: number) {
  const CHUNK_SIZE = 1024 * 1024;
  const fullChunks = Math.floor(payloadByteLength / CHUNK_SIZE);
  const remainder = payloadByteLength % CHUNK_SIZE;
  if (fullChunks > 0) {
    const zeroChunk = new Uint8Array(CHUNK_SIZE);
    for (let i = 0; i < fullChunks; i++) {
      parts.push(zeroChunk);
    }
  }
  if (remainder > 0) {
    parts.push(new Uint8Array(remainder));
  }
}

export async function processMp4Blob(
  file: Blob,
  mimeType: string,
  onProgress?: (percent: number) => void
): Promise<Mp4ProcessResult> {
  const segments: MetadataSegment[] = [];
  const aiHits: AiKeywordHit[] = [];
  const aiPlatforms: AiPlatformMatch[] = [];
  const structuredPrompts: StructuredPromptInfo[] = [];
  const bitstreamSeiFindings: string[] = [];
  const scrubRanges: ScrubRange[] = [];
  let metadataBytesFound = 0;
  let segIdx = 0;

  async function walkBoxes(start: number, end: number, pathPrefix: string) {
    let cursor = start;
    while (cursor + 8 <= end) {
      const box = await readBoxHeader(file, cursor, end);
      if (!box) break;

      const boxPath = pathPrefix ? `${pathPrefix}/${box.type}` : box.type;
      const payloadStart = box.offset + box.headerSize;
      const payloadSize = box.size - box.headerSize;

      if (SCRUB_BOXES.has(box.type)) {
        metadataBytesFound += box.size;
        scrubRanges.push({
          start: box.offset,
          end: box.offset + box.size,
          headerSize: box.headerSize,
        });

        const inspectLen = Math.min(payloadSize, MAX_INSPECT_BYTES);
        const payloadBuf = await file.slice(payloadStart, payloadStart + inspectLen).arrayBuffer();
        const payloadBytes = new Uint8Array(payloadBuf);

        let label = boxPath;
        let summary = `Box ${box.type} → đổi thành 'free' và ghi đè 0x00`;
        let category: MetadataSegment['category'] = 'metadata';

        const atomLines =
          box.type === 'udta' || box.type === 'meta' ? parseIsoMetadataAtoms(payloadBytes, box.type) : [];

        if (box.type === 'jumb' || box.type === 'c2pa') {
          label = `${boxPath} (C2PA / JUMBF)`;
          summary = 'Box JUMBF/C2PA Content Credentials → đổi thành free & ghi 0';
          category = 'ai-manifest';
        } else if (box.type === 'uuid' && payloadBytes.length >= 16) {
          const uuidStr = formatUuid(payloadBytes);
          const decoded = decodePrintableText(payloadBytes, 4096);
          if (uuidStr === 'be7acfcb-97a9-42e8-9c71-999491e3afac' || /adobe\.com\/xap/i.test(decoded)) {
            label = `${boxPath} (XMP)`;
            summary = 'Box UUID chứa gói XMP → đổi thành free & ghi 0';
          } else if (
            uuidStr === 'd8fec3d6-1b0e-483c-9297-5828877ec481' ||
            /c2pa|jumb/i.test(decoded)
          ) {
            label = `${boxPath} (C2PA / JUMBF)`;
            summary = 'Box UUID chứa manifest C2PA → đổi thành free & ghi 0';
            category = 'ai-manifest';
          } else {
            label = `${boxPath} (${uuidStr.slice(0, 8)}…)`;
          }
        } else if (box.type === 'udta') {
          label = `${boxPath} (User Data)`;
          summary = 'Box udta (©too, ©cmt, AIGC, QuickTime tags) → đổi thành free & ghi 0';
        } else if (box.type === 'meta') {
          label = `${boxPath} (Metadata)`;
          summary = 'Box meta (iTunes/QuickTime ilst & keys) → đổi thành free & ghi 0';
        }

        const hits = scanBytesForAiKeywords(payloadBytes, label);
        const plats = detectAiPlatformsFromBytes(payloadBytes, label);
        aiHits.push(...hits);
        aiPlatforms.push(...plats);
        if (plats.length > 0) category = 'ai-manifest';

        const decodedFull = decodePrintableText(payloadBytes, 16384);
        const parsedAigc = parseStructuredPrompt('aigc', decodedFull);
        if (parsedAigc) structuredPrompts.push(parsedAigc);

        const detailsText =
          atomLines.length > 0
            ? atomLines.join('\n')
            : extractReadableStrings(payloadBytes, 4, 2500);

        segments.push({
          id: `mp4-${segIdx++}`,
          label,
          rawType: box.type,
          offset: box.offset,
          size: box.size,
          action: 'zeroed',
          category,
          summary,
          details: detailsText || undefined,
          aiKeywords: hits.length > 0 ? hits.map((h) => h.keyword) : undefined,
        });
      } else if (CONTAINER_BOXES.has(box.type)) {
        await walkBoxes(payloadStart, box.offset + box.size, boxPath);
      } else if (box.type === 'ftyp' || box.type === 'mdat' || box.type === 'stco' || box.type === 'co64') {
        let extraSummary = '';
        if (box.type === 'mdat' && payloadSize > 0) {
          // Non-destructive scan of first 128 KB of mdat for H.264/HEVC SEI encoder tags
          const sampleLen = Math.min(payloadSize, 128 * 1024);
          const sampleBuf = await file.slice(payloadStart, payloadStart + sampleLen).arrayBuffer();
          const sampleText = decodePrintableText(new Uint8Array(sampleBuf), sampleLen);
          const seiMatch = /(x264 - core [^\n\r\0]{4,60}|Lavc[0-9.]+[^\n\r\0]{0,40}|"AIGC"[^}]{0,120})/i.exec(sampleText);
          if (seiMatch) {
            bitstreamSeiFindings.push(seiMatch[1].trim());
            extraSummary = ' (Phát hiện chuỗi SEI trong luồng nén)';
          }
        }

        segments.push({
          id: `mp4-${segIdx++}`,
          label:
            box.type === 'mdat'
              ? `${boxPath} (Media Stream)`
              : box.type === 'ftyp'
                ? 'ftyp (Container Header)'
                : `${boxPath} (Chunk Offsets)`,
          rawType: box.type,
          offset: box.offset,
          size: box.size,
          action: 'kept',
          category: box.type === 'mdat' ? 'media-data' : 'container',
          summary:
            box.type === 'mdat'
              ? `Luồng video/audio gốc (giữ nguyên offset, không giải mã/nén lại)${extraSummary}`
              : box.type === 'ftyp'
                ? 'Định danh chuẩn ISO Base Media File Format'
                : 'Bảng offset khung hình (bảo toàn vị trí byte chính xác)',
        });
      }

      cursor = box.offset + box.size;
      if (!pathPrefix && onProgress) {
        onProgress(Math.min(90, Math.round((cursor / file.size) * 90)));
      }
    }
  }

  await walkBoxes(0, file.size, '');

  scrubRanges.sort((a, b) => a.start - b.start);

  const blobParts: BlobPart[] = [];
  let fileCursor = 0;

  for (const range of scrubRanges) {
    if (range.start > fileCursor) {
      blobParts.push(file.slice(fileCursor, range.start));
    }
    const boxSize = range.end - range.start;
    const header = createZeroedFreeBox(boxSize, range.headerSize);
    blobParts.push(header as BlobPart);
    pushZeroPayloadParts(blobParts, boxSize - range.headerSize);
    fileCursor = range.end;
  }

  if (fileCursor < file.size) {
    blobParts.push(file.slice(fileCursor, file.size));
  }

  const cleanedBlob = new Blob(blobParts, { type: mimeType });
  onProgress?.(100);
  segments.sort((a, b) => a.offset - b.offset);

  return {
    cleanedBlob,
    segments,
    aiHits,
    aiPlatforms,
    structuredPrompts,
    metadataBytesFound,
    bitstreamSeiFindings,
  };
}

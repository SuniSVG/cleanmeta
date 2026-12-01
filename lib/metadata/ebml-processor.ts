import type { AiKeywordHit, AiPlatformMatch, MetadataSegment } from './types';
import {
  decodePrintableText,
  detectAiPlatformsFromBytes,
  extractReadableStrings,
  scanBytesForAiKeywords,
} from './ai-keywords';

export interface EbmlProcessResult {
  cleanedBlob: Blob;
  segments: MetadataSegment[];
  aiHits: AiKeywordHit[];
  aiPlatforms: AiPlatformMatch[];
  metadataBytesFound: number;
}

interface EbmlElementHeader {
  offset: number;
  idBytes: Uint8Array;
  idHex: string;
  dataOffset: number;
  dataSize: number;
  totalSize: number;
  unknownSize: boolean;
}

interface VoidRange {
  start: number;
  end: number;
}

// Key Matroska / WebM EBML Element IDs
const ID_SEGMENT = '18538067';
const ID_INFO = '1549A966';
const ID_TAGS = '1254C367';
const ID_CLUSTER = '1F43B675';
const ID_MUXING_APP = '4D80';
const ID_WRITING_APP = '5741';
const ID_TITLE = '7BA9';

const MAX_INSPECT_BYTES = 1024 * 1024;

function readVintId(bytes: Uint8Array, pos: number): { idBytes: Uint8Array; idHex: string; len: number } | null {
  if (pos >= bytes.length) return null;
  const first = bytes[pos];
  if (first === 0) return null;
  let len = 1;
  let mask = 0x80;
  while (len <= 4 && (first & mask) === 0) {
    mask >>= 1;
    len++;
  }
  if (len > 4 || pos + len > bytes.length) return null;
  const idBytes = bytes.subarray(pos, pos + len);
  const idHex = Array.from(idBytes)
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join('');
  return { idBytes, idHex, len };
}

function readVintSize(bytes: Uint8Array, pos: number): { value: number; len: number; unknown: boolean } | null {
  if (pos >= bytes.length) return null;
  const first = bytes[pos];
  if (first === 0) return null;
  let len = 1;
  let mask = 0x80;
  while (len <= 8 && (first & mask) === 0) {
    mask >>= 1;
    len++;
  }
  if (len > 8 || pos + len > bytes.length) return null;

  let val = BigInt(first & (mask - 1));
  let allOnes = val === BigInt(mask - 1);
  for (let i = 1; i < len; i++) {
    const b = bytes[pos + i];
    if (b !== 0xff) allOnes = false;
    val = (val << BigInt(8)) | BigInt(b);
  }
  if (allOnes) {
    return { value: -1, len, unknown: true };
  }
  if (val > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return { value: Number(val), len, unknown: false };
}

async function readElementHeader(file: Blob, offset: number, limitEnd: number): Promise<EbmlElementHeader | null> {
  if (offset + 2 > limitEnd) return null;
  const buf = await file.slice(offset, Math.min(offset + 16, limitEnd)).arrayBuffer();
  const bytes = new Uint8Array(buf);
  const idInfo = readVintId(bytes, 0);
  if (!idInfo) return null;
  const sizeInfo = readVintSize(bytes, idInfo.len);
  if (!sizeInfo) return null;

  const dataOffset = offset + idInfo.len + sizeInfo.len;
  const dataSize = sizeInfo.unknown ? limitEnd - dataOffset : sizeInfo.value;
  if (dataSize < 0 || dataOffset + dataSize > limitEnd) return null;

  return {
    offset,
    idBytes: new Uint8Array(idInfo.idBytes),
    idHex: idInfo.idHex,
    dataOffset,
    dataSize,
    totalSize: idInfo.len + sizeInfo.len + dataSize,
    unknownSize: sizeInfo.unknown,
  };
}

/**
 * Build an EBML Void element (ID 0xEC) with the EXACT same byte length as the original element
 * so Segment/Cluster/Cues offsets stay valid.
 */
function buildEbmlVoidHeader(totalByteLength: number): { header: Uint8Array; zeroPayloadLen: number } {
  // Void ID = 0xEC (1 byte). Choose VINT size length up to 8 bytes.
  const payloadAvailable = totalByteLength - 1;
  // Minimum 1-byte VINT size if payloadAvailable - 1 <= 126
  let sizeLen = 1;
  for (let n = 1; n <= 8; n++) {
    const maxData = Math.pow(2, 7 * n) - 2;
    if (payloadAvailable - n <= maxData) {
      sizeLen = n;
      break;
    }
  }
  const dataLen = totalByteLength - 1 - sizeLen;
  const header = new Uint8Array(1 + sizeLen);
  header[0] = 0xec; // EBML Void ID

  let v = BigInt(dataLen);
  for (let i = sizeLen - 1; i >= 0; i--) {
    header[1 + i] = Number(v & BigInt(0xff));
    v >>= BigInt(8);
  }
  // Set VINT marker bit in first size byte
  header[1] |= 1 << (8 - sizeLen);

  return { header, zeroPayloadLen: dataLen };
}

function pushZeroParts(parts: BlobPart[], byteLen: number) {
  const CHUNK = 512 * 1024;
  const full = Math.floor(byteLen / CHUNK);
  const rem = byteLen % CHUNK;
  if (full > 0) {
    const z = new Uint8Array(CHUNK);
    for (let i = 0; i < full; i++) parts.push(z);
  }
  if (rem > 0) parts.push(new Uint8Array(rem));
}

export async function processEbmlBlob(
  file: Blob,
  mimeType: string,
  onProgress?: (percent: number) => void
): Promise<EbmlProcessResult> {
  const segments: MetadataSegment[] = [];
  const aiHits: AiKeywordHit[] = [];
  const aiPlatforms: AiPlatformMatch[] = [];
  const voidRanges: VoidRange[] = [];
  let metadataBytesFound = 0;
  let segIdx = 0;

  // Read top-level EBML header + find Segment
  let cursor = 0;
  let segmentEl: EbmlElementHeader | null = null;

  while (cursor < file.size) {
    const el = await readElementHeader(file, cursor, file.size);
    if (!el) break;
    if (el.idHex === '1A45DFA3') {
      segments.push({
        id: `ebml-${segIdx++}`,
        label: 'EBML Header',
        rawType: '0x1A45DFA3',
        offset: el.offset,
        size: el.totalSize,
        action: 'kept',
        category: 'container',
        summary: 'Header chuẩn Matroska / WebM EBML',
      });
    } else if (el.idHex === ID_SEGMENT) {
      segmentEl = el;
      break;
    }
    cursor = el.offset + el.totalSize;
  }

  if (segmentEl) {
    let segCursor = segmentEl.dataOffset;
    const segEnd = segmentEl.offset + segmentEl.totalSize;
    let clusterCount = 0;
    let clusterFirstOffset = -1;
    let clusterTotalSize = 0;

    while (segCursor < segEnd) {
      const child = await readElementHeader(file, segCursor, segEnd);
      if (!child) break;

      // Info (0x1549A966): inspect children for MuxingApp, WritingApp, Title
      if (child.idHex === ID_INFO) {
        let infoCursor = child.dataOffset;
        const infoEnd = child.offset + child.totalSize;
        while (infoCursor < infoEnd) {
          const prop = await readElementHeader(file, infoCursor, infoEnd);
          if (!prop) break;

          if (prop.idHex === ID_MUXING_APP || prop.idHex === ID_WRITING_APP || prop.idHex === ID_TITLE) {
            const payloadBuf = await file
              .slice(prop.dataOffset, prop.dataOffset + Math.min(prop.dataSize, MAX_INSPECT_BYTES))
              .arrayBuffer();
            const payloadBytes = new Uint8Array(payloadBuf);
            const text = decodePrintableText(payloadBytes, 4096).trim();
            const label =
              prop.idHex === ID_MUXING_APP
                ? 'Segment/Info/MuxingApp'
                : prop.idHex === ID_WRITING_APP
                  ? 'Segment/Info/WritingApp'
                  : 'Segment/Info/Title';

            metadataBytesFound += prop.totalSize;
            voidRanges.push({ start: prop.offset, end: prop.offset + prop.totalSize });

            const hits = scanBytesForAiKeywords(payloadBytes, label);
            const plats = detectAiPlatformsFromBytes(payloadBytes, label);
            aiHits.push(...hits);
            aiPlatforms.push(...plats);

            segments.push({
              id: `ebml-${segIdx++}`,
              label,
              rawType: `0x${prop.idHex}`,
              offset: prop.offset,
              size: prop.totalSize,
              action: 'zeroed',
              category: plats.length > 0 ? 'ai-manifest' : 'metadata',
              summary: `Phần tử ${label.split('/').pop()} → đổi thành EBML Void (0xEC) & ghi 0`,
              details: text || undefined,
              aiKeywords: hits.length > 0 ? hits.map((h) => h.keyword) : undefined,
            });
          }

          infoCursor = prop.offset + prop.totalSize;
        }
      } else if (child.idHex === ID_TAGS) {
        // Tags (0x1254C367): scrub entire Tags container to EBML Void
        const inspectLen = Math.min(child.dataSize, MAX_INSPECT_BYTES);
        const payloadBuf = await file.slice(child.dataOffset, child.dataOffset + inspectLen).arrayBuffer();
        const payloadBytes = new Uint8Array(payloadBuf);

        metadataBytesFound += child.totalSize;
        voidRanges.push({ start: child.offset, end: child.offset + child.totalSize });

        const hits = scanBytesForAiKeywords(payloadBytes, 'Segment/Tags');
        const plats = detectAiPlatformsFromBytes(payloadBytes, 'Segment/Tags');
        aiHits.push(...hits);
        aiPlatforms.push(...plats);

        segments.push({
          id: `ebml-${segIdx++}`,
          label: 'Segment/Tags (Matroska Tags)',
          rawType: '0x1254C367',
          offset: child.offset,
          size: child.totalSize,
          action: 'zeroed',
          category: plats.length > 0 || hits.length > 0 ? 'ai-manifest' : 'metadata',
          summary: 'Toàn bộ thẻ Tags (ENCODER, COMMENT, AIGC...) → đổi thành EBML Void (0xEC) & ghi 0',
          details: extractReadableStrings(payloadBytes, 3, 2500) || undefined,
          aiKeywords: hits.length > 0 ? hits.map((h) => h.keyword) : undefined,
        });
      } else if (child.idHex === ID_CLUSTER) {
        if (clusterFirstOffset === -1) clusterFirstOffset = child.offset;
        clusterCount++;
        clusterTotalSize += child.totalSize;
        // Clusters hold media packets; once we're deep into clusters, stop or skip past
      }

      segCursor = child.offset + child.totalSize;
      if (onProgress) {
        onProgress(Math.min(90, Math.round((segCursor / file.size) * 90)));
      }
      if (child.unknownSize) break;
    }

    if (clusterCount > 0) {
      segments.push({
        id: `ebml-clusters`,
        label: `Cluster × ${clusterCount} (Media Stream)`,
        rawType: '0x1F43B675',
        offset: clusterFirstOffset,
        size: clusterTotalSize,
        action: 'kept',
        category: 'media-data',
        summary: 'Luồng khung hình VP9/AV1/Opus (giữ nguyên vị trí & không nén lại)',
      });
    }
  }

  voidRanges.sort((a, b) => a.start - b.start);

  const blobParts: BlobPart[] = [];
  let fileCursor = 0;

  for (const range of voidRanges) {
    if (range.start > fileCursor) {
      blobParts.push(file.slice(fileCursor, range.start));
    }
    const len = range.end - range.start;
    if (len >= 2) {
      const { header, zeroPayloadLen } = buildEbmlVoidHeader(len);
      blobParts.push(header as BlobPart);
      pushZeroParts(blobParts, zeroPayloadLen);
    } else {
      blobParts.push(new Uint8Array(len));
    }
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
    metadataBytesFound,
  };
}

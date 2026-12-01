import type { CameraMetadataProfile } from './device-presets';
import type { DetectedFormat } from './types';

const TYPE_BYTE = 1;
const TYPE_ASCII = 2;
const TYPE_SHORT = 3;
const TYPE_LONG = 4;
const TYPE_RATIONAL = 5;
const TYPE_UNDEFINED = 7;

interface IfdEntry {
  tag: number;
  type: number;
  count: number;
  data: Uint8Array;
}

function asciiZ(str: string): Uint8Array {
  const clean = str.replace(/[^\x20-\x7E]/g, ' ');
  const enc = new TextEncoder().encode(clean + '\0');
  return enc;
}

function u16Bytes(val: number): Uint8Array {
  const b = new Uint8Array(2);
  new DataView(b.buffer).setUint16(0, val, true);
  return b;
}

function u32Bytes(val: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, val >>> 0, true);
  return b;
}

function rationalBytes(pairs: Array<[number, number]>): Uint8Array {
  const b = new Uint8Array(pairs.length * 8);
  const v = new DataView(b.buffer);
  for (let i = 0; i < pairs.length; i++) {
    const [num, den] = pairs[i];
    v.setUint32(i * 8, Math.max(0, Math.round(num)) >>> 0, true);
    v.setUint32(i * 8 + 4, Math.max(1, Math.round(den)) >>> 0, true);
  }
  return b;
}

function decimalToDmsRationals(decimal: number): Array<[number, number]> {
  const abs = Math.abs(decimal);
  const deg = Math.floor(abs);
  const minFloat = (abs - deg) * 60;
  const min = Math.floor(minFloat);
  const secFloat = (minFloat - min) * 60;
  const secNum = Math.round(secFloat * 1000);
  return [
    [deg, 1],
    [min, 1],
    [secNum, 1000],
  ];
}

function formatExifDateTime(iso: string): string {
  // Input: "YYYY-MM-DDTHH:mm:ss" or "YYYY-MM-DDTHH:mm"
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(iso.trim());
  if (!m) return '2026:01:01 12:00:00';
  return `${m[1]}:${m[2]}:${m[3]} ${m[4]}:${m[5]}:${m[6] || '00'}`;
}

function formatXmpDateTime(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(iso.trim());
  if (!m) return '2026-01-01T12:00:00';
  return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6] || '00'}`;
}

function formatIso6709Gps(lat: number, lon: number, alt: number): string {
  const latSign = lat >= 0 ? '+' : '-';
  const lonSign = lon >= 0 ? '+' : '-';
  const altSign = alt >= 0 ? '+' : '-';
  return `${latSign}${Math.abs(lat).toFixed(4)}${lonSign}${Math.abs(lon).toFixed(4)}${altSign}${Math.abs(alt).toFixed(1)}/`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Build a spec-compliant Little-Endian TIFF binary payload (without "Exif\0\0" prefix).
 */
export function buildTiffExifPayload(profile: CameraMetadataProfile): Uint8Array {
  const exifDate = formatExifDateTime(profile.dateTimeIso);

  const ifd0: IfdEntry[] = [];
  if (profile.make.trim()) {
    const d = asciiZ(profile.make.trim());
    ifd0.push({ tag: 0x010f, type: TYPE_ASCII, count: d.length, data: d });
  }
  if (profile.model.trim()) {
    const d = asciiZ(profile.model.trim());
    ifd0.push({ tag: 0x0110, type: TYPE_ASCII, count: d.length, data: d });
  }
  if (profile.software.trim()) {
    const d = asciiZ(profile.software.trim());
    ifd0.push({ tag: 0x0131, type: TYPE_ASCII, count: d.length, data: d });
  }
  {
    const d = asciiZ(exifDate);
    ifd0.push({ tag: 0x0132, type: TYPE_ASCII, count: d.length, data: d });
  }

  // ExifIFD
  const exifIfd: IfdEntry[] = [];
  {
    const exp = rationalBytes([[1, Math.max(1, Math.round(profile.exposureDenom))]]);
    exifIfd.push({ tag: 0x829a, type: TYPE_RATIONAL, count: 1, data: exp });
  }
  {
    const fnum = rationalBytes([[Math.round(profile.fNumber * 100), 100]]);
    exifIfd.push({ tag: 0x829d, type: TYPE_RATIONAL, count: 1, data: fnum });
  }
  {
    exifIfd.push({ tag: 0x8827, type: TYPE_SHORT, count: 1, data: u16Bytes(Math.max(1, Math.round(profile.iso))) });
  }
  {
    const ver = new TextEncoder().encode('0232');
    exifIfd.push({ tag: 0x9000, type: TYPE_UNDEFINED, count: 4, data: ver });
  }
  {
    const d = asciiZ(exifDate);
    exifIfd.push({ tag: 0x9003, type: TYPE_ASCII, count: d.length, data: d });
    exifIfd.push({ tag: 0x9004, type: TYPE_ASCII, count: d.length, data: d });
  }
  {
    const focal = rationalBytes([[Math.round(profile.focalLengthMm * 100), 100]]);
    exifIfd.push({ tag: 0x920a, type: TYPE_RATIONAL, count: 1, data: focal });
  }
  if (profile.lensMake.trim()) {
    const d = asciiZ(profile.lensMake.trim());
    exifIfd.push({ tag: 0xa433, type: TYPE_ASCII, count: d.length, data: d });
  }
  if (profile.lensModel.trim()) {
    const d = asciiZ(profile.lensModel.trim());
    exifIfd.push({ tag: 0xa434, type: TYPE_ASCII, count: d.length, data: d });
  }

  // GPS IFD (optional)
  const gpsIfd: IfdEntry[] = [];
  if (profile.includeGps) {
    const latRef = asciiZ(profile.gpsLatitude >= 0 ? 'N' : 'S');
    const lonRef = asciiZ(profile.gpsLongitude >= 0 ? 'E' : 'W');
    const latRationals = rationalBytes(decimalToDmsRationals(profile.gpsLatitude));
    const lonRationals = rationalBytes(decimalToDmsRationals(profile.gpsLongitude));
    const altRef = new Uint8Array([profile.gpsAltitude < 0 ? 1 : 0]);
    const altRat = rationalBytes([[Math.round(Math.abs(profile.gpsAltitude) * 10), 10]]);

    gpsIfd.push({ tag: 0x0000, type: TYPE_BYTE, count: 4, data: new Uint8Array([2, 3, 0, 0]) });
    gpsIfd.push({ tag: 0x0001, type: TYPE_ASCII, count: latRef.length, data: latRef });
    gpsIfd.push({ tag: 0x0002, type: TYPE_RATIONAL, count: 3, data: latRationals });
    gpsIfd.push({ tag: 0x0003, type: TYPE_ASCII, count: lonRef.length, data: lonRef });
    gpsIfd.push({ tag: 0x0004, type: TYPE_RATIONAL, count: 3, data: lonRationals });
    gpsIfd.push({ tag: 0x0005, type: TYPE_BYTE, count: 1, data: altRef });
    gpsIfd.push({ tag: 0x0006, type: TYPE_RATIONAL, count: 1, data: altRat });
  }

  // Placeholder pointer tags in IFD0 (will be patched once offsets are known)
  ifd0.push({ tag: 0x8769, type: TYPE_LONG, count: 1, data: u32Bytes(0) });
  if (gpsIfd.length > 0) {
    ifd0.push({ tag: 0x8825, type: TYPE_LONG, count: 1, data: u32Bytes(0) });
  }

  // Sort every IFD strictly ascending by tag ID
  ifd0.sort((a, b) => a.tag - b.tag);
  exifIfd.sort((a, b) => a.tag - b.tag);
  gpsIfd.sort((a, b) => a.tag - b.tag);

  const ifdByteSize = (entries: IfdEntry[]) => 2 + entries.length * 12 + 4;
  const ifd0Offset = 8;
  const exifIfdOffset = ifd0Offset + ifdByteSize(ifd0);
  const gpsIfdOffset = exifIfdOffset + ifdByteSize(exifIfd);
  let dataCursor = gpsIfd.length > 0 ? gpsIfdOffset + ifdByteSize(gpsIfd) : gpsIfdOffset;

  // Patch pointer values in IFD0
  for (const e of ifd0) {
    if (e.tag === 0x8769) e.data = u32Bytes(exifIfdOffset);
    if (e.tag === 0x8825) e.data = u32Bytes(gpsIfdOffset);
  }

  // Compute out-of-line data offsets
  const extraChunks: Uint8Array[] = [];
  const entryValueField = new Map<IfdEntry, Uint8Array>();

  const allocateData = (entries: IfdEntry[]) => {
    for (const e of entries) {
      if (e.data.length <= 4) {
        const padded = new Uint8Array(4);
        padded.set(e.data, 0);
        entryValueField.set(e, padded);
      } else {
        const offsetVal = dataCursor;
        entryValueField.set(e, u32Bytes(offsetVal));
        const paddedLen = e.data.length + (e.data.length % 2);
        const chunk = new Uint8Array(paddedLen);
        chunk.set(e.data, 0);
        extraChunks.push(chunk);
        dataCursor += paddedLen;
      }
    }
  };

  allocateData(ifd0);
  allocateData(exifIfd);
  if (gpsIfd.length > 0) allocateData(gpsIfd);

  const out = new Uint8Array(dataCursor);
  const view = new DataView(out.buffer);

  // TIFF Header
  out[0] = 0x49;
  out[1] = 0x49;
  view.setUint16(2, 42, true);
  view.setUint32(4, ifd0Offset, true);

  const writeIfd = (start: number, entries: IfdEntry[]) => {
    view.setUint16(start, entries.length, true);
    let p = start + 2;
    for (const e of entries) {
      view.setUint16(p, e.tag, true);
      view.setUint16(p + 2, e.type, true);
      view.setUint32(p + 4, e.count, true);
      const valField = entryValueField.get(e)!;
      out.set(valField, p + 8);
      p += 12;
    }
    view.setUint32(p, 0, true); // next IFD = 0
  };

  writeIfd(ifd0Offset, ifd0);
  writeIfd(exifIfdOffset, exifIfd);
  if (gpsIfd.length > 0) writeIfd(gpsIfdOffset, gpsIfd);

  let dp = gpsIfd.length > 0 ? gpsIfdOffset + ifdByteSize(gpsIfd) : gpsIfdOffset;
  for (const ch of extraChunks) {
    out.set(ch, dp);
    dp += ch.length;
  }

  return out;
}

export function buildXmpXmlString(profile: CameraMetadataProfile): string {
  const xmpDate = formatXmpDateTime(profile.dateTimeIso);
  const gpsAttrs = profile.includeGps
    ? `
      <exif:GPSLatitude>${profile.gpsLatitude.toFixed(6)}</exif:GPSLatitude>
      <exif:GPSLongitude>${profile.gpsLongitude.toFixed(6)}</exif:GPSLongitude>
      <exif:GPSAltitude>${Math.abs(profile.gpsAltitude).toFixed(1)}</exif:GPSAltitude>`
    : '';

  return `<x:xmpmeta xmlns:x="adobe:ns:meta/">
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description rdf:about=""
      xmlns:tiff="http://ns.adobe.com/tiff/1.0/"
      xmlns:exif="http://ns.adobe.com/exif/1.0/"
      xmlns:exifEX="http://cipa.jp/exif/1.0/"
      xmlns:xmp="http://ns.adobe.com/xap/1.0/"
      xmlns:aux="http://ns.adobe.com/exif/1.0/aux/">
      <tiff:Make>${escapeXml(profile.make)}</tiff:Make>
      <tiff:Model>${escapeXml(profile.model)}</tiff:Model>
      <xmp:CreatorTool>${escapeXml(profile.software || profile.model)}</xmp:CreatorTool>
      <xmp:CreateDate>${xmpDate}</xmp:CreateDate>
      <exif:DateTimeOriginal>${xmpDate}</exif:DateTimeOriginal>
      <exifEX:LensMake>${escapeXml(profile.lensMake)}</exifEX:LensMake>
      <exifEX:LensModel>${escapeXml(profile.lensModel)}</exifEX:LensModel>
      <aux:Lens>${escapeXml(profile.lensModel)}</aux:Lens>${gpsAttrs}
    </rdf:Description>
  </rdf:RDF>
</x:xmpmeta>`;
}

// ---------------- Format-specific Byte-Level Injectors ----------------

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeJpegApp1(payload: Uint8Array): Uint8Array {
  const seg = new Uint8Array(4 + payload.length);
  seg[0] = 0xff;
  seg[1] = 0xe1;
  const len = payload.length + 2;
  seg[2] = (len >> 8) & 0xff;
  seg[3] = len & 0xff;
  seg.set(payload, 4);
  return seg;
}

function makePngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) chunk[4 + i] = type.charCodeAt(i);
  chunk.set(data, 8);
  const crc = crc32(chunk.subarray(4, 8 + data.length));
  view.setUint32(8 + data.length, crc, false);
  return chunk;
}

function makeRiffChunk(fourCC: string, payload: Uint8Array): Uint8Array {
  const pad = payload.length % 2;
  const out = new Uint8Array(8 + payload.length + pad);
  for (let i = 0; i < 4; i++) out[i] = fourCC.charCodeAt(i);
  new DataView(out.buffer).setUint32(4, payload.length, true);
  out.set(payload, 8);
  return out;
}

function readAscii(bytes: Uint8Array, start: number, len: number): string {
  let s = '';
  for (let i = start; i < start + len && i < bytes.length; i++) {
    s += String.fromCharCode(bytes[i]);
  }
  return s;
}

/**
 * Inject EXIF + XMP into a cleaned JPEG right after SOI (or after APP0 JFIF if present).
 */
export function injectCameraMetadataJpeg(bytes: Uint8Array, profile: CameraMetadataProfile): Uint8Array {
  const enc = new TextEncoder();
  const tiff = buildTiffExifPayload(profile);
  const exifHeader = enc.encode('Exif\0\0');
  const exifPayload = new Uint8Array(exifHeader.length + tiff.length);
  exifPayload.set(exifHeader, 0);
  exifPayload.set(tiff, exifHeader.length);
  const app1Exif = makeJpegApp1(exifPayload);

  const xmpHeader = enc.encode('http://ns.adobe.com/xap/1.0/\0');
  const xmpXml = enc.encode(buildXmpXmlString(profile));
  const xmpPayload = new Uint8Array(xmpHeader.length + xmpXml.length);
  xmpPayload.set(xmpHeader, 0);
  xmpPayload.set(xmpXml, xmpHeader.length);
  const app1Xmp = makeJpegApp1(xmpPayload);

  // Place after APP0 if APP0 immediately follows SOI
  let insertOffset = 2;
  if (bytes.length >= 6 && bytes[2] === 0xff && bytes[3] === 0xe0) {
    const app0Len = (bytes[4] << 8) | bytes[5];
    if (2 + 2 + app0Len <= bytes.length) {
      insertOffset = 2 + 2 + app0Len;
    }
  }

  const out = new Uint8Array(bytes.length + app1Exif.length + app1Xmp.length);
  out.set(bytes.subarray(0, insertOffset), 0);
  out.set(app1Exif, insertOffset);
  out.set(app1Xmp, insertOffset + app1Exif.length);
  out.set(bytes.subarray(insertOffset), insertOffset + app1Exif.length + app1Xmp.length);
  return out;
}

/**
 * Inject standard eXIf + iTXt (XML:com.adobe.xmp) chunks into a cleaned PNG right after IHDR.
 */
export function injectCameraMetadataPng(bytes: Uint8Array, profile: CameraMetadataProfile): Uint8Array {
  const enc = new TextEncoder();
  const tiff = buildTiffExifPayload(profile);
  const exifChunk = makePngChunk('eXIf', tiff);

  // iTXt: keyword\0 + compressionFlag(0) + compressionMethod(0) + langTag\0 + translatedKeyword\0 + text
  const itxtPrefix = enc.encode('XML:com.adobe.xmp\0\x00\x00\0\0');
  const xmpXml = enc.encode(buildXmpXmlString(profile));
  const itxtData = new Uint8Array(itxtPrefix.length + xmpXml.length);
  itxtData.set(itxtPrefix, 0);
  itxtData.set(xmpXml, itxtPrefix.length);
  const xmpChunk = makePngChunk('iTXt', itxtData);

  // Insert right after IHDR (8-byte sig + 25-byte IHDR = 33)
  const insertOffset = Math.min(33, bytes.length);
  const out = new Uint8Array(bytes.length + exifChunk.length + xmpChunk.length);
  out.set(bytes.subarray(0, insertOffset), 0);
  out.set(exifChunk, insertOffset);
  out.set(xmpChunk, insertOffset + exifChunk.length);
  out.set(bytes.subarray(insertOffset), insertOffset + exifChunk.length + xmpChunk.length);
  return out;
}

/**
 * Extract WebP canvas dimensions from VP8 / VP8L chunk if VP8X isn't present.
 */
function inferWebpDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let p = 12;
  while (p + 8 <= bytes.length) {
    const fourCC = readAscii(bytes, p, 4);
    const size = view.getUint32(p + 4, true);
    const payloadStart = p + 8;
    if (fourCC === 'VP8 ' && payloadStart + 10 <= bytes.length) {
      // Keyframe check: frame tag bit0 == 0, start code 9D 01 2A at +3
      if (bytes[payloadStart + 3] === 0x9d && bytes[payloadStart + 4] === 0x01 && bytes[payloadStart + 5] === 0x2a) {
        const w = view.getUint16(payloadStart + 6, true) & 0x3fff;
        const h = view.getUint16(payloadStart + 8, true) & 0x3fff;
        return { width: w, height: h };
      }
    } else if (fourCC === 'VP8L' && payloadStart + 5 <= bytes.length && bytes[payloadStart] === 0x2f) {
      const b0 = bytes[payloadStart + 1];
      const b1 = bytes[payloadStart + 2];
      const b2 = bytes[payloadStart + 3];
      const b3 = bytes[payloadStart + 4];
      const w = (b0 | ((b1 & 0x3f) << 8)) + 1;
      const h = (((b1 & 0xc0) >> 6) | (b2 << 2) | ((b3 & 0x0f) << 10)) + 1;
      return { width: w, height: h };
    }
    p += 8 + size + (size % 2);
  }
  return null;
}

/**
 * Inject EXIF + XMP chunks into a cleaned WebP, ensuring VP8X flags (0x08 | 0x04) are set.
 */
export function injectCameraMetadataWebp(bytes: Uint8Array, profile: CameraMetadataProfile): Uint8Array {
  const tiff = buildTiffExifPayload(profile);
  const xmpBytes = new TextEncoder().encode(buildXmpXmlString(profile));
  const exifChunk = makeRiffChunk('EXIF', tiff);
  const xmpChunk = makeRiffChunk('XMP ', xmpBytes);

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let hasVp8x = false;
  let p = 12;
  const parts: Uint8Array[] = [new Uint8Array(bytes.subarray(0, 12))];

  while (p + 8 <= bytes.length) {
    const fourCC = readAscii(bytes, p, 4);
    const size = view.getUint32(p + 4, true);
    const end = Math.min(bytes.length, p + 8 + size + (size % 2));
    const slice = bytes.subarray(p, end);
    if (fourCC === 'VP8X' && size >= 10) {
      hasVp8x = true;
      const patched = new Uint8Array(slice);
      patched[8] |= 0x08 | 0x04; // Set EXIF + XMP flags
      parts.push(patched);
    } else {
      parts.push(slice);
    }
    p = end;
  }

  // If simple VP8 / VP8L WebP without VP8X, prepend synthesized VP8X right after RIFF header
  if (!hasVp8x) {
    const dims = inferWebpDimensions(bytes);
    if (dims && dims.width > 0 && dims.height > 0) {
      const vp8xPayload = new Uint8Array(10);
      vp8xPayload[0] = 0x08 | 0x04;
      const wMinus1 = dims.width - 1;
      const hMinus1 = dims.height - 1;
      vp8xPayload[4] = wMinus1 & 0xff;
      vp8xPayload[5] = (wMinus1 >> 8) & 0xff;
      vp8xPayload[6] = (wMinus1 >> 16) & 0xff;
      vp8xPayload[7] = hMinus1 & 0xff;
      vp8xPayload[8] = (hMinus1 >> 8) & 0xff;
      vp8xPayload[9] = (hMinus1 >> 16) & 0xff;
      parts.splice(1, 0, makeRiffChunk('VP8X', vp8xPayload));
    }
  }

  parts.push(exifChunk, xmpChunk);

  const total = parts.reduce((acc, a) => acc + a.length, 0);
  const out = new Uint8Array(total);
  let cursor = 0;
  for (const part of parts) {
    out.set(part, cursor);
    cursor += part.length;
  }
  new DataView(out.buffer).setUint32(4, total - 8, true);
  return out;
}

function makeMp4BoxBytes(type: string, payload: Uint8Array): Uint8Array {
  const box = new Uint8Array(8 + payload.length);
  new DataView(box.buffer).setUint32(0, box.length, false);
  for (let i = 0; i < 4; i++) box[4 + i] = type.charCodeAt(i);
  box.set(payload, 8);
  return box;
}

function makeItunesAtomBytes(atomType: string, textVal: string): Uint8Array {
  const valBytes = new TextEncoder().encode(textVal);
  const dataPayload = new Uint8Array(8 + valBytes.length);
  dataPayload[3] = 1; // UTF-8
  dataPayload.set(valBytes, 8);
  return makeMp4BoxBytes(atomType, makeMp4BoxBytes('data', dataPayload));
}

/**
 * Inject QuickTime/iTunes device atoms + XMP UUID into a cleaned MP4/MOV
 * by appending top-level udta + XMP uuid at EOF (zero stco/co64 mdat offset shift!).
 */
export async function injectCameraMetadataMp4(
  cleanedBlob: Blob,
  mimeType: string,
  profile: CameraMetadataProfile
): Promise<Blob> {
  const enc = new TextEncoder();

  // Build XMP UUID box (Adobe XMP UUID: be7acfcb-97a9-42e8-9c71-999491e3afac)
  const xmpUuid = new Uint8Array([
    0xbe, 0x7a, 0xcf, 0xcb, 0x97, 0xa9, 0x42, 0xe8, 0x9c, 0x71, 0x99, 0x94, 0x91, 0xe3, 0xaf, 0xac,
  ]);
  const xmpXml = enc.encode(buildXmpXmlString(profile));
  const uuidPayload = new Uint8Array(xmpUuid.length + xmpXml.length);
  uuidPayload.set(xmpUuid, 0);
  uuidPayload.set(xmpXml, xmpUuid.length);
  const uuidBox = makeMp4BoxBytes('uuid', uuidPayload);

  // Build udta -> meta -> ilst with QuickTime Make/Model/Software/Date/GPS
  const atoms: Uint8Array[] = [
    makeItunesAtomBytes('\xA9mak', profile.make),
    makeItunesAtomBytes('\xA9mod', profile.model),
    makeItunesAtomBytes('\xA9too', profile.software || profile.model),
    makeItunesAtomBytes('\xA9day', formatXmpDateTime(profile.dateTimeIso)),
  ];
  if (profile.lensModel.trim()) {
    atoms.push(makeItunesAtomBytes('desc', `Lens: ${profile.lensModel}`));
  }
  if (profile.includeGps) {
    atoms.push(
      makeItunesAtomBytes(
        '\xA9xyz',
        formatIso6709Gps(profile.gpsLatitude, profile.gpsLongitude, profile.gpsAltitude)
      )
    );
  }
  const ilstLen = atoms.reduce((a, b) => a + b.length, 0);
  const ilstPayload = new Uint8Array(ilstLen);
  let p = 0;
  for (const atom of atoms) {
    ilstPayload.set(atom, p);
    p += atom.length;
  }
  const ilstBox = makeMp4BoxBytes('ilst', ilstPayload);

  // FullBox meta (4 zero bytes + hdlr + ilst)
  const hdlr = makeMp4BoxBytes('hdlr', new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0x6d, 0x64, 0x69, 0x72, 0x61, 0x70, 0x70, 0x6c, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
  const metaPayload = new Uint8Array(4 + hdlr.length + ilstBox.length);
  metaPayload.set(hdlr, 4);
  metaPayload.set(ilstBox, 4 + hdlr.length);
  const metaBox = makeMp4BoxBytes('meta', metaPayload);
  const udtaBox = makeMp4BoxBytes('udta', metaBox);

  // Appending udta + uuid at EOF preserves 100% of existing mdat / stco / co64 byte offsets!
  return new Blob([cleanedBlob, udtaBox as BlobPart, uuidBox as BlobPart], { type: mimeType });
}

export async function injectCameraMetadataToCleanedBlob(
  cleanedBlob: Blob,
  format: DetectedFormat,
  mimeType: string,
  profile: CameraMetadataProfile
): Promise<{ finalBlob: Blob; injected: boolean; note?: string }> {
  if (!profile.enabled) {
    return { finalBlob: cleanedBlob, injected: false };
  }

  if (format === 'jpeg' || mimeType === 'image/jpeg') {
    const bytes = new Uint8Array(await cleanedBlob.arrayBuffer());
    const out = injectCameraMetadataJpeg(bytes, profile);
    return { finalBlob: new Blob([out.buffer as ArrayBuffer], { type: 'image/jpeg' }), injected: true };
  }

  if (format === 'png' || mimeType === 'image/png') {
    const bytes = new Uint8Array(await cleanedBlob.arrayBuffer());
    const out = injectCameraMetadataPng(bytes, profile);
    return { finalBlob: new Blob([out.buffer as ArrayBuffer], { type: 'image/png' }), injected: true };
  }

  if (format === 'webp' || mimeType === 'image/webp') {
    const bytes = new Uint8Array(await cleanedBlob.arrayBuffer());
    const out = injectCameraMetadataWebp(bytes, profile);
    return { finalBlob: new Blob([out.buffer as ArrayBuffer], { type: 'image/webp' }), injected: true };
  }

  if (format === 'mp4' || format === 'mov') {
    const outBlob = await injectCameraMetadataMp4(cleanedBlob, mimeType, profile);
    return { finalBlob: outBlob, injected: true };
  }

  return {
    finalBlob: cleanedBlob,
    injected: false,
    note: `Định dạng ${format.toUpperCase()} hiện chưa hỗ trợ chèn lại EXIF/XMP sau khi làm sạch.`,
  };
}

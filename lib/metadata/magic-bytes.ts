import type { DetectedFormat } from './types';

export interface MagicDetectionResult {
  format: DetectedFormat;
  formatLabel: string;
  mimeType: string;
  signatureHex: string;
  extensionMismatch: boolean;
}

const HEIF_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1']);
const AVIF_BRANDS = new Set(['avif', 'avis']);
const MOV_BRANDS = new Set(['qt  ']);
const MP4_BRANDS = new Set([
  'isom',
  'iso2',
  'iso3',
  'iso4',
  'iso5',
  'iso6',
  'mp41',
  'mp42',
  'avc1',
  'M4V ',
  'M4A ',
  'M4P ',
  'f4v ',
  '3gp4',
  '3gp5',
  '3gp6',
  'mp71',
  'dash',
]);

function toHex(bytes: Uint8Array, count = 12): string {
  return Array.from(bytes.subarray(0, Math.min(count, bytes.length)))
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join(' ');
}

function readAscii(bytes: Uint8Array, start: number, len: number): string {
  if (bytes.length < start + len) return '';
  let s = '';
  for (let i = start; i < start + len; i++) {
    s += String.fromCharCode(bytes[i]);
  }
  return s;
}

export async function detectFormatByMagicBytes(file: File | Blob, fileName = ''): Promise<MagicDetectionResult> {
  const headerBuf = await file.slice(0, 128).arrayBuffer();
  const bytes = new Uint8Array(headerBuf);
  const signatureHex = toHex(bytes, 12);
  const ext = fileName.includes('.') ? fileName.split('.').pop()?.toLowerCase() ?? '' : '';

  // JPEG: FF D8 FF
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    const validExts = new Set(['jpg', 'jpeg', 'jpe', 'jfif']);
    return {
      format: 'jpeg',
      formatLabel: 'JPEG (JFIF / Exif)',
      mimeType: 'image/jpeg',
      signatureHex,
      extensionMismatch: Boolean(ext && !validExts.has(ext)),
    };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return {
      format: 'png',
      formatLabel: 'PNG (Portable Network Graphics)',
      mimeType: 'image/png',
      signatureHex,
      extensionMismatch: Boolean(ext && ext !== 'png' && ext !== 'apng'),
    };
  }

  // WebP: RIFF .... WEBP
  if (bytes.length >= 12 && readAscii(bytes, 0, 4) === 'RIFF' && readAscii(bytes, 8, 4) === 'WEBP') {
    return {
      format: 'webp',
      formatLabel: 'WebP (RIFF Container)',
      mimeType: 'image/webp',
      signatureHex,
      extensionMismatch: Boolean(ext && ext !== 'webp'),
    };
  }

  // GIF: GIF87a or GIF89a
  if (bytes.length >= 6 && (readAscii(bytes, 0, 6) === 'GIF87a' || readAscii(bytes, 0, 6) === 'GIF89a')) {
    return {
      format: 'gif',
      formatLabel: `GIF (${readAscii(bytes, 0, 6)})`,
      mimeType: 'image/gif',
      signatureHex,
      extensionMismatch: Boolean(ext && ext !== 'gif'),
    };
  }

  // EBML (WebM / Matroska MKV): 1A 45 DF A3
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3
  ) {
    const headerAscii = readAscii(bytes, 0, Math.min(bytes.length, 96)).toLowerCase();
    const isWebm = headerAscii.includes('webm');
    return {
      format: isWebm ? 'webm' : 'mkv',
      formatLabel: isWebm ? 'WebM (Matroska EBML)' : 'Matroska MKV (EBML)',
      mimeType: isWebm ? 'video/webm' : 'video/x-matroska',
      signatureHex,
      extensionMismatch: Boolean(ext && (isWebm ? ext !== 'webm' : ext !== 'mkv' && ext !== 'mka')),
    };
  }

  // BMP: BM
  if (bytes.length >= 2 && bytes[0] === 0x42 && bytes[1] === 0x4d) {
    return {
      format: 'bmp',
      formatLabel: 'BMP',
      mimeType: 'image/bmp',
      signatureHex,
      extensionMismatch: Boolean(ext && ext !== 'bmp'),
    };
  }

  // ISO BMFF (ftyp at offset 4)
  if (bytes.length >= 12 && readAscii(bytes, 4, 4) === 'ftyp') {
    const majorBrand = readAscii(bytes, 8, 4);
    const compatBrands: string[] = [majorBrand];
    for (let i = 16; i + 4 <= Math.min(bytes.length, 64); i += 4) {
      compatBrands.push(readAscii(bytes, i, 4));
    }

    if (HEIF_BRANDS.has(majorBrand) || compatBrands.some((b) => HEIF_BRANDS.has(b) && !MP4_BRANDS.has(majorBrand))) {
      return {
        format: 'heic',
        formatLabel: 'HEIC / HEIF',
        mimeType: 'image/heic',
        signatureHex,
        extensionMismatch: Boolean(ext && !['heic', 'heif'].includes(ext)),
      };
    }

    if (AVIF_BRANDS.has(majorBrand) || compatBrands.some((b) => AVIF_BRANDS.has(b) && !MP4_BRANDS.has(majorBrand))) {
      return {
        format: 'avif',
        formatLabel: 'AVIF',
        mimeType: 'image/avif',
        signatureHex,
        extensionMismatch: Boolean(ext && ext !== 'avif'),
      };
    }

    if (MOV_BRANDS.has(majorBrand)) {
      return {
        format: 'mov',
        formatLabel: 'QuickTime MOV (ISO BMFF)',
        mimeType: 'video/quicktime',
        signatureHex,
        extensionMismatch: Boolean(ext && ext !== 'mov' && ext !== 'qt'),
      };
    }

    if (MP4_BRANDS.has(majorBrand) || compatBrands.some((b) => MP4_BRANDS.has(b))) {
      return {
        format: 'mp4',
        formatLabel: 'MP4 (ISO BMFF)',
        mimeType: 'video/mp4',
        signatureHex,
        extensionMismatch: Boolean(ext && !['mp4', 'm4v', 'm4a', 'mov'].includes(ext)),
      };
    }

    return {
      format: 'mp4',
      formatLabel: `ISO BMFF (${majorBrand.trim()})`,
      mimeType: 'video/mp4',
      signatureHex,
      extensionMismatch: false,
    };
  }

  return {
    format: 'unknown',
    formatLabel: 'Không xác định',
    mimeType: file.type || 'application/octet-stream',
    signatureHex,
    extensionMismatch: false,
  };
}

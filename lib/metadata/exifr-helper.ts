import exifr from 'exifr';
import type { ParsedExifEntry } from './types';

function formatExifValue(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (val instanceof Date) return val.toISOString();
  if (Array.isArray(val)) return val.slice(0, 8).map(String).join(', ');
  if (val instanceof Uint8Array) return `[Binary ${val.length} bytes]`;
  if (typeof val === 'object') {
    try {
      return JSON.stringify(val).slice(0, 240);
    } catch {
      return String(val);
    }
  }
  return String(val).slice(0, 300);
}

export async function parseExifTagsSafe(input: Blob | Uint8Array): Promise<ParsedExifEntry[]> {
  try {
    const parsed = await exifr.parse(input, {
      tiff: true,
      exif: true,
      gps: true,
      iptc: true,
      xmp: true,
      jfif: false,
      icc: false,
      translateKeys: true,
      translateValues: true,
      mergeOutput: true,
    });

    if (!parsed || typeof parsed !== 'object') return [];

    const entries: ParsedExifEntry[] = [];
    for (const [key, rawVal] of Object.entries(parsed)) {
      if (key === 'MakerNote' || key === 'thumbnail') continue;
      const formatted = formatExifValue(rawVal);
      if (formatted) {
        entries.push({ key, value: formatted });
      }
    }
    return entries.slice(0, 80);
  } catch {
    return [];
  }
}

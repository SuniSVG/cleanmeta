export interface CameraMetadataProfile {
  enabled: boolean;
  presetId: string;
  make: string;
  model: string;
  lensMake: string;
  lensModel: string;
  software: string;
  focalLengthMm: number;
  fNumber: number;
  exposureDenom: number; // e.g. 250 means 1/250s
  iso: number;
  dateTimeIso: string; // YYYY-MM-DDTHH:mm:ss
  includeGps: boolean;
  gpsLatitude: number;
  gpsLongitude: number;
  gpsAltitude: number;
}

export interface DevicePreset {
  id: string;
  label: string;
  category: 'phone' | 'camera';
  make: string;
  model: string;
  lensMake: string;
  lensModel: string;
  software: string;
  focalLengthMm: number;
  fNumber: number;
  exposureDenom: number;
  iso: number;
}

export const DEVICE_PRESETS: DevicePreset[] = [
  {
    id: 'iphone-16-pro-max',
    label: 'Apple iPhone 16 Pro Max',
    category: 'phone',
    make: 'Apple',
    model: 'iPhone 16 Pro Max',
    lensMake: 'Apple',
    lensModel: 'iPhone 16 Pro Max back triple camera 6.765mm f/1.78',
    software: '18.2',
    focalLengthMm: 6.77,
    fNumber: 1.78,
    exposureDenom: 250,
    iso: 64,
  },
  {
    id: 'iphone-15-pro',
    label: 'Apple iPhone 15 Pro',
    category: 'phone',
    make: 'Apple',
    model: 'iPhone 15 Pro',
    lensMake: 'Apple',
    lensModel: 'iPhone 15 Pro back triple camera 6.86mm f/1.78',
    software: '17.6.1',
    focalLengthMm: 6.86,
    fNumber: 1.78,
    exposureDenom: 200,
    iso: 80,
  },
  {
    id: 'samsung-s24-ultra',
    label: 'Samsung Galaxy S24 Ultra',
    category: 'phone',
    make: 'samsung',
    model: 'SM-S928B',
    lensMake: 'samsung',
    lensModel: 'Samsung S24 Ultra Wide 6.3mm f/1.7',
    software: 'S928BXXU3AXH7',
    focalLengthMm: 6.3,
    fNumber: 1.7,
    exposureDenom: 160,
    iso: 50,
  },
  {
    id: 'sony-a7iv',
    label: 'Sony Alpha A7 IV (FE 35mm F1.4 GM)',
    category: 'camera',
    make: 'SONY',
    model: 'ILCE-7M4',
    lensMake: 'Sony',
    lensModel: 'FE 35mm F1.4 GM',
    software: 'ILCE-7M4 v3.01',
    focalLengthMm: 35,
    fNumber: 1.4,
    exposureDenom: 500,
    iso: 100,
  },
  {
    id: 'canon-eos-r5',
    label: 'Canon EOS R5 (RF 50mm F1.2 L)',
    category: 'camera',
    make: 'Canon',
    model: 'Canon EOS R5',
    lensMake: 'Canon',
    lensModel: 'RF50mm F1.2 L USM',
    software: 'Firmware Version 2.0.0',
    focalLengthMm: 50,
    fNumber: 1.2,
    exposureDenom: 400,
    iso: 100,
  },
  {
    id: 'fujifilm-x100vi',
    label: 'Fujifilm X100VI (23mm F2)',
    category: 'camera',
    make: 'FUJIFILM',
    model: 'X100VI',
    lensMake: 'FUJIFILM',
    lensModel: 'Fujinon 23mm F2.0',
    software: 'Digital Camera X100VI Ver1.11',
    focalLengthMm: 23,
    fNumber: 2.0,
    exposureDenom: 320,
    iso: 160,
  },
  {
    id: 'leica-q3',
    label: 'Leica Q3 (Summilux 28mm F1.7)',
    category: 'camera',
    make: 'LEICA CAMERA AG',
    model: 'LEICA Q3',
    lensMake: 'LEICA',
    lensModel: 'SUMMILUX 1:1.7/28 ASPH.',
    software: '2.0.2',
    focalLengthMm: 28,
    fNumber: 1.7,
    exposureDenom: 250,
    iso: 100,
  },
];

export const GPS_CITY_PRESETS = [
  { id: 'hcm', label: 'TP. Hồ Chí Minh', lat: 10.7769, lon: 106.7009, alt: 12 },
  { id: 'hanoi', label: 'Hà Nội', lat: 21.0285, lon: 105.8542, alt: 16 },
  { id: 'danang', label: 'Đà Nẵng', lat: 16.0544, lon: 108.2022, alt: 10 },
  { id: 'tokyo', label: 'Tokyo', lat: 35.6762, lon: 139.6503, alt: 40 },
  { id: 'paris', label: 'Paris', lat: 48.8566, lon: 2.3522, alt: 35 },
];

export function formatLocalIsoNow(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

export function createDefaultCameraProfile(): CameraMetadataProfile {
  const first = DEVICE_PRESETS[0];
  return {
    enabled: false,
    presetId: first.id,
    make: first.make,
    model: first.model,
    lensMake: first.lensMake,
    lensModel: first.lensModel,
    software: first.software,
    focalLengthMm: first.focalLengthMm,
    fNumber: first.fNumber,
    exposureDenom: first.exposureDenom,
    iso: first.iso,
    dateTimeIso: '',
    includeGps: false,
    gpsLatitude: 10.7769,
    gpsLongitude: 106.7009,
    gpsAltitude: 12,
  };
}

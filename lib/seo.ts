export const SITE_NAME = 'CleanMeta';
export const SONNESTRA_URL = 'https://sonnestra.io.vn';

export function getSiteUrl(): string {
  const raw =
    process.env.APP_URL ||
    process.env.URL ||
    process.env.DEPLOY_PRIME_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export const SEO_TITLE = 'CleanMeta — Xóa Metadata AI & EXIF Mức Byte (Việt Nam)';
export const SEO_DESCRIPTION =
  'Công cụ Việt xóa sạch metadata AI (C2PA, EXIF, XMP, Flow, Pika, Wan, MiniMax) ở mức byte ngay trên trình duyệt, giữ nguyên chất lượng.';

export const SEO_KEYWORDS = [
  'CleanMeta',
  'clean meta',
  'clean meta Việt Nam',
  'công cụ xóa metadata người Việt',
  'xóa metadata AI',
  'xóa C2PA',
  'xóa EXIF trực tuyến',
  'xóa dấu vết AI',
  'xóa metadata video MP4',
  'xóa thông tin Google Flow',
  'xóa metadata Pika',
  'xóa metadata MiniMax',
  'xóa metadata Wan 2.1',
  'xóa workflow ComfyUI',
  'gắn EXIF máy ảnh',
  'tạo video AI sonnestra',
  'sonnestra.io.vn',
  'AI metadata stripper',
  'byte-level EXIF remover',
  'C2PA remover',
];

export interface SeoFaqItem {
  q: string;
  a: string;
}

export const SEO_FAQ_VI: SeoFaqItem[] = [
  {
    q: 'CleanMeta là gì và có gửi ảnh/video lên máy chủ không?',
    a: 'CleanMeta là công cụ do kỹ sư Việt Nam phát triển giúp kiểm tra và xóa metadata AI ở mức byte. Toàn bộ quá trình đọc và cắt chunk/box chạy 100% cục bộ trong Web Worker của trình duyệt, không tải tệp lên máy chủ.',
  },
  {
    q: 'CleanMeta nhận diện và xóa dấu vết của những nền tảng AI nào?',
    a: 'Công cụ phát hiện và loại bỏ các thẻ định danh từ Google Flow (Veo/Imagen), Pika, MiniMax (Hailuo), Wan (Tongyi), Muse, Kling, Sora, Runway, Midjourney, Adobe Firefly, Stable Diffusion và đồ thị workflow ComfyUI.',
  },
  {
    q: 'Xóa metadata ở mức byte khác gì so với vẽ lại bằng Canvas?',
    a: 'Cắt ở mức byte giữ nguyên vẹn luồng pixel ảnh (JPEG, PNG, WebP, GIF) và stream video gốc (MP4, MOV, WebM, MKV) nên không làm giảm chất lượng hay tăng dung lượng do nén lại.',
  },
  {
    q: 'Sau khi xóa dấu vết AI có gắn lại thông số máy ảnh hoặc kết hợp tạo video AI được không?',
    a: 'Có. Bạn có thể bật tùy chọn gắn thêm EXIF/XMP chuẩn của điện thoại hoặc máy ảnh sau khi làm sạch, hoặc truy cập sonnestra.io.vn để trải nghiệm nền tảng tạo video AI trực tuyến.',
  },
];

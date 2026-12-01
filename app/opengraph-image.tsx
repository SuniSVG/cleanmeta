import { ImageResponse } from 'next/og';

export const alt = 'CleanMeta — Công cụ Việt xóa metadata AI & EXIF ở mức byte';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#f8fafc',
          padding: '64px 72px',
          color: '#0f172a',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #e2e8f0',
            paddingBottom: '28px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                backgroundColor: '#0f172a',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20,
                fontWeight: 700,
              }}
            >
              CM
            </div>
            <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.02em' }}>
              CleanMeta
            </div>
          </div>

          <div
            style={{
              fontSize: 20,
              fontWeight: 600,
              color: '#2563eb',
            }}
          >
            Made in Vietnam · 100% Web Worker
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div
            style={{
              fontSize: 56,
              fontWeight: 700,
              lineHeight: 1.15,
              letterSpacing: '-0.03em',
              color: '#0f172a',
            }}
          >
            Kiểm tra &amp; xóa metadata AI ở mức byte không giảm chất lượng
          </div>
          <div
            style={{
              fontSize: 26,
              lineHeight: 1.45,
              color: '#475569',
            }}
          >
            Loại bỏ EXIF, XMP, C2PA, AIGC JSON từ Google Flow, Pika, MiniMax, Wan, Muse, ComfyUI trực tiếp trên trình duyệt.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid #e2e8f0',
            paddingTop: '24px',
            fontSize: 20,
            color: '#64748b',
          }}
        >
          <div>JPEG · PNG · WebP · GIF · MP4 · MOV · WebM · MKV</div>
          <div style={{ color: '#0f172a', fontWeight: 600 }}>
            Tiếng Việt · English · 中文
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}

import { MetadataWorkbench } from '@/components/MetadataWorkbench';
import {
  SEO_DESCRIPTION,
  SEO_FAQ_VI,
  SEO_TITLE,
  SITE_NAME,
  SONNESTRA_URL,
  getSiteUrl,
} from '@/lib/seo';

export default function HomePage() {
  const siteUrl = getSiteUrl();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: siteUrl,
        name: SITE_NAME,
        alternateName: ['CleanMeta Việt Nam', 'Clean Meta'],
        inLanguage: ['vi-VN', 'en-US', 'zh-CN'],
      },
      {
        '@type': 'Organization',
        '@id': `${siteUrl}/#organization`,
        name: 'CleanMeta Vietnam',
        url: siteUrl,
        areaServed: 'VN',
        sameAs: [SONNESTRA_URL],
      },
      {
        '@type': 'WebApplication',
        '@id': `${siteUrl}/#webapp`,
        name: SITE_NAME,
        alternateName: 'CleanMeta Việt Nam — Công cụ xóa metadata AI mức byte',
        url: siteUrl,
        description: SEO_DESCRIPTION,
        headline: SEO_TITLE,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'All',
        browserRequirements: 'Requires HTML5 Web Worker & JavaScript',
        inLanguage: ['vi', 'en', 'zh'],
        countryOfOrigin: {
          '@type': 'Country',
          name: 'Vietnam',
        },
        creator: {
          '@id': `${siteUrl}/#organization`,
        },
        publisher: {
          '@id': `${siteUrl}/#organization`,
        },
        relatedLink: SONNESTRA_URL,
        featureList: [
          'Phát hiện định dạng thật bằng Magic Bytes (JPEG, PNG, WebP, GIF, MP4, MOV, WebM, MKV)',
          'Xóa metadata AI ở mức byte không nén lại (EXIF, XMP, C2PA/JUMBF, AIGC JSON, PNG tEXt/iTXt/zTXt, MP4 uuid/udta/meta, WebM EBML Tags)',
          'Nhận diện dấu vết Google Flow (Veo/Imagen), Pika, MiniMax, Wan, Muse, Kling, Sora, Runway, Midjourney, ComfyUI',
          'Tùy chọn gắn lại EXIF/XMP máy ảnh hoặc điện thoại kèm GPS sau khi làm sạch',
          'Xử lý 100% cục bộ trong trình duyệt qua Web Worker',
        ],
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'VND',
        },
      },
      {
        '@type': 'FAQPage',
        '@id': `${siteUrl}/#faq`,
        inLanguage: 'vi',
        mainEntity: SEO_FAQ_VI.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a,
          },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <MetadataWorkbench />
    </>
  );
}

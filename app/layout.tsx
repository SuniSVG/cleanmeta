
import type { Metadata } from 'next';
import Script from 'next/script';
import localFont from 'next/font/local';

import {
  SEO_DESCRIPTION,
  SEO_KEYWORDS,
  SEO_TITLE,
  SITE_NAME,
  SONNESTRA_URL,
  getSiteUrl,
} from '@/lib/seo';

import './globals.css';

// Local fonts: không phụ thuộc Google Fonts khi Netlify build
const plusJakarta = localFont({
  src: './fonts/PlusJakartaSans-Variable.woff2',
  variable: '--font-display-custom',
  display: 'swap',
  weight: '400 800',
});

const dmSans = localFont({
  src: './fonts/DMSans-Variable.woff2',
  variable: '--font-sans-custom',
  display: 'swap',
  weight: '400 700',
});

const jetbrainsMono = localFont({
  src: './fonts/JetBrainsMono-Variable.woff2',
  variable: '--font-mono-custom',
  display: 'swap',
  weight: '100 800',
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: SEO_TITLE,
    template: `%s · ${SITE_NAME}`,
  },
  description: SEO_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: SEO_KEYWORDS,
  authors: [{ name: 'CleanMeta Vietnam', url: SONNESTRA_URL }],
  creator: 'CleanMeta Vietnam',
  publisher: 'CleanMeta Vietnam',
  category: 'utilities',
  alternates: {
    canonical: '/',
    languages: {
      'vi-VN': '/',
      'en-US': '/',
      'zh-CN': '/',
      'x-default': '/',
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    title: SEO_TITLE,
    description: SEO_DESCRIPTION,
    siteName: SITE_NAME,
    url: '/',
    type: 'website',
    locale: 'vi_VN',
    alternateLocale: ['en_US', 'zh_CN'],
  },
  twitter: {
    card: 'summary_large_image',
    title: SEO_TITLE,
    description: SEO_DESCRIPTION,
  },
};

const EXT_GUARD_INLINE = `(function(){try{var isExt=function(s){return typeof s==='string'&&(s.indexOf('chrome-extension://')!==-1||s.indexOf('moz-extension://')!==-1);};window.addEventListener('error',function(e){if(e&&(isExt(e.filename)||(e.error&&isExt(e.error.stack)))){e.preventDefault();e.stopImmediatePropagation();}},true);var patch=function(t,fb){var d=Object.getOwnPropertyDescriptor(t,'fetch');if(d&&!d.configurable)return;if(d&&(d.writable||typeof d.set==='function'))return;var g=(d&&typeof d.get==='function'&&d.get)||fb;if(typeof g!=='function')return;var ov=null;Object.defineProperty(t,'fetch',{configurable:true,enumerable:d?d.enumerable:true,get:function(){return ov||g.call(this);},set:function(fn){if(typeof fn==='function')ov=fn;}});};var wd=Object.getOwnPropertyDescriptor(window,'fetch');var pd=typeof Window!=='undefined'&&Window.prototype?Object.getOwnPropertyDescriptor(Window.prototype,'fetch'):undefined;if(pd&&!pd.set&&typeof pd.get==='function'){if(pd.configurable)patch(Window.prototype,pd.get);if(!wd||(!wd.set&&!wd.writable&&wd.configurable))patch(window,pd.get);}else if(wd&&!wd.set&&!wd.writable&&wd.configurable){patch(window,wd.get);}}catch(_){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="vi"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <Script
          id="ext-guard"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: EXT_GUARD_INLINE }}
        />
      </head>

      <body
        className="bg-slate-50 text-slate-900 font-sans antialiased selection:bg-blue-600/15 selection:text-blue-900"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}

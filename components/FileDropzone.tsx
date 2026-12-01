'use client';

import { useState, type DragEvent } from 'react';
import {
  Camera,
  ExternalLink,
  FileImage,
  FileVideo,
  FlaskConical,
  Languages,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import type { ProcessOptions, StripMethod } from '@/lib/metadata/types';
import type { Locale, Translations } from '@/lib/i18n';
import { SONNESTRA_URL } from '@/lib/seo';

interface FileDropzoneProps {
  onFilesAdded: (files: File[]) => void;
  onGenerateSample: (kind: 'jpeg' | 'png' | 'mp4' | 'webm') => void;
  onPickFiles: () => void;
  onOpenCamera: () => void;
  capturePhotoLabel: string;
  options: ProcessOptions;
  onOptionsChange: (next: ProcessOptions) => void;
  isGeneratingSample: string | null;
  locale: Locale;
  onLocaleChange: (next: Locale) => void;
  t: Translations['dropzone'];
}

const LOCALES: Array<{ code: Locale; label: string }> = [
  { code: 'vi', label: 'Tiếng Việt' },
  { code: 'en', label: 'English' },
  { code: 'zh', label: '中文' },
];

export function FileDropzone({
  onFilesAdded,
  onGenerateSample,
  onPickFiles,
  onOpenCamera,
  capturePhotoLabel,
  options,
  onOptionsChange,
  isGeneratingSample,
  locale,
  onLocaleChange,
  t,
}: FileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const dropped = Array.from(e.dataTransfer.files || []);
    if (dropped.length > 0) {
      onFilesAdded(dropped);
    }
  };

  const setMethod = (method: StripMethod) => {
    onOptionsChange({ ...options, method });
  };

  return (
    <section id="workspace" className="space-y-4">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative rounded-xl border transition-colors p-6 sm:p-10 bg-white ${
          isDragging
            ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/15'
            : 'border-slate-200 hover:border-slate-300'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>{t.privacyBadge}</span>
            </div>
            <h1
              className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-900"
              style={{ textWrap: 'balance' }}
            >
              {t.headline}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {t.subtitlePrefix}
              <span className="font-mono text-slate-800">uuid/udta/meta, EBML Tags</span>
              {t.subtitleSuffix}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            {/* Language Switcher */}
            <div className="inline-flex items-center gap-2 self-start sm:self-auto lg:self-end">
              <Languages className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              <div
                role="group"
                aria-label="Language"
                className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg"
              >
                {LOCALES.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => onLocaleChange(item.code)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      locale === item.code
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center lg:justify-end gap-2">
              <button
                type="button"
                onClick={onPickFiles}
                className="inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UploadCloud className="w-4 h-4" aria-hidden="true" />
                <span>{t.ctaButton}</span>
              </button>
              <button
                type="button"
                onClick={onOpenCamera}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Camera className="w-4 h-4 text-slate-600" aria-hidden="true" />
                <span>{capturePhotoLabel}</span>
              </button>
            </div>
            <p className="text-xs text-slate-500 text-center lg:text-right">
              {t.supportedFormats}
            </p>
          </div>
        </div>

        {/* Bottom strip inside dropzone: Quick synthetic sample generator */}
        <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <FlaskConical className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
            <span>{t.samplePrompt}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isGeneratingSample !== null}
              onClick={() => onGenerateSample('jpeg')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileImage className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <span>{isGeneratingSample === 'jpeg' ? t.generating : t.sampleJpeg}</span>
            </button>
            <button
              type="button"
              disabled={isGeneratingSample !== null}
              onClick={() => onGenerateSample('png')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileImage className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <span>{isGeneratingSample === 'png' ? t.generating : t.samplePng}</span>
            </button>
            <button
              type="button"
              disabled={isGeneratingSample !== null}
              onClick={() => onGenerateSample('mp4')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileVideo className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <span>{isGeneratingSample === 'mp4' ? t.generating : t.sampleMp4}</span>
            </button>
            <button
              type="button"
              disabled={isGeneratingSample !== null}
              onClick={() => onGenerateSample('webm')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileVideo className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <span>{isGeneratingSample === 'webm' ? t.generating : t.sampleWebm}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Workspace Processing Options Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-4 py-3 bg-white border border-slate-200 rounded-xl">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-medium text-slate-500">{t.methodLabel}</span>
          <div
            role="radiogroup"
            aria-label={t.methodLabel}
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              role="radio"
              aria-checked={options.method === 'byte-level'}
              onClick={() => setMethod('byte-level')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                options.method === 'byte-level'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.methodByteLevel}
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={options.method === 'canvas'}
              onClick={() => setMethod('canvas')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                options.method === 'canvas'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.methodCanvas}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <label className="inline-flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={options.preserveIcc}
              disabled={options.method === 'canvas'}
              onChange={(e) => onOptionsChange({ ...options, preserveIcc: e.target.checked })}
              className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 disabled:opacity-40"
            />
            <span className={options.method === 'canvas' ? 'text-slate-400' : ''}>
              {t.preserveIcc}
            </span>
          </label>

          <a
            href={SONNESTRA_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-blue-600 transition-colors whitespace-nowrap shrink-0"
          >
            <span>{t.sonnestraLabel}</span>
            <span className="font-medium underline underline-offset-2">{t.sonnestraDomain}</span>
            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}

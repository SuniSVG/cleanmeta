'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, Download, RefreshCw, SlidersHorizontal } from 'lucide-react';
import {
  COLOR_FILTER_PRESETS,
  createDefaultFilterConfig,
  exportCanvasToCleanBlob,
  renderFilteredFrameToCanvas,
  type ColorFilterConfig,
  type FilterPresetId,
} from '@/lib/color-filters';
import type { StudioTranslations } from '@/lib/i18n-studio';
import type { CameraMetadataProfile } from '@/lib/metadata/device-presets';
import { injectCameraMetadataToCleanedBlob } from '@/lib/metadata/exif-xmp-builder';

interface ColorCaptureStudioProps {
  sourceBlob: Blob;
  filename: string;
  isVideo: boolean;
  cameraProfile?: CameraMetadataProfile;
  onAddRecapturedFile: (file: File) => void;
  t: StudioTranslations['studio'];
}

const PRESET_ORDER: FilterPresetId[] = [
  'original',
  'portra',
  'velvia',
  'cinestill',
  'sunset',
  'noir',
  'matte',
  'hdr',
];

export function ColorCaptureStudio({
  sourceBlob,
  filename,
  isVideo,
  cameraProfile,
  onAddRecapturedFile,
  t,
}: ColorCaptureStudioProps) {
  const [config, setConfig] = useState<ColorFilterConfig>(() => createDefaultFilterConfig());
  const [compareBefore, setCompareBefore] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [sourceSize, setSourceSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceImageRef = useRef<HTMLImageElement | null>(null);
  const sourceVideoCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Load source image or video keyframe into ref inside async media callbacks
  useEffect(() => {
    let cancelled = false;
    const url = URL.createObjectURL(sourceBlob);
    sourceImageRef.current = null;
    sourceVideoCanvasRef.current = null;

    if (isVideo) {
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.onloadeddata = () => {
        if (cancelled) return;
        const w = video.videoWidth;
        const h = video.videoHeight;
        if (w > 0 && h > 0) {
          const frameCanvas = document.createElement('canvas');
          frameCanvas.width = w;
          frameCanvas.height = h;
          const ctx = frameCanvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, w, h);
            sourceVideoCanvasRef.current = frameCanvas;
            setSourceSize({ w, h });
          }
        }
      };
      video.src = url;
    } else {
      const img = new Image();
      img.onload = () => {
        if (cancelled) return;
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        sourceImageRef.current = img;
        setSourceSize({ w, h });
      };
      img.src = url;
    }

    return () => {
      cancelled = true;
      URL.revokeObjectURL(url);
    };
  }, [sourceBlob, isVideo]);

  // Re-render preview canvas whenever filter config, compare toggle, or loaded media updates
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    const src = isVideo ? sourceVideoCanvasRef.current : sourceImageRef.current;
    const { w, h } = sourceSize;
    if (!canvas || !src || w <= 0 || h <= 0) return;

    const effectiveConfig = compareBefore ? createDefaultFilterConfig() : config;
    renderFilteredFrameToCanvas(src, w, h, canvas, effectiveConfig, 780);
  }, [config, compareBefore, isVideo, sourceSize]);

  const applyPreset = (presetId: FilterPresetId) => {
    const p = COLOR_FILTER_PRESETS[presetId];
    setConfig((prev) => ({
      ...prev,
      preset: presetId,
      brightness: p.brightness,
      contrast: p.contrast,
      saturation: p.saturation,
      warmth: p.warmth,
      vignette: p.vignette,
      grain: p.grain,
    }));
  };

  const renderFullCleanFile = async (): Promise<{ blob: Blob; outName: string } | null> => {
    const src = isVideo ? sourceVideoCanvasRef.current : sourceImageRef.current;
    const { w, h } = sourceSize;
    if (!src || w <= 0 || h <= 0) return null;

    const fullCanvas = document.createElement('canvas');
    renderFilteredFrameToCanvas(src, w, h, fullCanvas, config);
    const rawBlob = await exportCanvasToCleanBlob(fullCanvas, config.outputFormat, config.quality);

    let finalBlob = rawBlob;
    const fmt =
      config.outputFormat === 'image/jpeg'
        ? 'jpeg'
        : config.outputFormat === 'image/webp'
          ? 'webp'
          : 'png';

    if (cameraProfile?.enabled) {
      const res = await injectCameraMetadataToCleanedBlob(
        rawBlob,
        fmt,
        config.outputFormat,
        cameraProfile
      );
      finalBlob = res.finalBlob;
    }

    const ext = fmt === 'jpeg' ? 'jpg' : fmt;
    const dot = filename.lastIndexOf('.');
    const baseName = dot > 0 ? filename.slice(0, dot) : filename;
    const outName = `${baseName}_${config.preset}_recaptured.${ext}`;
    return { blob: finalBlob, outName };
  };

  const handleRecaptureToQueue = async () => {
    setIsExporting(true);
    try {
      const rendered = await renderFullCleanFile();
      if (!rendered) return;
      const newFile = new File([rendered.blob], rendered.outName, {
        type: config.outputFormat,
        lastModified: Date.now(),
      });
      onAddRecapturedFile(newFile);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadFiltered = async () => {
    setIsExporting(true);
    try {
      const rendered = await renderFullCleanFile();
      if (!rendered) return;
      const url = URL.createObjectURL(rendered.blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = rendered.outName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div>
          <p className="text-sm font-semibold text-slate-900">{t.title}</p>
          <p className="text-xs text-slate-500 mt-0.5">{t.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => applyPreset('original')}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-50 border border-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.resetBtn}</span>
        </button>
      </div>

      {isVideo && (
        <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2">
          {t.videoFrameNote}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Live Canvas Preview */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-600 tabular-nums">
              {sourceSize.w > 0 ? `${sourceSize.w} × ${sourceSize.h} px` : '—'}
            </span>
            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setCompareBefore(false)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  !compareBefore ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {t.compareToggleAfter}
              </button>
              <button
                type="button"
                onClick={() => setCompareBefore(true)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  compareBefore ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {t.compareToggleBefore}
              </button>
            </div>
          </div>

          <div className="bg-slate-100 border border-slate-200 rounded-lg p-3 flex items-center justify-center min-h-[260px] max-h-[420px] overflow-hidden">
            <canvas
              ref={previewCanvasRef}
              className="max-w-full max-h-[380px] object-contain rounded"
            />
          </div>

          <p className="text-xs text-slate-500">
            {cameraProfile?.enabled ? t.cameraProfileHintOn : t.cameraProfileHintOff}
          </p>
        </div>

        {/* Right Controls: Presets + Sliders + Export */}
        <div className="lg:col-span-5 space-y-4">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-700 block">{t.presetLabel}</span>
            <div className="grid grid-cols-2 gap-1.5">
              {PRESET_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => applyPreset(id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border text-left transition-colors truncate cursor-pointer ${
                    config.preset === id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {t.presets[id]}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <SliderRow
              label={t.brightness}
              value={config.brightness}
              min={-40}
              max={40}
              onChange={(v) => setConfig((c) => ({ ...c, brightness: v }))}
            />
            <SliderRow
              label={t.contrast}
              value={config.contrast}
              min={-40}
              max={40}
              onChange={(v) => setConfig((c) => ({ ...c, contrast: v }))}
            />
            <SliderRow
              label={t.saturation}
              value={config.saturation}
              min={-100}
              max={60}
              onChange={(v) => setConfig((c) => ({ ...c, saturation: v }))}
            />
            <SliderRow
              label={t.warmth}
              value={config.warmth}
              min={-40}
              max={40}
              onChange={(v) => setConfig((c) => ({ ...c, warmth: v }))}
            />
            <SliderRow
              label={t.vignette}
              value={config.vignette}
              min={0}
              max={60}
              suffix="%"
              onChange={(v) => setConfig((c) => ({ ...c, vignette: v }))}
            />
            <SliderRow
              label={t.grain}
              value={config.grain}
              min={0}
              max={40}
              suffix="%"
              onChange={(v) => setConfig((c) => ({ ...c, grain: v }))}
            />
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                <span>{t.outputFormat}</span>
              </span>
              <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md">
                {(['image/jpeg', 'image/png', 'image/webp'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, outputFormat: fmt }))}
                    className={`px-2 py-1 text-xs font-mono font-medium rounded transition-colors cursor-pointer ${
                      config.outputFormat === fmt
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    {fmt.split('/')[1].toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={isExporting}
                onClick={handleRecaptureToQueue}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isExporting ? t.processing : t.recaptureToQueueBtn}</span>
              </button>
              <button
                type="button"
                disabled={isExporting}
                onClick={handleDownloadFiltered}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.downloadBtn}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  suffix = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  suffix?: string;
  onChange: (next: number) => void;
}) {
  return (
    <label className="block space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-600">{label}</span>
        <span className="font-mono font-medium text-slate-900 tabular-nums">
          {value > 0 && min < 0 ? `+${value}` : value}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-blue-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
      />
    </label>
  );
}

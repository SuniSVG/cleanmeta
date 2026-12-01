'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, Check, RefreshCw, SwitchCamera, X } from 'lucide-react';
import {
  COLOR_FILTER_PRESETS,
  createDefaultFilterConfig,
  exportCanvasToCleanBlob,
  renderFilteredFrameToCanvas,
  type ColorFilterConfig,
  type FilterPresetId,
} from '@/lib/color-filters';
import type { StudioTranslations } from '@/lib/i18n-studio';

interface WebcamCaptureModalProps {
  open: boolean;
  onClose: () => void;
  onCaptureFile: (file: File) => void;
  t: StudioTranslations['cameraModal'];
  presetsT: StudioTranslations['studio']['presets'];
}

const CAMERA_PRESETS: FilterPresetId[] = [
  'original',
  'portra',
  'velvia',
  'cinestill',
  'sunset',
  'noir',
];

export function WebcamCaptureModal({
  open,
  onClose,
  onCaptureFile,
  t,
  presetsT,
}: WebcamCaptureModalProps) {
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [filterConfig, setFilterConfig] = useState<ColorFilterConfig>(() =>
    createDefaultFilterConfig()
  );
  const [capturedFile, setCapturedFile] = useState<File | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isStreamReady, setIsStreamReady] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const capturedImgRef = useRef<HTMLImageElement | null>(null);
  const filterRef = useRef(filterConfig);

  useEffect(() => {
    filterRef.current = filterConfig;
  }, [filterConfig]);

  // Manage camera stream lifecycle cleanly
  useEffect(() => {
    if (!open || capturedFile) return;

    let cancelled = false;
    let stream: MediaStream | null = null;
    let rafId = 0;

    const startCamera = async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          if (!cancelled) setCameraError(t.errorNoDevice);
          return;
        }
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode,
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
          if (!cancelled) {
            setCameraError(null);
            setIsStreamReady(true);
          }

          const tick = () => {
            if (cancelled) return;
            const canvas = previewCanvasRef.current;
            if (canvas && video.readyState >= 2 && video.videoWidth > 0) {
              renderFilteredFrameToCanvas(
                video,
                video.videoWidth,
                video.videoHeight,
                canvas,
                filterRef.current,
                840
              );
            }
            rafId = requestAnimationFrame(tick);
          };
          rafId = requestAnimationFrame(tick);
        }
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : '';
        if (msg.toLowerCase().includes('notfound') || msg.toLowerCase().includes('device')) {
          setCameraError(t.errorNoDevice);
        } else {
          setCameraError(t.errorPermission);
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      setIsStreamReady(false);
      if (stream) {
        stream.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, [open, facingMode, capturedFile, t.errorNoDevice, t.errorPermission]);

  // Bind captured File object URL to <img> via ref
  useEffect(() => {
    if (!capturedFile || !capturedImgRef.current) return;
    const url = URL.createObjectURL(capturedFile);
    capturedImgRef.current.src = url;
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [capturedFile]);

  if (!open) return null;

  const handleSelectPreset = (presetId: FilterPresetId) => {
    const p = COLOR_FILTER_PRESETS[presetId];
    setFilterConfig((prev) => ({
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

  const handleCapture = async () => {
    const video = videoRef.current;
    if (!video || video.videoWidth <= 0) return;

    const fullCanvas = document.createElement('canvas');
    renderFilteredFrameToCanvas(
      video,
      video.videoWidth,
      video.videoHeight,
      fullCanvas,
      filterConfig
    );
    const blob = await exportCanvasToCleanBlob(fullCanvas, 'image/jpeg', 0.94);
    const file = new File([blob], `camera_capture_${Date.now()}.jpg`, {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });
    setCapturedFile(file);
  };

  const handleUsePhoto = () => {
    if (!capturedFile) return;
    onCaptureFile(capturedFile);
    setCapturedFile(null);
    onClose();
  };

  const handleClose = () => {
    setCapturedFile(null);
    setCameraError(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="webcam-modal-title"
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full overflow-hidden shadow-xl">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="webcam-modal-title" className="text-base font-display font-bold text-slate-900">
              {t.title}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label={t.closeBtn}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="relative bg-slate-900 rounded-lg overflow-hidden aspect-video flex items-center justify-center">
            <video ref={videoRef} playsInline muted className="hidden" />
            {cameraError ? (
              <div className="p-6 text-center text-xs sm:text-sm text-red-200 max-w-md">
                {cameraError}
              </div>
            ) : capturedFile ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                ref={capturedImgRef}
                alt={t.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            ) : (
              <>
                <canvas ref={previewCanvasRef} className="w-full h-full object-contain" />
                {!isStreamReady && (
                  <span className="absolute text-xs text-slate-300">{t.requesting}</span>
                )}
              </>
            )}
          </div>

          {!capturedFile && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600">{t.filterLabel}</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {CAMERA_PRESETS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectPreset(id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      filterConfig.preset === id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {presetsT[id]}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            {!capturedFile ? (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <SwitchCamera className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.switchCamera}</span>
                </button>
                <button
                  type="button"
                  disabled={!isStreamReady || Boolean(cameraError)}
                  onClick={handleCapture}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4" aria-hidden="true" />
                  <span>{t.captureBtn}</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setCapturedFile(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.retakeBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleUsePhoto}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>{t.usePhotoBtn}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

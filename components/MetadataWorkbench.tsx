'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { motion } from 'motion/react';
import { ExternalLink } from 'lucide-react';
import { TopBar } from './TopBar';
import { FileDropzone } from './FileDropzone';
import { CameraProfilePanel } from './CameraProfilePanel';
import { ForensicWorkspace, type ProcessedFileItem } from './ForensicWorkspace';
import { ReferenceSections } from './ReferenceSections';
import { WebcamCaptureModal } from './WebcamCaptureModal';
import { TRANSLATIONS, type Locale } from '@/lib/i18n';
import { STUDIO_TRANSLATIONS } from '@/lib/i18n-studio';
import { SONNESTRA_URL } from '@/lib/seo';
import {
  generateSampleJpegFile,
  generateSampleMp4File,
  generateSamplePngFile,
  generateSampleWebmFile,
} from '@/lib/metadata/sample-generator';
import {
  createDefaultCameraProfile,
  type CameraMetadataProfile,
} from '@/lib/metadata/device-presets';
import {
  analyzeVideoFrameOnMainThread,
  stripImageViaMainCanvas,
} from '@/lib/metadata/main-canvas';
import { buildAiDetectionReport } from '@/lib/metadata/ai-detector';
import { injectCameraMetadataToCleanedBlob } from '@/lib/metadata/exif-xmp-builder';
import { parseExifTagsSafe } from '@/lib/metadata/exifr-helper';
import type { ProcessOptions, ProcessReport, WorkerResponse } from '@/lib/metadata/types';

const LOCALE_STORAGE_KEY = 'cleanmeta_locale';
const LOCALE_EVENT = 'cleanmeta-locale';

function subscribeLocale(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(LOCALE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(LOCALE_EVENT, callback);
  };
}

function getLocaleSnapshot(): Locale {
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (raw === 'vi' || raw === 'en' || raw === 'zh') return raw;
  } catch {
    // localStorage unavailable
  }
  return 'vi';
}

function getServerLocaleSnapshot(): Locale {
  return 'vi';
}

export function MetadataWorkbench() {
  const locale = useSyncExternalStore(
    subscribeLocale,
    getLocaleSnapshot,
    getServerLocaleSnapshot
  );
  const t = TRANSLATIONS[locale];
  const studioT = STUDIO_TRANSLATIONS[locale];

  const handleLocaleChange = useCallback((next: Locale) => {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
      window.dispatchEvent(new Event(LOCALE_EVENT));
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t.docTitle;
  }, [locale, t.docTitle]);

  const [items, setItems] = useState<ProcessedFileItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [options, setOptions] = useState<ProcessOptions>(() => ({
    method: 'byte-level',
    preserveIcc: true,
    cameraProfile: createDefaultCameraProfile(),
  }));
  const [isGeneratingSample, setIsGeneratingSample] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const itemsRef = useRef<ProcessedFileItem[]>([]);
  const optionsRef = useRef<ProcessOptions>(options);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  const dispatchToWorker = useCallback((id: string, file: File, opts: ProcessOptions) => {
    const worker = workerRef.current;
    if (!worker) return;
    worker.postMessage({ id, file, options: opts });
  }, []);

  useEffect(() => {
    const worker = new Worker(new URL('../workers/metadata.worker.ts', import.meta.url));
    workerRef.current = worker;

    worker.onmessage = async (event: MessageEvent<WorkerResponse>) => {
      const msg = event.data;

      if (msg.status === 'progress') {
        setItems((prev) =>
          prev.map((it) =>
            it.id === msg.id
              ? {
                  ...it,
                  status: 'processing',
                  progressStage: msg.stage,
                  progressPercent: msg.percent,
                }
              : it
          )
        );
        return;
      }

      if (msg.status === 'done') {
        const isVideo =
          msg.report.format === 'mp4' ||
          msg.report.format === 'mov' ||
          msg.report.format === 'webm' ||
          msg.report.format === 'mkv';

        setItems((prev) =>
          prev.map((it) =>
            it.id === msg.id
              ? {
                  ...it,
                  status: 'done',
                  progressStage: 'Hoàn tất',
                  progressPercent: 100,
                  cleanedBlob: msg.cleanedBlob,
                  report: msg.report,
                }
              : it
          )
        );

        // Enrich video AI detection report with keyframe pixel/geometry forensics
        if (isVideo) {
          const targetItem = itemsRef.current.find((i) => i.id === msg.id);
          const sourceBlob = targetItem?.file ?? msg.cleanedBlob;
          analyzeVideoFrameOnMainThread(sourceBlob).then((pixelMetrics) => {
            if (!pixelMetrics) return;
            const enriched = buildAiDetectionReport({
              format: msg.report.format,
              exifTags: msg.report.exifTags,
              aiHits: msg.report.aiHits,
              aiPlatforms: msg.report.aiPlatforms,
              structuredPrompts: msg.report.structuredPrompts,
              segments: msg.report.segmentsBefore,
              pixelMetrics,
              warnings: msg.report.warnings,
            });
            setItems((prev) =>
              prev.map((it) =>
                it.id === msg.id && it.report
                  ? { ...it, report: { ...it.report, aiDetection: enriched } }
                  : it
              )
            );
          });
        }
        return;
      }

      if (msg.status === 'needs-main-canvas') {
        const targetItem = itemsRef.current.find((i) => i.id === msg.id);
        if (!targetItem) return;
        try {
          const { blob, targetMime, pixelMetrics } = await stripImageViaMainCanvas(
            targetItem.file,
            msg.format
          );
          const camProf = optionsRef.current.cameraProfile;
          let finalBlob = blob;
          let injected = false;
          const extraWarnings = [...msg.warnings];
          if (camProf?.enabled) {
            const outFmt =
              targetMime === 'image/jpeg' ? 'jpeg' : targetMime === 'image/webp' ? 'webp' : 'png';
            const inj = await injectCameraMetadataToCleanedBlob(blob, outFmt, targetMime, camProf);
            finalBlob = inj.finalBlob;
            injected = inj.injected;
            if (inj.note) extraWarnings.push(inj.note);
          }
          const exifTagsAfter = injected ? await parseExifTagsSafe(finalBlob) : [];
          const warnings = [
            ...extraWarnings,
            `Đã vẽ lại ảnh qua HTMLCanvasElement trên luồng chính và xuất ra ${targetMime.split('/')[1].toUpperCase()} sạch metadata gốc.`,
          ];
          const aiDetection = buildAiDetectionReport({
            format: msg.format,
            exifTags: msg.exifTags,
            aiHits: msg.aiHits,
            aiPlatforms: msg.aiPlatforms,
            structuredPrompts: msg.structuredPrompts,
            segments: msg.segmentsBefore,
            pixelMetrics,
            warnings,
          });
          const report: ProcessReport = {
            format: msg.format,
            formatLabel: msg.format.toUpperCase(),
            mimeType: targetMime,
            magicSignatureHex: msg.magicSignatureHex,
            extensionMismatch: msg.extensionMismatch,
            strategyUsed: 'canvas-fallback',
            originalSize: targetItem.file.size,
            cleanedSize: finalBlob.size,
            bytesRemoved: Math.max(0, targetItem.file.size - blob.size),
            metadataBytesFound: msg.segmentsBefore
              .filter((s) => s.action === 'removed')
              .reduce((acc, s) => acc + s.size, 0),
            segmentsBefore: msg.segmentsBefore,
            aiHits: msg.aiHits,
            aiPlatforms: msg.aiPlatforms,
            aiDetection,
            structuredPrompts: msg.structuredPrompts,
            exifTags: msg.exifTags,
            largeVideoWarning: false,
            verification: {
              cleanBytesCount: finalBlob.size,
              remainingMetadataSegments: 0,
              remainingAiKeywords: [],
              segmentsAfter: [],
              exifTagsAfter,
              cameraInjected: injected,
              verifiedClean: true,
            },
            warnings,
          };
          setItems((prev) =>
            prev.map((it) =>
              it.id === msg.id
                ? {
                    ...it,
                    status: 'done',
                    progressStage: 'Hoàn tất',
                    progressPercent: 100,
                    cleanedBlob: finalBlob,
                    report,
                  }
                : it
            )
          );
        } catch (err) {
          setItems((prev) =>
            prev.map((it) =>
              it.id === msg.id
                ? {
                    ...it,
                    status: 'error',
                    error:
                      err instanceof Error
                        ? err.message
                        : 'Không thể giải mã tệp ảnh bằng Canvas.',
                  }
                : it
            )
          );
        }
        return;
      }

      if (msg.status === 'error') {
        setItems((prev) =>
          prev.map((it) =>
            it.id === msg.id
              ? {
                  ...it,
                  status: 'error',
                  error: msg.error,
                }
              : it
          )
        );
      }
    };

    const handleExtensionError = (ev: ErrorEvent) => {
      if (
        ev.filename &&
        (ev.filename.startsWith('chrome-extension://') || ev.filename.startsWith('moz-extension://'))
      ) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
      }
    };
    window.addEventListener('error', handleExtensionError, true);

    return () => {
      window.removeEventListener('error', handleExtensionError, true);
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  const handleFilesAdded = useCallback(
    (files: File[]) => {
      if (files.length === 0) return;
      const newItems: ProcessedFileItem[] = files.map((file) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        file,
        status: 'queued',
        progressStage: t.workspace.waiting,
        progressPercent: 5,
      }));

      setItems((prev) => [...newItems, ...prev]);
      setSelectedId((curr) => curr ?? newItems[0].id);

      // Select the first newly added file for immediate feedback
      setSelectedId(newItems[0].id);

      for (const item of newItems) {
        dispatchToWorker(item.id, item.file, optionsRef.current);
      }
    },
    [dispatchToWorker, t.workspace.waiting]
  );

  const reprocessExisting = useCallback(
    (nextOpts: ProcessOptions) => {
      const existing = itemsRef.current;
      if (existing.length > 0) {
        setItems((prev) =>
          prev.map((it) => ({
            ...it,
            status: 'queued',
            progressStage: t.workspace.waiting,
            progressPercent: 5,
            error: undefined,
          }))
        );
        for (const item of existing) {
          dispatchToWorker(item.id, item.file, nextOpts);
        }
      }
    },
    [dispatchToWorker, t.workspace.waiting]
  );

  const handleOptionsChange = useCallback(
    (next: ProcessOptions) => {
      const merged = { ...next, cameraProfile: optionsRef.current.cameraProfile };
      setOptions(merged);
      reprocessExisting(merged);
    },
    [reprocessExisting]
  );

  const handleCameraProfileChange = useCallback(
    (nextProfile: CameraMetadataProfile, immediateReprocess: boolean) => {
      const merged = { ...optionsRef.current, cameraProfile: nextProfile };
      setOptions(merged);
      if (immediateReprocess) {
        reprocessExisting(merged);
      }
    },
    [reprocessExisting]
  );

  const handleGenerateSample = async (kind: 'jpeg' | 'png' | 'mp4' | 'webm') => {
    setIsGeneratingSample(kind);
    try {
      let file: File;
      if (kind === 'jpeg') {
        file = await generateSampleJpegFile();
      } else if (kind === 'png') {
        file = await generateSamplePngFile();
      } else if (kind === 'mp4') {
        file = generateSampleMp4File();
      } else {
        file = generateSampleWebmFile();
      }
      handleFilesAdded([file]);
    } finally {
      setIsGeneratingSample(null);
    }
  };

  const handlePickFiles = () => {
    fileInputRef.current?.click();
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => {
      const next = prev.filter((it) => it.id !== id);
      if (selectedId === id) {
        setSelectedId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleClearAll = () => {
    setItems([]);
    setSelectedId(null);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar onPickFiles={handlePickFiles} t={t.nav} />

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,video/mp4,video/quicktime,video/webm,video/x-matroska,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif,.avif,.mp4,.mov,.webm,.mkv"
        className="hidden"
        onChange={(e) => {
          const picked = Array.from(e.target.files || []);
          if (picked.length > 0) handleFilesAdded(picked);
          e.target.value = '';
        }}
      />

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-8 py-8 space-y-8">
        <FileDropzone
          onFilesAdded={handleFilesAdded}
          onGenerateSample={handleGenerateSample}
          onPickFiles={handlePickFiles}
          onOpenCamera={() => setIsCameraOpen(true)}
          capturePhotoLabel={studioT.capturePhotoBtn}
          options={options}
          onOptionsChange={handleOptionsChange}
          isGeneratingSample={isGeneratingSample}
          locale={locale}
          onLocaleChange={handleLocaleChange}
          t={t.dropzone}
        />

        <CameraProfilePanel
          profile={options.cameraProfile ?? createDefaultCameraProfile()}
          onChange={handleCameraProfileChange}
          hasQueuedFiles={items.length > 0}
          onApplyToQueue={() => reprocessExisting(options)}
          t={t.camera}
        />

        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        >
          <ForensicWorkspace
            items={items}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onRemoveItem={handleRemoveItem}
            onClearAll={handleClearAll}
            t={t.workspace}
            studioT={studioT}
            cameraProfile={options.cameraProfile}
            onAddRecapturedFile={(file) => handleFilesAdded([file])}
          />
        </motion.div>

        <ReferenceSections t={t.refs} />
      </main>

      <WebcamCaptureModal
        open={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCaptureFile={(file) => handleFilesAdded([file])}
        t={studioT.cameraModal}
        presetsT={studioT.studio.presets}
      />

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>{t.footer.left}</span>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-2 gap-y-1">
            <a
              href={SONNESTRA_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-slate-600 hover:text-blue-600 transition-colors"
            >
              <span>{t.footer.partnerLabel}</span>
              <span className="font-medium underline underline-offset-2">sonnestra.io.vn</span>
              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
            </a>
            <span aria-hidden="true">·</span>
            <span>{t.footer.right}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

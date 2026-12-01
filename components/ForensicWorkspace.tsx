'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cpu,
  Download,
  Eye,
  FileCheck2,
  FileCode2,
  FileSearch,
  Layers,
  Loader2,
  Palette,
  ScanSearch,
  ShieldAlert,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import JSZip from 'jszip';
import type { MetadataSegment, ProcessReport } from '@/lib/metadata/types';
import type { CameraMetadataProfile } from '@/lib/metadata/device-presets';
import type { Translations } from '@/lib/i18n';
import type { StudioTranslations } from '@/lib/i18n-studio';
import { ColorCaptureStudio } from './ColorCaptureStudio';
import {
  formatBytes,
  formatHexOffset,
  formatReductionPercent,
  getCleanedFilename,
} from '@/lib/format-utils';

export interface ProcessedFileItem {
  id: string;
  file: File;
  status: 'queued' | 'processing' | 'done' | 'error';
  progressStage: string;
  progressPercent: number;
  cleanedBlob?: Blob;
  report?: ProcessReport;
  error?: string;
}

interface ForensicWorkspaceProps {
  items: ProcessedFileItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
  t: Translations['workspace'];
  studioT: StudioTranslations;
  cameraProfile?: CameraMetadataProfile;
  onAddRecapturedFile: (file: File) => void;
}

type InspectorTab = 'segments' | 'detector' | 'studio' | 'prompts' | 'exif' | 'verify';

function isVideoFormat(format: ProcessReport['format']): boolean {
  return format === 'mp4' || format === 'mov' || format === 'webm' || format === 'mkv';
}

function ActionLabel({
  action,
  t,
}: {
  action: MetadataSegment['action'];
  t: Translations['workspace'];
}) {
  if (action === 'removed') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{t.actionRemoved}</span>
      </span>
    );
  }
  if (action === 'zeroed') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 whitespace-nowrap">
        <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{t.actionZeroed}</span>
      </span>
    );
  }
  if (action === 'modified') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 whitespace-nowrap">
        <FileCheck2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{t.actionModified}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 whitespace-nowrap">
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{t.actionKept}</span>
    </span>
  );
}

export function ForensicWorkspace({
  items,
  selectedId,
  onSelect,
  onRemoveItem,
  onClearAll,
  t,
  studioT,
  cameraProfile,
  onAddRecapturedFile,
}: ForensicWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>('segments');
  const [expandedSegmentIds, setExpandedSegmentIds] = useState<Record<string, boolean>>({});
  const [previewMode, setPreviewMode] = useState<'after' | 'before'>('after');
  const [showPreview, setShowPreview] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [segmentFilter, setSegmentFilter] = useState<'all' | 'removed' | 'kept'>('all');

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedId) ?? items[0] ?? null,
    [items, selectedId]
  );

  const report = selectedItem?.report;

  const filteredSegments = useMemo(() => {
    if (!report) return [];
    if (segmentFilter === 'removed') {
      return report.segmentsBefore.filter(
        (s) => s.action === 'removed' || s.action === 'zeroed' || s.action === 'modified'
      );
    }
    if (segmentFilter === 'kept') {
      return report.segmentsBefore.filter((s) => s.action === 'kept');
    }
    return report.segmentsBefore;
  }, [report, segmentFilter]);

  const handleDownloadSingle = (item: ProcessedFileItem) => {
    if (!item.cleanedBlob || !item.report) return;
    const url = URL.createObjectURL(item.cleanedBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = getCleanedFilename(item.file.name, item.report.mimeType, item.report.format);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadAllZip = async () => {
    const doneItems = items.filter((i) => i.status === 'done' && i.cleanedBlob && i.report);
    if (doneItems.length === 0) return;

    setIsZipping(true);
    try {
      const zip = new JSZip();
      const usedNames = new Set<string>();
      for (const item of doneItems) {
        if (!item.cleanedBlob || !item.report) continue;
        let outName = getCleanedFilename(item.file.name, item.report.mimeType, item.report.format);
        let counter = 1;
        while (usedNames.has(outName)) {
          const dot = outName.lastIndexOf('.');
          outName =
            dot > 0
              ? `${outName.slice(0, dot)}_${counter}${outName.slice(dot)}`
              : `${outName}_${counter}`;
          counter++;
        }
        usedNames.add(outName);
        zip.file(outName, item.cleanedBlob);
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `cleanmeta_batch_${doneItems.length}_files.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setIsZipping(false);
    }
  };

  const toggleExpandSegment = (segId: string) => {
    setExpandedSegmentIds((prev) => ({ ...prev, [segId]: !prev[segId] }));
  };

  if (items.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <FileSearch className="w-8 h-8 text-slate-400 mx-auto mb-3" aria-hidden="true" />
        <p className="text-sm font-medium text-slate-900">{t.emptyTitle}</p>
        <p className="text-xs text-slate-500 mt-1 max-w-lg mx-auto">{t.emptyDesc}</p>
      </div>
    );
  }

  const doneCount = items.filter((i) => i.status === 'done').length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Queue Rail */}
      <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="text-xs font-semibold text-slate-700 tabular-nums">
            {t.queueTitle} ({items.length})
          </div>
          <div className="flex items-center gap-2">
            {doneCount > 1 && (
              <button
                type="button"
                disabled={isZipping}
                onClick={handleDownloadAllZip}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isZipping ? t.zipping : t.downloadZip}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.clearAll}</span>
            </button>
          </div>
        </div>

        <ul className="divide-y divide-slate-100 max-h-[580px] overflow-y-auto">
          {items.map((item) => {
            const isSelected = selectedItem?.id === item.id;
            const aiCount = item.report?.aiHits.length ?? 0;
            const platNames = item.report?.aiPlatforms.map((p) => p.platform.split(' ')[0]).slice(0, 2);

            return (
              <li key={item.id}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelect(item.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelect(item.id);
                    }
                  }}
                  className={`w-full text-left px-4 py-3 transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                    isSelected ? 'bg-slate-100/80' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm font-medium text-slate-900 truncate">{item.file.name}</p>

                    {item.status === 'processing' || item.status === 'queued' ? (
                      <div className="flex items-center gap-1.5 text-xs text-blue-700">
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.progressStage || t.waiting}</span>
                      </div>
                    ) : item.status === 'error' ? (
                      <p className="text-xs text-red-700 truncate">{item.error}</p>
                    ) : item.report ? (
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 tabular-nums">
                        <span className="font-mono uppercase text-slate-700">{item.report.format}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatBytes(item.report.originalSize)}</span>
                        <span aria-hidden="true">→</span>
                        <span className="font-medium text-slate-800">
                          {formatBytes(item.report.cleanedSize)}
                        </span>
                        {platNames && platNames.length > 0 ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-amber-700 truncate">
                              {platNames.join(', ')}
                            </span>
                          </>
                        ) : aiCount > 0 ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-amber-700">
                              {aiCount} {t.aiDetectedShort}
                            </span>
                          </>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    aria-label={item.file.name}
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveItem(item.id);
                    }}
                    className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors shrink-0 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* Right Detail Inspector */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
        {!selectedItem ? null : selectedItem.status === 'processing' || selectedItem.status === 'queued' ? (
          <div className="p-10 text-center space-y-3">
            <Loader2 className="w-6 h-6 text-blue-600 animate-spin mx-auto" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-900">{selectedItem.progressStage}</p>
            <div className="max-w-xs mx-auto h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-150"
                style={{ width: `${selectedItem.progressPercent}%` }}
              />
            </div>
          </div>
        ) : selectedItem.status === 'error' ? (
          <div className="p-8 space-y-2">
            <div className="flex items-center gap-2 text-red-700 font-semibold text-sm">
              <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.cannotProcess}</span>
            </div>
            <p className="text-sm text-slate-600">{selectedItem.error}</p>
          </div>
        ) : report ? (
          <div>
            {/* Detail Header */}
            <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <h2 className="text-base sm:text-lg font-display font-bold text-slate-900 truncate">
                  {selectedItem.file.name}
                </h2>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span>{report.formatLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-700">Magic: {report.magicSignatureHex}</span>
                  <span aria-hidden="true">·</span>
                  <span>{t.strategies[report.strategyUsed]}</span>
                  {report.aiDetection && (
                    <>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('detector')}
                        className={`font-medium underline underline-offset-2 cursor-pointer ${
                          report.aiDetection.verdict === 'confirmed-ai' ||
                          report.aiDetection.verdict === 'likely-ai'
                            ? 'text-amber-700 hover:text-amber-900'
                            : report.aiDetection.verdict === 'likely-authentic'
                              ? 'text-emerald-700 hover:text-emerald-900'
                              : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {studioT.detector.badgeLabel}:{' '}
                        {studioT.detector.verdicts[report.aiDetection.verdict].label}
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowPreview((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{showPreview ? t.hidePreview : t.showPreview}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadSingle(selectedItem)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.downloadClean}</span>
                </button>
              </div>
            </div>

            {/* 4-column Quantitative Before / After Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-b border-slate-200 bg-slate-50/50">
              <div className="p-4">
                <p className="text-xs text-slate-500">{t.origSize}</p>
                <p className="text-base font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                  {formatBytes(report.originalSize)}
                </p>
              </div>
              <div className="p-4">
                <p className="text-xs text-slate-500">{t.cleanSize}</p>
                <p className="text-base font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                  {formatBytes(report.cleanedSize)}
                </p>
              </div>
              <div className="p-4">
                <p className="text-xs text-slate-500">{t.metaRemoved}</p>
                <p className="text-base font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                  {isVideoFormat(report.format)
                    ? `${formatBytes(report.metadataBytesFound)} (${t.zeroedTag})`
                    : `${formatBytes(report.bytesRemoved)} (${formatReductionPercent(report.originalSize, report.cleanedSize)})`}
                </p>
              </div>
              <div className="p-4">
                <p className="text-xs text-slate-500">{t.verifyStatus}</p>
                <div className="mt-1 flex items-center gap-1.5">
                  {report.verification.verifiedClean ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                      <span className="text-xs font-semibold text-emerald-700">
                        {report.verification.cameraInjected
                          ? t.verifiedWithCamera
                          : t.verifiedClean}
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                      <span className="text-xs font-semibold text-amber-700">
                        {t.remainingItems(report.verification.remainingMetadataSegments)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Warnings if any */}
            {report.warnings.length > 0 && (
              <div className="px-5 py-3 bg-amber-50/60 border-b border-amber-200/70 space-y-1">
                {report.warnings.map((w, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs text-amber-900">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            {/* AI Platform Fingerprints Section */}
            {report.aiPlatforms.length > 0 && (
              <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    <Cpu className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
                    <span>{t.platformsTitle(report.aiPlatforms.length)}</span>
                  </div>
                  <span className="text-xs font-medium text-emerald-700">
                    {report.verification.verifiedClean ? t.platformsClean : t.platformsCheck}
                  </span>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-lg bg-white">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500 font-medium">
                        <th className="py-2 px-3">{t.colPlatform}</th>
                        <th className="py-2 px-3">{t.colStandard}</th>
                        <th className="py-2 px-3">{t.colMarkers}</th>
                        <th className="py-2 px-3">{t.colLocation}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.aiPlatforms.map((plat) => (
                        <tr key={plat.platform}>
                          <td className="py-2 px-3 font-semibold text-slate-900">
                            {plat.platform}
                            <span className="block text-[11px] font-normal text-slate-500">
                              {plat.vendor}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-slate-700 whitespace-nowrap">
                            {plat.evidenceType}
                          </td>
                          <td className="py-2 px-3 font-mono text-blue-700">
                            {plat.matchedMarkers.join(', ')}
                          </td>
                          <td className="py-2 px-3 font-mono text-slate-600">
                            {plat.location}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* AI Keywords Detection Section */}
            {report.aiHits.length > 0 ? (
              <div className="px-5 py-4 bg-red-50/40 border-b border-slate-200 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-red-800">
                    <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                    <span>{t.aiHitsTitle(report.aiHits.length)}</span>
                  </div>
                  <span className="text-xs font-medium text-emerald-700">
                    {report.verification.remainingAiKeywords.length === 0
                      ? t.aiHitsCleaned
                      : `${t.aiHitsRemaining} ${report.verification.remainingAiKeywords.join(', ')}`}
                  </span>
                </div>

                <div className="divide-y divide-red-200/60 border border-red-200/70 rounded-lg bg-white">
                  {report.aiHits.map((hit, idx) => (
                    <div key={idx} className="px-3 py-2 text-xs flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
                      <span className="font-mono font-semibold text-red-700 shrink-0">
                        {hit.keyword}
                      </span>
                      <span className="text-slate-500 shrink-0">{hit.location}</span>
                      <span className="font-mono text-slate-700 truncate">{hit.excerpt}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="px-5 py-3 border-b border-slate-200 flex items-center gap-2 text-xs text-slate-600">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                <span>{t.noAiHits}</span>
              </div>
            )}

            {/* Optional Media Preview */}
            {showPreview && (
              <div className="p-5 border-b border-slate-200 bg-slate-50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700">{t.visualCompare}</span>
                  <div className="inline-flex items-center p-0.5 bg-slate-200/70 rounded-md">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('after')}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                        previewMode === 'after' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      {t.afterClean}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('before')}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                        previewMode === 'before' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      {t.beforeOrig}
                    </button>
                  </div>
                </div>
                <div className="flex justify-center bg-white border border-slate-200 rounded-lg p-3 max-h-72 overflow-hidden">
                  <BlobMediaViewer
                    blob={previewMode === 'after' ? (selectedItem.cleanedBlob ?? selectedItem.file) : selectedItem.file}
                    isVideo={isVideoFormat(report.format)}
                    alt={`${t.showPreview}: ${selectedItem.file.name}`}
                  />
                </div>
              </div>
            )}

            {/* Inspector Segmented Tabs */}
            <div className="px-5 pt-4 pb-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div role="tablist" className="inline-flex flex-wrap items-center p-1 bg-slate-100 rounded-lg gap-0.5">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'segments'}
                  onClick={() => setActiveTab('segments')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'segments'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.tabStructure} ({report.segmentsBefore.length})</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'prompts'}
                  onClick={() => setActiveTab('prompts')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'prompts'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.tabPrompts} ({report.structuredPrompts.length})</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'exif'}
                  onClick={() => setActiveTab('exif')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'exif'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.tabExif} ({report.exifTags.length})</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'verify'}
                  onClick={() => setActiveTab('verify')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'verify'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.tabVerify}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'detector'}
                  onClick={() => setActiveTab('detector')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'detector'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ScanSearch className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{studioT.detector.tabLabel}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'studio'}
                  onClick={() => setActiveTab('studio')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'studio'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{studioT.studio.tabLabel}</span>
                </button>
              </div>

              {activeTab === 'segments' && (
                <div className="inline-flex items-center gap-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setSegmentFilter('all')}
                    className={`px-2 py-1 rounded transition-colors cursor-pointer ${
                      segmentFilter === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {t.filterAll}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSegmentFilter('removed')}
                    className={`px-2 py-1 rounded transition-colors cursor-pointer ${
                      segmentFilter === 'removed' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {t.filterRemoved}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSegmentFilter('kept')}
                    className={`px-2 py-1 rounded transition-colors cursor-pointer ${
                      segmentFilter === 'kept' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {t.filterKept}
                  </button>
                </div>
              )}
            </div>

            {/* Tab Content */}
            {activeTab === 'segments' && (
              <div className="overflow-x-auto">
                {filteredSegments.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    {t.noMatchingSegments}
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                        <th className="py-2.5 px-4">{t.colComponent}</th>
                        <th className="py-2.5 px-3">{t.colOffset}</th>
                        <th className="py-2.5 px-3 text-right">{t.colSize}</th>
                        <th className="py-2.5 px-3">{t.colAction}</th>
                        <th className="py-2.5 px-4">{t.colDesc}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredSegments.map((seg) => {
                        const hasDetails = Boolean(seg.details);
                        const isExpanded = Boolean(expandedSegmentIds[seg.id]);
                        return (
                          <FragmentRow
                            key={seg.id}
                            segment={seg}
                            hasDetails={hasDetails}
                            isExpanded={isExpanded}
                            onToggle={() => toggleExpandSegment(seg.id)}
                            t={t}
                          />
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {activeTab === 'prompts' && (
              <div className="p-5 space-y-5">
                {report.structuredPrompts.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-500">
                    {t.noPrompts}
                  </div>
                ) : (
                  report.structuredPrompts.map((sp, idx) => (
                    <div key={idx} className="border border-slate-200 rounded-lg overflow-hidden">
                      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-800">
                        {sp.source}
                      </div>
                      <div className="p-4 space-y-3 text-xs">
                        {sp.positivePrompt && (
                          <div className="space-y-1">
                            <span className="font-medium text-slate-500">{t.positivePrompt}</span>
                            <p className="font-mono text-slate-900 bg-slate-50 border border-slate-200 rounded p-2.5 whitespace-pre-wrap">
                              {sp.positivePrompt}
                            </p>
                          </div>
                        )}
                        {sp.negativePrompt && (
                          <div className="space-y-1">
                            <span className="font-medium text-slate-500">{t.negativePrompt}</span>
                            <p className="font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded p-2.5 whitespace-pre-wrap">
                              {sp.negativePrompt}
                            </p>
                          </div>
                        )}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                          {sp.model && (
                            <div>
                              <span className="text-slate-500 block">{t.modelLabel}</span>
                              <span className="font-mono font-medium text-slate-900 break-all">{sp.model}</span>
                            </div>
                          )}
                          {sp.sampler && (
                            <div>
                              <span className="text-slate-500 block">{t.samplerLabel}</span>
                              <span className="font-mono font-medium text-slate-900">{sp.sampler}</span>
                            </div>
                          )}
                          {sp.steps && (
                            <div>
                              <span className="text-slate-500 block">{t.stepsLabel}</span>
                              <span className="font-mono font-medium text-slate-900 tabular-nums">{sp.steps}</span>
                            </div>
                          )}
                          {sp.cfgScale && (
                            <div>
                              <span className="text-slate-500 block">{t.cfgLabel}</span>
                              <span className="font-mono font-medium text-slate-900 tabular-nums">{sp.cfgScale}</span>
                            </div>
                          )}
                          {sp.seed && (
                            <div>
                              <span className="text-slate-500 block">{t.seedLabel}</span>
                              <span className="font-mono font-medium text-slate-900 tabular-nums">{sp.seed}</span>
                            </div>
                          )}
                          {sp.size && (
                            <div>
                              <span className="text-slate-500 block">{t.dimensionsLabel}</span>
                              <span className="font-mono font-medium text-slate-900 tabular-nums">{sp.size}</span>
                            </div>
                          )}
                          {sp.extraFields.map((ef) => (
                            <div key={ef.key} className="col-span-2 sm:col-span-1">
                              <span className="text-slate-500 block">{ef.key}</span>
                              <span className="font-mono font-medium text-slate-900 break-all">{ef.value}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'exif' && (
              <div className="overflow-x-auto">
                {report.exifTags.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">{t.noExif}</div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                        <th className="py-2.5 px-4 w-56">{t.exifTagCol}</th>
                        <th className="py-2.5 px-4">{t.exifValCol}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {report.exifTags.map((tag) => (
                        <tr key={tag.key} className="hover:bg-slate-50/80">
                          <td className="py-2 px-4 font-mono font-medium text-slate-800 align-top">
                            {tag.key}
                          </td>
                          <td className="py-2 px-4 font-mono text-slate-600 break-all">
                            {tag.value}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {activeTab === 'verify' && (
              <div className="p-5 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {t.verifyTitle(formatBytes(report.verification.cleanBytesCount))}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {report.verification.cameraInjected ? t.verifySubInjected : t.verifySubClean}
                    </p>
                  </div>
                  <div className="text-xs font-semibold tabular-nums">
                    {report.verification.verifiedClean ? (
                      <span className="text-emerald-700">
                        {report.verification.cameraInjected
                          ? t.verifyPassedCamera
                          : t.verifyPassedClean}
                      </span>
                    ) : (
                      <span className="text-amber-700">
                        {t.remainingItems(report.verification.remainingMetadataSegments)}
                      </span>
                    )}
                  </div>
                </div>

                {report.verification.cameraInjected && report.verification.exifTagsAfter.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-800">{t.injectedExifTitle}</p>
                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-medium">
                            <th className="py-2 px-4 w-56">{t.injectedTagCol}</th>
                            <th className="py-2 px-4">{t.injectedValCol}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {report.verification.exifTagsAfter.map((tag) => (
                            <tr key={tag.key} className="hover:bg-slate-50">
                              <td className="py-2 px-4 font-mono font-medium text-slate-800">
                                {tag.key}
                              </td>
                              <td className="py-2 px-4 font-mono text-slate-700 break-all">
                                {tag.value}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                        <th className="py-2 px-4">{t.outputPartCol}</th>
                        <th className="py-2 px-3">{t.outputOffsetCol}</th>
                        <th className="py-2 px-3 text-right">{t.outputSizeCol}</th>
                        <th className="py-2 px-4">{t.outputRoleCol}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {report.verification.segmentsAfter.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-6 px-4 text-center text-slate-500">
                            {t.canvasOnlyMsg}
                          </td>
                        </tr>
                      ) : (
                        report.verification.segmentsAfter.map((seg) => (
                          <tr key={seg.id} className="hover:bg-slate-50">
                            <td className="py-2 px-4 font-mono font-medium text-slate-900">
                              {seg.label}
                            </td>
                            <td className="py-2 px-3 font-mono text-slate-500 tabular-nums">
                              {formatHexOffset(seg.offset)}
                            </td>
                            <td className="py-2 px-3 font-mono text-slate-700 text-right tabular-nums">
                              {formatBytes(seg.size)}
                            </td>
                            <td className="py-2 px-4 text-slate-600">{seg.summary}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'detector' && report.aiDetection && (
              <div className="p-5 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-slate-500">
                      {studioT.detector.title} ·{' '}
                      {report.aiDetection.analyzedMediaKind === 'video'
                        ? studioT.detector.mediaKindVideo
                        : studioT.detector.mediaKindImage}
                    </p>
                    <p
                      className={`text-base font-display font-bold ${
                        report.aiDetection.verdict === 'confirmed-ai'
                          ? 'text-red-700'
                          : report.aiDetection.verdict === 'likely-ai'
                            ? 'text-amber-700'
                            : report.aiDetection.verdict === 'likely-authentic'
                              ? 'text-emerald-700'
                              : 'text-slate-800'
                      }`}
                    >
                      {studioT.detector.verdicts[report.aiDetection.verdict].label}
                    </p>
                    <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
                      {studioT.detector.verdicts[report.aiDetection.verdict].desc}
                    </p>
                  </div>

                  <div className="shrink-0 text-left sm:text-right">
                    <p className="text-xs text-slate-500">{studioT.detector.likelihoodIndex}</p>
                    <p className="text-2xl font-mono font-bold text-slate-900 tabular-nums">
                      {report.aiDetection.aiLikelihoodScore}/100
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-medium">
                        <th className="py-2.5 px-4">{studioT.detector.colSignal}</th>
                        <th className="py-2.5 px-3">{studioT.detector.colDirection}</th>
                        <th className="py-2.5 px-3">{studioT.detector.colStrength}</th>
                        <th className="py-2.5 px-4">{studioT.detector.colMeasurement}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.aiDetection.signals.map((sig) => (
                        <tr key={sig.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-medium text-slate-900">
                            {studioT.detector.signals[sig.id]}
                          </td>
                          <td
                            className={`py-2.5 px-3 font-medium whitespace-nowrap ${
                              sig.direction === 'ai'
                                ? 'text-amber-700'
                                : sig.direction === 'authentic'
                                  ? 'text-emerald-700'
                                  : 'text-slate-500'
                            }`}
                          >
                            {sig.direction === 'ai'
                              ? studioT.detector.dirAi
                              : sig.direction === 'authentic'
                                ? studioT.detector.dirAuthentic
                                : studioT.detector.dirNeutral}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                            {sig.strength === 'strong'
                              ? studioT.detector.strStrong
                              : sig.strength === 'moderate'
                                ? studioT.detector.strModerate
                                : studioT.detector.strMinor}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-slate-700">
                            {sig.measuredValue}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {report.aiDetection.pixelMetrics && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-800">
                      {studioT.detector.pixelSummaryTitle}
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border border-slate-200 rounded-lg bg-slate-50/50">
                      <div className="p-3">
                        <span className="text-xs text-slate-500 block">
                          {studioT.detector.dimLabel}
                        </span>
                        <span className="text-sm font-mono font-semibold text-slate-900 tabular-nums">
                          {report.aiDetection.pixelMetrics.width}×
                          {report.aiDetection.pixelMetrics.height}
                        </span>
                        <span className="text-[11px] text-slate-500 block">
                          {report.aiDetection.pixelMetrics.isAiGridResolution
                            ? studioT.detector.aiGridYes
                            : studioT.detector.aiGridNo}
                        </span>
                      </div>
                      <div className="p-3">
                        <span className="text-xs text-slate-500 block">
                          {studioT.detector.noiseFloorLabel}
                        </span>
                        <span className="text-sm font-mono font-semibold text-slate-900 tabular-nums">
                          {report.aiDetection.pixelMetrics.smoothNoiseStd}
                        </span>
                      </div>
                      <div className="p-3">
                        <span className="text-xs text-slate-500 block">
                          {studioT.detector.edgeEnergyLabel}
                        </span>
                        <span className="text-sm font-mono font-semibold text-slate-900 tabular-nums">
                          {report.aiDetection.pixelMetrics.edgeEnergyMean}
                        </span>
                      </div>
                      <div className="p-3">
                        <span className="text-xs text-slate-500 block">
                          {studioT.detector.highSatLabel}
                        </span>
                        <span className="text-sm font-mono font-semibold text-slate-900 tabular-nums">
                          {(report.aiDetection.pixelMetrics.highSaturationRatio * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="p-3">
                        <span className="text-xs text-slate-500 block">
                          {studioT.detector.rgCorrLabel}
                        </span>
                        <span className="text-sm font-mono font-semibold text-slate-900 tabular-nums">
                          {report.aiDetection.pixelMetrics.rgResidualCorrelation}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <p className="text-xs text-slate-500 leading-relaxed">
                  {studioT.detector.disclaimer}
                </p>
              </div>
            )}

            {activeTab === 'studio' && (
              <ColorCaptureStudio
                key={selectedItem.id}
                sourceBlob={selectedItem.file}
                filename={selectedItem.file.name}
                isVideo={isVideoFormat(report.format)}
                cameraProfile={cameraProfile}
                onAddRecapturedFile={onAddRecapturedFile}
                t={studioT.studio}
              />
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function BlobMediaViewer({
  blob,
  isVideo,
  alt,
}: {
  blob: Blob;
  isVideo: boolean;
  alt: string;
}) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(blob);
    if (isVideo && videoRef.current) {
      videoRef.current.src = url;
    } else if (!isVideo && imgRef.current) {
      imgRef.current.src = url;
    }
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [blob, isVideo]);

  if (isVideo) {
    return <video ref={videoRef} controls className="max-h-64 rounded" />;
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      ref={imgRef}
      alt={alt}
      referrerPolicy="no-referrer"
      className="max-h-64 object-contain rounded"
    />
  );
}

function FragmentRow({
  segment,
  hasDetails,
  isExpanded,
  onToggle,
  t,
}: {
  segment: MetadataSegment;
  hasDetails: boolean;
  isExpanded: boolean;
  onToggle: () => void;
  t: Translations['workspace'];
}) {
  return (
    <>
      <tr
        onClick={hasDetails ? onToggle : undefined}
        className={`${hasDetails ? 'cursor-pointer hover:bg-slate-50' : ''}`}
      >
        <td className="py-2.5 px-4 font-medium text-slate-900 align-top">
          <div className="flex items-center gap-1.5">
            {hasDetails ? (
              isExpanded ? (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              )
            ) : (
              <span className="w-3.5 shrink-0" />
            )}
            <span className="font-mono">{segment.label}</span>
          </div>
        </td>
        <td className="py-2.5 px-3 font-mono text-slate-500 tabular-nums align-top whitespace-nowrap">
          {formatHexOffset(segment.offset)}
        </td>
        <td className="py-2.5 px-3 font-mono text-slate-800 text-right tabular-nums align-top whitespace-nowrap">
          {formatBytes(segment.size)}
        </td>
        <td className="py-2.5 px-3 align-top">
          <ActionLabel action={segment.action} t={t} />
        </td>
        <td className="py-2.5 px-4 text-slate-600 align-top">
          <span>{segment.summary}</span>
          {segment.aiKeywords && segment.aiKeywords.length > 0 && (
            <span className="ml-2 font-mono text-red-700 font-medium">
              [{segment.aiKeywords.join(', ')}]
            </span>
          )}
        </td>
      </tr>
      {hasDetails && isExpanded && (
        <tr className="bg-slate-50/90">
          <td colSpan={5} className="px-4 py-3 border-t border-slate-100">
            <pre className="text-[11px] font-mono text-slate-700 whitespace-pre-wrap break-all max-h-48 overflow-y-auto bg-white border border-slate-200 rounded p-3">
              {segment.details}
            </pre>
          </td>
        </tr>
      )}
    </>
  );
}

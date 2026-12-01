import type { CameraMetadataProfile } from './device-presets';

export type DetectedFormat =
  | 'jpeg'
  | 'png'
  | 'webp'
  | 'gif'
  | 'mp4'
  | 'mov'
  | 'webm'
  | 'mkv'
  | 'heic'
  | 'avif'
  | 'bmp'
  | 'unknown';

export type StripMethod = 'byte-level' | 'canvas';

export type SegmentAction = 'removed' | 'zeroed' | 'kept' | 'modified';

export interface MetadataSegment {
  id: string;
  /** Container/chunk/marker/box name, e.g., "APP1 (EXIF)", "tEXt", "moov/udta" */
  label: string;
  /** Raw marker/chunk/box 4CC or hex tag */
  rawType: string;
  /** Offset in original file (bytes) */
  offset: number;
  /** Total byte size of this segment/chunk/box */
  size: number;
  /** Action applied during cleaning */
  action: SegmentAction;
  /** Category of data */
  category: 'metadata' | 'ai-manifest' | 'color-profile' | 'container' | 'media-data';
  /** Human-readable summary */
  summary: string;
  /** Extracted decoded text / JSON / key-value preview */
  details?: string;
  /** AI keywords detected inside this segment */
  aiKeywords?: string[];
}

export interface AiKeywordHit {
  keyword: string;
  location: string;
  excerpt: string;
}

export interface AiPlatformMatch {
  platform: string;
  vendor: string;
  evidenceType: 'C2PA / JUMBF' | 'AIGC Compliance' | 'XMP / IPTC' | 'ComfyUI / SD Workflow' | 'Container / Encoder';
  confidence: 'Cao' | 'Trung bình';
  matchedMarkers: string[];
  location: string;
}

export interface StructuredPromptInfo {
  source: string;
  positivePrompt?: string;
  negativePrompt?: string;
  model?: string;
  sampler?: string;
  steps?: string;
  cfgScale?: string;
  seed?: string;
  size?: string;
  extraFields: Array<{ key: string; value: string }>;
}

export interface ParsedExifEntry {
  key: string;
  value: string;
}

export type AiDetectionVerdict =
  | 'confirmed-ai'
  | 'likely-ai'
  | 'inconclusive'
  | 'likely-authentic';

export type AiSignalId =
  | 'provenance'
  | 'hardware-exif'
  | 'geometry'
  | 'noise-residual'
  | 'chroma-correlation'
  | 'encoder-tag';

export interface AiDetectionSignal {
  id: AiSignalId;
  direction: 'ai' | 'authentic' | 'neutral';
  strength: 'strong' | 'moderate' | 'minor';
  measuredValue: string;
}

export interface PixelForensicMetrics {
  width: number;
  height: number;
  sampledWidth: number;
  sampledHeight: number;
  smoothNoiseStd: number;
  edgeEnergyMean: number;
  highSaturationRatio: number;
  rgResidualCorrelation: number;
  dynamicRangeClippedRatio: number;
  isAiGridResolution: boolean;
}

export interface AiDetectionReport {
  verdict: AiDetectionVerdict;
  aiLikelihoodScore: number;
  signals: AiDetectionSignal[];
  pixelMetrics?: PixelForensicMetrics;
  detectedPlatforms: string[];
  hasCameraHardwareExif: boolean;
  analyzedMediaKind: 'image' | 'video';
}

export interface ProcessOptions {
  method: StripMethod;
  preserveIcc: boolean;
  cameraProfile?: CameraMetadataProfile;
}

export interface VerificationResult {
  cleanBytesCount: number;
  remainingMetadataSegments: number;
  remainingAiKeywords: string[];
  segmentsAfter: MetadataSegment[];
  exifTagsAfter: ParsedExifEntry[];
  cameraInjected: boolean;
  verifiedClean: boolean;
}

export interface ProcessReport {
  format: DetectedFormat;
  formatLabel: string;
  mimeType: string;
  magicSignatureHex: string;
  extensionMismatch: boolean;
  strategyUsed:
    | 'byte-level-jpeg'
    | 'byte-level-png'
    | 'byte-level-webp'
    | 'byte-level-gif'
    | 'byte-level-mp4'
    | 'byte-level-ebml'
    | 'canvas-fallback'
    | 'canvas-selected';
  originalSize: number;
  cleanedSize: number;
  bytesRemoved: number;
  metadataBytesFound: number;
  segmentsBefore: MetadataSegment[];
  aiHits: AiKeywordHit[];
  aiPlatforms: AiPlatformMatch[];
  aiDetection?: AiDetectionReport;
  structuredPrompts: StructuredPromptInfo[];
  exifTags: ParsedExifEntry[];
  largeVideoWarning: boolean;
  verification: VerificationResult;
  warnings: string[];
}

export interface WorkerRequest {
  id: string;
  file: File;
  options: ProcessOptions;
}

export type WorkerResponse =
  | {
      id: string;
      status: 'progress';
      stage: string;
      percent: number;
    }
  | {
      id: string;
      status: 'done';
      cleanedBlob: Blob;
      report: ProcessReport;
    }
  | {
      id: string;
      status: 'needs-main-canvas';
      format: DetectedFormat;
      magicSignatureHex: string;
      extensionMismatch: boolean;
      exifTags: ParsedExifEntry[];
      aiHits: AiKeywordHit[];
      aiPlatforms: AiPlatformMatch[];
      structuredPrompts: StructuredPromptInfo[];
      segmentsBefore: MetadataSegment[];
      warnings: string[];
    }
  | {
      id: string;
      status: 'error';
      error: string;
    };

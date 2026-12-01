import type { AiKeywordHit, AiPlatformMatch, StructuredPromptInfo } from './types';

export const AI_KEYWORD_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  // Provenance & Compliance Standards
  { label: 'c2pa', regex: /\bc2pa\b|c2pa\.|contentauth/i },
  { label: 'jumbf', regex: /\bjumbf\b|\bjumb\b/i },
  { label: 'trainedAlgorithmicMedia', regex: /trainedAlgorithmicMedia/i },
  { label: 'compositeWithTrainedAlgorithmicMedia', regex: /compositeWithTrainedAlgorithmicMedia/i },
  { label: 'contentcredentials', regex: /contentcredentials|content credentials/i },
  { label: 'aigc-label', regex: /"AIGC"|ContentProducer|ProduceID|ContentPropagator|aigc_info|is_aigc/i },

  // Requested Video & Image Generators (Pika, MiniMax, Wan, Google Flow, Muse, etc.)
  { label: 'pika', regex: /\bpika\b|pika\.art|pikalabs|pika\s?(1\.0|1\.5|2\.0|2\.1|2\.2)|pikaffects/i },
  { label: 'minimax / hailuo', regex: /\bminimax\b|\bhailuo\b|hailuoai|minimax-01|video-01|t2v-01|i2v-01/i },
  { label: 'wan / tongyi', regex: /\bwan\s?2\.[012]\b|\bwanx\b|wanxiang|tongyi|dashscope|WanImageToVideo|WanVideo|Wan2_1|Wan2\.1|Wan2\.2/i },
  { label: 'google flow', regex: /google\s?flow|labs\.google\/fx|flow\s?ai|made with google ai/i },
  { label: 'veo', regex: /\bgoogle veo\b|\bveo[-\s]?[23](\.\d)?\b/i },
  { label: 'imagen', regex: /\bimagen[-\s]?[234]?\b/i },
  { label: 'muse', regex: /\bmuseai\b|\badobe muse\b|\bmuse\s?(ai|studio|gen)\b|openmuse/i },

  // Major AI Image & Video Platforms
  { label: 'midjourney', regex: /\bmidjourney\b/i },
  { label: 'firefly', regex: /\bfirefly\b|adobe firefly/i },
  { label: 'dall-e', regex: /\bdall[-·]?e\b/i },
  { label: 'openai', regex: /\bopenai\b/i },
  { label: 'sora', regex: /\bsora\b/i },
  { label: 'chatgpt', regex: /\bchatgpt\b|gpt-4o|gpt-image/i },
  { label: 'gemini', regex: /\bgemini\b|google deepmind/i },
  { label: 'runway', regex: /\brunwayml\b|\brunway\b.*gen[- ]?[234]/i },
  { label: 'kling', regex: /\bkling\b|kuaishou|klingai/i },
  { label: 'luma', regex: /\bluma\b|dream machine|luma\s?ray/i },
  { label: 'seedance / jimeng', regex: /\bseedance\b|\bjimeng\b|bytedance.*aigc/i },
  { label: 'vidu', regex: /\bvidu\b|shengshu/i },
  { label: 'hunyuan', regex: /\bhunyuan\b|HunyuanVideo/i },
  { label: 'stable diffusion', regex: /stable\s?diffusion|automatic1111|\ba1111\b|\bsdxl\b|\bsd3\.5\b/i },
  { label: 'comfyui', regex: /\bcomfyui\b|KSampler|CheckpointLoaderSimple|CLIPTextEncode/i },
  { label: 'flux', regex: /\bflux\.1\b|\bflux[-_ ]?(dev|schnell|pro)\b|black forest labs/i },
  { label: 'ideogram', regex: /\bideogram\b/i },
  { label: 'recraft', regex: /\brecraft\b/i },
  { label: 'grok / aurora', regex: /\bgrok\b|\bxai\b.*aurora/i },
  { label: 'invokeai', regex: /\binvokeai\b/i },
  { label: 'novelai', regex: /\bnovelai\b/i },
  { label: 'leonardo', regex: /\bleonardo\.ai\b/i },
  { label: 'negative prompt', regex: /negative prompt:/i },
  { label: 'steps/cfg/sampler', regex: /Steps:\s*\d+,\s*Sampler:/i },
];

interface PlatformRule {
  platform: string;
  vendor: string;
  evidenceType: AiPlatformMatch['evidenceType'];
  confidence: AiPlatformMatch['confidence'];
  patterns: Array<{ name: string; regex: RegExp }>;
}

const PLATFORM_RULES: PlatformRule[] = [
  {
    platform: 'Google Flow / Veo / Imagen',
    vendor: 'Google DeepMind / Labs',
    evidenceType: 'C2PA / JUMBF',
    confidence: 'Cao',
    patterns: [
      { name: 'Google Flow', regex: /google\s?flow|labs\.google\/fx/i },
      { name: 'Veo', regex: /\bveo[-\s]?[23](\.\d)?\b/i },
      { name: 'Imagen', regex: /\bimagen[-\s]?[234]?\b/i },
      { name: 'Made with Google AI', regex: /made with google ai|google deepmind/i },
      { name: 'Google Gemini', regex: /\bgemini\b.*(?:image|video|c2pa|trainedAlgorithmicMedia)/i },
    ],
  },
  {
    platform: 'Pika (Pika Labs)',
    vendor: 'Pika Art',
    evidenceType: 'Container / Encoder',
    confidence: 'Cao',
    patterns: [
      { name: 'pika.art', regex: /pika\.art|pikalabs/i },
      { name: 'Pika Version', regex: /\bpika\s?(1\.0|1\.5|2\.0|2\.1|2\.2)\b|pikaffects/i },
      { name: 'Pika Tag', regex: /\bpika\b/i },
    ],
  },
  {
    platform: 'MiniMax / Hailuo AI',
    vendor: 'MiniMax',
    evidenceType: 'AIGC Compliance',
    confidence: 'Cao',
    patterns: [
      { name: 'MiniMax', regex: /\bminimax\b|com\.minimax|minimax-01/i },
      { name: 'Hailuo AI', regex: /\bhailuo\b|hailuoai/i },
      { name: 'Video-01 / T2V-01', regex: /\b(video-01|t2v-01|i2v-01)\b/i },
    ],
  },
  {
    platform: 'Wan (Tongyi Wanxiang)',
    vendor: 'Alibaba Cloud / Tongyi',
    evidenceType: 'ComfyUI / SD Workflow',
    confidence: 'Cao',
    patterns: [
      { name: 'Wan 2.1 / 2.2', regex: /\bwan\s?2\.[012]\b|Wan2_1|Wan2\.1|Wan2\.2/i },
      { name: 'Wan ComfyUI Node', regex: /WanImageToVideo|WanVideoModelLoader|WanVideoSampler/i },
      { name: 'Tongyi / WanX', regex: /\bwanx\b|wanxiang|tongyi|dashscope/i },
    ],
  },
  {
    platform: 'Muse / MuseAI',
    vendor: 'Muse Studio / MuseAI',
    evidenceType: 'XMP / IPTC',
    confidence: 'Cao',
    patterns: [
      { name: 'MuseAI', regex: /\bmuseai\b|openmuse|\bmuse\s?(ai|studio|gen)\b/i },
      { name: 'Adobe Muse', regex: /\badobe muse\b/i },
    ],
  },
  {
    platform: 'Kling AI',
    vendor: 'Kuaishou',
    evidenceType: 'AIGC Compliance',
    confidence: 'Cao',
    patterns: [
      { name: 'Kling', regex: /\bkling\b|klingai|kuaishou/i },
    ],
  },
  {
    platform: 'OpenAI Sora / DALL-E / GPT Image',
    vendor: 'OpenAI',
    evidenceType: 'C2PA / JUMBF',
    confidence: 'Cao',
    patterns: [
      { name: 'OpenAI', regex: /\bopenai\b/i },
      { name: 'Sora', regex: /\bsora\b/i },
      { name: 'DALL-E', regex: /\bdall[-·]?e\b/i },
      { name: 'ChatGPT / GPT-4o', regex: /\bchatgpt\b|gpt-4o|gpt-image/i },
    ],
  },
  {
    platform: 'Adobe Firefly',
    vendor: 'Adobe',
    evidenceType: 'C2PA / JUMBF',
    confidence: 'Cao',
    patterns: [
      { name: 'Adobe Firefly', regex: /\bfirefly\b|adobe firefly/i },
    ],
  },
  {
    platform: 'Runway Gen-3 / Gen-4',
    vendor: 'RunwayML',
    evidenceType: 'Container / Encoder',
    confidence: 'Cao',
    patterns: [
      { name: 'Runway', regex: /\brunwayml\b|\brunway\b.*gen[- ]?[234]/i },
    ],
  },
  {
    platform: 'Luma Dream Machine',
    vendor: 'Luma AI',
    evidenceType: 'Container / Encoder',
    confidence: 'Cao',
    patterns: [
      { name: 'Luma / Dream Machine', regex: /dream machine|luma\s?ray|\bluma\.ai\b/i },
    ],
  },
  {
    platform: 'Midjourney',
    vendor: 'Midjourney Inc.',
    evidenceType: 'XMP / IPTC',
    confidence: 'Cao',
    patterns: [
      { name: 'Midjourney', regex: /\bmidjourney\b/i },
    ],
  },
  {
    platform: 'ComfyUI / Stable Diffusion / Flux',
    vendor: 'Local / Open-Weights Pipeline',
    evidenceType: 'ComfyUI / SD Workflow',
    confidence: 'Cao',
    patterns: [
      { name: 'ComfyUI', regex: /\bcomfyui\b|KSampler|CheckpointLoaderSimple/i },
      { name: 'Stable Diffusion / A1111', regex: /stable\s?diffusion|automatic1111|\bsdxl\b|Steps:\s*\d+,\s*Sampler:/i },
      { name: 'Flux.1', regex: /\bflux\.1\b|\bflux[-_ ]?(dev|schnell|pro)\b|black forest labs/i },
    ],
  },
  {
    platform: 'AIGC Compliance JSON (TC260 / CAC)',
    vendor: 'Chuẩn định danh AIGC (Wan / MiniMax / Kling / Seedance / Vidu)',
    evidenceType: 'AIGC Compliance',
    confidence: 'Cao',
    patterns: [
      { name: 'ContentProducer / ProduceID', regex: /"AIGC"|ContentProducer|ProduceID|ContentPropagator|aigc_info/i },
    ],
  },
  {
    platform: 'C2PA / IPTC DigitalSourceType',
    vendor: 'Content Authenticity Initiative',
    evidenceType: 'C2PA / JUMBF',
    confidence: 'Cao',
    patterns: [
      { name: 'C2PA Manifest', regex: /\bc2pa\b|c2pa\.claim|c2pa\.actions|contentcredentials/i },
      { name: 'trainedAlgorithmicMedia', regex: /trainedAlgorithmicMedia|compositeWithTrainedAlgorithmicMedia/i },
    ],
  },
];

/**
 * Decode bytes cleanly as ASCII/UTF-8 text for keyword scanning.
 */
export function decodePrintableText(bytes: Uint8Array, maxBytes = 512 * 1024): string {
  const slice = bytes.length > maxBytes ? bytes.subarray(0, maxBytes) : bytes;
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const raw = decoder.decode(slice);
  return raw.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]+/g, ' ');
}

/**
 * Extract readable ASCII/UTF-8 strings from binary buffers.
 */
export function extractReadableStrings(bytes: Uint8Array, minLen = 4, maxTotalChars = 8000): string {
  const text = decodePrintableText(bytes, Math.min(bytes.length, 256 * 1024));
  const matches = text.match(/[\p{L}\p{N}_\-.,:;\/\\='"(){}[\]@#&*+!? ]{4,}/gu);
  if (!matches) return '';
  return matches.join(' · ').slice(0, maxTotalChars);
}

export function scanTextForAiKeywords(text: string, location: string): AiKeywordHit[] {
  if (!text) return [];
  const hits: AiKeywordHit[] = [];
  const seen = new Set<string>();

  for (const { label, regex } of AI_KEYWORD_PATTERNS) {
    const match = regex.exec(text);
    if (match && !seen.has(label)) {
      seen.add(label);
      const start = Math.max(0, match.index - 45);
      const end = Math.min(text.length, match.index + match[0].length + 65);
      const excerpt = text.slice(start, end).replace(/\s+/g, ' ').trim();
      hits.push({
        keyword: label,
        location,
        excerpt: (start > 0 ? '...' : '') + excerpt + (end < text.length ? '...' : ''),
      });
    }
  }
  return hits;
}

export function scanBytesForAiKeywords(bytes: Uint8Array, location: string): AiKeywordHit[] {
  const decoded = decodePrintableText(bytes);
  return scanTextForAiKeywords(decoded, location);
}

export function detectAiPlatformsFromText(text: string, location: string): AiPlatformMatch[] {
  if (!text) return [];
  const matches: AiPlatformMatch[] = [];

  for (const rule of PLATFORM_RULES) {
    const matchedMarkers: string[] = [];
    for (const p of rule.patterns) {
      if (p.regex.test(text)) {
        matchedMarkers.push(p.name);
      }
    }
    if (matchedMarkers.length > 0) {
      matches.push({
        platform: rule.platform,
        vendor: rule.vendor,
        evidenceType: rule.evidenceType,
        confidence: rule.confidence,
        matchedMarkers,
        location,
      });
    }
  }
  return matches;
}

export function detectAiPlatformsFromBytes(bytes: Uint8Array, location: string): AiPlatformMatch[] {
  return detectAiPlatformsFromText(decodePrintableText(bytes), location);
}

export function mergeAiPlatformMatches(list: AiPlatformMatch[]): AiPlatformMatch[] {
  const byPlatform = new Map<string, AiPlatformMatch>();
  for (const item of list) {
    const existing = byPlatform.get(item.platform);
    if (!existing) {
      byPlatform.set(item.platform, {
        ...item,
        matchedMarkers: Array.from(new Set(item.matchedMarkers)),
      });
    } else {
      existing.matchedMarkers = Array.from(
        new Set([...existing.matchedMarkers, ...item.matchedMarkers])
      );
      if (!existing.location.includes(item.location)) {
        existing.location = `${existing.location}, ${item.location}`;
      }
    }
  }
  return Array.from(byPlatform.values());
}

/**
 * Parse Stable Diffusion A1111 parameters, ComfyUI JSON, or Chinese AIGC JSON into structured UI fields.
 */
export function parseStructuredPrompt(keyword: string, text: string): StructuredPromptInfo | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  // 1. A1111 / Forge / SD.Next parameters block
  if (keyword === 'parameters' || /Steps:\s*\d+,\s*Sampler:/i.test(trimmed)) {
    const negIdx = trimmed.indexOf('Negative prompt:');
    const stepsIdx = trimmed.search(/Steps:\s*\d+/);

    const positivePrompt =
      negIdx >= 0
        ? trimmed.slice(0, negIdx).trim()
        : stepsIdx >= 0
          ? trimmed.slice(0, stepsIdx).trim()
          : trimmed;

    const negativePrompt =
      negIdx >= 0
        ? trimmed.slice(negIdx + 'Negative prompt:'.length, stepsIdx > negIdx ? stepsIdx : undefined).trim()
        : undefined;

    const metaLine = stepsIdx >= 0 ? trimmed.slice(stepsIdx) : '';
    const extractField = (name: string) => {
      const m = new RegExp(`${name}:\\s*([^,\\n]+)`, 'i').exec(metaLine);
      return m ? m[1].trim() : undefined;
    };

    const extraFields: Array<{ key: string; value: string }> = [];
    const clip = extractField('Clip skip');
    if (clip) extraFields.push({ key: 'Clip skip', value: clip });
    const vae = extractField('VAE');
    if (vae) extraFields.push({ key: 'VAE', value: vae });
    const hash = extractField('Model hash');
    if (hash) extraFields.push({ key: 'Model hash', value: hash });

    return {
      source: 'Stable Diffusion / A1111 Parameters',
      positivePrompt: positivePrompt || undefined,
      negativePrompt: negativePrompt || undefined,
      model: extractField('Model'),
      sampler: extractField('Sampler'),
      steps: extractField('Steps'),
      cfgScale: extractField('CFG scale'),
      seed: extractField('Seed'),
      size: extractField('Size'),
      extraFields,
    };
  }

  // 2. ComfyUI prompt / workflow JSON
  if ((keyword === 'prompt' || keyword === 'workflow') && (trimmed.startsWith('{') || trimmed.startsWith('['))) {
    try {
      const obj = JSON.parse(trimmed) as Record<string, unknown>;
      const extraFields: Array<{ key: string; value: string }> = [];
      const nodeTypes = new Set<string>();
      const promptsFound: string[] = [];
      let model: string | undefined;
      let sampler: string | undefined;
      let steps: string | undefined;
      let cfg: string | undefined;
      let seed: string | undefined;

      // Workflow schema (has .nodes array)
      if (Array.isArray(obj.nodes)) {
        extraFields.push({ key: 'Số lượng node', value: String(obj.nodes.length) });
        for (const n of obj.nodes as Array<Record<string, unknown>>) {
          if (typeof n.type === 'string') nodeTypes.add(n.type);
          if (Array.isArray(n.widgets_values)) {
            for (const w of n.widgets_values) {
              if (typeof w === 'string' && w.length > 15 && !w.endsWith('.safetensors') && !w.endsWith('.gguf')) {
                promptsFound.push(w);
              } else if (typeof w === 'string' && (w.endsWith('.safetensors') || w.endsWith('.gguf') || w.endsWith('.ckpt'))) {
                model = model ?? w;
              }
            }
          }
        }
      } else {
        // ComfyUI API prompt dict: { "1": { class_type, inputs } }
        const entries = Object.values(obj);
        extraFields.push({ key: 'Số lượng node API', value: String(entries.length) });
        for (const node of entries) {
          if (!node || typeof node !== 'object') continue;
          const rec = node as Record<string, unknown>;
          if (typeof rec.class_type === 'string') nodeTypes.add(rec.class_type);
          const inputs = rec.inputs as Record<string, unknown> | undefined;
          if (inputs) {
            if (typeof inputs.ckpt_name === 'string') model = inputs.ckpt_name;
            if (typeof inputs.unet_name === 'string') model = model ?? inputs.unet_name;
            if (typeof inputs.model_name === 'string') model = model ?? inputs.model_name;
            if (typeof inputs.sampler_name === 'string') sampler = inputs.sampler_name;
            if (inputs.steps !== undefined) steps = String(inputs.steps);
            if (inputs.cfg !== undefined) cfg = String(inputs.cfg);
            if (inputs.seed !== undefined) seed = String(inputs.seed);
            if (typeof inputs.text === 'string' && inputs.text.trim()) {
              promptsFound.push(inputs.text.trim());
            }
          }
        }
      }

      if (nodeTypes.size > 0) {
        extraFields.push({
          key: 'Các node chính',
          value: Array.from(nodeTypes).slice(0, 10).join(', '),
        });
      }

      return {
        source: `ComfyUI (${keyword})`,
        positivePrompt: promptsFound[0],
        negativePrompt: promptsFound[1],
        model,
        sampler,
        steps,
        cfgScale: cfg,
        seed,
        extraFields,
      };
    } catch {
      return null;
    }
  }

  // 3. AIGC Compliance JSON (Wan / MiniMax / Kling / Seedance / Vidu)
  if (/AIGC|ContentProducer|ProduceID/i.test(trimmed)) {
    const jsonMatch = /\{[\s\S]*"AIGC"[\s\S]*\}|\{[\s\S]*"ContentProducer"[\s\S]*\}/.exec(trimmed);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
        const aigc = (parsed.AIGC && typeof parsed.AIGC === 'object' ? parsed.AIGC : parsed) as Record<
          string,
          unknown
        >;
        const extraFields: Array<{ key: string; value: string }> = [];
        for (const [k, v] of Object.entries(aigc)) {
          if (v !== undefined && v !== null) {
            extraFields.push({ key: k, value: String(v) });
          }
        }
        if (extraFields.length > 0) {
          return {
            source: 'AIGC Provenance JSON (TC260 / Wan / MiniMax / Kling)',
            extraFields,
          };
        }
      } catch {
        // Ignore malformed JSON snippet
      }
    }
  }

  return null;
}

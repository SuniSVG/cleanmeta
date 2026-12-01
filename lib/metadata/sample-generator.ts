'use client';

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) {
    chunk[4 + i] = type.charCodeAt(i);
  }
  chunk.set(data, 8);
  const crc = crc32(chunk.subarray(4, 8 + data.length));
  view.setUint32(8 + data.length, crc, false);
  return chunk;
}

function makeJpegSegment(markerSecondByte: number, payload: Uint8Array): Uint8Array {
  const seg = new Uint8Array(4 + payload.length);
  seg[0] = 0xff;
  seg[1] = markerSecondByte;
  const len = payload.length + 2;
  seg[2] = (len >> 8) & 0xff;
  seg[3] = len & 0xff;
  seg.set(payload, 4);
  return seg;
}

function asciiBytes(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

async function renderSampleCanvasBlob(mime: 'image/jpeg' | 'image/png', subtitle: string): Promise<Uint8Array> {
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 460;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  const grad = ctx.createLinearGradient(0, 0, 720, 460);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.55, '#1e293b');
  grad.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 720, 460);

  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let x = 40; x < 720; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 460);
    ctx.stroke();
  }
  for (let y = 40; y < 460; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(720, y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(147, 197, 253, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(360, 230, 120, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TỆP MẪU KIỂM TRA METADATA AI', 360, 224);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '400 13px monospace';
  ctx.fillText(subtitle, 360, 254);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode sample image'))),
      mime,
      0.92
    );
  });
  return new Uint8Array(await blob.arrayBuffer());
}

function buildMiniExifApp1Payload(): Uint8Array {
  const header = asciiBytes('Exif\0\0');
  const makeVal = asciiBytes('Google DeepMind / Flow\0');
  const softVal = asciiBytes('Google Flow Imagen 3 · MuseAI\0');
  const tiffLen = 8 + 2 + 2 * 12 + 4 + makeVal.length + softVal.length;
  const tiff = new Uint8Array(tiffLen);
  const v = new DataView(tiff.buffer);

  tiff[0] = 0x49;
  tiff[1] = 0x49;
  v.setUint16(2, 42, true);
  v.setUint32(4, 8, true);

  v.setUint16(8, 2, true);
  const dataStart = 8 + 2 + 24 + 4;

  v.setUint16(10, 0x010f, true);
  v.setUint16(12, 2, true);
  v.setUint32(14, makeVal.length, true);
  v.setUint32(18, dataStart, true);

  v.setUint16(22, 0x0131, true);
  v.setUint16(24, 2, true);
  v.setUint32(26, softVal.length, true);
  v.setUint32(30, dataStart + makeVal.length, true);

  v.setUint32(34, 0, true);
  tiff.set(makeVal, dataStart);
  tiff.set(softVal, dataStart + makeVal.length);

  const out = new Uint8Array(header.length + tiff.length);
  out.set(header, 0);
  out.set(tiff, header.length);
  return out;
}

export async function generateSampleJpegFile(): Promise<File> {
  const base = await renderSampleCanvasBlob('image/jpeg', 'Google Flow · Imagen 3 · MuseAI · C2PA APP11');
  const exifSeg = makeJpegSegment(0xe1, buildMiniExifApp1Payload());

  const xmpXml =
    'http://ns.adobe.com/xap/1.0/\0' +
    `<x:xmpmeta xmlns:x="adobe:ns:meta/">
      <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
        <rdf:Description xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/" xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/">
          <xmp:CreatorTool>Google Flow / Imagen 3</xmp:CreatorTool>
          <photoshop:Credit>Made with Google AI</photoshop:Credit>
          <Iptc4xmpExt:DigitalSourceType>http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia</Iptc4xmpExt:DigitalSourceType>
        </rdf:Description>
      </rdf:RDF>
    </x:xmpmeta>`;
  const xmpSeg = makeJpegSegment(0xe1, asciiBytes(xmpXml));

  const c2paSeg = makeJpegSegment(
    0xeb,
    asciiBytes(
      'JP\0\0\x00\x01jumbc2pa.claim\0{"alg":"sha256","claim_generator":"Google Flow / Veo / MuseAI C2PA 2.1","assertions":["c2pa.actions","trainedAlgorithmicMedia"]}'
    )
  );
  const comSeg = makeJpegSegment(0xfe, asciiBytes('Generated via labs.google/fx/tools/flow · MuseAI Studio'));

  const rest = base.subarray(2);
  const total = 2 + exifSeg.length + xmpSeg.length + c2paSeg.length + comSeg.length + rest.length;
  const out = new Uint8Array(total);
  let p = 0;
  out.set(base.subarray(0, 2), p);
  p += 2;
  out.set(exifSeg, p);
  p += exifSeg.length;
  out.set(xmpSeg, p);
  p += xmpSeg.length;
  out.set(c2paSeg, p);
  p += c2paSeg.length;
  out.set(comSeg, p);
  p += comSeg.length;
  out.set(rest, p);

  return new File([out], 'sample_google_flow_muse_c2pa.jpg', { type: 'image/jpeg' });
}

export async function generateSamplePngFile(): Promise<File> {
  const base = await renderSampleCanvasBlob('image/png', 'Wan 2.1 ComfyUI · Stable Diffusion · caBX C2PA');
  const insertAt = 33;
  const sdChunk = makePngChunk(
    'tEXt',
    asciiBytes(
      'parameters\0cinematic architectural pavilion at twilight, volumetric mist, 8k\nNegative prompt: blurry, deformed, watermark\nSteps: 32, Sampler: UniPC, CFG scale: 6.5, Seed: 84729103, Size: 1280x720, Model: wan2.1_t2v_14B_fp16'
    )
  );
  const comfyChunk = makePngChunk(
    'tEXt',
    asciiBytes(
      'workflow\0{"last_node_id":12,"nodes":[{"id":4,"type":"WanVideoModelLoader","widgets_values":["wan2.1_i2v_720p_14B.safetensors"]},{"id":7,"type":"WanImageToVideo","widgets_values":["cinematic drone shot through misty pine valley"]},{"id":9,"type":"KSampler","widgets_values":[84729103,"fixed",30,6,"uni_pc","simple",1]}]}'
    )
  );
  const cabxChunk = makePngChunk(
    'caBX',
    asciiBytes('jumbc2pa\0{"c2pa.claim":"contentcredentials","generator":"Wan 2.1 / Alibaba Tongyi","digitalSourceType":"trainedAlgorithmicMedia"}')
  );

  const head = base.subarray(0, insertAt);
  const tail = base.subarray(insertAt);
  const out = new Uint8Array(head.length + sdChunk.length + comfyChunk.length + cabxChunk.length + tail.length);
  let p = 0;
  out.set(head, p);
  p += head.length;
  out.set(sdChunk, p);
  p += sdChunk.length;
  out.set(comfyChunk, p);
  p += comfyChunk.length;
  out.set(cabxChunk, p);
  p += cabxChunk.length;
  out.set(tail, p);

  return new File([out], 'sample_wan21_comfyui_cabx.png', { type: 'image/png' });
}

function makeMp4Box(type: string, payload: Uint8Array): Uint8Array {
  const box = new Uint8Array(8 + payload.length);
  const view = new DataView(box.buffer);
  view.setUint32(0, box.length, false);
  for (let i = 0; i < 4; i++) box[4 + i] = type.charCodeAt(i);
  box.set(payload, 8);
  return box;
}

function makeItunesAtom(atomType: string, textValue: string): Uint8Array {
  const valBytes = asciiBytes(textValue);
  const dataPayload = new Uint8Array(8 + valBytes.length);
  dataPayload[3] = 1; // UTF-8 type flag
  dataPayload.set(valBytes, 8);
  const dataBox = makeMp4Box('data', dataPayload);
  return makeMp4Box(atomType, dataBox);
}

export function generateSampleMp4File(): File {
  const ftyp = makeMp4Box('ftyp', asciiBytes('isom\x00\x00\x02\x00isomiso2mp41'));
  const mvhd = makeMp4Box('mvhd', new Uint8Array(100));

  const tooAtom = makeItunesAtom('\xA9too', 'Pika 2.1 (pika.art) / MiniMax Hailuo-01');
  const cmtAtom = makeItunesAtom(
    '\xA9cmt',
    '{"AIGC":{"Label":"1","ContentProducer":"MiniMax-Hailuo / Wan2.1","ProduceID":"mm-928374-aigc","ContentPropagator":"PikaLabs"}}'
  );
  const ilst = makeMp4Box('ilst', new Uint8Array([...tooAtom, ...cmtAtom]));
  const udta = makeMp4Box('udta', ilst);

  const meta = makeMp4Box(
    'meta',
    asciiBytes('\x00\x00\x00\x00hdlr\x00\x00\x00\x00mdta{"generator":"Google Flow Veo 3","trainedAlgorithmicMedia":true}')
  );

  // C2PA JUMBF UUID box: d8fec3d6-1b0e-483c-9297-5828877ec481
  const c2paUuidHeader = new Uint8Array([
    0xd8, 0xfe, 0xc3, 0xd6, 0x1b, 0x0e, 0x48, 0x3c, 0x92, 0x97, 0x58, 0x28, 0x87, 0x7e, 0xc4, 0x81,
  ]);
  const c2paBody = asciiBytes(
    'jumbc2pa.claim{"claim_generator":"Google Flow / Veo 3","c2pa.actions":"c2pa.created","digitalSourceType":"trainedAlgorithmicMedia"}'
  );
  const uuidPayload = new Uint8Array(c2paUuidHeader.length + c2paBody.length);
  uuidPayload.set(c2paUuidHeader, 0);
  uuidPayload.set(c2paBody, c2paUuidHeader.length);
  const uuidBox = makeMp4Box('uuid', uuidPayload);

  const stcoPayload = new Uint8Array(12);
  const stcoView = new DataView(stcoPayload.buffer);
  stcoView.setUint32(4, 1, false);
  const moovInnerLen = mvhd.length + udta.length + meta.length + uuidBox.length + 8 + stcoPayload.length;
  const mdatOffset = ftyp.length + 8 + moovInnerLen;
  stcoView.setUint32(8, mdatOffset + 8, false);
  const stco = makeMp4Box('stco', stcoPayload);
  const trak = makeMp4Box('trak', stco);

  const moovPayload = new Uint8Array(mvhd.length + udta.length + meta.length + uuidBox.length + trak.length);
  let mp = 0;
  for (const part of [mvhd, udta, meta, uuidBox, trak]) {
    moovPayload.set(part, mp);
    mp += part.length;
  }
  const moov = makeMp4Box('moov', moovPayload);
  const mdat = makeMp4Box('mdat', new Uint8Array(1024));

  const full = new Uint8Array(ftyp.length + moov.length + mdat.length);
  full.set(ftyp, 0);
  full.set(moov, ftyp.length);
  full.set(mdat, ftyp.length + moov.length);

  return new File([full], 'sample_pika_minimax_flow_video.mp4', { type: 'video/mp4' });
}

function makeEbmlElement(idBytes: number[], data: Uint8Array): Uint8Array {
  // Encode size as 2-byte VINT (up to 16382 bytes) for clean sample construction
  const size = data.length;
  const sizeBytes =
    size < 127
      ? [0x80 | size]
      : [0x40 | ((size >> 8) & 0x3f), size & 0xff];
  const out = new Uint8Array(idBytes.length + sizeBytes.length + data.length);
  out.set(idBytes, 0);
  out.set(sizeBytes, idBytes.length);
  out.set(data, idBytes.length + sizeBytes.length);
  return out;
}

export function generateSampleWebmFile(): File {
  const docType = makeEbmlElement([0x42, 0x82], asciiBytes('webm'));
  const ebmlHeader = makeEbmlElement([0x1a, 0x45, 0xdf, 0xa3], docType);

  const muxingApp = makeEbmlElement([0x4d, 0x80], asciiBytes('Lavf60.16.100 · Pika 2.0 / Wan 2.2'));
  const writingApp = makeEbmlElement([0x57, 0x41], asciiBytes('MiniMax Hailuo Video-01'));
  const info = makeEbmlElement([0x15, 0x49, 0xa9, 0x66], new Uint8Array([...muxingApp, ...writingApp]));

  const tagName = makeEbmlElement([0x45, 0xa3], asciiBytes('AIGC_PROVENANCE'));
  const tagVal = makeEbmlElement(
    [0x44, 0x87],
    asciiBytes('{"AIGC":{"ContentProducer":"Wan2.2 / Google Flow","trainedAlgorithmicMedia":true}}')
  );
  const simpleTag = makeEbmlElement([0x67, 0xc8], new Uint8Array([...tagName, ...tagVal]));
  const tag = makeEbmlElement([0x73, 0x73], simpleTag);
  const tags = makeEbmlElement([0x12, 0x54, 0xc3, 0x67], tag);

  const cluster = makeEbmlElement([0x1f, 0x43, 0xb6, 0x75], new Uint8Array(512));
  const segment = makeEbmlElement(
    [0x18, 0x53, 0x80, 0x67],
    new Uint8Array([...info, ...tags, ...cluster])
  );

  const full = new Uint8Array(ebmlHeader.length + segment.length);
  full.set(ebmlHeader, 0);
  full.set(segment, ebmlHeader.length);

  return new File([full], 'sample_pika_wan_ebml.webm', { type: 'video/webm' });
}

import { SEO_FAQ_VI, SEO_TITLE, type SeoFaqItem } from './seo';

export type Locale = 'vi' | 'en' | 'zh';

export interface Translations {
  langName: string;
  docTitle: string;
  nav: {
    inspector: string;
    formats: string;
    verifyCli: string;
    disclaimer: string;
    pickFiles: string;
  };
  dropzone: {
    privacyBadge: string;
    headline: string;
    subtitlePrefix: string;
    subtitleSuffix: string;
    ctaButton: string;
    supportedFormats: string;
    samplePrompt: string;
    generating: string;
    sampleJpeg: string;
    samplePng: string;
    sampleMp4: string;
    sampleWebm: string;
    methodLabel: string;
    methodByteLevel: string;
    methodCanvas: string;
    preserveIcc: string;
    sonnestraLabel: string;
    sonnestraDomain: string;
  };
  camera: {
    toggleLabel: string;
    applyQueue: string;
    presetLabel: string;
    groupPhones: string;
    groupCameras: string;
    dateTimeLabel: string;
    nowBtn: string;
    make: string;
    model: string;
    lensMake: string;
    software: string;
    lensModel: string;
    focalLength: string;
    aperture: string;
    shutterSpeed: string;
    iso: string;
    gpsToggle: string;
    latitude: string;
    longitude: string;
    altitude: string;
    cities: Record<string, string>;
    notePrefix: string;
    noteSuffix: string;
  };
  workspace: {
    emptyTitle: string;
    emptyDesc: string;
    queueTitle: string;
    downloadZip: string;
    zipping: string;
    clearAll: string;
    waiting: string;
    aiDetectedShort: string;
    aiRemovedShort: string;
    cannotProcess: string;
    showPreview: string;
    hidePreview: string;
    downloadClean: string;
    origSize: string;
    cleanSize: string;
    metaRemoved: string;
    zeroedTag: string;
    verifyStatus: string;
    verifiedClean: string;
    verifiedWithCamera: string;
    remainingItems: (n: number) => string;
    platformsTitle: (n: number) => string;
    platformsClean: string;
    platformsCheck: string;
    colPlatform: string;
    colStandard: string;
    colMarkers: string;
    colLocation: string;
    aiHitsTitle: (n: number) => string;
    aiHitsCleaned: string;
    aiHitsRemaining: string;
    noAiHits: string;
    visualCompare: string;
    afterClean: string;
    beforeOrig: string;
    tabStructure: string;
    tabPrompts: string;
    tabExif: string;
    tabVerify: string;
    filterAll: string;
    filterRemoved: string;
    filterKept: string;
    noMatchingSegments: string;
    colComponent: string;
    colOffset: string;
    colSize: string;
    colAction: string;
    colDesc: string;
    actionRemoved: string;
    actionZeroed: string;
    actionModified: string;
    actionKept: string;
    noPrompts: string;
    positivePrompt: string;
    negativePrompt: string;
    modelLabel: string;
    samplerLabel: string;
    stepsLabel: string;
    cfgLabel: string;
    seedLabel: string;
    dimensionsLabel: string;
    noExif: string;
    exifTagCol: string;
    exifValCol: string;
    verifyTitle: (sizeStr: string) => string;
    verifySubInjected: string;
    verifySubClean: string;
    verifyPassedCamera: string;
    verifyPassedClean: string;
    injectedExifTitle: string;
    injectedTagCol: string;
    injectedValCol: string;
    outputPartCol: string;
    outputOffsetCol: string;
    outputSizeCol: string;
    outputRoleCol: string;
    canvasOnlyMsg: string;
    strategies: Record<
      | 'byte-level-jpeg'
      | 'byte-level-png'
      | 'byte-level-webp'
      | 'byte-level-gif'
      | 'byte-level-mp4'
      | 'byte-level-ebml'
      | 'canvas-fallback'
      | 'canvas-selected',
      string
    >;
  };
  refs: {
    s1Title: string;
    s1Desc: string;
    colFormat: string;
    colLocation: string;
    colStrategy: string;
    formats: Array<{ format: string; locations: string; strategy: string }>;
    s2Title: string;
    s2Desc: string;
    colAiPlatform: string;
    colWhere: string;
    colAiMarkers: string;
    platforms: Array<{ platform: string; where: string; markers: string }>;
    s3Title: string;
    s3Desc: string;
    cliTools: Array<{ id: string; tool: string; purpose: string; command: string }>;
    s4Title: string;
    techScopeTitle: string;
    techScopeBody: string;
    usageTitle: string;
    usageBody: string;
    s5Title: string;
    faqs: SeoFaqItem[];
  };
  footer: {
    left: string;
    partnerLabel: string;
    right: string;
  };
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  vi: {
    langName: 'Tiếng Việt',
    docTitle: SEO_TITLE,
    nav: {
      inspector: 'Trình kiểm tra',
      formats: 'Cấu trúc định dạng',
      verifyCli: 'Lệnh xác minh',
      disclaimer: 'Giới hạn & Lưu ý',
      pickFiles: 'Chọn tệp',
    },
    dropzone: {
      privacyBadge: 'Sản phẩm của người Việt · Xử lý 100% cục bộ trong Web Worker · Tệp không rời trình duyệt',
      headline: 'Kiểm tra & xóa metadata AI ở mức byte',
      subtitlePrefix:
        'Nhận diện bằng Magic Bytes, phát hiện dấu vết của Pika, MiniMax, Wan, Google Flow (Veo/Imagen), Muse, Kling, Sora, ComfyUI và loại bỏ sạch EXIF, XMP, C2PA, AIGC JSON, ',
      subtitleSuffix: ' mà không giảm chất lượng.',
      ctaButton: 'Kéo thả hoặc chọn ảnh / video',
      supportedFormats: 'JPEG · PNG · WebP · GIF · MP4 · MOV · WebM · MKV · HEIC/AVIF',
      samplePrompt: 'Tạo nhanh tệp mẫu chứa dấu vết AI để kiểm chứng:',
      generating: 'Đang tạo...',
      sampleJpeg: 'JPEG (Flow / Muse / C2PA)',
      samplePng: 'PNG (Wan 2.1 / ComfyUI)',
      sampleMp4: 'MP4 (Pika / MiniMax / Flow)',
      sampleWebm: 'WebM (Pika / Wan EBML)',
      methodLabel: 'Phương pháp xử lý ảnh:',
      methodByteLevel: 'Cắt chunk mức byte (Khuyên dùng)',
      methodCanvas: 'Vẽ lại Canvas (Nén lại pixel)',
      preserveIcc: 'Giữ lại hồ sơ màu ICC (APP2 / iCCP / ICCP)',
      sonnestraLabel: 'Tạo video AI:',
      sonnestraDomain: 'sonnestra.io.vn',
    },
    camera: {
      toggleLabel: 'Gắn thêm EXIF / XMP của máy ảnh hoặc điện thoại sau khi làm sạch',
      applyQueue: 'Áp dụng cho danh sách',
      presetLabel: 'Chọn mẫu thiết bị (Máy ảnh / Điện thoại)',
      groupPhones: 'Điện thoại',
      groupCameras: 'Máy ảnh chuyên nghiệp',
      dateTimeLabel: 'Thời gian chụp (DateTimeOriginal)',
      nowBtn: 'Hiện tại',
      make: 'Hãng sản xuất (Make)',
      model: 'Model máy (Model)',
      lensMake: 'Hãng ống kính (LensMake)',
      software: 'Phần mềm / Firmware',
      lensModel: 'Tên ống kính (LensModel)',
      focalLength: 'Tiêu cự (mm)',
      aperture: 'Khẩu độ (f/)',
      shutterSpeed: 'Tốc độ (1/x giây)',
      iso: 'ISO',
      gpsToggle: 'Gắn tọa độ GPS (Latitude / Longitude / Altitude)',
      latitude: 'Vĩ độ (Latitude, N+/S-)',
      longitude: 'Kinh độ (Longitude, E+/W-)',
      altitude: 'Độ cao (m)',
      cities: {
        hcm: 'TP. Hồ Chí Minh',
        hanoi: 'Hà Nội',
        danang: 'Đà Nẵng',
        tokyo: 'Tokyo',
        paris: 'Paris',
      },
      notePrefix:
        'Hỗ trợ chèn EXIF (TIFF IFD0/ExifIFD/GPS) + XMP vào JPEG (APP1), PNG (eXIf + iTXt), WebP (EXIF + XMP + VP8X) và MP4/MOV (udta/meta + uuid XMP) sau khi đã xóa sạch metadata cũ.',
      noteSuffix:
        'Lưu ý: thẻ EXIF/XMP chỉ là dữ liệu khai báo trong container (dùng cho lưu trữ ảnh scan phim, quản lý thư viện cá nhân hoặc kiểm thử), không tạo chữ ký mật mã C2PA và không nên dùng để ngụy tạo nguồn gốc ảnh/video AI.',
    },
    workspace: {
      emptyTitle: 'Chưa có tệp nào trong hàng đợi',
      emptyDesc:
        'Kéo thả ảnh (JPEG, PNG, WebP, GIF, HEIC, AVIF) hoặc video (MP4, MOV, WebM, MKV) vào khung phía trên, hoặc tạo nhanh các tệp mẫu của Google Flow, Pika, MiniMax, Wan, Muse để kiểm tra ngay.',
      queueTitle: 'Danh sách tệp',
      downloadZip: 'Tải ZIP',
      zipping: 'Đang nén...',
      clearAll: 'Xóa hết',
      waiting: 'Đang chờ...',
      aiDetectedShort: 'dấu vết AI',
      aiRemovedShort: 'dấu vết AI đã xóa',
      cannotProcess: 'Không thể xử lý tệp',
      showPreview: 'Xem trước',
      hidePreview: 'Ẩn xem trước',
      downloadClean: 'Tải tệp sạch',
      origSize: 'Dung lượng gốc',
      cleanSize: 'Sau khi làm sạch',
      metaRemoved: 'Metadata đã loại bỏ',
      zeroedTag: 'ghi 0',
      verifyStatus: 'Xác minh đầu ra',
      verifiedClean: 'Sạch hoàn toàn (0 sót)',
      verifiedWithCamera: '0 dấu vết AI · Đã gắn EXIF mới',
      remainingItems: (n) => `Còn ${n} mục`,
      platformsTitle: (n) => `Nhận diện nền tảng / công cụ AI (${n})`,
      platformsClean: 'Đã xóa sạch chữ ký nguồn gốc ở đầu ra',
      platformsCheck: 'Kiểm tra lại tab xác minh',
      colPlatform: 'Nền tảng / Mô hình',
      colStandard: 'Chuẩn dấu vết',
      colMarkers: 'Dấu hiệu khớp',
      colLocation: 'Vị trí gốc',
      aiHitsTitle: (n) => `Chi tiết ${n} từ khóa / thẻ định danh AI trong metadata gốc`,
      aiHitsCleaned: 'Đã xóa sạch khỏi tệp đầu ra',
      aiHitsRemaining: 'Còn lại:',
      noAiHits:
        'Không phát hiện từ khóa AI phổ biến (c2pa, trainedAlgorithmicMedia, pika, minimax, wan, flow, muse...) trong metadata gốc.',
      visualCompare: 'So sánh trực quan',
      afterClean: 'Sau khi xóa',
      beforeOrig: 'Tệp gốc',
      tabStructure: 'Cấu trúc',
      tabPrompts: 'Prompt & AIGC',
      tabExif: 'Thẻ EXIF/XMP',
      tabVerify: 'Xác minh sau xóa',
      filterAll: 'Tất cả',
      filterRemoved: 'Đã xóa / sửa',
      filterKept: 'Giữ lại',
      noMatchingSegments: 'Không có chunk/segment nào khớp với bộ lọc hiện tại.',
      colComponent: 'Thành phần / Chunk',
      colOffset: 'Offset',
      colSize: 'Kích thước',
      colAction: 'Xử lý',
      colDesc: 'Mô tả',
      actionRemoved: 'Đã xóa',
      actionZeroed: 'Ghi 0 (free/void)',
      actionModified: 'Đã sửa cờ',
      actionKept: 'Giữ lại',
      noPrompts:
        'Không có khối prompt Stable Diffusion, đồ thị ComfyUI/Wan hay JSON AIGC có cấu trúc trong tệp này.',
      positivePrompt: 'Positive Prompt',
      negativePrompt: 'Negative Prompt',
      modelLabel: 'Model / Checkpoint',
      samplerLabel: 'Sampler',
      stepsLabel: 'Steps',
      cfgLabel: 'CFG Scale',
      seedLabel: 'Seed',
      dimensionsLabel: 'Kích thước',
      noExif:
        'Không tìm thấy thẻ EXIF / XMP / IPTC cấu trúc chuẩn trong tệp này (hoặc metadata nằm trong box MP4/EBML/chunk riêng).',
      exifTagCol: 'Tên thẻ (exifr)',
      exifValCol: 'Giá trị trong tệp gốc',
      verifyTitle: (s) => `Kết quả quét lại tệp đầu ra (${s})`,
      verifySubInjected:
        'Đã xóa sạch metadata cũ & dấu vết AI, sau đó chèn EXIF/XMP thiết bị mới và đọc kiểm chứng lại bằng exifr.',
      verifySubClean:
        'Bộ phân tích nhị phân đã đọc lại toàn bộ Blob sau khi xóa để kiểm tra không còn chunk/box metadata sót.',
      verifyPassedCamera: '0 dấu vết AI · EXIF mới hợp lệ',
      verifyPassedClean: '0 metadata còn sót · Đạt',
      injectedExifTitle: 'Thẻ EXIF / XMP đã gắn trên tệp đầu ra (đọc lại bởi exifr)',
      injectedTagCol: 'Tên thẻ EXIF / XMP',
      injectedValCol: 'Giá trị trong tệp đầu ra',
      outputPartCol: 'Thành phần trong tệp đầu ra',
      outputOffsetCol: 'Offset mới',
      outputSizeCol: 'Kích thước',
      outputRoleCol: 'Vai trò',
      canvasOnlyMsg: 'Chỉ còn cấu trúc khung hình thuần túy (đã mã hóa lại qua Canvas).',
      strategies: {
        'byte-level-jpeg': 'Cắt segment JPEG mức byte (không nén lại)',
        'byte-level-png': 'Lọc whitelist chunk PNG mức byte (không nén lại)',
        'byte-level-webp': 'Cắt chunk WebP RIFF & xóa cờ VP8X',
        'byte-level-gif': 'Cắt Comment / XMP GIF mức byte (giữ nguyên hoạt ảnh)',
        'byte-level-mp4': 'Ghi đè box MP4/MOV thành free (giữ nguyên offset mdat)',
        'byte-level-ebml': 'Ghi đè Tags / Info WebM/MKV thành EBML Void (0xEC)',
        'canvas-fallback': 'Vẽ lại Canvas (phương án dự phòng định dạng)',
        'canvas-selected': 'Vẽ lại Canvas (đã chọn thủ công)',
      },
    },
    refs: {
      s1Title: '01. Vị trí metadata AI & chiến lược xử lý ở mức byte',
      s1Desc:
        'Cách tiếp cận cắt theo cấu trúc nhị phân giúp giữ nguyên vẹn điểm ảnh (pixel) và luồng video gốc, không làm giảm chất lượng do nén lại.',
      colFormat: 'Định dạng',
      colLocation: 'Vị trí chứa metadata',
      colStrategy: 'Chiến lược làm sạch',
      formats: [
        {
          format: 'JPEG',
          locations: 'APP1 (EXIF, XMP), APP11 (JUMBF / C2PA), APP13 (IPTC), COM',
          strategy:
            'Duyệt marker: xóa APP1, APP3–APP13, APP15, COM. Giữ APP0, APP2 (chỉ khi là ICC_PROFILE), APP14 (Adobe), DQT/SOF/DHT. Từ SOS (0xFFDA) trở đi sao chép nguyên bản.',
        },
        {
          format: 'PNG',
          locations: 'tEXt / iTXt / zTXt (parameters, prompt, workflow), eXIf, caBX (C2PA)',
          strategy:
            'Chỉ giữ whitelist: IHDR, PLTE, IDAT, IEND, tRNS, gAMA, cHRM, sRGB, iCCP, pHYs (và acTL/fcTL/fdAT nếu là APNG). Giải nén zTXt/iTXt để kiểm tra trước khi xóa.',
        },
        {
          format: 'WebP',
          locations: 'Chunk RIFF: EXIF, XMP, C2PA, JUMB',
          strategy:
            'Xóa các chunk EXIF, XMP, C2PA. Nếu có chunk VP8X thì xóa bit cờ EXIF (0x08) và XMP (0x04), sau đó cập nhật lại tổng kích thước RIFF ở header.',
        },
        {
          format: 'GIF',
          locations: 'Comment Extension (0x21FE), Application Extension (XMP DataXMP)',
          strategy:
            'Loại bỏ Comment và XMP Application Extension ở mức byte; giữ nguyên NETSCAPE2.0 và toàn bộ Image Descriptor / LZW frames để không mất hoạt ảnh.',
        },
        {
          format: 'MP4 / MOV',
          locations: 'Box uuid (C2PA, XMP), jumb, c2pa, udta, meta (iTunes/QuickTime ilst & keys)',
          strategy:
            'Đọc bằng file.slice() và phân tích sâu các atom ©too, ©cmt, aigc, keys/ilst. Đổi type của uuid, udta, meta, jumb, c2pa thành "free" và ghi đè 0x00, bảo toàn offset stco/co64 và mdat.',
        },
        {
          format: 'WebM / MKV',
          locations: 'EBML Segment/Tags (0x1254C367), Info/MuxingApp, Info/WritingApp, Title',
          strategy:
            'Đọc cấu trúc EBML bằng file.slice(). Chuyển các phần tử Tags và MuxingApp/WritingApp/Title thành EBML Void (0xEC) có cùng độ dài byte để giữ nguyên Cluster/Cues offset.',
        },
        {
          format: 'HEIC / AVIF / Khác',
          locations: 'Container ISO BMFF hoặc chunk riêng biệt',
          strategy:
            'Dùng phương án dự phòng Canvas (createImageBitmap → Canvas → toBlob) để xuất ra ảnh mới sạch hoàn toàn mọi metadata.',
        },
      ],
      s2Title: '02. Dấu vết đặc trưng theo từng nền tảng tạo ảnh & video AI',
      s2Desc:
        'Bộ quét chữ ký nhận diện đồng thời chuẩn C2PA/JUMBF phương Tây, thẻ AIGC TC260/CAC (Wan, MiniMax, Kling) và workflow ComfyUI cục bộ.',
      colAiPlatform: 'Nền tảng / Mô hình',
      colWhere: 'Vùng lưu trữ metadata',
      colAiMarkers: 'Từ khóa & thẻ nhận diện',
      platforms: [
        {
          platform: 'Google Flow / Veo / Imagen',
          where: 'C2PA / JUMBF (APP11, caBX, MP4 uuid/jumb) · XMP DigitalSourceType · Credit',
          markers: 'Google Flow, Veo 2/3, Imagen 3/4, Made with Google AI, trainedAlgorithmicMedia',
        },
        {
          platform: 'Pika (Pika Labs)',
          where: 'MP4/MOV moov/udta/meta/ilst (©too, ©cmt) · WebM Tags / MuxingApp',
          markers: 'pika.art, PikaLabs, Pika 1.5 / 2.0 / 2.1, Pikaffects',
        },
        {
          platform: 'MiniMax / Hailuo AI',
          where: 'MP4 udta / ©cmt / meta · JSON AIGC (TC260) · XMP CreatorTool',
          markers: 'MiniMax, Hailuo, hailuoai, Video-01, T2V-01, ContentProducer, ProduceID',
        },
        {
          platform: 'Wan (Alibaba Tongyi)',
          where: 'PNG tEXt/iTXt (ComfyUI workflow/prompt) · MP4 udta AIGC JSON · WebM Tags',
          markers: 'Wan2.1, Wan2.2, WanImageToVideo, WanVideoModelLoader, Tongyi, DashScope, AIGC',
        },
        {
          platform: 'Muse / MuseAI / Firefly',
          where: 'XMP (xmp:CreatorTool, photoshop:Credit) · C2PA APP11 / caBX · PNG tEXt',
          markers: 'MuseAI, Adobe Muse, Adobe Firefly, c2pa.actions, Content Credentials',
        },
        {
          platform: 'Kling / Sora / Runway / Midjourney',
          where: 'C2PA uuid/APP11 · AIGC JSON · MP4 ©too/©cmt · PNG parameters/XMP',
          markers: 'Kling, Kuaishou, OpenAI Sora, RunwayML Gen-3/4, Midjourney, FLUX.1',
        },
      ],
      s3Title: '03. Cách kiểm tra kết quả bằng công cụ dòng lệnh',
      s3Desc:
        'Sau khi tải tệp đã làm sạch, bạn có thể đối chiếu độc lập trên máy cá nhân bằng các công cụ kiểm định tiêu chuẩn sau.',
      cliTools: [
        {
          id: 'exiftool',
          tool: 'ExifTool',
          purpose: 'Kiểm tra toàn bộ thẻ EXIF, XMP, IPTC, PNG tEXt/iTXt còn sót theo từng nhóm',
          command: 'exiftool -a -G1 tep_clean.jpg',
        },
        {
          id: 'c2patool',
          tool: 'c2patool',
          purpose: 'Xác nhận tệp không còn manifest Content Credentials / C2PA',
          command: 'c2patool tep_clean.jpg',
        },
        {
          id: 'ffprobe',
          tool: 'FFprobe',
          purpose: 'Kiểm tra metadata cấp container và stream cho video MP4 / MOV / WebM',
          command: 'ffprobe -v quiet -show_format -show_streams tep_clean.mp4',
        },
      ],
      s4Title: '04. Giới hạn kỹ thuật & Lưu ý sử dụng có trách nhiệm',
      techScopeTitle: 'Phạm vi kỹ thuật',
      techScopeBody:
        'Công cụ này chỉ xóa được metadata nhúng ở tầng container (EXIF, XMP, IPTC, C2PA/JUMBF, AIGC JSON, PNG text chunks, MP4/WebM boxes). Các thủy vân ẩn trực tiếp trong điểm ảnh hoặc sóng âm thanh (như Google SynthID trên Flow/Veo/Imagen) và các bộ phân loại AI dựa trên đặc trưng tín hiệu sẽ không bị xóa bằng phương pháp này.',
      usageTitle: 'Mục đích sử dụng',
      usageBody:
        'Công cụ được thiết kế cho mục đích bảo vệ quyền riêng tư (xóa tọa độ GPS, thông tin thiết bị, workflow nội bộ) và làm sạch tệp trước khi lưu trữ hoặc xuất bản. Việc sử dụng để đánh lừa người khác rằng nội dung AI là ảnh/video quay chụp thật, hoặc né tránh quy định bắt buộc gắn nhãn nội dung AI, có thể vi phạm chính sách nền tảng hoặc pháp luật hiện hành.',
      s5Title: '05. Câu hỏi thường gặp (FAQ)',
      faqs: SEO_FAQ_VI,
    },
    footer: {
      left: 'CleanMeta · Công cụ Việt xử lý nhị phân cục bộ',
      partnerLabel: 'Tạo video AI tại',
      right: 'Không tải lên máy chủ · JPEG, PNG, WebP, GIF, MP4, MOV, WebM, MKV',
    },
  },

  en: {
    langName: 'English',
    docTitle: 'CleanMeta — Byte-Level AI Metadata & EXIF Stripper (Vietnam)',
    nav: {
      inspector: 'Inspector',
      formats: 'Formats',
      verifyCli: 'Verify CLI',
      disclaimer: 'Limitations',
      pickFiles: 'Select files',
    },
    dropzone: {
      privacyBadge: 'Built in Vietnam · 100% local Web Worker processing · Files never leave your browser',
      headline: 'Inspect & strip AI metadata at the byte level',
      subtitlePrefix:
        'Detects real format via Magic Bytes, identifies traces from Pika, MiniMax, Wan, Google Flow (Veo/Imagen), Muse, Kling, Sora, and ComfyUI, and removes EXIF, XMP, C2PA, AIGC JSON, ',
      subtitleSuffix: ' without re-encoding pixels.',
      ctaButton: 'Drop or select images / videos',
      supportedFormats: 'JPEG · PNG · WebP · GIF · MP4 · MOV · WebM · MKV · HEIC/AVIF',
      samplePrompt: 'No file handy? Generate a synthetic AI-tagged sample:',
      generating: 'Generating...',
      sampleJpeg: 'JPEG (Flow / Muse / C2PA)',
      samplePng: 'PNG (Wan 2.1 / ComfyUI)',
      sampleMp4: 'MP4 (Pika / MiniMax / Flow)',
      sampleWebm: 'WebM (Pika / Wan EBML)',
      methodLabel: 'Image processing mode:',
      methodByteLevel: 'Byte-level strip (Recommended)',
      methodCanvas: 'Canvas redraw (Re-encodes pixels)',
      preserveIcc: 'Preserve ICC color profile (APP2 / iCCP / ICCP)',
      sonnestraLabel: 'Create AI videos:',
      sonnestraDomain: 'sonnestra.io.vn',
    },
    camera: {
      toggleLabel: 'Attach camera or phone EXIF / XMP profile after cleaning',
      applyQueue: 'Apply to queue',
      presetLabel: 'Device preset (Camera / Phone)',
      groupPhones: 'Smartphones',
      groupCameras: 'Cameras',
      dateTimeLabel: 'Capture time (DateTimeOriginal)',
      nowBtn: 'Now',
      make: 'Manufacturer (Make)',
      model: 'Device Model',
      lensMake: 'Lens Make',
      software: 'Software / Firmware',
      lensModel: 'Lens Model',
      focalLength: 'Focal length (mm)',
      aperture: 'Aperture (f/)',
      shutterSpeed: 'Shutter (1/x s)',
      iso: 'ISO',
      gpsToggle: 'Attach GPS coordinates (Latitude / Longitude / Altitude)',
      latitude: 'Latitude (N+/S-)',
      longitude: 'Longitude (E+/W-)',
      altitude: 'Altitude (m)',
      cities: {
        hcm: 'Ho Chi Minh City',
        hanoi: 'Hanoi',
        danang: 'Da Nang',
        tokyo: 'Tokyo',
        paris: 'Paris',
      },
      notePrefix:
        'Embeds standard EXIF (TIFF IFD0/ExifIFD/GPS) + XMP into JPEG (APP1), PNG (eXIf + iTXt), WebP (EXIF + XMP + VP8X), and MP4/MOV (udta/meta + uuid XMP) after stripping prior metadata.',
      noteSuffix:
        'Note: EXIF/XMP tags are self-declared container fields (useful for film scan archiving, personal library tagging, or parser testing); they do not forge cryptographic C2PA proofs and must not be used to misrepresent AI-generated media.',
    },
    workspace: {
      emptyTitle: 'No files in queue yet',
      emptyDesc:
        'Drop images (JPEG, PNG, WebP, GIF, HEIC, AVIF) or videos (MP4, MOV, WebM, MKV) above, or generate a sample from Google Flow, Pika, MiniMax, Wan, or Muse to inspect immediately.',
      queueTitle: 'File Queue',
      downloadZip: 'Download ZIP',
      zipping: 'Zipping...',
      clearAll: 'Clear all',
      waiting: 'Pending...',
      aiDetectedShort: 'AI traces',
      aiRemovedShort: 'AI traces removed',
      cannotProcess: 'Unable to process file',
      showPreview: 'Preview',
      hidePreview: 'Hide preview',
      downloadClean: 'Download clean file',
      origSize: 'Original size',
      cleanSize: 'Output size',
      metaRemoved: 'Metadata removed',
      zeroedTag: 'zeroed',
      verifyStatus: 'Verification',
      verifiedClean: 'Verified clean (0 left)',
      verifiedWithCamera: '0 AI traces · New EXIF attached',
      remainingItems: (n) => `${n} remaining`,
      platformsTitle: (n) => `Detected AI Platforms / Generators (${n})`,
      platformsClean: 'All origin signatures stripped from output',
      platformsCheck: 'Check verification tab',
      colPlatform: 'Platform / Model',
      colStandard: 'Evidence Standard',
      colMarkers: 'Matched Markers',
      colLocation: 'Source Location',
      aiHitsTitle: (n) => `Detected ${n} AI keywords / identifiers in original metadata`,
      aiHitsCleaned: 'Completely removed from output',
      aiHitsRemaining: 'Remaining:',
      noAiHits:
        'No common AI identifiers (c2pa, trainedAlgorithmicMedia, pika, minimax, wan, flow, muse...) found in original metadata.',
      visualCompare: 'Visual comparison',
      afterClean: 'Cleaned',
      beforeOrig: 'Original',
      tabStructure: 'Structure',
      tabPrompts: 'Prompt & AIGC',
      tabExif: 'EXIF/XMP Tags',
      tabVerify: 'Verification',
      filterAll: 'All',
      filterRemoved: 'Removed / Edited',
      filterKept: 'Kept',
      noMatchingSegments: 'No chunks or segments match the current filter.',
      colComponent: 'Segment / Chunk',
      colOffset: 'Offset',
      colSize: 'Size',
      colAction: 'Action',
      colDesc: 'Description',
      actionRemoved: 'Removed',
      actionZeroed: 'Zeroed (free/void)',
      actionModified: 'Flags updated',
      actionKept: 'Kept',
      noPrompts:
        'No structured Stable Diffusion parameters, ComfyUI/Wan workflow graph, or AIGC JSON found in this file.',
      positivePrompt: 'Positive Prompt',
      negativePrompt: 'Negative Prompt',
      modelLabel: 'Model / Checkpoint',
      samplerLabel: 'Sampler',
      stepsLabel: 'Steps',
      cfgLabel: 'CFG Scale',
      seedLabel: 'Seed',
      dimensionsLabel: 'Dimensions',
      noExif:
        'No standard EXIF / XMP / IPTC tags found (or metadata resides in raw MP4/EBML/custom chunks).',
      exifTagCol: 'Tag Name (exifr)',
      exifValCol: 'Original Value',
      verifyTitle: (s) => `Output Verification Scan (${s})`,
      verifySubInjected:
        'Original metadata and AI traces were stripped, then the new device EXIF/XMP profile was embedded and re-parsed with exifr.',
      verifySubClean:
        'Binary parser re-scanned the cleaned output Blob to confirm zero tracking or AI metadata chunks remain.',
      verifyPassedCamera: '0 AI traces · Valid new EXIF',
      verifyPassedClean: '0 metadata remaining · Passed',
      injectedExifTitle: 'Attached EXIF / XMP Tags on Output (Verified by exifr)',
      injectedTagCol: 'EXIF / XMP Tag',
      injectedValCol: 'Output Value',
      outputPartCol: 'Output Component',
      outputOffsetCol: 'New Offset',
      outputSizeCol: 'Size',
      outputRoleCol: 'Role',
      canvasOnlyMsg: 'Pure decoded image stream only (re-encoded via Canvas).',
      strategies: {
        'byte-level-jpeg': 'Byte-level JPEG marker strip (lossless)',
        'byte-level-png': 'Byte-level PNG chunk whitelist (lossless)',
        'byte-level-webp': 'Byte-level WebP RIFF strip & VP8X flags',
        'byte-level-gif': 'Byte-level GIF Comment / XMP strip (animation preserved)',
        'byte-level-mp4': 'MP4/MOV box zeroing to free (mdat offsets preserved)',
        'byte-level-ebml': 'WebM/MKV Tags & Info zeroing to EBML Void (0xEC)',
        'canvas-fallback': 'Canvas redraw (format fallback)',
        'canvas-selected': 'Canvas redraw (manually selected)',
      },
    },
    refs: {
      s1Title: '01. AI Metadata Locations & Byte-Level Strategy',
      s1Desc:
        'Binary container surgery removes tracking and provenance chunks while keeping original pixel and video streams untouched.',
      colFormat: 'Format',
      colLocation: 'Metadata Locations',
      colStrategy: 'Stripping Strategy',
      formats: [
        {
          format: 'JPEG',
          locations: 'APP1 (EXIF, XMP), APP11 (JUMBF / C2PA), APP13 (IPTC), COM',
          strategy:
            'Walk markers: drop APP1, APP3–APP13, APP15, COM. Keep APP0, APP2 (ICC_PROFILE only), APP14 (Adobe), DQT/SOF/DHT. Copy verbatim from SOS (0xFFDA) onward.',
        },
        {
          format: 'PNG',
          locations: 'tEXt / iTXt / zTXt (parameters, prompt, workflow), eXIf, caBX (C2PA)',
          strategy:
            'Whitelist only IHDR, PLTE, IDAT, IEND, tRNS, gAMA, cHRM, sRGB, iCCP, pHYs (plus acTL/fcTL/fdAT for APNG). Inflate zTXt/iTXt for inspection before stripping.',
        },
        {
          format: 'WebP',
          locations: 'RIFF Chunks: EXIF, XMP, C2PA, JUMB',
          strategy:
            'Drop EXIF, XMP, C2PA chunks. Clear EXIF (0x08) and XMP (0x04) bits in VP8X flags and recalculate the RIFF header size.',
        },
        {
          format: 'GIF',
          locations: 'Comment Extension (0x21FE), Application Extension (XMP DataXMP)',
          strategy:
            'Remove Comment and XMP Application Extensions at the byte level while preserving NETSCAPE2.0 and all LZW animation frames.',
        },
        {
          format: 'MP4 / MOV',
          locations: 'uuid (C2PA, XMP), jumb, c2pa, udta, meta (iTunes/QuickTime ilst & keys)',
          strategy:
            'Stream via file.slice() and parse ©too, ©cmt, aigc, keys/ilst atoms. Rewrite box type to "free" and zero payload without changing box size so stco/co64 and mdat offsets stay valid.',
        },
        {
          format: 'WebM / MKV',
          locations: 'EBML Segment/Tags (0x1254C367), Info/MuxingApp, Info/WritingApp, Title',
          strategy:
            'Stream via file.slice(). Convert Tags, MuxingApp, WritingApp, and Title into equal-length EBML Void (0xEC) elements to preserve Cluster/Cues offsets.',
        },
        {
          format: 'HEIC / AVIF / Other',
          locations: 'ISO BMFF or custom image containers',
          strategy:
            'Uses Canvas fallback (createImageBitmap → Canvas → toBlob) to produce a clean image free of container metadata.',
        },
      ],
      s2Title: '02. Signatures by AI Image & Video Generator',
      s2Desc:
        'Combines Western C2PA/JUMBF detection, Chinese TC260/CAC AIGC provenance JSON (Wan, MiniMax, Kling), and local ComfyUI workflow inspection.',
      colAiPlatform: 'Platform / Model',
      colWhere: 'Metadata Storage',
      colAiMarkers: 'Detected Keywords & Tags',
      platforms: [
        {
          platform: 'Google Flow / Veo / Imagen',
          where: 'C2PA / JUMBF (APP11, caBX, MP4 uuid/jumb) · XMP DigitalSourceType · Credit',
          markers: 'Google Flow, Veo 2/3, Imagen 3/4, Made with Google AI, trainedAlgorithmicMedia',
        },
        {
          platform: 'Pika (Pika Labs)',
          where: 'MP4/MOV moov/udta/meta/ilst (©too, ©cmt) · WebM Tags / MuxingApp',
          markers: 'pika.art, PikaLabs, Pika 1.5 / 2.0 / 2.1, Pikaffects',
        },
        {
          platform: 'MiniMax / Hailuo AI',
          where: 'MP4 udta / ©cmt / meta · AIGC JSON (TC260) · XMP CreatorTool',
          markers: 'MiniMax, Hailuo, hailuoai, Video-01, T2V-01, ContentProducer, ProduceID',
        },
        {
          platform: 'Wan (Alibaba Tongyi)',
          where: 'PNG tEXt/iTXt (ComfyUI workflow/prompt) · MP4 udta AIGC JSON · WebM Tags',
          markers: 'Wan2.1, Wan2.2, WanImageToVideo, WanVideoModelLoader, Tongyi, DashScope, AIGC',
        },
        {
          platform: 'Muse / MuseAI / Firefly',
          where: 'XMP (xmp:CreatorTool, photoshop:Credit) · C2PA APP11 / caBX · PNG tEXt',
          markers: 'MuseAI, Adobe Muse, Adobe Firefly, c2pa.actions, Content Credentials',
        },
        {
          platform: 'Kling / Sora / Runway / Midjourney',
          where: 'C2PA uuid/APP11 · AIGC JSON · MP4 ©too/©cmt · PNG parameters/XMP',
          markers: 'Kling, Kuaishou, OpenAI Sora, RunwayML Gen-3/4, Midjourney, FLUX.1',
        },
      ],
      s3Title: '03. Independent Verification CLI Commands',
      s3Desc:
        'After downloading the cleaned output, you can verify locally using standard forensic command-line tools.',
      cliTools: [
        {
          id: 'exiftool',
          tool: 'ExifTool',
          purpose: 'Inspect all remaining EXIF, XMP, IPTC, and PNG text tags grouped by container',
          command: 'exiftool -a -G1 clean_file.jpg',
        },
        {
          id: 'c2patool',
          tool: 'c2patool',
          purpose: 'Confirm no C2PA / Content Credentials manifest remains in the file',
          command: 'c2patool clean_file.jpg',
        },
        {
          id: 'ffprobe',
          tool: 'FFprobe',
          purpose: 'Inspect container and stream metadata for MP4 / MOV / WebM videos',
          command: 'ffprobe -v quiet -show_format -show_streams clean_video.mp4',
        },
      ],
      s4Title: '04. Technical Limitations & Responsible Use',
      techScopeTitle: 'Technical Scope',
      techScopeBody:
        'This tool only strips container-level metadata (EXIF, XMP, IPTC, C2PA/JUMBF, AIGC JSON, PNG text chunks, MP4/WebM boxes). Imperceptible pixel or audio watermarks (such as Google SynthID) and signal-based AI classifiers cannot be removed by stripping container metadata.',
      usageTitle: 'Intended Use',
      usageBody:
        'Designed for personal privacy (removing GPS coordinates, device IDs, and internal workflows) and file hygiene before archiving or publishing. Using it to misrepresent AI-generated media as real camera footage or evade mandatory AI disclosure laws may violate platform terms or applicable regulations.',
      s5Title: '05. Frequently Asked Questions (FAQ)',
      faqs: [
        {
          q: 'What is CleanMeta and are my files uploaded to a server?',
          a: 'CleanMeta is a Vietnamese-built metadata inspection and stripping utility that runs 100% locally inside a browser Web Worker. Your images and videos never leave your device.',
        },
        {
          q: 'Which AI generators and metadata formats are detected?',
          a: 'It inspects C2PA/JUMBF, AIGC TC260 JSON, XMP DigitalSourceType, Stable Diffusion parameters, and ComfyUI workflows across Google Flow (Veo/Imagen), Pika, MiniMax, Wan, Muse, Kling, Sora, Runway, and Midjourney.',
        },
        {
          q: 'How does byte-level stripping differ from Canvas redrawing?',
          a: 'Byte-level surgery removes metadata segments/boxes while keeping original pixel data and video streams intact—zero re-compression and zero quality loss.',
        },
        {
          q: 'Can I attach camera EXIF tags or create AI videos as well?',
          a: 'Yes. You can optionally attach a camera or phone EXIF/XMP profile after stripping, or visit sonnestra.io.vn for AI video creation.',
        },
      ],
    },
    footer: {
      left: 'CleanMeta · Built in Vietnam · Local binary processing',
      partnerLabel: 'Create AI videos at',
      right: 'Zero uploads · JPEG, PNG, WebP, GIF, MP4, MOV, WebM, MKV',
    },
  },

  zh: {
    langName: '中文',
    docTitle: 'CleanMeta — 字节级 AI 元数据检测与无损清除工具',
    nav: {
      inspector: '检测器',
      formats: '格式结构',
      verifyCli: '验证命令',
      disclaimer: '限制与声明',
      pickFiles: '选择文件',
    },
    dropzone: {
      privacyBadge: '越南团队开发 · 100% 本地 Web Worker 处理 · 文件绝不离开您的浏览器',
      headline: '字节级 AI 元数据检测与清除',
      subtitlePrefix:
        '通过 Magic Bytes 识别真实格式，精准识别 Pika、MiniMax（海螺）、Wan（通义万相）、Google Flow (Veo/Imagen)、Muse、可灵 Kling、Sora、ComfyUI 等生成痕迹，无损清除 EXIF、XMP、C2PA、AIGC JSON、',
      subtitleSuffix: ' 等元数据，不重新压缩画质。',
      ctaButton: '拖拽或选择图片 / 视频',
      supportedFormats: 'JPEG · PNG · WebP · GIF · MP4 · MOV · WebM · MKV · HEIC/AVIF',
      samplePrompt: '手头没有测试文件？一键生成含 AI 痕迹的示例文件：',
      generating: '生成中...',
      sampleJpeg: 'JPEG（Flow / Muse / C2PA）',
      samplePng: 'PNG（Wan 2.1 / ComfyUI）',
      sampleMp4: 'MP4（Pika / MiniMax / Flow）',
      sampleWebm: 'WebM（Pika / Wan EBML）',
      methodLabel: '图片处理方式：',
      methodByteLevel: '字节级剪裁（推荐，无损）',
      methodCanvas: 'Canvas 重绘（会重新编码）',
      preserveIcc: '保留 ICC 色彩配置文件（APP2 / iCCP / ICCP）',
      sonnestraLabel: 'AI 视频创作：',
      sonnestraDomain: 'sonnestra.io.vn',
    },
    camera: {
      toggleLabel: '清理后附加指定相机或手机的 EXIF / XMP 设备信息',
      applyQueue: '应用到当前列表',
      presetLabel: '选择设备预设（相机 / 手机）',
      groupPhones: '智能手机',
      groupCameras: '专业相机',
      dateTimeLabel: '拍摄时间 (DateTimeOriginal)',
      nowBtn: '当前时间',
      make: '制造商 (Make)',
      model: '设备型号 (Model)',
      lensMake: '镜头厂商 (LensMake)',
      software: '系统 / 固件版本',
      lensModel: '镜头型号 (LensModel)',
      focalLength: '焦距 (mm)',
      aperture: '光圈 (f/)',
      shutterSpeed: '快门 (1/x 秒)',
      iso: 'ISO 感光度',
      gpsToggle: '附加 GPS 坐标（纬度 / 经度 / 海拔）',
      latitude: '纬度 (Latitude, N+/S-)',
      longitude: '经度 (Longitude, E+/W-)',
      altitude: '海拔 (m)',
      cities: {
        hcm: '胡志明市',
        hanoi: '河内',
        danang: '岘港',
        tokyo: '东京',
        paris: '巴黎',
      },
      notePrefix:
        '在彻底清除原有元数据后，向 JPEG (APP1)、PNG (eXIf + iTXt)、WebP (EXIF + XMP + VP8X) 及 MP4/MOV (udta/meta + uuid XMP) 写入标准 TIFF EXIF 与 XMP 数据。',
      noteSuffix:
        '注意：EXIF/XMP 仅为容器内声明字段（适用于胶片扫描归档、个人图库管理或解析器测试），无法伪造 C2PA 密码学签名，切勿用于虚假冒充真实拍摄内容。',
    },
    workspace: {
      emptyTitle: '队列中暂无文件',
      emptyDesc:
        '请将图片（JPEG、PNG、WebP、GIF、HEIC、AVIF）或视频（MP4、MOV、WebM、MKV）拖入上方区域，或点击示例按钮立即体验对 Google Flow、Pika、MiniMax、Wan、Muse 的检测与清理效果。',
      queueTitle: '文件队列',
      downloadZip: '打包下载 ZIP',
      zipping: '打包中...',
      clearAll: '清空列表',
      waiting: '等待中...',
      aiDetectedShort: '项 AI 痕迹',
      aiRemovedShort: '项 AI 痕迹已清除',
      cannotProcess: '无法处理该文件',
      showPreview: '预览对比',
      hidePreview: '隐藏预览',
      downloadClean: '下载清理后文件',
      origSize: '原始大小',
      cleanSize: '处理后大小',
      metaRemoved: '已移除元数据',
      zeroedTag: '已清零',
      verifyStatus: '输出验证',
      verifiedClean: '完全纯净（0 残留）',
      verifiedWithCamera: '0 AI 痕迹 · 已附加新 EXIF',
      remainingItems: (n) => `剩余 ${n} 项`,
      platformsTitle: (n) => `识别到的 AI 平台 / 生成器 (${n})`,
      platformsClean: '输出文件中已彻底清除来源标识',
      platformsCheck: '请查看验证标签页',
      colPlatform: '平台 / 模型',
      colStandard: '标识标准',
      colMarkers: '匹配特征',
      colLocation: '原始位置',
      aiHitsTitle: (n) => `在原始元数据中检测到 ${n} 个 AI 关键词 / 标识`,
      aiHitsCleaned: '已在输出文件中彻底清除',
      aiHitsRemaining: '残留：',
      noAiHits:
        '在原始元数据中未检测到常见 AI 关键词（c2pa、trainedAlgorithmicMedia、pika、minimax、wan、flow、muse 等）。',
      visualCompare: '画面对比',
      afterClean: '清理后',
      beforeOrig: '原始文件',
      tabStructure: '结构明细',
      tabPrompts: 'Prompt & AIGC',
      tabExif: 'EXIF/XMP 标签',
      tabVerify: '清理后验证',
      filterAll: '全部',
      filterRemoved: '已清除 / 修改',
      filterKept: '保留',
      noMatchingSegments: '当前筛选条件下没有匹配的区块或片段。',
      colComponent: '区块 / Chunk / Box',
      colOffset: '偏移量',
      colSize: '大小',
      colAction: '操作',
      colDesc: '说明',
      actionRemoved: '已移除',
      actionZeroed: '清零 (free/void)',
      actionModified: '已修改标志',
      actionKept: '保留',
      noPrompts: '该文件中未包含结构化的 Stable Diffusion 参数、ComfyUI/Wan 工作流或 AIGC JSON。',
      positivePrompt: '正向提示词 (Positive Prompt)',
      negativePrompt: '负向提示词 (Negative Prompt)',
      modelLabel: '模型 / Checkpoint',
      samplerLabel: '采样器 (Sampler)',
      stepsLabel: '步数 (Steps)',
      cfgLabel: 'CFG 引导系数',
      seedLabel: '随机种子 (Seed)',
      dimensionsLabel: '尺寸',
      noExif: '未检测到标准 EXIF / XMP / IPTC 标签（或元数据位于 MP4/EBML/自定义区块中）。',
      exifTagCol: '标签名称 (exifr)',
      exifValCol: '原始值',
      verifyTitle: (s) => `输出文件复检结果 (${s})`,
      verifySubInjected:
        '已彻底清除原有元数据与 AI 痕迹，随后嵌入新设备 EXIF/XMP 并使用 exifr 重新解析校验。',
      verifySubClean: '二进制解析器已重新扫描清理后的 Blob，确认无任何元数据或 AI 区块残留。',
      verifyPassedCamera: '0 AI 痕迹 · 新 EXIF 有效',
      verifyPassedClean: '0 元数据残留 · 验证通过',
      injectedExifTitle: '已写入输出文件的 EXIF / XMP 标签（exifr 复检结果）',
      injectedTagCol: 'EXIF / XMP 标签',
      injectedValCol: '输出值',
      outputPartCol: '输出文件结构',
      outputOffsetCol: '新偏移量',
      outputSizeCol: '大小',
      outputRoleCol: '作用',
      canvasOnlyMsg: '仅保留纯净图像帧（已通过 Canvas 重新编码）。',
      strategies: {
        'byte-level-jpeg': 'JPEG 字节级段剪裁（无损）',
        'byte-level-png': 'PNG 区块白名单过滤（无损）',
        'byte-level-webp': 'WebP RIFF 剪裁与 VP8X 标志清理',
        'byte-level-gif': 'GIF 注释与 XMP 字节级清除（保留动图）',
        'byte-level-mp4': 'MP4/MOV 元数据 Box 覆写为 free（保持 mdat 偏移不变）',
        'byte-level-ebml': 'WebM/MKV Tags 与 Info 覆写为 EBML Void (0xEC)',
        'canvas-fallback': 'Canvas 重绘（格式兜底方案）',
        'canvas-selected': 'Canvas 重绘（手动选择）',
      },
    },
    refs: {
      s1Title: '01. AI 元数据存储位置与字节级清理策略',
      s1Desc: '通过二进制容器级剪裁精准去除标识区块，保持原始像素与视频码流完整无损。',
      colFormat: '格式',
      colLocation: '元数据位置',
      colStrategy: '清理策略',
      formats: [
        {
          format: 'JPEG',
          locations: 'APP1 (EXIF, XMP), APP11 (JUMBF / C2PA), APP13 (IPTC), COM',
          strategy:
            '遍历 Marker：移除 APP1、APP3–APP13、APP15、COM；保留 APP0、APP2（仅 ICC_PROFILE）、APP14 (Adobe)、DQT/SOF/DHT；从 SOS (0xFFDA) 起原样复制。',
        },
        {
          format: 'PNG',
          locations: 'tEXt / iTXt / zTXt (parameters, prompt, workflow), eXIf, caBX (C2PA)',
          strategy:
            '仅保留白名单：IHDR、PLTE、IDAT、IEND、tRNS、gAMA、cHRM、sRGB、iCCP、pHYs（以及 APNG 的 acTL/fcTL/fdAT）。清理前先解压 zTXt/iTXt 以展示详细参数。',
        },
        {
          format: 'WebP',
          locations: 'RIFF 区块：EXIF、XMP、C2PA、JUMB',
          strategy:
            '删除 EXIF、XMP、C2PA 区块，清除 VP8X 标志中的 EXIF (0x08) 与 XMP (0x04) 位，并重算 RIFF 文件头总长度。',
        },
        {
          format: 'GIF',
          locations: 'Comment Extension (0x21FE)、Application Extension (XMP DataXMP)',
          strategy:
            '在字节层移除注释和 XMP 扩展块，保留 NETSCAPE2.0 循环控制与全部 LZW 图像帧。',
        },
        {
          format: 'MP4 / MOV',
          locations: 'uuid (C2PA, XMP), jumb, c2pa, udta, meta (iTunes/QuickTime ilst & keys)',
          strategy:
            '通过 file.slice() 流式扫描并解析 ©too、©cmt、aigc、keys/ilst；将盒类型改为 "free" 并填充 0x00，保持总长度不变以确保 stco/co64 与 mdat 偏移不错位。',
        },
        {
          format: 'WebM / MKV',
          locations: 'EBML Segment/Tags (0x1254C367)、Info/MuxingApp、Info/WritingApp、Title',
          strategy:
            '通过 file.slice() 解析 EBML，将 Tags 与 MuxingApp/WritingApp/Title 覆写为等长 EBML Void (0xEC)，确保 Cluster/Cues 索引不变。',
        },
        {
          format: 'HEIC / AVIF / 其他',
          locations: 'ISO BMFF 或特定图像容器',
          strategy:
            '自动启用 Canvas 兜底方案（createImageBitmap → Canvas → toBlob）导出完全不含元数据的新图像。',
        },
      ],
      s2Title: '02. 主流 AI 图像与视频平台特征矩阵',
      s2Desc:
        '同时覆盖西方 C2PA/JUMBF 标准、中国 TC260/CAC AIGC 标识（通义万相 Wan、MiniMax 海螺、可灵 Kling）以及本地 ComfyUI 工作流。',
      colAiPlatform: '平台 / 模型',
      colWhere: '元数据存放位置',
      colAiMarkers: '识别关键词与字段',
      platforms: [
        {
          platform: 'Google Flow / Veo / Imagen',
          where: 'C2PA / JUMBF (APP11, caBX, MP4 uuid/jumb) · XMP DigitalSourceType · Credit',
          markers: 'Google Flow, Veo 2/3, Imagen 3/4, Made with Google AI, trainedAlgorithmicMedia',
        },
        {
          platform: 'Pika (Pika Labs)',
          where: 'MP4/MOV moov/udta/meta/ilst (©too, ©cmt) · WebM Tags / MuxingApp',
          markers: 'pika.art, PikaLabs, Pika 1.5 / 2.0 / 2.1, Pikaffects',
        },
        {
          platform: 'MiniMax / 海螺 AI (Hailuo)',
          where: 'MP4 udta / ©cmt / meta · AIGC JSON (TC260) · XMP CreatorTool',
          markers: 'MiniMax, Hailuo, hailuoai, Video-01, T2V-01, ContentProducer, ProduceID',
        },
        {
          platform: 'Wan (阿里通义万相)',
          where: 'PNG tEXt/iTXt (ComfyUI workflow/prompt) · MP4 udta AIGC JSON · WebM Tags',
          markers: 'Wan2.1, Wan2.2, WanImageToVideo, WanVideoModelLoader, Tongyi, DashScope, AIGC',
        },
        {
          platform: 'Muse / MuseAI / Firefly',
          where: 'XMP (xmp:CreatorTool, photoshop:Credit) · C2PA APP11 / caBX · PNG tEXt',
          markers: 'MuseAI, Adobe Muse, Adobe Firefly, c2pa.actions, Content Credentials',
        },
        {
          platform: '可灵 Kling / Sora / Runway / Midjourney',
          where: 'C2PA uuid/APP11 · AIGC JSON · MP4 ©too/©cmt · PNG parameters/XMP',
          markers: 'Kling, Kuaishou, OpenAI Sora, RunwayML Gen-3/4, Midjourney, FLUX.1',
        },
      ],
      s3Title: '03. 本地命令行独立验证方法',
      s3Desc: '下载清理后的文件后，可使用以下专业工具在本地进一步核验是否有残留字段。',
      cliTools: [
        {
          id: 'exiftool',
          tool: 'ExifTool',
          purpose: '按分组全面检查残留的 EXIF、XMP、IPTC 及 PNG 文本块',
          command: 'exiftool -a -G1 clean_file.jpg',
        },
        {
          id: 'c2patool',
          tool: 'c2patool',
          purpose: '确认文件中已不存在 C2PA / Content Credentials 声明',
          command: 'c2patool clean_file.jpg',
        },
        {
          id: 'ffprobe',
          tool: 'FFprobe',
          purpose: '检查 MP4 / MOV / WebM 视频的容器级与流级元数据',
          command: 'ffprobe -v quiet -show_format -show_streams clean_video.mp4',
        },
      ],
      s4Title: '04. 技术局限与合规使用声明',
      techScopeTitle: '技术适用范围',
      techScopeBody:
        '本工具仅清除容器层嵌入的元数据（EXIF、XMP、IPTC、C2PA/JUMBF、AIGC JSON、PNG 文本块及 MP4/WebM Box）。直接嵌入像素或音频频域的隐形数字水印（如 Google SynthID）以及基于图像/视频信号特征的 AI 检测器无法通过清除元数据来去除。',
      usageTitle: '合规使用提示',
      usageBody:
        '本工具适用于隐私保护（清除 GPS 位置、设备型号、内部工作流参数）及文件归档清理。请勿将其用于将 AI 生成内容伪装为真实拍摄影像，或规避平台/法规要求的 AI 内容强制标识义务。',
      s5Title: '05. 常见问题 (FAQ)',
      faqs: [
        {
          q: '什么是 CleanMeta？文件会上传到服务器吗？',
          a: 'CleanMeta 是由越南工程师团队开发的字节级元数据检测与清理工具，所有解析和移除操作均在浏览器 Web Worker 本地完成，图片与视频绝不会上传服务器。',
        },
        {
          q: '支持识别和清理哪些 AI 平台的元数据？',
          a: '支持检测 Google Flow (Veo/Imagen)、Pika、MiniMax（海螺）、通义万相 Wan、Muse、可灵 Kling、Sora、Runway、Midjourney、Stable Diffusion 及 ComfyUI 工作流和 C2PA/AIGC 标识。',
        },
        {
          q: '字节级清除与 Canvas 重绘有什么区别？',
          a: '字节级清除直接剔除元数据区块或将视频 Box 清零，不触碰原始像素和视频编码流，做到真正无损、画质零下降。',
        },
        {
          q: '清理后可以补充相机 EXIF 信息或体验 AI 视频生成吗？',
          a: '可以。清理后可按需附加指定相机/手机的 EXIF/XMP 参数，也欢迎访问 sonnestra.io.vn 在线创作 AI 视频。',
        },
      ],
    },
    footer: {
      left: 'CleanMeta · 越南团队开发 · 浏览器本地二进制处理',
      partnerLabel: 'AI 视频创作：',
      right: '不上传服务器 · JPEG, PNG, WebP, GIF, MP4, MOV, WebM, MKV',
    },
  },
};

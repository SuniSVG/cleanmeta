import type { FilterPresetId } from './color-filters';
import type { AiSignalId } from './metadata/types';
import type { Locale } from './i18n';

export interface StudioTranslations {
  capturePhotoBtn: string;
  cameraModal: {
    title: string;
    subtitle: string;
    switchCamera: string;
    captureBtn: string;
    retakeBtn: string;
    usePhotoBtn: string;
    closeBtn: string;
    filterLabel: string;
    requesting: string;
    errorPermission: string;
    errorNoDevice: string;
  };
  detector: {
    tabLabel: string;
    badgeLabel: string;
    title: string;
    subtitle: string;
    likelihoodIndex: string;
    mediaKindImage: string;
    mediaKindVideo: string;
    verdicts: {
      'confirmed-ai': { label: string; desc: string };
      'likely-ai': { label: string; desc: string };
      inconclusive: { label: string; desc: string };
      'likely-authentic': { label: string; desc: string };
    };
    colSignal: string;
    colDirection: string;
    colStrength: string;
    colMeasurement: string;
    dirAi: string;
    dirAuthentic: string;
    dirNeutral: string;
    strStrong: string;
    strModerate: string;
    strMinor: string;
    signals: Record<AiSignalId, string>;
    pixelSummaryTitle: string;
    dimLabel: string;
    noiseFloorLabel: string;
    edgeEnergyLabel: string;
    highSatLabel: string;
    rgCorrLabel: string;
    aiGridYes: string;
    aiGridNo: string;
    disclaimer: string;
  };
  studio: {
    tabLabel: string;
    title: string;
    subtitle: string;
    videoFrameNote: string;
    presetLabel: string;
    presets: Record<FilterPresetId, string>;
    brightness: string;
    contrast: string;
    saturation: string;
    warmth: string;
    vignette: string;
    grain: string;
    outputFormat: string;
    resetBtn: string;
    recaptureToQueueBtn: string;
    downloadBtn: string;
    compareToggleAfter: string;
    compareToggleBefore: string;
    processing: string;
    cameraProfileHintOn: string;
    cameraProfileHintOff: string;
  };
}

export const STUDIO_TRANSLATIONS: Record<Locale, StudioTranslations> = {
  vi: {
    capturePhotoBtn: 'Chụp ảnh (Camera)',
    cameraModal: {
      title: 'Chụp ảnh trực tiếp từ Camera',
      subtitle: 'Chọn bộ lọc màu trực tiếp và chụp ảnh sạch metadata đưa ngay vào hàng đợi CleanMeta.',
      switchCamera: 'Đổi camera',
      captureBtn: 'Chụp ảnh',
      retakeBtn: 'Chụp lại',
      usePhotoBtn: 'Đưa vào hàng đợi CleanMeta',
      closeBtn: 'Đóng',
      filterLabel: 'Bộ lọc màu trực tiếp:',
      requesting: 'Đang mở camera...',
      errorPermission: 'Không có quyền truy cập Camera. Vui lòng cấp quyền camera trên trình duyệt.',
      errorNoDevice: 'Không tìm thấy thiết bị Camera khả dụng trên máy của bạn.',
    },
    detector: {
      tabLabel: 'Detect AI Media',
      badgeLabel: 'AI Media Detector',
      title: 'Phân tích phát hiện AI Media đa tầng',
      subtitle:
        'Kết hợp kiểm tra chữ ký nguồn gốc (C2PA / AIGC / ComfyUI), tính nhất quán EXIF phần cứng, hình học lưới latent và thống kê nhiễu điểm ảnh cục bộ.',
      likelihoodIndex: 'Chỉ số tín hiệu AI',
      mediaKindImage: 'Ảnh tĩnh',
      mediaKindVideo: 'Video',
      verdicts: {
        'confirmed-ai': {
          label: 'Xác nhận nội dung AI (có dấu vết gốc)',
          desc: 'Tìm thấy chữ ký nguồn gốc AI rõ ràng (C2PA, AIGC JSON, ComfyUI/SD prompt hoặc thẻ nền tảng AI) trong container gốc.',
        },
        'likely-ai': {
          label: 'Nghi ngờ cao là AI / Đồ họa tổng hợp',
          desc: 'Không có chữ ký tường minh nhưng thiếu thông số máy ảnh vật lý kèm độ phân giải lưới latent hoặc nền nhiễu điểm ảnh bất thường.',
        },
        inconclusive: {
          label: 'Chưa đủ kết luận (Đã mất EXIF / Trung tính)',
          desc: 'Tệp không còn thẻ nguồn gốc AI lẫn thông số máy ảnh gốc (thường gặp khi ảnh đã qua mạng xã hội hoặc chỉnh sửa).',
        },
        'likely-authentic': {
          label: 'Khả năng cao là ảnh / video quay chụp thật',
          desc: 'Có bộ thông số phần cứng & quang học máy ảnh nhất quán, không có dấu vết AI và đặc trưng nhiễu cảm biến tự nhiên.',
        },
      },
      colSignal: 'Tín hiệu kiểm tra',
      colDirection: 'Xu hướng',
      colStrength: 'Trọng số',
      colMeasurement: 'Giá trị đo thực tế',
      dirAi: 'Nghiêng về AI',
      dirAuthentic: 'Nghiêng về ảnh thật',
      dirNeutral: 'Trung tính',
      strStrong: 'Mạnh',
      strModerate: 'Trung bình',
      strMinor: 'Nhẹ',
      signals: {
        provenance: 'Chữ ký nguồn gốc & Metadata AI (C2PA / AIGC / Workflow)',
        'hardware-exif': 'Tính nhất quán EXIF phần cứng & thông số quang học',
        geometry: 'Độ phân giải & cấu trúc lưới Latent (×64)',
        'noise-residual': 'Nhiễu cao tần vùng phẳng (Laplacian σ)',
        'chroma-correlation': 'Tương quan màu R-G & bão hòa cực đại',
        'encoder-tag': 'Chuỗi mã hóa phần mềm / Container tổng hợp',
      },
      pixelSummaryTitle: 'Thông số phân tích tín hiệu điểm ảnh cục bộ',
      dimLabel: 'Kích thước gốc',
      noiseFloorLabel: 'Nhiễu vùng phẳng (σ)',
      edgeEnergyLabel: 'Năng lượng biên',
      highSatLabel: 'Tỉ lệ bão hòa cao',
      rgCorrLabel: 'Tương quan R-G',
      aiGridYes: 'Khớp lưới AI ×64',
      aiGridNo: 'Tỉ lệ thường',
      disclaimer:
        'Lưu ý khoa học: Chỉ các thẻ C2PA, AIGC hoặc workflow nhúng trong tệp mới là bằng chứng chắc chắn. Các chỉ số điểm ảnh chỉ mang tính tham khảo xác suất và không thay thế kết luận pháp lý.',
    },
    studio: {
      tabLabel: 'Bộ lọc màu & Chụp lại',
      title: 'Studio Bộ lọc màu & Chụp lại ảnh',
      subtitle:
        'Chỉnh màu theo preset phim hoặc thông số thủ công, sau đó chụp/kết xuất lại thành tệp ảnh mới sạch hoàn toàn metadata.',
      videoFrameNote:
        'Đang lấy khung hình đại diện của video để áp dụng bộ lọc màu và chụp thành ảnh tĩnh sạch.',
      presetLabel: 'Bộ lọc màu nhanh',
      presets: {
        original: 'Nguyên bản',
        portra: 'Film Portra',
        velvia: 'Fuji Velvia',
        cinestill: 'Cinestill 800T',
        sunset: 'Nắng ấm',
        noir: 'Đen trắng Noir',
        matte: 'Matte Cổ điển',
        hdr: 'Trong trẻo HDR',
      },
      brightness: 'Độ sáng',
      contrast: 'Tương phản',
      saturation: 'Độ bão hòa',
      warmth: 'Nhiệt màu ấm/lạnh',
      vignette: 'Tối góc quang học (Vignette)',
      grain: 'Hạt phim (Film Grain)',
      outputFormat: 'Định dạng xuất',
      resetBtn: 'Đặt lại',
      recaptureToQueueBtn: 'Chụp lại & đưa vào hàng đợi',
      downloadBtn: 'Tải ảnh đã chỉnh',
      compareToggleAfter: 'Sau bộ lọc',
      compareToggleBefore: 'Ảnh gốc',
      processing: 'Đang kết xuất...',
      cameraProfileHintOn: 'Hồ sơ EXIF máy ảnh đang bật sẽ tự động được gắn vào ảnh chụp lại.',
      cameraProfileHintOff: 'Ảnh chụp lại sẽ được xuất sạch 100% metadata gốc.',
    },
  },

  en: {
    capturePhotoBtn: 'Take Photo (Camera)',
    cameraModal: {
      title: 'Live Camera Photo Capture',
      subtitle: 'Preview real-time color filters and capture a clean, metadata-free photo straight into CleanMeta.',
      switchCamera: 'Switch camera',
      captureBtn: 'Capture',
      retakeBtn: 'Retake',
      usePhotoBtn: 'Send to CleanMeta Queue',
      closeBtn: 'Close',
      filterLabel: 'Live color filter:',
      requesting: 'Starting camera...',
      errorPermission: 'Camera access denied. Please allow camera permission in your browser.',
      errorNoDevice: 'No usable camera device was found.',
    },
    detector: {
      tabLabel: 'AI Media Detector',
      badgeLabel: 'AI Media Detector',
      title: 'Multi-Layer AI Media Detection',
      subtitle:
        'Combines container provenance checks (C2PA / AIGC / ComfyUI), hardware EXIF consistency, latent grid geometry, and local pixel noise statistics.',
      likelihoodIndex: 'AI Signal Index',
      mediaKindImage: 'Image',
      mediaKindVideo: 'Video',
      verdicts: {
        'confirmed-ai': {
          label: 'Confirmed AI-Generated (Metadata Proof)',
          desc: 'Explicit AI origin markers (C2PA, AIGC JSON, ComfyUI/SD prompt, or AI generator tags) were found in the original file.',
        },
        'likely-ai': {
          label: 'Likely AI / Synthetic Media',
          desc: 'No explicit manifest found, but physical camera EXIF is absent alongside latent-grid geometry or low smooth-patch sensor noise.',
        },
        inconclusive: {
          label: 'Inconclusive (Stripped / Neutral)',
          desc: 'Neither AI provenance tags nor physical camera hardware EXIF remain (common after social media re-compression or stripping).',
        },
        'likely-authentic': {
          label: 'Likely Authentic Camera Media',
          desc: 'Consistent camera hardware & exposure EXIF tags with zero AI signatures and natural sensor noise residual.',
        },
      },
      colSignal: 'Forensic Signal',
      colDirection: 'Leaning',
      colStrength: 'Weight',
      colMeasurement: 'Measured Value',
      dirAi: 'AI-leaning',
      dirAuthentic: 'Camera-leaning',
      dirNeutral: 'Neutral',
      strStrong: 'Strong',
      strModerate: 'Moderate',
      strMinor: 'Minor',
      signals: {
        provenance: 'AI Provenance & Manifests (C2PA / AIGC / Workflow)',
        'hardware-exif': 'Camera Hardware EXIF & Optical Consistency',
        geometry: 'Resolution & Latent Grid Geometry (×64)',
        'noise-residual': 'Smooth-Region Noise Floor (Laplacian σ)',
        'chroma-correlation': 'R-G Residual Correlation & High Saturation',
        'encoder-tag': 'Synthetic Encoder / Software Muxer Tag',
      },
      pixelSummaryTitle: 'Local Pixel Signal Measurements',
      dimLabel: 'Dimensions',
      noiseFloorLabel: 'Smooth Noise (σ)',
      edgeEnergyLabel: 'Edge Energy',
      highSatLabel: 'High Saturation',
      rgCorrLabel: 'R-G Correlation',
      aiGridYes: '×64 AI Grid Match',
      aiGridNo: 'Standard Ratio',
      disclaimer:
        'Forensic note: Only embedded C2PA, AIGC, or workflow tags provide deterministic proof. Pixel-level statistics are probabilistic indicators only.',
    },
    studio: {
      tabLabel: 'Color Filter & Re-capture',
      title: 'Color Filter & Photo Re-capture Studio',
      subtitle:
        'Grade with film presets or manual controls, then re-capture and export a clean photo free of legacy metadata.',
      videoFrameNote:
        'Using the decoded video keyframe to apply color grading and capture a clean static photo.',
      presetLabel: 'Color Presets',
      presets: {
        original: 'Original',
        portra: 'Film Portra',
        velvia: 'Fuji Velvia',
        cinestill: 'Cinestill 800T',
        sunset: 'Warm Sunset',
        noir: 'Noir B&W',
        matte: 'Matte Vintage',
        hdr: 'Crisp HDR',
      },
      brightness: 'Brightness',
      contrast: 'Contrast',
      saturation: 'Saturation',
      warmth: 'Warmth / Tint',
      vignette: 'Optical Vignette',
      grain: 'Film Grain',
      outputFormat: 'Output Format',
      resetBtn: 'Reset',
      recaptureToQueueBtn: 'Re-capture & Add to Queue',
      downloadBtn: 'Download Filtered Photo',
      compareToggleAfter: 'Filtered',
      compareToggleBefore: 'Original',
      processing: 'Rendering...',
      cameraProfileHintOn: 'Active Camera EXIF profile will be embedded into the re-captured photo.',
      cameraProfileHintOff: 'Re-captured photo will be exported completely free of metadata.',
    },
  },

  zh: {
    capturePhotoBtn: '相机拍照',
    cameraModal: {
      title: '实时相机拍照',
      subtitle: '支持实时套用色彩滤镜，拍摄后直接生成无旧元数据干扰的纯净照片并送入 CleanMeta 队列。',
      switchCamera: '切换摄像头',
      captureBtn: '拍照',
      retakeBtn: '重拍',
      usePhotoBtn: '添加到 CleanMeta 队列',
      closeBtn: '关闭',
      filterLabel: '实时色彩滤镜：',
      requesting: '正在启动摄像头...',
      errorPermission: '无法访问摄像头，请在浏览器中授予相机权限。',
      errorNoDevice: '未检测到可用的摄像头设备。',
    },
    detector: {
      tabLabel: 'AI 媒体检测',
      badgeLabel: 'AI Media Detector',
      title: '多层 AI 媒体检测分析',
      subtitle:
        '综合检查容器溯源标识（C2PA / AIGC / ComfyUI）、相机硬件 EXIF 一致性、潜在空间网格尺寸及本地像素噪声统计特征。',
      likelihoodIndex: 'AI 信号指数',
      mediaKindImage: '静态图片',
      mediaKindVideo: '视频文件',
      verdicts: {
        'confirmed-ai': {
          label: '确认为 AI 生成内容（含元数据证据）',
          desc: '在原始容器中找到明确的 AI 来源标记（C2PA、AIGC JSON、ComfyUI/SD 提示词或平台标签）。',
        },
        'likely-ai': {
          label: '高度疑似 AI / 合成媒体',
          desc: '未发现显式声明，但缺少真实相机硬件参数，同时符合潜在空间网格尺寸或平滑区域低噪点特征。',
        },
        inconclusive: {
          label: '无法确定（元数据已缺失 / 中性）',
          desc: '文件既无 AI 溯源字段也无物理相机 EXIF（常见于社交平台二次压缩或已清理的文件）。',
        },
        'likely-authentic': {
          label: '高度疑似真实相机拍摄',
          desc: '具备一致的相机型号与曝光三要素 EXIF，无 AI 标记且传感器噪声分布自然。',
        },
      },
      colSignal: '检测维度',
      colDirection: '倾向',
      colStrength: '权重',
      colMeasurement: '实测指标',
      dirAi: '偏向 AI',
      dirAuthentic: '偏向实拍',
      dirNeutral: '中性',
      strStrong: '强',
      strModerate: '中',
      strMinor: '弱',
      signals: {
        provenance: 'AI 溯源与工作流标记 (C2PA / AIGC / Workflow)',
        'hardware-exif': '相机硬件 EXIF 与光学曝光一致性',
        geometry: '分辨率与潜在网格特征 (×64)',
        'noise-residual': '平滑区域高频噪声底噪 (Laplacian σ)',
        'chroma-correlation': 'R-G 通道残差相关性与高饱和占比',
        'encoder-tag': '合成编码器 / 软件封装特征',
      },
      pixelSummaryTitle: '本地像素信号实测数据',
      dimLabel: '原始分辨率',
      noiseFloorLabel: '平滑底噪 (σ)',
      edgeEnergyLabel: '边缘能量',
      highSatLabel: '高饱和占比',
      rgCorrLabel: 'R-G 相关性',
      aiGridYes: '匹配 ×64 AI 网格',
      aiGridNo: '常规比例',
      disclaimer:
        '技术提示：仅嵌入文件中的 C2PA、AIGC 或工作流字段属于确定性证据；像素统计指标仅供参考概率评估。',
    },
    studio: {
      tabLabel: '色彩滤镜与重拍',
      title: '色彩滤镜与照片重拍工作台',
      subtitle: '套用胶片色彩预设或手动调色，随后重新渲染/重拍导出完全不含旧元数据的纯净照片。',
      videoFrameNote: '当前将截取视频代表帧用于调色并重拍导出为纯净静态照片。',
      presetLabel: '快速色彩预设',
      presets: {
        original: '原图',
        portra: 'Portra 胶片',
        velvia: '富士 Velvia',
        cinestill: '电影 800T',
        sunset: '暖阳日落',
        noir: '黑白 Noir',
        matte: '复古 Matte',
        hdr: '通透 HDR',
      },
      brightness: '亮度',
      contrast: '对比度',
      saturation: '饱和度',
      warmth: '色温暖冷',
      vignette: '光学暗角 (Vignette)',
      grain: '胶片颗粒 (Grain)',
      outputFormat: '导出格式',
      resetBtn: '重置',
      recaptureToQueueBtn: '重拍并加入队列',
      downloadBtn: '下载调色照片',
      compareToggleAfter: '调色后',
      compareToggleBefore: '原图',
      processing: '正在导出...',
      cameraProfileHintOn: '已开启的相机 EXIF 配置将自动写入重拍导出的照片中。',
      cameraProfileHintOff: '重拍导出的照片将完全清除所有历史元数据。',
    },
  },
};

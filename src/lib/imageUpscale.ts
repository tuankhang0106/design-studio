export type ImageExportFormat = 'png' | 'jpeg' | 'webp'

export interface ExportFormatOption {
  id: ImageExportFormat
  label: string
  extension: string
  mimeType: string
  hint: string
}

export const IMAGE_EXPORT_FORMAT_OPTIONS: ReadonlyArray<ExportFormatOption> = [
  {
    id: 'png',
    label: 'PNG',
    extension: 'png',
    mimeType: 'image/png',
    hint: 'Nền trong suốt • Nét gốc tối đa',
  },
  {
    id: 'jpeg',
    label: 'JPG',
    extension: 'jpg',
    mimeType: 'image/jpeg',
    hint: 'Nền trắng sạch • Gửi Zalo cực nhanh (92%)',
  },
  {
    id: 'webp',
    label: 'WebP',
    extension: 'webp',
    mimeType: 'image/webp',
    hint: 'Giữ nền trong suốt • File siêu nhẹ (92%)',
  },
]

export interface UpscaleResult {
  blob: Blob
  origWidth: number
  origHeight: number
  width: number
  height: number
  engine: 'server' | 'canvas'
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    if (!src.startsWith('blob:') && !src.startsWith('data:')) {
      img.crossOrigin = 'anonymous'
    }
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Không thể đọc dữ liệu ảnh để làm nét'))
    img.src = src
  })
}

async function resolveSourceBlob(source: File | Blob | string): Promise<Blob> {
  if (source instanceof Blob) return source
  const res = await fetch(source)
  if (!res.ok) throw new Error('Không thể tải dữ liệu ảnh nguồn')
  return res.blob()
}

/**
 * Dự phòng phóng to 2x & tăng nét nhẹ ngay trên trình duyệt bằng Canvas 2D
 * khi Backend AI (cổng 8200) chưa chạy.
 */
async function canvasUpscale2x(source: File | Blob | string, scale = 2): Promise<UpscaleResult> {
  const objectUrl = source instanceof Blob ? URL.createObjectURL(source) : null
  try {
    const img = await loadHtmlImage(objectUrl || (source as string))
    const origW = img.naturalWidth || img.width || 1
    const origH = img.naturalHeight || img.height || 1
    const maxDim = 2600
    let targetW = Math.round(origW * scale)
    let targetH = Math.round(origH * scale)
    if (Math.max(targetW, targetH) > maxDim) {
      const ratio = maxDim / Math.max(targetW, targetH)
      targetW = Math.max(origW, Math.round(targetW * ratio))
      targetH = Math.max(origH, Math.round(targetH * ratio))
    }

    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Không thể khởi tạo Canvas 2D')

    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, 0, 0, targetW, targetH)

    // Áp bộ lọc unsharp nhẹ chỉ lên kênh RGB tại các pixel có độ đục để tránh viền tối
    const imageData = ctx.getImageData(0, 0, targetW, targetH)
    const src = new Uint8ClampedArray(imageData.data)
    const dst = imageData.data
    const amount = 0.24

    for (let y = 1; y < targetH - 1; y++) {
      for (let x = 1; x < targetW - 1; x++) {
        const idx = (y * targetW + x) * 4
        const alpha = src[idx + 3]
        if (alpha < 24) continue

        for (let c = 0; c < 3; c++) {
          const center = src[idx + c]
          const blur =
            (src[idx - 4 + c] +
              src[idx + 4 + c] +
              src[idx - targetW * 4 + c] +
              src[idx + targetW * 4 + c]) *
            0.25
          const sharpened = center + (center - blur) * amount
          dst[idx + c] = Math.max(0, Math.min(255, Math.round(sharpened)))
        }
      }
    }
    ctx.putImageData(imageData, 0, 0)

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), 'image/png', 1.0))
    if (!blob) throw new Error('Không thể tạo ảnh sau khi làm nét')

    return {
      blob,
      origWidth: origW,
      origHeight: origH,
      width: targetW,
      height: targetH,
      engine: 'canvas',
    }
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl)
  }
}

/**
 * Tăng độ phân giải 2x & làm nét ảnh: ưu tiên API Backend (Pillow Lanczos + chống viền đen RGBA),
 * tự động fallback sang Canvas 2D nếu backend chưa bật.
 */
export async function upscaleImage2x(
  source: File | Blob | string,
  options: { scale?: number; sharpen?: number } = {}
): Promise<UpscaleResult> {
  const scale = options.scale ?? 2
  const sharpen = options.sharpen ?? 1.25

  try {
    const srcBlob = await resolveSourceBlob(source)
    const formData = new FormData()
    formData.append('file', srcBlob, 'image.png')
    formData.append('scale', String(scale))
    formData.append('sharpen', String(sharpen))

    const res = await fetch('/api/poster/upscale', {
      method: 'POST',
      body: formData,
    })
    if (!res.ok) {
      throw new Error(`Upscale API error: ${res.status}`)
    }

    const outBlob = await res.blob()
    const origHeader = res.headers.get('X-Original-Size') || ''
    const outHeader = res.headers.get('X-Output-Size') || ''
    const [ow, oh] = origHeader.split('x').map((n) => parseInt(n, 10) || 0)
    const [w, h] = outHeader.split('x').map((n) => parseInt(n, 10) || 0)

    if (w > 0 && h > 0) {
      return {
        blob: outBlob,
        origWidth: ow,
        origHeight: oh,
        width: w,
        height: h,
        engine: 'server',
      }
    }

    const probeUrl = URL.createObjectURL(outBlob)
    try {
      const img = await loadHtmlImage(probeUrl)
      return {
        blob: outBlob,
        origWidth: ow || Math.round((img.naturalWidth || 1) / scale),
        origHeight: oh || Math.round((img.naturalHeight || 1) / scale),
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        engine: 'server',
      }
    } finally {
      URL.revokeObjectURL(probeUrl)
    }
  } catch {
    return canvasUpscale2x(source, scale)
  }
}

/**
 * Xuất Canvas ra Blob theo định dạng PNG / JPG / WebP.
 * Riêng JPG tự động lót nền trắng để vùng trong suốt không bị chuyển thành đen.
 */
export async function exportCanvasToBlob(
  sourceCanvas: HTMLCanvasElement,
  format: ImageExportFormat,
  options: { quality?: number; jpegBackground?: string } = {}
): Promise<Blob | null> {
  const quality = options.quality ?? 0.92
  const jpegBackground = options.jpegBackground ?? '#FFFFFF'

  if (format === 'jpeg') {
    const flattened = document.createElement('canvas')
    flattened.width = sourceCanvas.width
    flattened.height = sourceCanvas.height
    const ctx = flattened.getContext('2d')
    if (!ctx) return null
    ctx.fillStyle = jpegBackground
    ctx.fillRect(0, 0, flattened.width, flattened.height)
    ctx.drawImage(sourceCanvas, 0, 0)
    return new Promise<Blob | null>((resolve) =>
      flattened.toBlob((b) => resolve(b), 'image/jpeg', quality)
    )
  }

  if (format === 'webp') {
    const webpBlob = await new Promise<Blob | null>((resolve) =>
      sourceCanvas.toBlob((b) => resolve(b), 'image/webp', quality)
    )
    if (webpBlob && webpBlob.type === 'image/webp') {
      return webpBlob
    }
  }

  return new Promise<Blob | null>((resolve) =>
    sourceCanvas.toBlob((b) => resolve(b), 'image/png', 1.0)
  )
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => resolve((e.target?.result as string) || '')
    reader.onerror = () => reject(new Error('Không thể chuyển đổi dữ liệu ảnh'))
    reader.readAsDataURL(blob)
  })
}

/**
 * Chuyển đổi một DataURL (ví dụ output PNG từ html-to-image) sang Blob PNG / JPG / WebP.
 */
export async function convertDataUrlToExportBlob(
  dataUrl: string,
  format: ImageExportFormat,
  options: { quality?: number; jpegBackground?: string } = {}
): Promise<Blob | null> {
  if (format === 'png') {
    const res = await fetch(dataUrl)
    return res.blob()
  }

  const img = await loadHtmlImage(dataUrl)
  const canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth || img.width || 1
  canvas.height = img.naturalHeight || img.height || 1
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.drawImage(img, 0, 0)
  return exportCanvasToBlob(canvas, format, options)
}

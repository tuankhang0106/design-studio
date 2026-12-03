export type BgRemovalMode = 'fast' | 'high' | 'portrait'

export interface BgRemovalOptions {
  mode: BgRemovalMode
  alphaMatting: boolean
  autoTrim: boolean
  whiteGarmentFix: boolean
}

export const DEFAULT_BG_REMOVAL_OPTIONS: BgRemovalOptions = {
  mode: 'high',
  alphaMatting: false,
  autoTrim: true,
  whiteGarmentFix: true,
}

export const BG_REMOVAL_MODE_OPTIONS: {
  id: BgRemovalMode
  label: string
  hint: string
}[] = [
  {
    id: 'fast',
    label: 'Nhanh',
    hint: 'U2-Net • Nhanh cho nền đơn giản',
  },
  {
    id: 'high',
    label: 'Nét cao',
    hint: 'ISNet 1024px • Nét cao cho áo trắng & chi tiết',
  },
  {
    id: 'portrait',
    label: 'Người mẫu',
    hint: 'BiRefNet Portrait • Giữ tóc & dáng (chậm hơn)',
  },
]

export interface BgRemovalApiResult {
  blob: Blob
  engine: string
}

export async function removeBackgroundWithApi(
  file: File,
  options: BgRemovalOptions = DEFAULT_BG_REMOVAL_OPTIONS
): Promise<BgRemovalApiResult> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('model', options.mode)
  formData.append('alpha_matting', String(options.alphaMatting))
  formData.append('auto_trim', String(options.autoTrim))
  formData.append('white_garment_fix', String(options.whiteGarmentFix))

  const response = await fetch('/api/poster/remove-bg', {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`)
  }

  const blob = await response.blob()
  const engine = response.headers.get('X-Bg-Engine') || 'ai'
  return { blob, engine }
}

/**
 * Thuật toán Canvas 2D dự phòng khi Backend AI cục bộ chưa bật hoặc bận.
 */
export function smartCanvasBackgroundRemoval(src: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    if (!src.startsWith('blob:') && !src.startsWith('data:')) {
      img.crossOrigin = 'anonymous'
    }
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = img.naturalWidth || img.width
      c.height = img.naturalHeight || img.height
      const ctx = c.getContext('2d')
      if (!ctx) return reject(new Error('No 2D canvas context'))
      ctx.drawImage(img, 0, 0)
      const imgData = ctx.getImageData(0, 0, c.width, c.height)
      const data = imgData.data
      const cornerR = (data[0] + data[4] + data[8]) / 3
      const cornerG = (data[1] + data[5] + data[9]) / 3
      const cornerB = (data[2] + data[6] + data[10]) / 3

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i]
        const g = data[i + 1]
        const b = data[i + 2]
        const diff = Math.sqrt(
          Math.pow(r - cornerR, 2) + Math.pow(g - cornerG, 2) + Math.pow(b - cornerB, 2)
        )
        if (diff < 35) {
          data[i + 3] = 0
        } else if (diff < 65) {
          data[i + 3] = Math.round(((diff - 35) / 30) * 255)
        }
      }
      ctx.putImageData(imgData, 0, 0)
      resolve(c.toDataURL('image/png'))
    }
    img.onerror = reject
    img.src = src
  })
}

export interface FabricColorSwatch {
  id: string
  name: string
  hex: string
  group: 'Cơ bản' | 'Xanh' | 'Nóng & Nổi bật' | 'Trung tính'
}

export type ShirtColorZone = 'body' | 'collar' | 'sleeves' | 'cuffs' | 'stripe' | 'stripe2'
export type StripeStyle = 'none' | 'single' | 'double'
export type StripeTarget = 'both' | 'collar' | 'cuffs'

export interface ShirtZoneColors {
  body: string
  collar: string
  sleeves: string
  cuffs: string
  stripe: string
  stripe2?: string
}

export const FABRIC_COLOR_PALETTE: FabricColorSwatch[] = [
  // Cơ bản
  { id: 'white', name: 'Trắng Tinh', hex: '#F8FAFC', group: 'Cơ bản' },
  { id: 'cream', name: 'Trắng Kem', hex: '#F3EDE0', group: 'Cơ bản' },
  { id: 'black', name: 'Đen Tuyền', hex: '#18181B', group: 'Cơ bản' },
  { id: 'charcoal', name: 'Xám Than', hex: '#3F3F46', group: 'Cơ bản' },
  { id: 'heather_grey', name: 'Xám Tiêu', hex: '#9CA3AF', group: 'Trung tính' },
  { id: 'beige', name: 'Be Sáng', hex: '#D6C7B2', group: 'Trung tính' },
  { id: 'coffee', name: 'Nâu Cà Phê', hex: '#5C4033', group: 'Trung tính' },

  // Nhóm Xanh (Thương hiệu & Công sở)
  { id: 'brand_emerald', name: 'Xanh Chuỗi Cung Ứng', hex: '#006139', group: 'Xanh' },
  { id: 'moss', name: 'Xanh Rêu', hex: '#2F4F3E', group: 'Xanh' },
  { id: 'mint', name: 'Xanh Bạc Hà', hex: '#6EE7B7', group: 'Xanh' },
  { id: 'navy', name: 'Xanh Navy', hex: '#1E3A8A', group: 'Xanh' },
  { id: 'cobalt', name: 'Xanh Bích (Ya)', hex: '#2563EB', group: 'Xanh' },
  { id: 'sky', name: 'Xanh Thiên Thanh', hex: '#38BDF8', group: 'Xanh' },
  { id: 'teal', name: 'Xanh Cổ Vịt', hex: '#0F766E', group: 'Xanh' },

  // Nóng & Nổi bật
  { id: 'maroon', name: 'Đỏ Đô', hex: '#7F1D1D', group: 'Nóng & Nổi bật' },
  { id: 'red', name: 'Đỏ Tươi', hex: '#DC2626', group: 'Nóng & Nổi bật' },
  { id: 'orange', name: 'Cam Năng Động', hex: '#EA580C', group: 'Nóng & Nổi bật' },
  { id: 'mustard', name: 'Vàng Nghệ', hex: '#D97706', group: 'Nóng & Nổi bật' },
  { id: 'yellow', name: 'Vàng Chanh', hex: '#FACC15', group: 'Nóng & Nổi bật' },
  { id: 'pink', name: 'Hồng Phấn', hex: '#F472B6', group: 'Nóng & Nổi bật' },
  { id: 'purple', name: 'Tím Huế', hex: '#6D28D9', group: 'Nóng & Nổi bật' },
]

export interface ColorizeOptions {
  hexColor: string
  /** Màu riêng theo từng vùng (nếu phôi áo có zoneMaskData) */
  zoneColors?: ShirtZoneColors
  /** Kiểu sọc bo cổ / bo tay: Trơn / 1 sọc / 2 sọc */
  stripeStyle?: StripeStyle
  /** Phạm vi áp dụng sọc: cả cổ & bo tay, chỉ cổ, hoặc chỉ bo tay */
  stripeTarget?: StripeTarget
  /** Độ nổi nếp vải & bóng đổ (0.5 - 1.8, mặc định 1.05) */
  shadingStrength?: number
  /** Tinh chỉnh độ sáng tổng thể (-25 đến +25, mặc định 0) */
  brightnessOffset?: number
}

export interface CachedMockupBuffer {
  width: number
  height: number
  data: Uint8ClampedArray
  /** Buffer mask vùng phối màu: R = Cổ áo, G = Tay áo, B = Bo tay, phần còn lại = Thân áo */
  zoneMaskData?: Uint8ClampedArray
  /** Buffer mask sọc & nút áo: R = Sọc 1, G = Sọc 2, B = Nút áo giữ nguyên màu gốc */
  stripeMaskData?: Uint8ClampedArray
  /** Độ sáng chuẩn của vùng vải sáng nhất (0.75 - 1.0) để giữ chuẩn màu nhuộm */
  whiteRef: number
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim()
  const expanded =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean
  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) {
    return { r: 248, g: 250, b: 252 }
  }
  const num = parseInt(expanded, 16)
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  }
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase()
}

function readImageDataScaled(img: HTMLImageElement, width: number, height: number): Uint8ClampedArray | undefined {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  const ctx = c.getContext('2d')
  if (!ctx) return undefined
  ctx.drawImage(img, 0, 0, width, height)
  return ctx.getImageData(0, 0, width, height).data
}

/**
 * Trích xuất buffer pixel + ngưỡng sáng chuẩn từ ảnh phôi áo nền trong suốt (kèm zone mask & stripe mask nếu có).
 */
export function buildMockupBufferFromImage(
  img: HTMLImageElement,
  maxDim = 1200,
  zoneMaskImg?: HTMLImageElement | null,
  stripeMaskImg?: HTMLImageElement | null
): CachedMockupBuffer {
  const rawW = img.naturalWidth || img.width || 800
  const rawH = img.naturalHeight || img.height || 800
  const scale = Math.max(rawW, rawH) > maxDim ? maxDim / Math.max(rawW, rawH) : 1
  const width = Math.max(1, Math.round(rawW * scale))
  const height = Math.max(1, Math.round(rawH * scale))

  const data = readImageDataScaled(img, width, height)
  if (!data) {
    throw new Error('Cannot initialize 2D canvas context')
  }

  const zoneMaskData = zoneMaskImg ? readImageDataScaled(zoneMaskImg, width, height) : undefined
  const stripeMaskData = stripeMaskImg ? readImageDataScaled(stripeMaskImg, width, height) : undefined

  // Tính ngưỡng sáng p95 của các pixel áo đặc để chuẩn hóa trắng/xám sáng
  const hist = new Uint32Array(256)
  let opaqueCount = 0
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] >= 180) {
      const lum = Math.min(255, Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]))
      hist[lum]++
      opaqueCount++
    }
  }

  let whiteRef = 0.94
  if (opaqueCount > 0) {
    const targetIdx = Math.floor(opaqueCount * 0.95)
    let acc = 0
    for (let v = 0; v < 256; v++) {
      acc += hist[v]
      if (acc >= targetIdx) {
        whiteRef = Math.max(0.76, Math.min(1.0, v / 255))
        break
      }
    }
  }

  return { width, height, data, zoneMaskData, stripeMaskData, whiteRef }
}

/**
 * Nhuộm màu phôi áo (1 màu hoặc phối Thân / Cổ / Tay / Bo tay + Sọc trơn/1 sọc/2 sọc) bảo toàn nếp vải.
 */
export function renderColorizedShirtToCanvas(
  buffer: CachedMockupBuffer,
  targetCanvas: HTMLCanvasElement,
  options: ColorizeOptions
): void {
  const { width, height, data, zoneMaskData, stripeMaskData, whiteRef } = buffer
  if (targetCanvas.width !== width) targetCanvas.width = width
  if (targetCanvas.height !== height) targetCanvas.height = height

  const ctx = targetCanvas.getContext('2d')
  if (!ctx) return

  const shadingStrength = options.shadingStrength ?? 1.05
  const brightnessOffset = options.brightnessOffset ?? 0
  const stripeStyle = options.stripeStyle ?? 'none'
  const stripeTarget = options.stripeTarget ?? 'both'

  const useZones = Boolean(zoneMaskData && options.zoneColors)
  const bodyRgb = hexToRgb(useZones ? options.zoneColors!.body : options.hexColor)
  const collarRgb = hexToRgb(useZones ? options.zoneColors!.collar : options.hexColor)
  const sleeveRgb = hexToRgb(useZones ? options.zoneColors!.sleeves : options.hexColor)
  const cuffRgb = hexToRgb(useZones ? options.zoneColors!.cuffs : options.hexColor)
  const stripeRgb = hexToRgb(useZones ? options.zoneColors!.stripe : options.hexColor)
  const stripe2Rgb = hexToRgb(
    useZones ? options.zoneColors!.stripe2 || options.zoneColors!.stripe : options.hexColor
  )

  const calcLum = (c: { r: number; g: number; b: number }) => (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255
  const bodyLum = calcLum(bodyRgb)
  const collarLum = calcLum(collarRgb)
  const sleeveLum = calcLum(sleeveRgb)
  const cuffLum = calcLum(cuffRgb)
  const stripeLum = calcLum(stripeRgb)
  const stripe2Lum = calcLum(stripe2Rgb)

  const outData = ctx.createImageData(width, height)
  const out = outData.data

  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3]
    if (alpha === 0) {
      out[i + 3] = 0
      continue
    }

    const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255
    const normL = Math.min(1, Math.max(0, lum / whiteRef))
    const shadedL = Math.min(1, Math.max(0.12, 1 - (1 - normL) * shadingStrength))

    let tr = bodyRgb.r
    let tg = bodyRgb.g
    let tb = bodyRgb.b
    let targetLum = bodyLum
    let neutralWeight = 0

    if (useZones && zoneMaskData) {
      let wC = zoneMaskData[i] / 255
      let wS = zoneMaskData[i + 1] / 255
      let wCf = zoneMaskData[i + 2] / 255
      const sumCSC = wC + wS + wCf
      if (sumCSC > 1) {
        const inv = 1 / sumCSC
        wC *= inv
        wS *= inv
        wCf *= inv
      }
      const wB = Math.max(0, 1 - (wC + wS + wCf))

      tr = bodyRgb.r * wB + collarRgb.r * wC + sleeveRgb.r * wS + cuffRgb.r * wCf
      tg = bodyRgb.g * wB + collarRgb.g * wC + sleeveRgb.g * wS + cuffRgb.g * wCf
      tb = bodyRgb.b * wB + collarRgb.b * wC + sleeveRgb.b * wS + cuffRgb.b * wCf
      targetLum = bodyLum * wB + collarLum * wC + sleeveLum * wS + cuffLum * wCf

      if (stripeMaskData) {
        neutralWeight = stripeMaskData[i + 2] / 255

        if (stripeStyle !== 'none') {
          let s1 = stripeMaskData[i] / 255
          let s2 = stripeStyle === 'double' ? stripeMaskData[i + 1] / 255 : 0

          if (stripeTarget === 'collar') {
            s1 *= wC
            s2 *= wC
          } else if (stripeTarget === 'cuffs') {
            s1 *= wCf
            s2 *= wCf
          }

          const sumS = s1 + s2
          if (sumS > 1) {
            const invS = 1 / sumS
            s1 *= invS
            s2 *= invS
          }

          const totalS = s1 + s2
          if (totalS > 0.001) {
            const wBase = Math.max(0, 1 - totalS)
            tr = tr * wBase + stripeRgb.r * s1 + stripe2Rgb.r * s2
            tg = tg * wBase + stripeRgb.g * s1 + stripe2Rgb.g * s2
            tb = tb * wBase + stripeRgb.b * s1 + stripe2Rgb.b * s2
            targetLum = targetLum * wBase + stripeLum * s1 + stripe2Lum * s2
          }
        }
      }
    }

    const sheen = normL > 0.72 ? ((normL - 0.72) / 0.28) * (1 - targetLum) * 26 : 0
    const dyedR = tr * shadedL + sheen + brightnessOffset
    const dyedG = tg * shadedL + sheen + brightnessOffset
    const dyedB = tb * shadedL + sheen + brightnessOffset

    if (neutralWeight > 0) {
      const wD = 1 - neutralWeight
      out[i] = Math.min(255, Math.max(0, Math.round(dyedR * wD + data[i] * neutralWeight)))
      out[i + 1] = Math.min(255, Math.max(0, Math.round(dyedG * wD + data[i + 1] * neutralWeight)))
      out[i + 2] = Math.min(255, Math.max(0, Math.round(dyedB * wD + data[i + 2] * neutralWeight)))
    } else {
      out[i] = Math.min(255, Math.max(0, Math.round(dyedR)))
      out[i + 1] = Math.min(255, Math.max(0, Math.round(dyedG)))
      out[i + 2] = Math.min(255, Math.max(0, Math.round(dyedB)))
    }
    out[i + 3] = alpha
  }

  ctx.putImageData(outData, 0, 0)
}

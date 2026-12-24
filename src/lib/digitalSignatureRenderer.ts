export type SignatureDateFormat =
  | 'dd-mm-yy_hms'
  | 'yy-mm-dd_hms'
  | 'dd-mm-yyyy_hms'
  | 'yyyy-mm-dd_hms'
  | 'dd-mm-yyyy_hm'
  | 'custom'

export type SignatureBackgroundMode = 'mint' | 'transparent' | 'white_outer'

export interface DigitalSignatureConfig {
  statusText: string
  signedByPrefix: string
  signerName: string
  datePrefix: string
  dateValue: string // YYYY-MM-DD
  timeValue: string // HH:mm:ss
  dateFormat: SignatureDateFormat
  customDateText: string
  borderColor: string
  fillColor: string
  checkColor: string
  textColor: string
  backgroundMode: SignatureBackgroundMode
  fontFamily: string
  exportWidth: number
}

export interface SignaturePresetTheme {
  id: string
  label: string
  borderColor: string
  fillColor: string
  checkColor: string
  textColor: string
}

export const SIGNATURE_THEME_PRESETS: ReadonlyArray<SignaturePresetTheme> = [
  {
    id: 'classic_valid',
    label: 'Chuẩn mẫu (Xanh lá • Đỏ)',
    borderColor: '#12C037',
    fillColor: '#DDFAE4',
    checkColor: '#59DD6B',
    textColor: '#B5100E',
  },
  {
    id: 'emerald_studio',
    label: 'Xanh Doanh Nghiệp',
    borderColor: '#006139',
    fillColor: '#E6F5EE',
    checkColor: '#6EE7B7',
    textColor: '#064E3B',
  },
  {
    id: 'navy_corporate',
    label: 'Xanh Navy • Đỏ Đô',
    borderColor: '#1D4ED8',
    fillColor: '#EFF6FF',
    checkColor: '#93C5FD',
    textColor: '#991B1B',
  },
  {
    id: 'red_seal',
    label: 'Mộc Đỏ Truyền Thống',
    borderColor: '#B91C1C',
    fillColor: '#FEF2F2',
    checkColor: '#FCA5A5',
    textColor: '#991B1B',
  },
]

export const SIGNATURE_FONT_OPTIONS: ReadonlyArray<{ id: string; label: string; cssFont: string }> = [
  {
    id: 'serif_classic',
    label: 'Times / Serif Đậm (Chuẩn mẫu)',
    cssFont: '"Times New Roman", "Liberation Serif", Georgia, serif',
  },
  {
    id: 'georgia',
    label: 'Georgia Serif',
    cssFont: 'Georgia, "Times New Roman", serif',
  },
  {
    id: 'sans_clean',
    label: 'Poppins / Sans Hiện Đại',
    cssFont: '"Poppins", "Geist Variable", Arial, sans-serif',
  },
]

export const DATE_FORMAT_OPTIONS: ReadonlyArray<{
  id: SignatureDateFormat
  label: string
  example: string
}> = [
  { id: 'dd-mm-yy_hms', label: 'DD-MM-YY HH:mm:ss', example: '18-12-26 15:12:00' },
  { id: 'yy-mm-dd_hms', label: 'YY-MM-DD HH:mm:ss', example: '26-12-18 15:12:00' },
  { id: 'dd-mm-yyyy_hms', label: 'DD/MM/YYYY HH:mm:ss', example: '18/12/2026 15:12:00' },
  { id: 'yyyy-mm-dd_hms', label: 'YYYY-MM-DD HH:mm:ss', example: '2026-12-18 15:12:00' },
  { id: 'dd-mm-yyyy_hm', label: 'DD/MM/YYYY HH:mm', example: '18/12/2026 15:12' },
  { id: 'custom', label: 'Tự nhập văn bản ngày giờ', example: '18-12-16 12:03:01' },
]

export function getNowDateTimeParts(date = new Date()): { dateValue: string; timeValue: string } {
  const pad = (n: number) => String(n).padStart(2, '0')
  const yyyy = date.getFullYear()
  const mm = pad(date.getMonth() + 1)
  const dd = pad(date.getDate())
  const hh = pad(date.getHours())
  const mi = pad(date.getMinutes())
  const ss = pad(date.getSeconds())
  return {
    dateValue: `${yyyy}-${mm}-${dd}`,
    timeValue: `${hh}:${mi}:${ss}`,
  }
}

export function formatSignatureDateLine(config: Pick<
  DigitalSignatureConfig,
  'dateValue' | 'timeValue' | 'dateFormat' | 'customDateText'
>): string {
  if (config.dateFormat === 'custom') {
    return config.customDateText.trim() || '18-12-16 12:03:01'
  }

  const [yRaw = '2026', mRaw = '01', dRaw = '01'] = (config.dateValue || '').split('-')
  const yyyy = yRaw.padStart(4, '20')
  const yy = yyyy.slice(-2)
  const mm = mRaw.padStart(2, '0')
  const dd = dRaw.padStart(2, '0')

  const timeParts = (config.timeValue || '00:00:00').split(':')
  const hh = (timeParts[0] || '00').padStart(2, '0')
  const mi = (timeParts[1] || '00').padStart(2, '0')
  const ss = (timeParts[2] || '00').padStart(2, '0')

  switch (config.dateFormat) {
    case 'yy-mm-dd_hms':
      return `${yy}-${mm}-${dd} ${hh}:${mi}:${ss}`
    case 'dd-mm-yyyy_hms':
      return `${dd}/${mm}/${yyyy} ${hh}:${mi}:${ss}`
    case 'yyyy-mm-dd_hms':
      return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`
    case 'dd-mm-yyyy_hm':
      return `${dd}/${mm}/${yyyy} ${hh}:${mi}`
    case 'dd-mm-yy_hms':
    default:
      return `${dd}-${mm}-${yy} ${hh}:${mi}:${ss}`
  }
}

export function getDefaultDigitalSignatureConfig(): DigitalSignatureConfig {
  const now = getNowDateTimeParts()
  return {
    statusText: 'Signature Valid',
    signedByPrefix: 'Signed by:',
    signerName: 'VN SUPPLY CHAIN CO., LTD.',
    datePrefix: 'DATE:',
    dateValue: now.dateValue,
    timeValue: now.timeValue,
    dateFormat: 'dd-mm-yy_hms',
    customDateText: '18-12-16 12:03:01',
    borderColor: '#12C037',
    fillColor: '#DDFAE4',
    checkColor: '#59DD6B',
    textColor: '#B5100E',
    backgroundMode: 'mint',
    fontFamily: SIGNATURE_FONT_OPTIONS[0].cssFont,
    exportWidth: 2000,
  }
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

export interface RenderedSignatureMetrics {
  width: number
  height: number
  boxWidth: number
  boxHeight: number
}

/**
 * Vẽ tem Chữ Ký Số vector độ nét cao lên Canvas 2D theo đúng tỉ lệ mẫu chuẩn.
 * Tự động mở rộng chiều ngang khung nếu tên công ty dài để không bị cắt chữ.
 */
export function renderDigitalSignatureToCanvas(
  canvas: HTMLCanvasElement,
  config: DigitalSignatureConfig
): RenderedSignatureMetrics {
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return { width: 1, height: 1, boxWidth: 1, boxHeight: 1 }
  }

  const baseBoxHeight = 433
  const minBoxWidth = 1824
  const padX = Math.round(minBoxWidth * 0.032) // ~58px at 1824w
  const borderWidth = Math.max(4, Math.round(baseBoxHeight * 0.019)) // ~8px

  const line1 = config.statusText.trim() || 'Signature Valid'
  const prefix2 = config.signedByPrefix.trim()
  const name2 = config.signerName.trim()
  const line2 = prefix2 ? `${prefix2} ${name2}`.trim() : name2
  const prefix3 = config.datePrefix.trim()
  const formattedDate = formatSignatureDateLine(config)
  const line3 = prefix3 ? `${prefix3} ${formattedDate}`.trim() : formattedDate

  const font1Size = Math.round(baseBoxHeight * 0.215) // ~93px
  const font2Size = Math.round(baseBoxHeight * 0.166) // ~72px
  const font3Size = Math.round(baseBoxHeight * 0.172) // ~74px
  const fontCss = config.fontFamily || SIGNATURE_FONT_OPTIONS[0].cssFont

  // Đo độ rộng thực tế cả 3 dòng chữ để căn khung tự nhiên, tránh tràn mép phải
  ctx.font = `700 ${font1Size}px ${fontCss}`
  const w1 = ctx.measureText(line1).width
  ctx.font = `700 ${font2Size}px ${fontCss}`
  const w2 = ctx.measureText(line2).width
  ctx.font = `700 ${font3Size}px ${fontCss}`
  const w3 = ctx.measureText(line3).width
  const maxTextWidth = Math.max(w1, w2, w3)

  const logicalBoxWidth = Math.max(minBoxWidth, Math.ceil(maxTextWidth + padX * 2.15))
  const marginX = 44
  const marginY = 44
  const logicalCanvasWidth = logicalBoxWidth + marginX * 2
  const logicalCanvasHeight = baseBoxHeight + marginY * 2

  const targetWidth = Math.max(600, Math.round(config.exportWidth || 2000))
  const scale = targetWidth / logicalCanvasWidth
  const outW = Math.round(logicalCanvasWidth * scale)
  const outH = Math.round(logicalCanvasHeight * scale)

  if (canvas.width !== outW || canvas.height !== outH) {
    canvas.width = outW
    canvas.height = outH
  }

  ctx.save()
  ctx.clearRect(0, 0, outW, outH)

  if (config.backgroundMode === 'white_outer') {
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, outW, outH)
  }

  ctx.scale(scale, scale)

  const bx = marginX
  const by = marginY
  const bw = logicalBoxWidth
  const bh = baseBoxHeight
  const radius = Math.round(bh * 0.088) // ~38px

  // 1. Nền trong khung bo góc (trừ chế độ trong suốt toàn bộ)
  if (config.backgroundMode !== 'transparent') {
    drawRoundedRectPath(ctx, bx, by, bw, bh, radius)
    ctx.fillStyle = config.fillColor
    ctx.fill()
  }

  // 2. Cắt clip bên trong khung trước khi vẽ dấu tích để dấu tích nằm gọn trong bo góc
  ctx.save()
  drawRoundedRectPath(ctx, bx, by, bw, bh, radius)
  ctx.clip()

  // Dấu tích xanh đậm đặt giữa hơi lệch phải phía sau chữ (tính trên phần tâm khung)
  const tickCenterX = bx + Math.max(bw * 0.515, minBoxWidth * 0.515)
  const tickScale = bh / 433
  ctx.beginPath()
  ctx.moveTo(tickCenterX - 154 * tickScale, by + bh * 0.57)
  ctx.lineTo(tickCenterX - 38 * tickScale, by + bh * 0.865)
  ctx.lineTo(tickCenterX + 225 * tickScale, by + bh * 0.165)
  ctx.strokeStyle = config.checkColor
  ctx.lineWidth = 68 * tickScale
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.restore()

  // 3. Vẽ viền xanh bo góc bên ngoài
  drawRoundedRectPath(ctx, bx, by, bw, bh, radius)
  ctx.strokeStyle = config.borderColor
  ctx.lineWidth = borderWidth
  ctx.stroke()

  // 4. Vẽ 3 dòng chữ Serif đậm căn trái
  const textX = bx + padX
  ctx.fillStyle = config.textColor
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'

  ctx.font = `700 ${font1Size}px ${fontCss}`
  ctx.fillText(line1, textX, by + Math.round(bh * 0.305))

  ctx.font = `700 ${font2Size}px ${fontCss}`
  ctx.fillText(line2, textX, by + Math.round(bh * 0.565))

  ctx.font = `700 ${font3Size}px ${fontCss}`
  ctx.fillText(line3, textX, by + Math.round(bh * 0.825))

  ctx.restore()

  return {
    width: outW,
    height: outH,
    boxWidth: Math.round(bw * scale),
    boxHeight: Math.round(bh * scale),
  }
}

import React, { useState, useRef, useEffect } from 'react'
import {
  Download,
  RotateCcw,
  Sparkles,
  Upload,
  Loader2,
  Check,
  Image as ImageIcon,
  Type,
  ShieldCheck,
  Trash2,
  Sliders,
  Move,
  Plus,
  Table2,
  Palette,
  Copy,
  ClipboardPaste,
  ZoomIn,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  copyTextToClipboard,
  formatRowForCopy,
  formatRowsForCopy,
  isMultiCellOrMultiLinePaste,
  parseTabularText,
  readTextFromClipboard,
} from '@/lib/sizeTableClipboard'
import {
  PasteRowsModal,
  type PasteApplyMode,
  type PasteRowsApplyPayload,
} from '@/components/size-table/PasteRowsModal'
import { ACCEPTED_IMAGE_TYPES, prepareImageFileForUpload } from '@/lib/imageFileUtils'
import {
  DEFAULT_BG_REMOVAL_OPTIONS,
  removeBackgroundWithApi,
  smartCanvasBackgroundRemoval,
  type BgRemovalOptions,
} from '@/lib/bgRemoval'
import { BgRemovalModeControl } from '@/components/bg-removal/BgRemovalModeControl'
import {
  IMAGE_EXPORT_FORMAT_OPTIONS,
  exportCanvasToBlob,
  upscaleImage2x,
  type ImageExportFormat,
} from '@/lib/imageUpscale'

// Khung poster chính thức (941 x 1672)
const DEFAULT_POSTER_FRAME = '/poster_wireframe_final.png'

// Logo watermark chính thức (LOGO CÔNG TY DỌC)
const DEFAULT_WATERMARK_LOGO = '/logo_company_vertical.png'

// Phông chữ tuyển chọn
const FONT_OPTIONS = [
  { id: 'anton', label: 'Anton (Đậm & Nổi bật)', font: 'Anton, sans-serif' },
  { id: 'poppins', label: 'Poppins (Hiện đại)', font: 'Poppins, sans-serif' },
  { id: 'geist', label: 'Geist (Tinh tế)', font: 'Geist Variable, sans-serif' },
  { id: 'sans', label: 'Arial Sans', font: 'system-ui, -apple-system, sans-serif' },
]

// Bảng màu chữ
const COLOR_OPTIONS = [
  { id: 'dark', label: 'Đen than', hex: '#111827' },
  { id: 'emerald', label: 'Xanh thương hiệu', hex: '#006139' },
  { id: 'red', label: 'Đỏ nổi bật', hex: '#DC2626' },
  { id: 'gold', label: 'Vàng kim', hex: '#D97706' },
  { id: 'navy', label: 'Xanh Navy', hex: '#1E3A8A' },
  { id: 'white', label: 'Trắng', hex: '#FFFFFF' },
]

// Vị trí watermark gợi ý sẵn cho 1 Sản Phẩm
const SINGLE_WATERMARK_PRESETS = [
  { id: 'center', label: 'Chính giữa', x: 50, y: 50 },
  { id: 'chest_left', label: 'Ngực trái', x: 38, y: 36 },
  { id: 'chest_right', label: 'Ngực phải', x: 62, y: 36 },
  { id: 'bottom_right', label: 'Góc dưới', x: 75, y: 75 },
]

// Vị trí gợi ý cho 2 Sản Phẩm (ĐỒNG NHẤT 100% GIỮA SP 1 VÀ SP 2: MẶC ĐỊNH CHÍNH GIỮA)
const DUAL_WATERMARK_PRESETS = [
  { id: 'center', label: 'Chính giữa', x: 50, y: 50 },
  { id: 'chest_left', label: 'Ngực trái', x: 38, y: 36 },
  { id: 'top', label: 'Phía trên', x: 50, y: 25 },
  { id: 'bottom', label: 'Phía dưới', x: 50, y: 75 },
]

interface PosterSizeTable {
  title: string
  columns: string[]
  rows: string[][]
}

const DEFAULT_POSTER_SIZE_TABLE: PosterSizeTable = {
  title: 'BẢNG SIZE',
  columns: ['Size', 'Số lượng'],
  rows: [
    ['Nam', 'S (5), M (5), L (5)'],
    ['Nữ', 'S (5), L (10)'],
    ['Oversize', 'M (5), L (5)'],
  ],
}

interface ColorPartControlProps {
  label: string
  value: string
  onChange: (hex: string) => void
  allowTransparent?: boolean
}

function ColorPartControl({ label, value, onChange, allowTransparent = false }: ColorPartControlProps) {
  const isTransparent = value === 'transparent'
  return (
    <div className="flex items-center justify-between gap-2 py-1">
      <span className="text-[11px] font-medium text-[var(--muted)] shrink-0">{label}:</span>
      <div className="flex items-center gap-1 flex-wrap justify-end">
        {allowTransparent && (
          <button
            type="button"
            onClick={() => onChange('transparent')}
            className={cn(
              'px-1.5 py-0.5 rounded text-[9px] font-semibold border cursor-pointer transition',
              isTransparent
                ? 'border-[#006139] bg-emerald-50 text-[#006139]'
                : 'border-[var(--border)] text-[var(--muted)] hover:bg-slate-50'
            )}
          >
            Không nền
          </button>
        )}
        {COLOR_OPTIONS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onChange(c.hex)}
            title={c.label}
            className={cn(
              'w-4 h-4 rounded-full border border-black/15 cursor-pointer transition-transform hover:scale-110 flex items-center justify-center',
              value.toUpperCase() === c.hex.toUpperCase() ? 'ring-2 ring-[#006139] ring-offset-1 scale-110' : ''
            )}
            style={{ backgroundColor: c.hex }}
          >
            {value.toUpperCase() === c.hex.toUpperCase() && (
              <Check className={cn('w-2.5 h-2.5', c.hex === '#FFFFFF' ? 'text-black' : 'text-white')} />
            )}
          </button>
        ))}
        <label
          className="w-5 h-5 rounded-md border border-[var(--border)] overflow-hidden cursor-pointer flex items-center justify-center bg-white"
          title="Chọn màu tùy ý"
        >
          <input
            type="color"
            value={isTransparent ? '#FFFFFF' : value}
            onChange={(e) => onChange(e.target.value)}
            className="w-7 h-7 -m-1 cursor-pointer border-0 p-0 bg-transparent"
          />
        </label>
      </div>
    </div>
  )
}

type ActiveLayerType = 'text' | 'subtext' | 'single' | 'item1' | 'item2' | 'wm1' | 'wm2' | null

export default function PosterCreatorPage() {
  // ─── CHẾ ĐỘ SẢN PHẨM: 'single' (1 SẢN PHẨM) hoặc 'set' (2 SẢN PHẨM) ───
  const [productType, setProductType] = useState<'single' | 'set'>('single')
  const [mobileTab, setMobileTab] = useState<'editor' | 'preview'>('editor')

  // ─── TYPOGRAPHY STATE (HEADER: KÉO THẢ & TỰ ĐỘNG KHÍT CĂN GIỮA) ───
  const [textPos, setTextPos] = useState({ x: 50, y: 11.5 })
  const productNameInputRef = useRef<HTMLTextAreaElement>(null)
  const [productName, setProductName] = useState('ÁO POLO ĐỒNG PHỤC DOANH NGHIỆP')
  const [selectedFont, setSelectedFont] = useState(FONT_OPTIONS[0].font)
  const [fontSize, setFontSize] = useState(32)
  const [textWidth, setTextWidth] = useState(80) // % canvas width
  const [textColor, setTextColor] = useState('#111827')
  const [isUppercase, setIsUppercase] = useState(true)
  const [hasShadow, setHasShadow] = useState(true)

  // ─── KHUNG DƯỚI SẢN PHẨM CHIA 2 PHẦN (ĐIỀU CHỈNH VỊ TRÍ TỰ DO & KHÍT CĂN GIỮA) ───
  const [subTextPos, setSubTextPos] = useState({ x: 50, y: 74 })
  const subTextInputRef = useRef<HTMLTextAreaElement>(null)
  const leftTableBoxRef = useRef<HTMLDivElement>(null)
  const leftTitleElRef = useRef<HTMLDivElement>(null)
  const leftTableElRef = useRef<HTMLTableElement>(null)
  const rightTextBoxRef = useRef<HTMLDivElement>(null)
  const dragMovedRef = useRef(false)
  const [snapGuideActive, setSnapGuideActive] = useState(false)
  const [hasSubText, setHasSubText] = useState(false)
  const [subTextWidth, setSubTextWidth] = useState(90)
  const [sizeTableRatio, setSizeTableRatio] = useState(54) // % bề rộng dành cho Bảng Size bên trái
  const [subEditorTab, setSubEditorTab] = useState<'size' | 'content' | 'colors'>('size')

  // Phần trái: Bảng Size nhỏ gọn
  const [hasSizeTable, setHasSizeTable] = useState(true)
  const [sizeTable, setSizeTable] = useState<PosterSizeTable>(DEFAULT_POSTER_SIZE_TABLE)
  const [sizeTableFontSize, setSizeTableFontSize] = useState(9)
  const [sizeHeaderBg, setSizeHeaderBg] = useState('#006139')
  const [sizeHeaderTextColor, setSizeHeaderTextColor] = useState('#FFFFFF')
  const [sizeBodyBg, setSizeBodyBg] = useState('#FFFFFF')
  const [sizeBodyTextColor, setSizeBodyTextColor] = useState('#111827')
  const [sizeBorderColor, setSizeBorderColor] = useState('#D1D5DB')

  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const showPosterToast = (msg: string) => {
    setToastMessage(msg)
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 3000)
  }

  const [pasteModalState, setPasteModalState] = useState<{
    isOpen: boolean
    mode: PasteApplyMode
    startRow: number
    initialText: string
  }>({
    isOpen: false,
    mode: 'from_row',
    startRow: 0,
    initialText: '',
  })

  const buildPosterSizeRow = (
    cells: string[],
    colCount: number,
    startCol: number = 0,
    existingRow?: string[]
  ): string[] => {
    const next = existingRow ? [...existingRow] : Array.from({ length: colCount }, () => '')
    while (next.length < colCount) next.push('')
    cells.forEach((val, offset) => {
      const idx = startCol + offset
      if (idx < colCount) {
        next[idx] = val.trim()
      }
    })
    return next.slice(0, colCount)
  }

  const applyGridToPosterSizeTable = (
    parsedRows: string[][],
    options: {
      mode: PasteApplyMode
      startRow: number
      startCol?: number
      useFirstRowAsHeader?: boolean
    }
  ) => {
    if (parsedRows.length === 0) return
    const maxLimit = 7
    const startCol = options.startCol ?? 0
    let nextColumns = sizeTable.columns
    let dataRows = parsedRows

    if (options.useFirstRowAsHeader && parsedRows.length > 0) {
      const headerRow = parsedRows[0]
      nextColumns = sizeTable.columns.map((lbl, idx) =>
        headerRow[idx]?.trim() ? headerRow[idx].trim() : lbl
      )
      dataRows = parsedRows.slice(1)
      if (dataRows.length === 0) {
        setSizeTable((prev) => ({ ...prev, columns: nextColumns }))
        showPosterToast('Đã cập nhật tiêu đề cột từ dòng đầu tiên!')
        return
      }
    }

    const colCount = nextColumns.length
    let appliedCount = 0
    let truncated = false
    let nextRows = [...sizeTable.rows]

    if (options.mode === 'replace') {
      const limited = dataRows.slice(0, maxLimit)
      truncated = dataRows.length > maxLimit
      appliedCount = limited.length
      nextRows = limited.map((cells) => buildPosterSizeRow(cells, colCount, 0))
    } else if (options.mode === 'append') {
      const remaining = Math.max(0, maxLimit - nextRows.length)
      const limited = dataRows.slice(0, remaining)
      truncated = dataRows.length > remaining
      appliedCount = limited.length
      if (limited.length > 0) {
        nextRows = [...nextRows, ...limited.map((cells) => buildPosterSizeRow(cells, colCount, 0))]
      }
    } else {
      let cursor = Math.max(0, options.startRow)
      for (let i = 0; i < dataRows.length; i++) {
        if (cursor < nextRows.length) {
          nextRows[cursor] = buildPosterSizeRow(dataRows[i], colCount, startCol, nextRows[cursor])
          appliedCount++
          cursor++
        } else if (nextRows.length < maxLimit) {
          nextRows.push(buildPosterSizeRow(dataRows[i], colCount, startCol))
          appliedCount++
          cursor++
        } else {
          truncated = true
          break
        }
      }
    }

    setSizeTable((prev) => ({
      ...prev,
      columns: nextColumns,
      rows: nextRows,
    }))

    if (appliedCount === 0 && truncated) {
      showPosterToast(`Bảng size poster chỉ hỗ trợ tối đa ${maxLimit} dòng!`)
    } else if (truncated) {
      showPosterToast(`Đã dán ${appliedCount} dòng (tối đa ${maxLimit} dòng).`)
    } else {
      showPosterToast(`Đã dán ${appliedCount} dòng vào bảng size!`)
    }
  }

  const handleCopyPosterSizeRow = async (row: string[], rIdx: number) => {
    const ok = await copyTextToClipboard(formatRowForCopy(row))
    if (ok) {
      showPosterToast(`Đã copy dòng ${rIdx + 1} ("${row[0] || 'Size'}")!`)
    } else {
      showPosterToast('Trình duyệt không cho phép copy tự động.')
    }
  }

  const handleCopyAllPosterSizeRows = async () => {
    const ok = await copyTextToClipboard(formatRowsForCopy(sizeTable.rows))
    if (ok) {
      showPosterToast(`Đã copy toàn bộ ${sizeTable.rows.length} dòng bảng size!`)
    } else {
      showPosterToast('Trình duyệt không cho phép copy tự động.')
    }
  }

  const handlePastePosterSizeRowButton = async (rIdx: number) => {
    const clipText = await readTextFromClipboard()
    if (clipText && clipText.trim()) {
      const parsed = parseTabularText(clipText, 'auto', { allowSingleLineComma: true })
      if (parsed.rows.length > 0) {
        applyGridToPosterSizeTable(parsed.rows, {
          mode: 'from_row',
          startRow: rIdx,
          startCol: 0,
        })
        return
      }
    }
    setPasteModalState({
      isOpen: true,
      mode: 'from_row',
      startRow: rIdx,
      initialText: '',
    })
  }

  const handlePosterSizeCellPaste = (
    e: React.ClipboardEvent<HTMLInputElement>,
    rIdx: number,
    cIdx: number
  ) => {
    const rawText = e.clipboardData.getData('text/plain')
    if (!isMultiCellOrMultiLinePaste(rawText)) return
    e.preventDefault()
    const parsed = parseTabularText(rawText, 'auto')
    if (parsed.rows.length > 0) {
      applyGridToPosterSizeTable(parsed.rows, {
        mode: 'from_row',
        startRow: rIdx,
        startCol: cIdx,
      })
    }
  }

  // Phần phải: Khung nội dung tùy chỉnh
  const [hasRightText, setHasRightText] = useState(true)
  const [subText, setSubText] = useState('• Chất liệu cao cấp, co giãn thoáng mát\n• Đường may tỉ mỉ, giữ form bền đẹp\n• Nhận in & thêu logo theo yêu cầu')
  const [subFont, setSubFont] = useState(FONT_OPTIONS[1].font)
  const [subFontSize, setSubFontSize] = useState(10)
  const [subTextColor, setSubTextColor] = useState('#111827')
  const [subBoxBg, setSubBoxBg] = useState('#FFFFFF')
  const [subBoxBorderColor, setSubBoxBorderColor] = useState('#006139')
  const [subTextAlign, setSubTextAlign] = useState<'left' | 'center'>('left')
  const [subIsUppercase, setSubIsUppercase] = useState(false)
  const [subHasShadow, setSubHasShadow] = useState(false)

  // ─── CHẾ ĐỘ 1 SẢN PHẨM: 1 ẢNH ───
  const [singleOriginal, setSingleOriginal] = useState<string | null>(null)
  const [singleCutout, setSingleCutout] = useState<string | null>(null)
  const [singlePreviewMode, setSinglePreviewMode] = useState<'cutout' | 'original'>('cutout')
  const [singlePos, setSinglePos] = useState({ x: 50, y: 50, scale: 1.0 })

  // ─── CHẾ ĐỘ 2 SẢN PHẨM: CÂN ĐỐI 100% (SP 1 BÊN TRÁI & SP 2 BÊN PHẢI) ───
  // SP 1 (Bên Trái: x=30%, y=52%, scale=1.0)
  const [item1Original, setItem1Original] = useState<string | null>(null)
  const [item1Cutout, setItem1Cutout] = useState<string | null>(null)
  const [item1PreviewMode, setItem1PreviewMode] = useState<'cutout' | 'original'>('cutout')
  const [item1Pos, setItem1Pos] = useState({ x: 30, y: 52, scale: 1.0 })

  // SP 2 (Bên Phải: x=70%, y=52%, scale=1.0 - Cùng trục Y và kích thước chuẩn xác)
  const [item2Original, setItem2Original] = useState<string | null>(null)
  const [item2Cutout, setItem2Cutout] = useState<string | null>(null)
  const [item2PreviewMode, setItem2PreviewMode] = useState<'cutout' | 'original'>('cutout')
  const [item2Pos, setItem2Pos] = useState({ x: 70, y: 52, scale: 1.0 })

  // ─── ASYNC BG REMOVAL LOADING STATE & OPTIONS ───
  const [bgRemovalOptions, setBgRemovalOptions] = useState<BgRemovalOptions>(DEFAULT_BG_REMOVAL_OPTIONS)
  const [bgEngineInfo, setBgEngineInfo] = useState<{ mode: 'ai' | 'canvas'; label: string } | null>(null)
  const [singleRawFile, setSingleRawFile] = useState<File | null>(null)
  const [item1RawFile, setItem1RawFile] = useState<File | null>(null)
  const [item2RawFile, setItem2RawFile] = useState<File | null>(null)
  const [loadingMap, setLoadingMap] = useState<
    Record<'single' | 'item1' | 'item2', { active: boolean; percent: number; text: string }>
  >({
    single: { active: false, percent: 0, text: '' },
    item1: { active: false, percent: 0, text: '' },
    item2: { active: false, percent: 0, text: '' },
  })
  const activeLoadingEntry =
    loadingMap.single.active
      ? loadingMap.single
      : loadingMap.item1.active
        ? loadingMap.item1
        : loadingMap.item2.active
          ? loadingMap.item2
          : null

  // ─── WATERMARK LOGO STATE: ĐỒNG NHẤT VÀ MẶC ĐỊNH CHÍNH GIỮA (x: 50, y: 50) ───
  const [watermarkSrc, setWatermarkSrc] = useState<string>(DEFAULT_WATERMARK_LOGO)
  const [watermarkOpacity, setWatermarkOpacity] = useState(85) // %

  // Logo 1: Cho 1 Sản Phẩm HOẶC SP 1 trong chế độ 2 Sản Phẩm (Mặc định chính giữa: 50%, 50%)
  const [hasWatermark1, setHasWatermark1] = useState(true)
  const [watermarkPos1, setWatermarkPos1] = useState({ x: 50, y: 50 })
  const [watermarkSize1, setWatermarkSize1] = useState(20)

  // Logo 2: Cho SP 2 trong chế độ 2 Sản Phẩm (Mặc định chính giữa: 50%, 50% - Hoàn toàn tương đồng Logo 1)
  const [hasWatermark2, setHasWatermark2] = useState(true)
  const [watermarkPos2, setWatermarkPos2] = useState({ x: 50, y: 50 })
  const [watermarkSize2, setWatermarkSize2] = useState(20)

  // Active Layer
  const [activeLayer, setActiveLayer] = useState<ActiveLayerType>('single')

  // Dragging & Resizing States
  const [dragState, setDragState] = useState<{
    isDragging: boolean
    layer: ActiveLayerType
    startX: number
    startY: number
    initialPosX: number
    initialPosY: number
  }>({
    isDragging: false,
    layer: null,
    startX: 0,
    startY: 0,
    initialPosX: 0,
    initialPosY: 0,
  })

  const [resizeState, setResizeState] = useState<{
    isResizing: boolean
    layer: 'text' | 'subtext' | 'single' | 'item1' | 'item2' | null
    handle: 'tl' | 'tr' | 'bl' | 'br' | null
    startX: number
    startY: number
    initialFontSize: number
    initialScale: number
  }>({
    isResizing: false,
    layer: null,
    handle: null,
    startX: 0,
    startY: 0,
    initialFontSize: 32,
    initialScale: 1.0,
  })

  const [canvasWidth, setCanvasWidth] = useState(380)
  const [showGuideLines, setShowGuideLines] = useState(true)
  const [exportFormat, setExportFormat] = useState<ImageExportFormat>('png')
  const [isExporting, setIsExporting] = useState(false)
  const [exportSuccess, setExportSuccess] = useState(false)

  // Element Refs
  const canvasContainerRef = useRef<HTMLDivElement>(null)
  const singleContainerRef = useRef<HTMLDivElement>(null)
  const item1ContainerRef = useRef<HTMLDivElement>(null)
  const item2ContainerRef = useRef<HTMLDivElement>(null)

  // File Input Refs
  const singleFileInputRef = useRef<HTMLInputElement>(null)
  const item1FileInputRef = useRef<HTMLInputElement>(null)
  const item2FileInputRef = useRef<HTMLInputElement>(null)
  const watermarkInputRef = useRef<HTMLInputElement>(null)

  // Track canvas width with ResizeObserver
  useEffect(() => {
    if (!canvasContainerRef.current) return
    const updateWidth = () => {
      if (canvasContainerRef.current) {
        const w = canvasContainerRef.current.getBoundingClientRect().width
        if (w > 0) setCanvasWidth(w)
      }
    }
    updateWidth()
    const ro = new ResizeObserver(updateWidth)
    ro.observe(canvasContainerRef.current)
    return () => ro.disconnect()
  }, [])

  const activeBlobUrlsRef = useRef<string[]>([])
  activeBlobUrlsRef.current = [
    singleOriginal,
    singleCutout,
    item1Original,
    item1Cutout,
    item2Original,
    item2Cutout,
    watermarkSrc,
  ].filter((u): u is string => Boolean(u && u.startsWith('blob:')))

  // Chỉ thu hồi các object URLs còn lại khi component unmount (tránh thu hồi nhầm ảnh đang dùng khi tải SP khác)
  useEffect(() => {
    return () => {
      activeBlobUrlsRef.current.forEach((u) => {
        URL.revokeObjectURL(u)
      })
    }
  }, [])

  // ─── XỬ LÝ TÁCH NỀN BẤT ĐỒNG BỘ CHO TỪNG SẢN PHẨM ───
  const processImageBgRemoval = async (
    file: File,
    target: 'single' | 'item1' | 'item2',
    optionsOverride?: BgRemovalOptions
  ) => {
    const targetLabel =
      target === 'item1' ? 'Sản phẩm 1' : target === 'item2' ? 'Sản phẩm 2' : 'Sản phẩm'

    const setSlotLoading = (
      patch: Partial<{ active: boolean; percent: number; text: string }> | ((cur: { active: boolean; percent: number; text: string }) => { active: boolean; percent: number; text: string })
    ) => {
      setLoadingMap((prev) => ({
        ...prev,
        [target]: typeof patch === 'function' ? patch(prev[target]) : { ...prev[target], ...patch },
      }))
    }

    setSlotLoading({
      active: true,
      percent: 12,
      text: `Đang nạp ảnh ${targetLabel} & khởi động AI...`,
    })

    const progressInterval = setInterval(() => {
      setSlotLoading((cur) => ({
        ...cur,
        percent: cur.percent < 30 ? cur.percent + 5 : cur.percent < 70 ? cur.percent + 3 : cur.percent < 90 ? cur.percent + 1 : cur.percent,
      }))
    }, 350)

    try {
      setSlotLoading({ text: `AI đang nhận diện & bóc tách nền ${targetLabel}...` })
      const { blob, engine } = await removeBackgroundWithApi(file, optionsOverride ?? bgRemovalOptions)

      setSlotLoading({
        percent: 92,
        text: `Hoàn tất tách nền & căn giữa logo ${targetLabel}...`,
      })

      const cutoutUrl = URL.createObjectURL(blob)
      await new Promise((r) => setTimeout(r, 250))

      setSlotLoading({ percent: 100 })
      setBgEngineInfo({ mode: 'ai', label: `AI (${engine})` })

      if (target === 'single') {
        setSingleCutout((prev) => {
          if (prev?.startsWith('blob:') && prev !== singleOriginal) URL.revokeObjectURL(prev)
          return cutoutUrl
        })
        setSinglePreviewMode('cutout')
        setActiveLayer('single')
      } else if (target === 'item1') {
        setItem1Cutout((prev) => {
          if (prev?.startsWith('blob:') && prev !== item1Original) URL.revokeObjectURL(prev)
          return cutoutUrl
        })
        setItem1PreviewMode('cutout')
        setActiveLayer('item1')
      } else {
        setItem2Cutout((prev) => {
          if (prev?.startsWith('blob:') && prev !== item2Original) URL.revokeObjectURL(prev)
          return cutoutUrl
        })
        setItem2PreviewMode('cutout')
        setActiveLayer('item2')
      }
    } catch (err) {
      console.warn('Backend bận, sử dụng thuật toán canvas dự phòng:', err)
      setBgEngineInfo({
        mode: 'canvas',
        label: 'Canvas dự phòng — hãy bật hoặc khởi động lại server.py (8200) để dùng AI',
      })
      const fileUrl = URL.createObjectURL(file)
      try {
        const fallbackUrl = await smartCanvasBackgroundRemoval(fileUrl)
        URL.revokeObjectURL(fileUrl)
        if (target === 'single') setSingleCutout(fallbackUrl)
        else if (target === 'item1') setItem1Cutout(fallbackUrl)
        else setItem2Cutout(fallbackUrl)
      } catch {
        if (target === 'single') setSingleCutout(fileUrl)
        else if (target === 'item1') setItem1Cutout(fileUrl)
        else setItem2Cutout(fileUrl)
      }
      setActiveLayer(target)
    } finally {
      clearInterval(progressInterval)
      setTimeout(() => {
        setSlotLoading({ active: false, percent: 0, text: '' })
      }, 350)
    }
  }

  const handleUpscaleSlotImage = async (target: 'single' | 'item1' | 'item2') => {
    const slotState =
      target === 'single'
        ? { orig: singleOriginal, cut: singleCutout, mode: singlePreviewMode, raw: singleRawFile }
        : target === 'item1'
          ? { orig: item1Original, cut: item1Cutout, mode: item1PreviewMode, raw: item1RawFile }
          : { orig: item2Original, cut: item2Cutout, mode: item2PreviewMode, raw: item2RawFile }

    const useOriginal = slotState.mode === 'original' || !slotState.cut
    const source = useOriginal ? slotState.orig || slotState.raw : slotState.cut
    if (!source) return

    const targetLabel = target === 'single' ? 'Sản phẩm' : target === 'item1' ? 'SP 1' : 'SP 2'
    setLoadingMap((prev) => ({
      ...prev,
      [target]: { active: true, percent: 40, text: `Đang tăng nét 2x cho ${targetLabel}...` },
    }))

    try {
      const res = await upscaleImage2x(source, { scale: 2, sharpen: 1.25 })
      const nextUrl = URL.createObjectURL(res.blob)
      setLoadingMap((prev) => ({
        ...prev,
        [target]: {
          active: true,
          percent: 100,
          text: `Đã làm nét 2x (${res.width}×${res.height}px)!`,
        },
      }))

      if (useOriginal) {
        const nextFile = new File([res.blob], `${target}_2x.png`, { type: 'image/png' })
        if (target === 'single') {
          setSingleOriginal((prev) => {
            if (prev?.startsWith('blob:') && prev !== singleCutout) URL.revokeObjectURL(prev)
            return nextUrl
          })
          setSingleRawFile(nextFile)
        } else if (target === 'item1') {
          setItem1Original((prev) => {
            if (prev?.startsWith('blob:') && prev !== item1Cutout) URL.revokeObjectURL(prev)
            return nextUrl
          })
          setItem1RawFile(nextFile)
        } else {
          setItem2Original((prev) => {
            if (prev?.startsWith('blob:') && prev !== item2Cutout) URL.revokeObjectURL(prev)
            return nextUrl
          })
          setItem2RawFile(nextFile)
        }
      } else {
        if (target === 'single') {
          setSingleCutout((prev) => {
            if (prev?.startsWith('blob:') && prev !== singleOriginal) URL.revokeObjectURL(prev)
            return nextUrl
          })
          setSinglePreviewMode('cutout')
        } else if (target === 'item1') {
          setItem1Cutout((prev) => {
            if (prev?.startsWith('blob:') && prev !== item1Original) URL.revokeObjectURL(prev)
            return nextUrl
          })
          setItem1PreviewMode('cutout')
        } else {
          setItem2Cutout((prev) => {
            if (prev?.startsWith('blob:') && prev !== item2Original) URL.revokeObjectURL(prev)
            return nextUrl
          })
          setItem2PreviewMode('cutout')
        }
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Không thể làm nét ảnh. Vui lòng thử lại!')
    } finally {
      setTimeout(() => {
        setLoadingMap((prev) => ({
          ...prev,
          [target]: { active: false, percent: 0, text: '' },
        }))
      }, 450)
    }
  }

  const handleUploadSlotFile = async (
    rawFile: File,
    target: 'single' | 'item1' | 'item2'
  ) => {
    let preparedFile = rawFile
    try {
      preparedFile = await prepareImageFileForUpload(rawFile, (msg) => {
        setLoadingMap((prev) => ({
          ...prev,
          [target]: { active: true, percent: 8, text: msg },
        }))
      })
    } catch (err) {
      console.error('Lỗi giải mã ảnh HEIC:', err)
      setLoadingMap((prev) => ({
        ...prev,
        [target]: { active: false, percent: 0, text: '' },
      }))
      alert(`Không thể đọc định dạng HEIC của file "${rawFile.name}". Vui lòng thử lại!`)
      return
    }

    const rawUrl = URL.createObjectURL(preparedFile)
    if (target === 'single') {
      if (singleOriginal?.startsWith('blob:')) URL.revokeObjectURL(singleOriginal)
      if (singleCutout?.startsWith('blob:')) URL.revokeObjectURL(singleCutout)
      setSingleRawFile(preparedFile)
      setSingleOriginal(rawUrl)
      setSingleCutout(null)
    } else if (target === 'item1') {
      if (item1Original?.startsWith('blob:')) URL.revokeObjectURL(item1Original)
      if (item1Cutout?.startsWith('blob:')) URL.revokeObjectURL(item1Cutout)
      setItem1RawFile(preparedFile)
      setItem1Original(rawUrl)
      setItem1Cutout(null)
    } else {
      if (item2Original?.startsWith('blob:')) URL.revokeObjectURL(item2Original)
      if (item2Cutout?.startsWith('blob:')) URL.revokeObjectURL(item2Cutout)
      setItem2RawFile(preparedFile)
      setItem2Original(rawUrl)
      setItem2Cutout(null)
    }
    processImageBgRemoval(preparedFile, target)
  }

  // Upload Handlers
  const handleSingleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    void handleUploadSlotFile(file, 'single')
  }

  const handleItem1FileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    void handleUploadSlotFile(file, 'item1')
  }

  const handleItem2FileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    void handleUploadSlotFile(file, 'item2')
  }

  const handleWatermarkFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (watermarkSrc.startsWith('blob:')) URL.revokeObjectURL(watermarkSrc)
    const url = URL.createObjectURL(file)
    setWatermarkSrc(url)
    e.target.value = ''
  }

  // ─── ĐIỀU KHIỂN BẰNG PHÍM MŨI TÊN (NUDGE) ───
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'SELECT'
      ) {
        return
      }

      if (!activeLayer) return
      const step = e.shiftKey ? 1.5 : 0.3
      let handled = false

      if (e.key === 'ArrowUp') {
        handled = true
        if (activeLayer === 'single') setSinglePos((p) => ({ ...p, y: Math.max(10, p.y - step) }))
        else if (activeLayer === 'item1') setItem1Pos((p) => ({ ...p, y: Math.max(10, p.y - step) }))
        else if (activeLayer === 'item2') setItem2Pos((p) => ({ ...p, y: Math.max(10, p.y - step) }))
        else if (activeLayer === 'text') setTextPos((p) => ({ ...p, y: Math.max(4, p.y - step) }))
        else if (activeLayer === 'subtext') setSubTextPos((p) => ({ ...p, y: Math.max(20, p.y - step) }))
        else if (activeLayer === 'wm1') setWatermarkPos1((p) => ({ ...p, y: Math.max(5, p.y - step) }))
        else if (activeLayer === 'wm2') setWatermarkPos2((p) => ({ ...p, y: Math.max(5, p.y - step) }))
      } else if (e.key === 'ArrowDown') {
        handled = true
        if (activeLayer === 'single') setSinglePos((p) => ({ ...p, y: Math.min(85, p.y + step) }))
        else if (activeLayer === 'item1') setItem1Pos((p) => ({ ...p, y: Math.min(85, p.y + step) }))
        else if (activeLayer === 'item2') setItem2Pos((p) => ({ ...p, y: Math.min(85, p.y + step) }))
        else if (activeLayer === 'text') setTextPos((p) => ({ ...p, y: Math.min(40, p.y + step) }))
        else if (activeLayer === 'subtext') setSubTextPos((p) => ({ ...p, y: Math.min(84, p.y + step) }))
        else if (activeLayer === 'wm1') setWatermarkPos1((p) => ({ ...p, y: Math.min(95, p.y + step) }))
        else if (activeLayer === 'wm2') setWatermarkPos2((p) => ({ ...p, y: Math.min(95, p.y + step) }))
      } else if (e.key === 'ArrowLeft') {
        handled = true
        if (activeLayer === 'single') setSinglePos((p) => ({ ...p, x: Math.max(5, p.x - step) }))
        else if (activeLayer === 'item1') setItem1Pos((p) => ({ ...p, x: Math.max(5, p.x - step) }))
        else if (activeLayer === 'item2') setItem2Pos((p) => ({ ...p, x: Math.max(5, p.x - step) }))
        else if (activeLayer === 'text') setTextPos((p) => ({ ...p, x: Math.max(10, p.x - step) }))
        else if (activeLayer === 'subtext') setSubTextPos((p) => ({ ...p, x: Math.max(10, p.x - step) }))
        else if (activeLayer === 'wm1') setWatermarkPos1((p) => ({ ...p, x: Math.max(5, p.x - step) }))
        else if (activeLayer === 'wm2') setWatermarkPos2((p) => ({ ...p, x: Math.max(5, p.x - step) }))
      } else if (e.key === 'ArrowRight') {
        handled = true
        if (activeLayer === 'single') setSinglePos((p) => ({ ...p, x: Math.min(95, p.x + step) }))
        else if (activeLayer === 'item1') setItem1Pos((p) => ({ ...p, x: Math.min(95, p.x + step) }))
        else if (activeLayer === 'item2') setItem2Pos((p) => ({ ...p, x: Math.min(95, p.x + step) }))
        else if (activeLayer === 'text') setTextPos((p) => ({ ...p, x: Math.min(90, p.x + step) }))
        else if (activeLayer === 'subtext') setSubTextPos((p) => ({ ...p, x: Math.min(90, p.x + step) }))
        else if (activeLayer === 'wm1') setWatermarkPos1((p) => ({ ...p, x: Math.min(95, p.x + step) }))
        else if (activeLayer === 'wm2') setWatermarkPos2((p) => ({ ...p, x: Math.min(95, p.x + step) }))
      } else if (e.key === '+' || e.key === '=') {
        if (activeLayer === 'single') {
          handled = true
          setSinglePos((p) => ({ ...p, scale: Math.min(2.0, +(p.scale + 0.05).toFixed(2)) }))
        } else if (activeLayer === 'item1') {
          handled = true
          setItem1Pos((p) => ({ ...p, scale: Math.min(2.0, +(p.scale + 0.05).toFixed(2)) }))
        } else if (activeLayer === 'item2') {
          handled = true
          setItem2Pos((p) => ({ ...p, scale: Math.min(2.0, +(p.scale + 0.05).toFixed(2)) }))
        } else if (activeLayer === 'text') {
          handled = true
          setFontSize((s) => Math.min(64, s + 1))
        } else if (activeLayer === 'subtext') {
          handled = true
          setSubFontSize((s) => Math.min(32, s + 1))
        } else if (activeLayer === 'wm1') {
          handled = true
          setWatermarkSize1((s) => Math.min(40, s + 1))
        } else if (activeLayer === 'wm2') {
          handled = true
          setWatermarkSize2((s) => Math.min(40, s + 1))
        }
      } else if (e.key === '-' || e.key === '_') {
        if (activeLayer === 'single') {
          handled = true
          setSinglePos((p) => ({ ...p, scale: Math.max(0.4, +(p.scale - 0.05).toFixed(2)) }))
        } else if (activeLayer === 'item1') {
          handled = true
          setItem1Pos((p) => ({ ...p, scale: Math.max(0.4, +(p.scale - 0.05).toFixed(2)) }))
        } else if (activeLayer === 'item2') {
          handled = true
          setItem2Pos((p) => ({ ...p, scale: Math.max(0.4, +(p.scale - 0.05).toFixed(2)) }))
        } else if (activeLayer === 'text') {
          handled = true
          setFontSize((s) => Math.max(16, s - 1))
        } else if (activeLayer === 'subtext') {
          handled = true
          setSubFontSize((s) => Math.max(9, s - 1))
        } else if (activeLayer === 'wm1') {
          handled = true
          setWatermarkSize1((s) => Math.max(10, s - 1))
        } else if (activeLayer === 'wm2') {
          handled = true
          setWatermarkSize2((s) => Math.max(10, s - 1))
        }
      } else if (e.key === 'Escape') {
        handled = true
        setActiveLayer(null)
      }

      if (handled) e.preventDefault()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeLayer])

  // ─── DRAG & RESIZE CHUỘT ───
  const startDrag = (
    e: React.MouseEvent,
    layer: 'single' | 'item1' | 'item2' | 'text' | 'subtext'
  ) => {
    e.stopPropagation()
    e.preventDefault()
    dragMovedRef.current = false
    setActiveLayer(layer)
    let initial = { x: 50, y: 50 }
    if (layer === 'single') initial = singlePos
    else if (layer === 'item1') initial = item1Pos
    else if (layer === 'item2') initial = item2Pos
    else if (layer === 'text') initial = textPos
    else if (layer === 'subtext') initial = subTextPos

    setDragState({
      isDragging: true,
      layer,
      startX: e.clientX,
      startY: e.clientY,
      initialPosX: initial.x,
      initialPosY: initial.y,
    })
  }

  const startDragWatermark = (e: React.MouseEvent, wmId: 1 | 2) => {
    e.stopPropagation()
    e.preventDefault()
    setActiveLayer(wmId === 1 ? 'wm1' : 'wm2')
    const pos = wmId === 1 ? watermarkPos1 : watermarkPos2
    setDragState({
      isDragging: true,
      layer: wmId === 1 ? 'wm1' : 'wm2',
      startX: e.clientX,
      startY: e.clientY,
      initialPosX: pos.x,
      initialPosY: pos.y,
    })
  }

  const startResize = (
    e: React.MouseEvent,
    layer: 'single' | 'item1' | 'item2',
    handle: 'tl' | 'tr' | 'bl' | 'br'
  ) => {
    e.stopPropagation()
    e.preventDefault()
    setActiveLayer(layer)
    let initialScale = 1.0
    if (layer === 'single') initialScale = singlePos.scale
    else if (layer === 'item1') initialScale = item1Pos.scale
    else if (layer === 'item2') initialScale = item2Pos.scale

    setResizeState({
      isResizing: true,
      layer,
      handle,
      startX: e.clientX,
      startY: e.clientY,
      initialFontSize: fontSize,
      initialScale,
    })
  }

  useEffect(() => {
    if (!dragState.isDragging && !resizeState.isResizing) return

    const onWindowMouseMove = (e: MouseEvent) => {
      // 1. Resize Single Product, SP 1, hoặc SP 2
      if (resizeState.isResizing && resizeState.layer) {
        const dx = e.clientX - resizeState.startX
        const dy = e.clientY - resizeState.startY
        let delta = 0
        if (resizeState.handle === 'br') delta = dx + dy
        else if (resizeState.handle === 'tl') delta = -dx - dy
        else if (resizeState.handle === 'tr') delta = dx - dy
        else if (resizeState.handle === 'bl') delta = -dx + dy

        const newScale = Math.max(
          0.4,
          Math.min(2.2, +(resizeState.initialScale + delta * 0.003).toFixed(2))
        )
        if (resizeState.layer === 'single') {
          setSinglePos((p) => ({ ...p, scale: newScale }))
        } else if (resizeState.layer === 'item1') {
          setItem1Pos((p) => ({ ...p, scale: newScale }))
        } else if (resizeState.layer === 'item2') {
          setItem2Pos((p) => ({ ...p, scale: newScale }))
        }
        return
      }

      // 2. Drag Watermark 1 hoặc Watermark 2
      if (dragState.isDragging && (dragState.layer === 'wm1' || dragState.layer === 'wm2')) {
        let parentRef: React.RefObject<HTMLDivElement | null> = singleContainerRef
        if (productType === 'set') {
          parentRef = dragState.layer === 'wm1' ? item1ContainerRef : item2ContainerRef
        }

        if (parentRef.current) {
          const rect = parentRef.current.getBoundingClientRect()
          const deltaXPercent = ((e.clientX - dragState.startX) / rect.width) * 100
          const deltaYPercent = ((e.clientY - dragState.startY) / rect.height) * 100

          const newX = Math.max(5, Math.min(95, +(dragState.initialPosX + deltaXPercent).toFixed(1)))
          const newY = Math.max(5, Math.min(95, +(dragState.initialPosY + deltaYPercent).toFixed(1)))

          if (dragState.layer === 'wm1') {
            setWatermarkPos1({ x: newX, y: newY })
          } else {
            setWatermarkPos2({ x: newX, y: newY })
          }
        }
        return
      }

      // 3. Drag các khung trên Canvas (3 khung chính: Tên sản phẩm, Sản phẩm, Khung dưới SP) + Tự động khít căn giữa (x = 50%)
      if (dragState.isDragging && dragState.layer && canvasContainerRef.current) {
        const moveDist = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY)
        if (moveDist > 3) dragMovedRef.current = true

        const rect = canvasContainerRef.current.getBoundingClientRect()
        const deltaXPercent = ((e.clientX - dragState.startX) / rect.width) * 100
        const deltaYPercent = ((e.clientY - dragState.startY) / rect.height) * 100

        let rawX = Math.max(5, Math.min(95, dragState.initialPosX + deltaXPercent))
        const rawY = Math.max(
          dragState.layer === 'text' ? 4 : dragState.layer === 'subtext' ? 20 : 5,
          Math.min(dragState.layer === 'text' ? 42 : dragState.layer === 'subtext' ? 84 : 95, dragState.initialPosY + deltaYPercent)
        )

        // Hít nam châm tự động khít đường gióng căn giữa (x = 50%) khi di chuột gần chạm đường gióng
        const SNAP_THRESHOLD = 2.6
        const snappedToCenter = Math.abs(rawX - 50) <= SNAP_THRESHOLD
        if (snappedToCenter) {
          rawX = 50
        }
        setSnapGuideActive(snappedToCenter)

        if (dragState.layer === 'single') {
          setSinglePos((prev) => ({ ...prev, x: +rawX.toFixed(2), y: +rawY.toFixed(2) }))
        } else if (dragState.layer === 'item1') {
          setItem1Pos((prev) => ({ ...prev, x: +rawX.toFixed(2), y: +rawY.toFixed(2) }))
        } else if (dragState.layer === 'item2') {
          setItem2Pos((prev) => ({ ...prev, x: +rawX.toFixed(2), y: +rawY.toFixed(2) }))
        } else if (dragState.layer === 'text') {
          setTextPos({ x: +rawX.toFixed(2), y: +rawY.toFixed(2) })
        } else if (dragState.layer === 'subtext') {
          setSubTextPos({ x: +rawX.toFixed(2), y: +rawY.toFixed(2) })
        }
      }
    }

    const onWindowMouseUp = () => {
      setSnapGuideActive(false)
      if (dragState.isDragging) {
        setDragState((prev) => ({ ...prev, isDragging: false, layer: null }))
      }
      if (resizeState.isResizing) {
        setResizeState((prev) => ({ ...prev, isResizing: false, layer: null, handle: null }))
      }
    }

    window.addEventListener('mousemove', onWindowMouseMove)
    window.addEventListener('mouseup', onWindowMouseUp)
    return () => {
      window.removeEventListener('mousemove', onWindowMouseMove)
      window.removeEventListener('mouseup', onWindowMouseUp)
    }
  }, [dragState, resizeState, productType])

  // Đặt lại tọa độ chuẩn (Đảm bảo cân bằng 100% & Watermark nằm chính giữa SP: x=50, y=50)
  const handleResetPositions = () => {
    setTextPos({ x: 50, y: 11.5 })
    setFontSize(32)
    setTextWidth(80)
    setTextColor('#111827')

    setSubTextPos({ x: 50, y: 74 })
    setHasSizeTable(true)
    setSizeTable(DEFAULT_POSTER_SIZE_TABLE)
    setSizeTableRatio(54)
    setSizeTableFontSize(9)
    setSizeHeaderBg('#006139')
    setSizeHeaderTextColor('#FFFFFF')
    setSizeBodyBg('#FFFFFF')
    setSizeBodyTextColor('#111827')
    setSizeBorderColor('#D1D5DB')

    setHasRightText(true)
    setSubText('• Chất liệu cao cấp, co giãn thoáng mát\n• Đường may tỉ mỉ, giữ form bền đẹp\n• Nhận in & thêu logo theo yêu cầu')
    setSubFontSize(10)
    setSubTextWidth(90)
    setSubTextColor('#111827')
    setSubBoxBg('#FFFFFF')
    setSubBoxBorderColor('#006139')
    setSubTextAlign('left')
    setSubIsUppercase(false)

    if (productType === 'set') {
      // 2 Sản phẩm đối xứng qua tâm x=50 (x=30% và x=70%), cùng độ cao y=52%
      setItem1Pos({ x: 30, y: 52, scale: 1.0 })
      setItem2Pos({ x: 70, y: 52, scale: 1.0 })
      // Logo Watermark đặt chính giữa cho cả 2 sản phẩm (x=50%, y=50%)
      setWatermarkPos1({ x: 50, y: 50 })
      setWatermarkSize1(20)
      setWatermarkPos2({ x: 50, y: 50 })
      setWatermarkSize2(20)
    } else {
      setSinglePos({ x: 50, y: 50, scale: 1.0 })
      setWatermarkPos1({ x: 50, y: 50 })
      setWatermarkSize1(20)
    }
    setWatermarkOpacity(85)
  }

  // ─── XUẤT POSTER HD (941 x 1672 PNG) ───
  const handleExportPoster = async () => {
    setIsExporting(true)
    try {
      const canvas = document.createElement('canvas')
      const targetWidth = 941
      const targetHeight = 1672
      canvas.width = targetWidth
      canvas.height = targetHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Cannot get 2D context')

      const loadImageForCanvas = (src: string, label: string): Promise<HTMLImageElement> =>
        new Promise((resolve, reject) => {
          const img = new Image()
          if (!src.startsWith('blob:') && !src.startsWith('data:')) {
            img.crossOrigin = 'anonymous'
          }
          img.onload = () => resolve(img)
          img.onerror = () => reject(new Error(`Không thể tải ${label}`))
          img.src = src
        })

      // 1. Vẽ khung poster nền
      const frameImg = await loadImageForCanvas(DEFAULT_POSTER_FRAME, 'khung poster')
      ctx.drawImage(frameImg, 0, 0, targetWidth, targetHeight)

      // Chuẩn bị logo watermark nếu có
      let wmImg: HTMLImageElement | null = null
      let wmRatio = 1
      if (watermarkSrc) {
        try {
          wmImg = await loadImageForCanvas(watermarkSrc, 'logo watermark')
          const wmW = wmImg.naturalWidth || wmImg.width || 1
          const wmH = wmImg.naturalHeight || wmImg.height || 1
          wmRatio = wmH / wmW
        } catch {
          wmImg = null
        }
      }

      const drawProductWithWatermark = async (
        src: string,
        label: string,
        widthRatio: number,
        pos: { x: number; y: number; scale: number },
        wmEnabled: boolean,
        wmPos: { x: number; y: number },
        wmSizePercent: number
      ) => {
        const img = await loadImageForCanvas(src, label)
        const naturalW = img.naturalWidth || img.width || 1
        const naturalH = img.naturalHeight || img.height || 1
        const drawW = targetWidth * widthRatio * pos.scale
        const drawH = drawW * (naturalH / naturalW)
        const drawX = (pos.x / 100) * targetWidth - drawW / 2
        const drawY = (pos.y / 100) * targetHeight - drawH / 2

        ctx.drawImage(img, drawX, drawY, drawW, drawH)

        if (wmImg && wmEnabled) {
          ctx.save()
          ctx.globalAlpha = watermarkOpacity / 100
          const wmW = drawW * (wmSizePercent / 100)
          const wmH = wmW * wmRatio
          const wmX = drawX + (wmPos.x / 100) * drawW - wmW / 2
          const wmY = drawY + (wmPos.y / 100) * drawH - wmH / 2
          ctx.drawImage(wmImg, wmX, wmY, wmW, wmH)
          ctx.restore()
        }
      }

      // 2. Vẽ sản phẩm tùy chế độ (đồng bộ 100% chế độ Đã tách nền / Ảnh gốc như bản xem trước)
      if (productType === 'single') {
        const activeSrc =
          singlePreviewMode === 'original'
            ? singleOriginal || singleCutout
            : singleCutout || singleOriginal
        if (activeSrc) {
          await drawProductWithWatermark(
            activeSrc,
            'ảnh sản phẩm',
            0.72,
            singlePos,
            hasWatermark1,
            watermarkPos1,
            watermarkSize1
          )
        }
      } else {
        // CHẾ ĐỘ 2 SẢN PHẨM: VẼ SP 1 (BÊN TRÁI) VÀ SP 2 (BÊN PHẢI) ĐỐI XỨNG
        const item1Src =
          item1PreviewMode === 'original'
            ? item1Original || item1Cutout
            : item1Cutout || item1Original
        if (item1Src) {
          await drawProductWithWatermark(
            item1Src,
            'ảnh Sản phẩm 1 (Trái)',
            0.46,
            item1Pos,
            hasWatermark1,
            watermarkPos1,
            watermarkSize1
          )
        }

        const item2Src =
          item2PreviewMode === 'original'
            ? item2Original || item2Cutout
            : item2Cutout || item2Original
        if (item2Src) {
          await drawProductWithWatermark(
            item2Src,
            'ảnh Sản phẩm 2 (Phải)',
            0.46,
            item2Pos,
            hasWatermark2,
            watermarkPos2,
            watermarkSize2
          )
        }
      }

      // 3. Vẽ Tên sản phẩm Header
      if (productName.trim()) {
        const textX = (textPos.x / 100) * targetWidth
        const textY = (textPos.y / 100) * targetHeight

        ctx.save()
        const renderedText = isUppercase ? productName.toUpperCase() : productName
        ctx.textAlign = 'center'
        ctx.textBaseline = 'top'
        const scaledFontSize = Math.round((fontSize / 380) * targetWidth)
        ctx.font = `bold ${scaledFontSize}px ${selectedFont}`
        ctx.fillStyle = textColor

        if (hasShadow) {
          ctx.shadowColor = 'rgba(0, 0, 0, 0.16)'
          ctx.shadowBlur = 6
          ctx.shadowOffsetX = 1
          ctx.shadowOffsetY = 2
        }

        const maxTextWidth = targetWidth * (textWidth / 100)
        const paragraphs = renderedText.split('\n')
        const lines: string[] = []

        for (const para of paragraphs) {
          if (!para.trim()) {
            lines.push('')
            continue
          }
          const words = para.split(' ')
          let line = ''
          for (let n = 0; n < words.length; n++) {
            const testLine = line + words[n] + ' '
            const metrics = ctx.measureText(testLine)
            if (metrics.width > maxTextWidth && n > 0) {
              lines.push(line.trim())
              line = words[n] + ' '
            } else {
              line = testLine
            }
          }
          if (line.trim()) {
            lines.push(line.trim())
          }
        }

        const lineHeight = scaledFontSize * 1.15
        lines.forEach((l, idx) => {
          if (l) ctx.fillText(l, textX, textY + idx * lineHeight)
        })
        ctx.restore()
      }

      // 3b. Vẽ Khung dưới sản phẩm chia 2 phần (Khớp kích thước & bố cục 1:1 với bảng Preview đang hiển thị)
      if (hasSubText && (hasSizeTable || (hasRightText && subText.trim()))) {
        const pxScale = targetWidth / 380
        const wrapLinesToWidth = (textVal: string, maxW: number): string[] => {
          const out: string[] = []
          for (const para of String(textVal || '').split('\n')) {
            if (!para.trim()) {
              out.push('')
              continue
            }
            const words = para.split(/\s+/)
            let cur = ''
            for (let i = 0; i < words.length; i++) {
              const test = cur ? `${cur} ${words[i]}` : words[i]
              if (ctx.measureText(test).width > maxW && cur) {
                out.push(cur)
                cur = words[i]
              } else {
                cur = test
              }
            }
            if (cur) out.push(cur)
          }
          return out.length > 0 ? out : ['']
        }

        const containerRect = canvasContainerRef.current?.getBoundingClientRect()
        const canMeasureDom = Boolean(containerRect && containerRect.width > 50 && containerRect.height > 50)
        const scaleX = canMeasureDom && containerRect ? targetWidth / containerRect.width : pxScale
        const scaleY = canMeasureDom && containerRect ? targetHeight / containerRect.height : pxScale

        const subX = (subTextPos.x / 100) * targetWidth
        const subY = (subTextPos.y / 100) * targetHeight
        const totalContainerW = targetWidth * (subTextWidth / 100)
        const startContainerX = subX - totalContainerW / 2
        const showLeft = hasSizeTable && sizeTable.columns.length > 0 && sizeTable.rows.length > 0
        const showRight = hasRightText && subText.trim().length > 0
        const gapPx = showLeft && showRight ? 10 * pxScale : 0

        // ─── VẼ BÊN TRÁI: TABLE BẢNG SIZE (ĐO TRỰC TIẾP TỪ DOM PREVIEW ĐỂ GIỮ NGUYÊN KÍCH THƯỚC) ───
        if (showLeft) {
          const leftDomRect = canMeasureDom ? leftTableBoxRef.current?.getBoundingClientRect() : null
          const tableDom = canMeasureDom ? leftTableElRef.current : null
          const titleDom = canMeasureDom ? leftTitleElRef.current : null

          if (canMeasureDom && containerRect && leftDomRect && leftDomRect.width > 0 && tableDom) {
            const leftX = (leftDomRect.left - containerRect.left) * scaleX
            const tableTopY = (leftDomRect.top - containerRect.top) * scaleY
            const leftW = leftDomRect.width * scaleX
            const leftTotalH = leftDomRect.height * scaleY
            const radius = 8 * scaleX

            const titleRect = titleDom ? titleDom.getBoundingClientRect() : null
            const titleBandH = titleRect ? titleRect.height * scaleY : 0
            const titleFs = titleDom ? parseFloat(getComputedStyle(titleDom).fontSize) * scaleY : sizeTableFontSize * pxScale
            const tableFs = parseFloat(getComputedStyle(tableDom).fontSize) * scaleY
            const domRows = Array.from(tableDom.querySelectorAll('tr'))

            ctx.save()
            ctx.beginPath()
            ctx.roundRect(leftX, tableTopY, leftW, leftTotalH, radius)
            ctx.clip()

            ctx.fillStyle = sizeBodyBg === 'transparent' ? 'rgba(255,255,255,0.88)' : sizeBodyBg
            ctx.fillRect(leftX, tableTopY, leftW, leftTotalH)

            // Tiêu đề bảng + nền hàng Header (dòng đầu của table)
            const firstRowRect = domRows[0]?.getBoundingClientRect()
            const headerBandH = titleBandH + (firstRowRect ? firstRowRect.height * scaleY : 0)
            ctx.fillStyle = sizeHeaderBg
            ctx.fillRect(leftX, tableTopY, leftW, headerBandH)

            if (titleDom && sizeTable.title.trim()) {
              ctx.fillStyle = sizeHeaderTextColor
              ctx.font = `bold ${titleFs}px ${subFont}`
              ctx.textAlign = 'center'
              ctx.textBaseline = 'middle'
              ctx.fillText(sizeTable.title.trim().toUpperCase(), leftX + leftW / 2, tableTopY + titleBandH / 2)

              ctx.strokeStyle = 'rgba(255,255,255,0.22)'
              ctx.lineWidth = Math.max(1, scaleX)
              ctx.beginPath()
              ctx.moveTo(leftX, tableTopY + titleBandH)
              ctx.lineTo(leftX + leftW, tableTopY + titleBandH)
              ctx.stroke()
            }

            // Vẽ chính xác từng ô theo tọa độ DOM thực tế của bảng Preview
            domRows.forEach((trEl, rIdx) => {
              const isHeader = rIdx === 0
              const trRect = trEl.getBoundingClientRect()
              const rY = (trRect.top - containerRect.top) * scaleY
              const rH = trRect.height * scaleY

              if (!isHeader && (rIdx - 1) % 2 === 1 && sizeBodyBg !== 'transparent') {
                ctx.fillStyle = 'rgba(0,0,0,0.03)'
                ctx.fillRect(leftX, rY, leftW, rH)
              }

              const cells = Array.from(trEl.children) as HTMLElement[]
              cells.forEach((cellEl, cIdx) => {
                const cRect = cellEl.getBoundingClientRect()
                const cX = (cRect.left - containerRect.left) * scaleX
                const cW = cRect.width * scaleX
                const cellCs = getComputedStyle(cellEl)
                const padX = (parseFloat(cellCs.paddingLeft) + parseFloat(cellCs.paddingRight)) * scaleX
                const cellText = isHeader ? (sizeTable.columns[cIdx] ?? '') : String(sizeTable.rows[rIdx - 1]?.[cIdx] ?? '')

                ctx.fillStyle = isHeader ? sizeHeaderTextColor : sizeBodyTextColor
                ctx.font = `${isHeader ? 'bold' : '600'} ${tableFs}px ${subFont}`
                ctx.textAlign = 'center'
                ctx.textBaseline = 'middle'

                const wrapped = wrapLinesToWidth(cellText, Math.max(12, cW - Math.max(4, padX)))
                const lineH = tableFs * 1.25
                const textBlockH = wrapped.length * lineH
                const firstLineY = rY + (rH - textBlockH) / 2 + lineH / 2
                wrapped.forEach((ln, li) => {
                  if (ln) ctx.fillText(ln, cX + cW / 2, firstLineY + li * lineH)
                })

                // Kẻ đường dọc giữa các cột
                if (cIdx > 0) {
                  ctx.strokeStyle = sizeBorderColor
                  ctx.lineWidth = Math.max(1, scaleX)
                  ctx.beginPath()
                  ctx.moveTo(cX, rY)
                  ctx.lineTo(cX, rY + rH)
                  ctx.stroke()
                }
              })

              // Kẻ đường ngang giữa các dòng
              if (rIdx > 0) {
                ctx.strokeStyle = sizeBorderColor
                ctx.lineWidth = Math.max(1, scaleX)
                ctx.beginPath()
                ctx.moveTo(leftX, rY)
                ctx.lineTo(leftX + leftW, rY)
                ctx.stroke()
              }
            })
            ctx.restore()

            // Viền ngoài bo góc
            ctx.save()
            ctx.strokeStyle = sizeBorderColor
            ctx.lineWidth = Math.max(1, scaleX)
            ctx.beginPath()
            ctx.roundRect(leftX, tableTopY, leftW, leftTotalH, radius)
            ctx.stroke()
            ctx.restore()
          } else {
            // Fallback tính tỷ lệ cột tự động + ngắt dòng nhiều dòng (khi đang ẩn Preview trên mobile)
            const leftW = showRight ? (totalContainerW - gapPx) * (sizeTableRatio / 100) : totalContainerW
            const leftX = startContainerX
            const tableFs = sizeTableFontSize * pxScale
            const titleFs = (sizeTableFontSize + 0.5) * pxScale

            // Tính độ rộng tự nhiên từng cột theo nội dung để không ép bằng nhau 50/50
            ctx.save()
            ctx.font = `600 ${tableFs}px ${subFont}`
            const naturalCols = sizeTable.columns.map((col, ci) => {
              let maxW = ctx.measureText(col).width + 12 * pxScale
              sizeTable.rows.forEach((r) => {
                maxW = Math.max(maxW, ctx.measureText(String(r[ci] ?? '')).width + 12 * pxScale)
              })
              return Math.min(maxW, leftW * 0.72)
            })
            const sumNat = naturalCols.reduce((a, b) => a + b, 0) || leftW
            const colWidths = naturalCols.map((w) => (w / sumNat) * leftW)
            ctx.restore()

            const lineH = tableFs * 1.25
            const rowPadY = 3 * pxScale
            const hasTitle = Boolean(sizeTable.title.trim())
            const titleBandH = hasTitle ? titleFs * 1.25 + 6 * pxScale : 0

            ctx.save()
            ctx.font = `bold ${tableFs}px ${subFont}`
            const headerWrapped = sizeTable.columns.map((c, ci) => wrapLinesToWidth(c, Math.max(14, colWidths[ci] - 6 * pxScale)))
            const headerRowH = Math.max(...headerWrapped.map((l) => l.length)) * lineH + rowPadY * 2

            ctx.font = `600 ${tableFs}px ${subFont}`
            const rowsWrapped = sizeTable.rows.map((r) =>
              sizeTable.columns.map((_, ci) => wrapLinesToWidth(String(r[ci] ?? ''), Math.max(14, colWidths[ci] - 6 * pxScale)))
            )
            const rowHeights = rowsWrapped.map((rw) => Math.max(...rw.map((l) => l.length)) * lineH + rowPadY * 2)
            ctx.restore()

            const leftTotalH = titleBandH + headerRowH + rowHeights.reduce((a, b) => a + b, 0)
            const tableTopY = subY - leftTotalH / 2
            const radius = 8 * pxScale

            ctx.save()
            ctx.beginPath()
            ctx.roundRect(leftX, tableTopY, leftW, leftTotalH, radius)
            ctx.clip()

            ctx.fillStyle = sizeBodyBg === 'transparent' ? 'rgba(255,255,255,0.88)' : sizeBodyBg
            ctx.fillRect(leftX, tableTopY, leftW, leftTotalH)
            ctx.fillStyle = sizeHeaderBg
            ctx.fillRect(leftX, tableTopY, leftW, titleBandH + headerRowH)

            let curY = tableTopY
            if (hasTitle) {
              ctx.fillStyle = sizeHeaderTextColor
              ctx.font = `bold ${titleFs}px ${subFont}`
              ctx.textAlign = 'center'
              ctx.textBaseline = 'middle'
              ctx.fillText(sizeTable.title.trim().toUpperCase(), leftX + leftW / 2, curY + titleBandH / 2)
              curY += titleBandH
            }

            // Vẽ Header + Rows
            const drawFbRow = (cellsLines: string[][], rH: number, isHeader: boolean, ri: number) => {
              if (!isHeader && ri % 2 === 1 && sizeBodyBg !== 'transparent') {
                ctx.fillStyle = 'rgba(0,0,0,0.03)'
                ctx.fillRect(leftX, curY, leftW, rH)
              }
              let curX = leftX
              cellsLines.forEach((lines, ci) => {
                const cW = colWidths[ci]
                ctx.fillStyle = isHeader ? sizeHeaderTextColor : sizeBodyTextColor
                ctx.font = `${isHeader ? 'bold' : '600'} ${tableFs}px ${subFont}`
                ctx.textAlign = 'center'
                ctx.textBaseline = 'middle'
                const txtH = lines.length * lineH
                const firstY = curY + (rH - txtH) / 2 + lineH / 2
                lines.forEach((ln, li) => {
                  if (ln) ctx.fillText(ln, curX + cW / 2, firstY + li * lineH)
                })
                if (ci > 0) {
                  ctx.strokeStyle = sizeBorderColor
                  ctx.lineWidth = Math.max(1, pxScale * 0.6)
                  ctx.beginPath()
                  ctx.moveTo(curX, curY)
                  ctx.lineTo(curX, curY + rH)
                  ctx.stroke()
                }
                curX += cW
              })
              curY += rH
            }
            drawFbRow(headerWrapped, headerRowH, true, 0)
            rowsWrapped.forEach((rw, ri) => {
              ctx.strokeStyle = sizeBorderColor
              ctx.lineWidth = Math.max(1, pxScale * 0.6)
              ctx.beginPath()
              ctx.moveTo(leftX, curY)
              ctx.lineTo(leftX + leftW, curY)
              ctx.stroke()
              drawFbRow(rw, rowHeights[ri], false, ri)
            })
            ctx.restore()

            ctx.save()
            ctx.strokeStyle = sizeBorderColor
            ctx.lineWidth = Math.max(1, pxScale * 0.8)
            ctx.beginPath()
            ctx.roundRect(leftX, tableTopY, leftW, leftTotalH, radius)
            ctx.stroke()
            ctx.restore()
          }
        }

        // ─── VẼ BÊN PHẢI: KHUNG NỘI DUNG TÙY CHỈNH ───
        if (showRight) {
          const rightDomRect = canMeasureDom ? rightTextBoxRef.current?.getBoundingClientRect() : null
          const useDomRight = Boolean(canMeasureDom && containerRect && rightDomRect && rightDomRect.width > 0)

          let rightX = startContainerX
          let rightW = totalContainerW
          let rightPadLeft = 12 * pxScale
          let rightPadRight = 12 * pxScale
          let scaledSubFontSize = subFontSize * pxScale

          if (useDomRight && containerRect && rightDomRect && rightTextBoxRef.current) {
            const rCs = getComputedStyle(rightTextBoxRef.current)
            rightX = (rightDomRect.left - containerRect.left) * scaleX
            rightW = rightDomRect.width * scaleX
            rightPadLeft = parseFloat(rCs.paddingLeft) * scaleX
            rightPadRight = parseFloat(rCs.paddingRight) * scaleX
            scaledSubFontSize = parseFloat(rCs.fontSize) * scaleY
          } else if (showLeft) {
            const fbLeftW = (totalContainerW - gapPx) * (sizeTableRatio / 100)
            rightX = startContainerX + fbLeftW + gapPx
            rightW = totalContainerW - gapPx - fbLeftW
          }

          ctx.save()
          ctx.font = `600 ${scaledSubFontSize}px ${subFont}`
          const renderedSubText = subIsUppercase ? subText.toUpperCase() : subText
          const maxRightTextW = Math.max(30, rightW - rightPadLeft - rightPadRight)
          const sLines = wrapLinesToWidth(renderedSubText, maxRightTextW)
          const sLineHeight = scaledSubFontSize * 1.32
          const rightPadY = 10 * pxScale
          const calcRightH = sLines.length * sLineHeight + rightPadY * 2
          const rightTotalH = useDomRight && rightDomRect ? Math.max(rightDomRect.height * scaleY, calcRightH) : calcRightH
          const rightTopY = useDomRight && containerRect && rightDomRect
            ? (rightDomRect.top - containerRect.top) * scaleY - (rightTotalH - rightDomRect.height * scaleY) / 2
            : subY - rightTotalH / 2
          const boxRadius = 8 * scaleX

          if (subBoxBg !== 'transparent') {
            ctx.fillStyle = subBoxBg
            ctx.beginPath()
            ctx.roundRect(rightX, rightTopY, rightW, rightTotalH, boxRadius)
            ctx.fill()
          }
          if (subBoxBorderColor !== 'transparent') {
            ctx.strokeStyle = subBoxBorderColor
            ctx.lineWidth = Math.max(1, scaleX)
            ctx.beginPath()
            ctx.roundRect(rightX, rightTopY, rightW, rightTotalH, boxRadius)
            ctx.stroke()
          }

          ctx.fillStyle = subTextColor
          ctx.textAlign = subTextAlign === 'center' ? 'center' : 'left'
          ctx.textBaseline = 'middle'
          if (subHasShadow) {
            ctx.shadowColor = 'rgba(0, 0, 0, 0.2)'
            ctx.shadowBlur = 4
            ctx.shadowOffsetX = 1
            ctx.shadowOffsetY = 1
          }

          const contentBlockH = sLines.length * sLineHeight
          const textStartY = rightTopY + (rightTotalH - contentBlockH) / 2 + sLineHeight / 2
          const textXPos = subTextAlign === 'center' ? rightX + rightW / 2 : rightX + rightPadLeft
          sLines.forEach((l, idx) => {
            if (l) ctx.fillText(l, textXPos, textStartY + idx * sLineHeight)
          })
          ctx.restore()
        }
      }

      // 4. Tải file theo định dạng chọn (PNG / JPG / WebP)
      const formatMeta =
        IMAGE_EXPORT_FORMAT_OPTIONS.find((f) => f.id === exportFormat) || IMAGE_EXPORT_FORMAT_OPTIONS[0]
      const sanitizedName = (productName || 'Poster')
        .toLowerCase()
        .replace(/[^a-z0-9àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+/gi, '_')
        .slice(0, 40)
      const filename = `Poster_${sanitizedName}_${Date.now()}.${formatMeta.extension}`

      const blob = await exportCanvasToBlob(canvas, exportFormat, {
        quality: 0.92,
        jpegBackground: '#FFFFFF',
      })
      const link = document.createElement('a')
      link.download = filename

      if (blob) {
        const blobUrl = URL.createObjectURL(blob)
        link.href = blobUrl
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        setTimeout(() => URL.revokeObjectURL(blobUrl), 5000)
      } else {
        link.href = canvas.toDataURL(formatMeta.mimeType, 0.92)
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
      }

      setExportSuccess(true)
      setTimeout(() => setExportSuccess(false), 3000)
    } catch (err) {
      console.error('Lỗi xuất poster:', err)
      const detail = err instanceof Error ? err.message : ''
      alert(detail ? `Không thể xuất poster: ${detail}` : 'Không thể xuất poster. Vui lòng thử lại!')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="flex flex-col h-full overflow-hidden select-none">
      {/* ─── TOP HEADER BAR (RESPONSIVE) ─── */}
      <div className="flex items-center justify-between px-3 sm:px-6 py-2.5 sm:py-3 border-b border-[var(--border)] bg-[var(--surface)] shrink-0">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="p-1.5 sm:p-2 rounded-xl bg-[#006139]/10 text-[#006139] border border-[#006139]/20 shadow-xs shrink-0">
            <ImageIcon className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <h1 className="text-sm sm:text-base font-bold text-[var(--text)] tracking-tight truncate">
                Tạo Poster Sản Phẩm
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold bg-[#006139]/10 text-[#006139] border border-[#006139]/20 shrink-0">
                {productType === 'set' ? '9:16 • 2 SP' : '9:16 • 1 SP'}
              </span>
            </div>
            <p className="hidden md:block text-[11px] text-[var(--muted)] truncate">
              {productType === 'set'
                ? 'Tách nền AI riêng cho từng sản phẩm, đặt 2 sản phẩm cân đối hai bên & gắn logo watermark ở giữa sản phẩm'
                : 'Tách nền AI siêu tốc, tự động gắn logo watermark Chuỗi Cung Ứng & tùy chỉnh typography'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Bộ chọn định dạng xuất (PNG / JPG / WebP) */}
          <div
            className="flex items-center gap-0.5 p-0.5 rounded-xl bg-[var(--card)] border border-[var(--border)] text-[10px] sm:text-[10.5px] font-bold"
            title="Chọn định dạng ảnh Poster khi xuất (PNG nét gốc, JPG/WebP nhẹ gửi Zalo)"
          >
            {IMAGE_EXPORT_FORMAT_OPTIONS.map((fmt) => (
              <button
                key={fmt.id}
                type="button"
                onClick={() => setExportFormat(fmt.id)}
                title={fmt.hint}
                className={cn(
                  'px-1.5 sm:px-2 py-1 rounded-lg transition-all cursor-pointer',
                  exportFormat === fmt.id
                    ? 'bg-[#006139] text-white shadow-2xs'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                )}
              >
                {fmt.label}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetPositions}
            className="text-xs gap-1.5 h-8 sm:h-8.5 px-2.5 sm:px-3 rounded-xl border-[var(--border)] hover:bg-slate-50 cursor-pointer"
            title="Đưa các thành phần về vị trí cân đối chuẩn và logo vào chính giữa"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[var(--muted)]" />
            <span className="hidden sm:inline">Tọa độ chuẩn</span>
          </Button>

          <Button
            type="button"
            disabled={isExporting}
            onClick={handleExportPoster}
            className="text-xs font-bold gap-1.5 sm:gap-2 h-8 sm:h-8.5 px-3 sm:px-4 rounded-xl text-white bg-[#006139] hover:bg-[#004d2d] shadow-sm shadow-[#006139]/25 cursor-pointer transition-all active:scale-95"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang xuất...</span>
              </>
            ) : exportSuccess ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-200" />
                <span className="hidden sm:inline">Đã tải về!</span>
                <span className="sm:hidden">Đã tải!</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  Xuất {exportFormat === 'jpeg' ? 'JPG' : exportFormat === 'webp' ? 'WebP' : 'PNG'}
                </span>
                <span className="sm:hidden">Xuất</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* ─── THANH CHUYỂN TAB TRÊN MOBILE & TABLET (< LG) ─── */}
      <div className="flex lg:hidden items-center border-b border-[var(--border)] bg-[var(--surface)] p-1.5 gap-1 shrink-0">
        <button
          type="button"
          onClick={() => setMobileTab('editor')}
          className={cn(
            'flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5',
            mobileTab === 'editor'
              ? 'bg-[#006139] text-white shadow-xs'
              : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-black/5 dark:hover:bg-white/5'
          )}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Nhập Liệu & Cài Đặt</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('preview')}
          className={cn(
            'flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5',
            mobileTab === 'preview'
              ? 'bg-[#006139] text-white shadow-xs'
              : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-black/5 dark:hover:bg-white/5'
          )}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Xem Trước Poster (9:16)</span>
        </button>
      </div>

      {/* ─── 2 CỘT WORKSPACE ─── */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* ◀◀ CỘT TRÁI: ĐIỀU KHIỂN & NHẬP LIỆU (38%) */}
        <div
          className={cn(
            'lg:col-span-5 xl:col-span-4 h-full border-r border-[var(--border)] bg-[var(--surface)] p-3.5 sm:p-5 overflow-y-auto flex-col gap-4 scrollbar-thin',
            mobileTab === 'editor' ? 'flex' : 'hidden lg:flex'
          )}
        >
          {/* ── 0. BỘ CHUYỂN ĐỔI CHẾ ĐỘ ── */}
          <div className="p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center gap-1 border border-[var(--border)] shadow-2xs">
            <button
              type="button"
              onClick={() => {
                setProductType('single')
                setActiveLayer('single')
                setWatermarkPos1({ x: 50, y: 50 })
                setWatermarkSize1(20)
              }}
              className={cn(
                'flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5',
                productType === 'single'
                  ? 'bg-white dark:bg-slate-700 text-[#006139] shadow-sm'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              )}
            >
              <span>1 SẢN PHẨM</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setProductType('set')
                setActiveLayer('item1')
                setWatermarkPos1({ x: 50, y: 50 })
                setWatermarkSize1(20)
                setWatermarkPos2({ x: 50, y: 50 })
                setWatermarkSize2(20)
              }}
              className={cn(
                'flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5',
                productType === 'set'
                  ? 'bg-white dark:bg-slate-700 text-[#006139] shadow-sm'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              )}
            >
              <span>2 SẢN PHẨM</span>
            </button>
          </div>

          {/* ── 1. TÊN SẢN PHẨM (HEADER) ── */}
          <div className="p-4 rounded-2xl border border-[var(--border)] bg-white dark:bg-slate-900/60 shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-50 text-[#006139] dark:bg-emerald-950/40">
                  <Type className="w-4 h-4" />
                </div>
                <div className="flex items-center gap-1.5">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text)]">
                    Tên Sản Phẩm (Header)
                  </h2>
                  <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                    Cố định • Căn giữa
                  </span>
                </div>
              </div>
            </div>

            <textarea
              ref={productNameInputRef}
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="Nhập tên sản phẩm (nhấn Enter để xuống dòng)..."
              rows={3}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[#006139]/30 focus:border-[#006139] font-semibold leading-relaxed resize-none transition-all"
            />

            {/* Typography Controls */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-semibold text-[var(--muted)]">Phông chữ</label>
                <select
                  value={selectedFont}
                  onChange={(e) => setSelectedFont(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:ring-1 focus:ring-[#006139] cursor-pointer"
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f.id} value={f.font}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-semibold text-[var(--muted)]">Cỡ chữ</label>
                  <span className="text-[10px] font-bold text-[#006139]">{fontSize}px</span>
                </div>
                <input
                  type="range"
                  min={18}
                  max={60}
                  value={fontSize}
                  onChange={(e) => setFontSize(+e.target.value)}
                  className="w-full accent-[#006139] cursor-pointer mt-1"
                />
              </div>
            </div>

            {/* Độ rộng khung chữ */}
            <div className="flex items-center justify-between text-xs pt-1 border-t border-[var(--border)]">
              <div className="flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-[var(--muted)]" />
                <span className="text-[11px] font-medium text-[var(--muted)]">Độ rộng khung chữ:</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={40}
                  max={95}
                  value={textWidth}
                  onChange={(e) => setTextWidth(+e.target.value)}
                  className="w-28 accent-[#006139] cursor-pointer"
                />
                <span className="font-bold text-[#006139] text-[11px] w-9 text-right">
                  {textWidth}%
                </span>
              </div>
            </div>

            {/* Màu chữ & In hoa, Bóng đổ */}
            <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
              <div className="flex items-center gap-1.5">
                {COLOR_OPTIONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setTextColor(c.hex)}
                    title={c.label}
                    className={cn(
                      'w-5 h-5 rounded-full border border-black/10 cursor-pointer transition-transform hover:scale-110 flex items-center justify-center',
                      textColor === c.hex ? 'ring-2 ring-[#006139] ring-offset-1 scale-110' : ''
                    )}
                    style={{ backgroundColor: c.hex }}
                  >
                    {textColor === c.hex && (
                      <Check
                        className={cn('w-3 h-3', c.hex === '#FFFFFF' ? 'text-black' : 'text-white')}
                      />
                    )}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setIsUppercase(!isUppercase)}
                  className={cn(
                    'px-2 py-0.5 rounded text-[10px] font-bold border transition-all cursor-pointer',
                    isUppercase
                      ? 'border-[#006139] bg-emerald-50 text-[#006139]'
                      : 'border-[var(--border)] text-[var(--muted)]'
                  )}
                  title="Chuyển chữ IN HOA"
                >
                  AA
                </button>
                <button
                  type="button"
                  onClick={() => setHasShadow(!hasShadow)}
                  className={cn(
                    'px-2 py-0.5 rounded text-[10px] font-medium border transition-all cursor-pointer',
                    hasShadow
                      ? 'border-[#006139] bg-emerald-50 text-[#006139] font-bold'
                      : 'border-[var(--border)] text-[var(--muted)]'
                  )}
                  title="Bóng đổ chữ"
                >
                  Bóng
                </button>
              </div>
            </div>
          </div>

          {/* ── 2. KHUNG TẢI ẢNH SẢN PHẨM ── */}
          <BgRemovalModeControl
            value={bgRemovalOptions}
            onChange={setBgRemovalOptions}
            compact
            engineStatus={bgEngineInfo}
          />

          {productType === 'single' ? (
            /* ── CHẾ ĐỘ 1: 1 SẢN PHẨM ── */
            <div className="p-4 rounded-2xl border border-[var(--border)] bg-white dark:bg-slate-900/60 shadow-xs flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-emerald-50 text-[#006139] dark:bg-emerald-950/40">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text)]">
                    Ảnh Sản Phẩm
                  </h2>
                </div>

                {loadingMap.single.active ? (
                  <span className="text-[10px] font-semibold text-[#006139] flex items-center gap-1.5 animate-pulse">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                    {loadingMap.single.percent}%
                  </span>
                ) : singleCutout ? (
                  <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    Đã tách nền
                  </span>
                ) : null}
              </div>

              <input
                ref={singleFileInputRef}
                type="file"
                accept={ACCEPTED_IMAGE_TYPES}
                className="hidden"
                onChange={handleSingleFileChange}
              />

              <Button
                type="button"
                variant="outline"
                onClick={() => singleFileInputRef.current?.click()}
                className="w-full h-11 border-dashed border-2 border-[var(--border)] hover:border-[#006139] hover:bg-emerald-50/20 text-xs font-semibold gap-2 rounded-xl cursor-pointer transition-all"
              >
                <Upload className="w-4 h-4 text-[#006139]" />
                <span>{singleOriginal ? 'Tải ảnh khác thay thế' : 'Tải ảnh sản phẩm (PNG, JPG, HEIC)'}</span>
              </Button>

              {singleOriginal && (
                <>
                  <div className="flex items-center justify-between p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setSinglePreviewMode('cutout')}
                      className={cn(
                        'flex-1 py-1 rounded-lg font-medium transition-all cursor-pointer text-center',
                        singlePreviewMode === 'cutout'
                          ? 'bg-white dark:bg-slate-700 text-[#006139] font-bold shadow-xs'
                          : 'text-[var(--muted)] hover:text-[var(--text)]'
                      )}
                    >
                      ✨ Đã tách nền
                    </button>
                    <button
                      type="button"
                      onClick={() => setSinglePreviewMode('original')}
                      className={cn(
                        'flex-1 py-1 rounded-lg font-medium transition-all cursor-pointer text-center',
                        singlePreviewMode === 'original'
                          ? 'bg-white dark:bg-slate-700 text-[#006139] font-bold shadow-xs'
                          : 'text-[var(--muted)] hover:text-[var(--text)]'
                      )}
                    >
                      🖼️ Ảnh gốc
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-[var(--border)]">
                    <span className="text-[11px] font-medium text-[var(--muted)]">Kích thước:</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={50}
                        max={160}
                        value={Math.round(singlePos.scale * 100)}
                        onChange={(e) => setSinglePos((p) => ({ ...p, scale: +e.target.value / 100 }))}
                        className="w-28 accent-[#006139] cursor-pointer"
                      />
                      <span className="font-bold text-[#006139] text-[11px] w-9 text-right">
                        {Math.round(singlePos.scale * 100)}%
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 gap-2 flex-wrap">
                    <div className="flex items-center gap-2.5">
                      {singleRawFile && (
                        <button
                          type="button"
                          disabled={loadingMap.single.active}
                          onClick={() => processImageBgRemoval(singleRawFile, 'single')}
                          className="text-[10px] font-bold text-[#006139] hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Tách nền lại</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={loadingMap.single.active}
                        onClick={() => handleUpscaleSlotImage('single')}
                        className="text-[10px] font-bold text-amber-700 dark:text-amber-300 hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        title="Tăng độ phân giải 2x & làm nét ảnh sản phẩm mờ"
                      >
                        <ZoomIn className="w-3 h-3" />
                        <span>Làm nét 2x</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (singleOriginal?.startsWith('blob:')) URL.revokeObjectURL(singleOriginal)
                        if (singleCutout?.startsWith('blob:')) URL.revokeObjectURL(singleCutout)
                        setSingleRawFile(null)
                        setSingleOriginal(null)
                        setSingleCutout(null)
                      }}
                      className="text-[10px] text-red-500 hover:text-red-600 flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Gỡ bỏ ảnh</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            /* ── CHẾ ĐỘ 2: 2 SẢN PHẨM (2 KHUNG UPLOAD CÂN XỨNG & ĐỒNG BỘ 100%) ── */
            <div className="grid grid-cols-2 gap-2.5">
              {/* KHUNG UPLOAD 1: SẢN PHẨM 1 (BÊN TRÁI) */}
              <div className="p-3 rounded-2xl border border-[var(--border)] bg-white dark:bg-slate-900/60 shadow-xs flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <div className="p-1 rounded-md bg-[#006139] text-white">
                      <ImageIcon className="w-3 h-3" />
                    </div>
                    <span className="text-xs font-bold text-[var(--text)]">
                      SP 1 (Trái)
                    </span>
                  </div>

                  {loadingMap.item1.active ? (
                    <span className="text-[10px] font-bold text-[#006139] flex items-center gap-1 animate-pulse">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      {loadingMap.item1.percent}%
                    </span>
                  ) : item1Cutout ? (
                    <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-0.5">
                      <Check className="w-3 h-3" />
                      Xong
                    </span>
                  ) : null}
                </div>

                <input
                  ref={item1FileInputRef}
                  type="file"
                  accept={ACCEPTED_IMAGE_TYPES}
                  className="hidden"
                  onChange={handleItem1FileChange}
                />

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => item1FileInputRef.current?.click()}
                  className="w-full h-8.5 border-dashed border-2 border-[var(--border)] hover:border-[#006139] hover:bg-emerald-50/30 text-[11px] font-semibold gap-1 rounded-xl cursor-pointer"
                >
                  <Upload className="w-3 h-3 text-[#006139]" />
                  <span>{item1Original ? 'Đổi ảnh SP 1' : 'Tải SP 1'}</span>
                </Button>

                {item1Original && (
                  <div className="flex flex-col gap-1.5 pt-1 border-t border-[var(--border)]">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setItem1PreviewMode('cutout')}
                          className={cn(
                            'px-1.5 py-0.5 rounded text-[9px] font-medium transition-all cursor-pointer',
                            item1PreviewMode === 'cutout'
                              ? 'bg-[#006139] text-white font-bold'
                              : 'bg-slate-100 text-[var(--muted)]'
                          )}
                        >
                          Tách nền
                        </button>
                        <button
                          type="button"
                          onClick={() => setItem1PreviewMode('original')}
                          className={cn(
                            'px-1.5 py-0.5 rounded text-[9px] font-medium transition-all cursor-pointer',
                            item1PreviewMode === 'original'
                              ? 'bg-[#006139] text-white font-bold'
                              : 'bg-slate-100 text-[var(--muted)]'
                          )}
                        >
                          Gốc
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <span className="text-[9px] text-[var(--muted)]">Cỡ:</span>
                        <input
                          type="range"
                          min={50}
                          max={160}
                          value={Math.round(item1Pos.scale * 100)}
                          onChange={(e) => setItem1Pos((p) => ({ ...p, scale: +e.target.value / 100 }))}
                          className="w-12 accent-[#006139] cursor-pointer"
                        />
                        <span className="font-bold text-[#006139] text-[9px] w-5 text-right">
                          {Math.round(item1Pos.scale * 100)}%
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1.5">
                        {item1RawFile && (
                          <button
                            type="button"
                            disabled={loadingMap.item1.active}
                            onClick={() => processImageBgRemoval(item1RawFile, 'item1')}
                            className="text-[9px] font-bold text-[#006139] hover:underline flex items-center gap-0.5 cursor-pointer disabled:opacity-50"
                          >
                            <Sparkles className="w-2.5 h-2.5" />
                            <span>Tách lại</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={loadingMap.item1.active}
                          onClick={() => handleUpscaleSlotImage('item1')}
                          className="text-[9px] font-bold text-amber-700 dark:text-amber-300 hover:underline flex items-center gap-0.5 cursor-pointer disabled:opacity-50"
                          title="Tăng nét 2x cho ảnh SP 1"
                        >
                          <ZoomIn className="w-2.5 h-2.5" />
                          <span>Nét 2x</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (item1Original?.startsWith('blob:')) URL.revokeObjectURL(item1Original)
                          if (item1Cutout?.startsWith('blob:')) URL.revokeObjectURL(item1Cutout)
                          setItem1RawFile(null)
                          setItem1Original(null)
                          setItem1Cutout(null)
                        }}
                        className="text-[9px] text-red-500 hover:text-red-600 flex items-center gap-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                        <span>Gỡ</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* KHUNG UPLOAD 2: SẢN PHẨM 2 (BÊN PHẢI) */}
              <div className="p-3 rounded-2xl border border-[var(--border)] bg-white dark:bg-slate-900/60 shadow-xs flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <div className="p-1 rounded-md bg-[#006139] text-white">
                      <ImageIcon className="w-3 h-3" />
                    </div>
                    <span className="text-xs font-bold text-[var(--text)]">
                      SP 2 (Phải)
                    </span>
                  </div>

                  {loadingMap.item2.active ? (
                    <span className="text-[10px] font-bold text-[#006139] flex items-center gap-1 animate-pulse">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      {loadingMap.item2.percent}%
                    </span>
                  ) : item2Cutout ? (
                    <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-0.5">
                      <Check className="w-3 h-3" />
                      Xong
                    </span>
                  ) : null}
                </div>

                <input
                  ref={item2FileInputRef}
                  type="file"
                  accept={ACCEPTED_IMAGE_TYPES}
                  className="hidden"
                  onChange={handleItem2FileChange}
                />

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => item2FileInputRef.current?.click()}
                  className="w-full h-8.5 border-dashed border-2 border-[var(--border)] hover:border-[#006139] hover:bg-emerald-50/30 text-[11px] font-semibold gap-1 rounded-xl cursor-pointer"
                >
                  <Upload className="w-3 h-3 text-[#006139]" />
                  <span>{item2Original ? 'Đổi ảnh SP 2' : 'Tải SP 2'}</span>
                </Button>

                {item2Original && (
                  <div className="flex flex-col gap-1.5 pt-1 border-t border-[var(--border)]">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setItem2PreviewMode('cutout')}
                          className={cn(
                            'px-1.5 py-0.5 rounded text-[9px] font-medium transition-all cursor-pointer',
                            item2PreviewMode === 'cutout'
                              ? 'bg-[#006139] text-white font-bold'
                              : 'bg-slate-100 text-[var(--muted)]'
                          )}
                        >
                          Tách nền
                        </button>
                        <button
                          type="button"
                          onClick={() => setItem2PreviewMode('original')}
                          className={cn(
                            'px-1.5 py-0.5 rounded text-[9px] font-medium transition-all cursor-pointer',
                            item2PreviewMode === 'original'
                              ? 'bg-[#006139] text-white font-bold'
                              : 'bg-slate-100 text-[var(--muted)]'
                          )}
                        >
                          Gốc
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <span className="text-[9px] text-[var(--muted)]">Cỡ:</span>
                        <input
                          type="range"
                          min={50}
                          max={160}
                          value={Math.round(item2Pos.scale * 100)}
                          onChange={(e) => setItem2Pos((p) => ({ ...p, scale: +e.target.value / 100 }))}
                          className="w-12 accent-[#006139] cursor-pointer"
                        />
                        <span className="font-bold text-[#006139] text-[9px] w-5 text-right">
                          {Math.round(item2Pos.scale * 100)}%
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1.5">
                        {item2RawFile && (
                          <button
                            type="button"
                            disabled={loadingMap.item2.active}
                            onClick={() => processImageBgRemoval(item2RawFile, 'item2')}
                            className="text-[9px] font-bold text-[#006139] hover:underline flex items-center gap-0.5 cursor-pointer disabled:opacity-50"
                          >
                            <Sparkles className="w-2.5 h-2.5" />
                            <span>Tách lại</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={loadingMap.item2.active}
                          onClick={() => handleUpscaleSlotImage('item2')}
                          className="text-[9px] font-bold text-amber-700 dark:text-amber-300 hover:underline flex items-center gap-0.5 cursor-pointer disabled:opacity-50"
                          title="Tăng nét 2x cho ảnh SP 2"
                        >
                          <ZoomIn className="w-2.5 h-2.5" />
                          <span>Nét 2x</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (item2Original?.startsWith('blob:')) URL.revokeObjectURL(item2Original)
                          if (item2Cutout?.startsWith('blob:')) URL.revokeObjectURL(item2Cutout)
                          setItem2RawFile(null)
                          setItem2Original(null)
                          setItem2Cutout(null)
                        }}
                        className="text-[9px] text-red-500 hover:text-red-600 flex items-center gap-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                        <span>Gỡ</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── 3. KHUNG DƯỚI SẢN PHẨM CHIA 2 PHẦN (BẢNG SIZE + NỘI DUNG TÙY CHỈNH + MÀU TỪNG PHẦN) ── */}
          <div className="p-4 rounded-2xl border border-[var(--border)] bg-white dark:bg-slate-900/60 shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-50 text-[#006139] dark:bg-emerald-950/40">
                  <Table2 className="w-4 h-4" />
                </div>
                <div className="flex items-center gap-1.5">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text)]">
                    Khung Dưới Sản Phẩm
                  </h2>
                  <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                    Kéo thả • Khít tâm
                  </span>
                </div>
              </div>
              <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-[#006139]">
                <input
                  type="checkbox"
                  checked={hasSubText}
                  onChange={(e) => setHasSubText(e.target.checked)}
                  className="rounded accent-[#006139] cursor-pointer"
                />
                <span>Hiển thị</span>
              </label>
            </div>

            {hasSubText && (
              <>
                {/* Tab điều khiển 3 phần gọn gàng */}
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setSubEditorTab('size')}
                    className={cn(
                      'py-1.5 px-2 rounded-lg font-semibold transition cursor-pointer flex items-center justify-center gap-1',
                      subEditorTab === 'size'
                        ? 'bg-white dark:bg-slate-700 text-[#006139] shadow-2xs'
                        : 'text-[var(--muted)] hover:text-[var(--text)]'
                    )}
                  >
                    <Table2 className="w-3 h-3" /> Bảng Size
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubEditorTab('content')}
                    className={cn(
                      'py-1.5 px-2 rounded-lg font-semibold transition cursor-pointer flex items-center justify-center gap-1',
                      subEditorTab === 'content'
                        ? 'bg-white dark:bg-slate-700 text-[#006139] shadow-2xs'
                        : 'text-[var(--muted)] hover:text-[var(--text)]'
                    )}
                  >
                    <Type className="w-3 h-3" /> Nội dung
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubEditorTab('colors')}
                    className={cn(
                      'py-1.5 px-2 rounded-lg font-semibold transition cursor-pointer flex items-center justify-center gap-1',
                      subEditorTab === 'colors'
                        ? 'bg-white dark:bg-slate-700 text-[#006139] shadow-2xs'
                        : 'text-[var(--muted)] hover:text-[var(--text)]'
                    )}
                  >
                    <Palette className="w-3 h-3" /> Màu sắc
                  </button>
                </div>

                {/* TAB 1: BẢNG SIZE BÊN TRÁI */}
                {subEditorTab === 'size' && (
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={hasSizeTable}
                          onChange={(e) => setHasSizeTable(e.target.checked)}
                          className="rounded accent-[#006139] cursor-pointer"
                        />
                        <span>Hiện Bảng Size (Bên trái)</span>
                      </label>
                      {hasSizeTable && (
                        <div className="flex items-center gap-1 flex-wrap justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              setPasteModalState({
                                isOpen: true,
                                mode: 'replace',
                                startRow: 0,
                                initialText: '',
                              })
                            }
                            className="px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-semibold hover:bg-blue-100 cursor-pointer flex items-center gap-0.5"
                            title="Dán nội dung từ Text hoặc Excel theo dòng"
                          >
                            <ClipboardPaste className="w-3 h-3" /> Dán Text
                          </button>
                          <button
                            type="button"
                            onClick={handleCopyAllPosterSizeRows}
                            className="px-2 py-0.5 rounded-md border border-[var(--border)] text-[10px] font-semibold hover:bg-slate-50 cursor-pointer flex items-center gap-0.5"
                            title="Copy toàn bộ bảng size"
                          >
                            <Copy className="w-3 h-3" /> Copy
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (sizeTable.columns.length >= 4) return
                              setSizeTable((prev) => ({
                                ...prev,
                                columns: [...prev.columns, `Cột ${prev.columns.length + 1}`],
                                rows: prev.rows.map((r) => [...r, '-']),
                              }))
                            }}
                            disabled={sizeTable.columns.length >= 4}
                            className="px-2 py-0.5 rounded-md border border-[var(--border)] text-[10px] font-semibold hover:bg-slate-50 cursor-pointer disabled:opacity-40"
                          >
                            + Cột
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (sizeTable.rows.length >= 7) return
                              setSizeTable((prev) => {
                                const existingNames = prev.rows.map((r) => String(r[0] || '').toLowerCase())
                                const nextLabel = !existingNames.includes('nam')
                                  ? 'Nam'
                                  : !existingNames.includes('nữ')
                                    ? 'Nữ'
                                    : !existingNames.includes('oversize')
                                      ? 'Oversize'
                                      : 'Khác'
                                return {
                                  ...prev,
                                  rows: [...prev.rows, prev.columns.map((_, i) => (i === 0 ? nextLabel : ''))],
                                }
                              })
                            }}
                            disabled={sizeTable.rows.length >= 7}
                            className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[#006139] text-[10px] font-semibold hover:bg-emerald-100 cursor-pointer disabled:opacity-40 flex items-center gap-0.5"
                          >
                            <Plus className="w-3 h-3" /> Dòng
                          </button>
                        </div>
                      )}
                    </div>

                    {hasSizeTable && (
                      <>
                        <input
                          type="text"
                          value={sizeTable.title}
                          onChange={(e) => setSizeTable((prev) => ({ ...prev, title: e.target.value }))}
                          placeholder="Tiêu đề bảng size (để trống nếu ẩn)..."
                          className="w-full px-2.5 py-1 text-xs rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] font-semibold outline-none focus:border-[#006139]"
                        />

                        {/* Lưới nhập liệu Bảng Size */}
                        <div className="rounded-xl border border-[var(--border)] overflow-x-auto bg-[var(--surface)]">
                          <table className="w-full text-[11px] border-collapse">
                            <thead>
                              <tr className="bg-slate-100 dark:bg-slate-800/70">
                                {sizeTable.columns.map((col, cIdx) => (
                                  <th key={cIdx} className="p-1 border-b border-r border-[var(--border)] min-w-[62px]">
                                    <div className="flex items-center gap-0.5">
                                      <input
                                        type="text"
                                        value={col}
                                        onChange={(e) => {
                                          const val = e.target.value
                                          setSizeTable((prev) => ({
                                            ...prev,
                                            columns: prev.columns.map((c, idx) => (idx === cIdx ? val : c)),
                                          }))
                                        }}
                                        className="w-full bg-transparent text-center font-bold text-[10px] text-[var(--text)] outline-none"
                                      />
                                      {sizeTable.columns.length > 1 && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSizeTable((prev) => ({
                                              ...prev,
                                              columns: prev.columns.filter((_, idx) => idx !== cIdx),
                                              rows: prev.rows.map((r) => r.filter((_, idx) => idx !== cIdx)),
                                            }))
                                          }}
                                          className="text-slate-400 hover:text-red-500 text-[10px] cursor-pointer px-0.5"
                                          title="Xóa cột"
                                        >
                                          ×
                                        </button>
                                      )}
                                    </div>
                                  </th>
                                ))}
                                <th className="w-16 border-b border-[var(--border)] text-[9px] text-[var(--muted)] font-medium">Thao tác</th>
                              </tr>
                            </thead>
                            <tbody>
                              {sizeTable.rows.map((row, rIdx) => (
                                <tr key={rIdx} className="border-b last:border-b-0 border-[var(--border)]">
                                  {sizeTable.columns.map((_, cIdx) => (
                                    <td key={cIdx} className="p-0.5 border-r border-[var(--border)]">
                                      <input
                                        type="text"
                                        value={row[cIdx] ?? ''}
                                        onChange={(e) => {
                                          const val = e.target.value
                                          setSizeTable((prev) => ({
                                            ...prev,
                                            rows: prev.rows.map((r, ri) =>
                                              ri === rIdx ? r.map((cell, ci) => (ci === cIdx ? val : cell)) : r
                                            ),
                                          }))
                                        }}
                                        onPaste={(e) => handlePosterSizeCellPaste(e, rIdx, cIdx)}
                                        className="w-full px-1 py-0.5 bg-transparent text-center text-[11px] text-[var(--text)] outline-none focus:bg-emerald-50/40 rounded"
                                      />
                                    </td>
                                  ))}
                                  <td className="p-0.5 text-center">
                                    <div className="flex items-center justify-center gap-0.5">
                                      <button
                                        type="button"
                                        onClick={() => handleCopyPosterSizeRow(row, rIdx)}
                                        className="text-slate-400 hover:text-blue-600 cursor-pointer p-0.5"
                                        title="Copy dòng này"
                                      >
                                        <Copy className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handlePastePosterSizeRowButton(rIdx)}
                                        className="text-slate-400 hover:text-[#006139] cursor-pointer p-0.5"
                                        title="Dán vào dòng này"
                                      >
                                        <ClipboardPaste className="w-3 h-3" />
                                      </button>
                                      {sizeTable.rows.length > 1 && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setSizeTable((prev) => ({
                                              ...prev,
                                              rows: prev.rows.filter((_, ri) => ri !== rIdx),
                                            }))
                                          }
                                          className="text-slate-400 hover:text-red-500 cursor-pointer p-0.5"
                                          title="Xóa dòng"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <span className="text-[10px] text-[var(--muted)] italic">
                          💡 Có thể nhấn Ctrl+V vào ô để dán theo dòng từ Excel/Text, hoặc dùng nút Copy / Dán ở từng dòng.
                        </span>

                        <div className="flex items-center justify-between text-xs pt-1">
                          <span className="text-[11px] text-[var(--muted)]">Cỡ chữ bảng:</span>
                          <div className="flex items-center gap-2">
                            <input
                              type="range"
                              min={7}
                              max={13}
                              step={0.5}
                              value={sizeTableFontSize}
                              onChange={(e) => setSizeTableFontSize(+e.target.value)}
                              className="w-28 accent-[#006139] cursor-pointer"
                            />
                            <span className="font-bold text-[#006139] text-[11px] w-10 text-right">{sizeTableFontSize}px</span>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* TAB 2: KHUNG NỘI DUNG TÙY CHỈNH BÊN PHẢI */}
                {subEditorTab === 'content' && (
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={hasRightText}
                          onChange={(e) => setHasRightText(e.target.checked)}
                          className="rounded accent-[#006139] cursor-pointer"
                        />
                        <span>Hiện Khung Nội Dung (Bên phải)</span>
                      </label>
                      {hasRightText && (
                        <button
                          type="button"
                          onClick={() => setSubText('')}
                          className="text-[10px] text-[var(--muted)] hover:text-red-500 cursor-pointer"
                        >
                          Xóa chữ
                        </button>
                      )}
                    </div>

                    {hasRightText && (
                      <>
                        <textarea
                          ref={subTextInputRef}
                          value={subText}
                          onChange={(e) => setSubText(e.target.value)}
                          placeholder="Nhập nội dung tùy chỉnh bên phải (Enter để xuống dòng)..."
                          rows={4}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[#006139]/30 focus:border-[#006139] font-medium leading-relaxed resize-y transition-all"
                        />

                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-semibold text-[var(--muted)]">Phông chữ</label>
                            <select
                              value={subFont}
                              onChange={(e) => setSubFont(e.target.value)}
                              className="w-full px-2 py-1.5 text-xs rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:ring-1 focus:ring-[#006139] cursor-pointer"
                            >
                              {FONT_OPTIONS.map((f) => (
                                <option key={f.id} value={f.font}>
                                  {f.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex flex-col gap-1">
                            <div className="flex items-center justify-between">
                              <label className="text-[10px] font-semibold text-[var(--muted)]">Cỡ chữ phải</label>
                              <span className="text-[10px] font-bold text-[#006139]">{subFontSize}px</span>
                            </div>
                            <input
                              type="range"
                              min={8}
                              max={18}
                              step={0.5}
                              value={subFontSize}
                              onChange={(e) => setSubFontSize(+e.target.value)}
                              className="w-full accent-[#006139] cursor-pointer mt-1"
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setSubTextAlign('left')}
                              className={cn(
                                'px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer',
                                subTextAlign === 'left'
                                  ? 'border-[#006139] bg-emerald-50 text-[#006139]'
                                  : 'border-[var(--border)] text-[var(--muted)]'
                              )}
                            >
                              Căn trái
                            </button>
                            <button
                              type="button"
                              onClick={() => setSubTextAlign('center')}
                              className={cn(
                                'px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer',
                                subTextAlign === 'center'
                                  ? 'border-[#006139] bg-emerald-50 text-[#006139]'
                                  : 'border-[var(--border)] text-[var(--muted)]'
                              )}
                            >
                              Căn giữa
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setSubIsUppercase(!subIsUppercase)}
                              className={cn(
                                'px-2 py-0.5 rounded text-[10px] font-bold border transition-all cursor-pointer',
                                subIsUppercase
                                  ? 'border-[#006139] bg-emerald-50 text-[#006139]'
                                  : 'border-[var(--border)] text-[var(--muted)]'
                              )}
                            >
                              AA
                            </button>
                            <button
                              type="button"
                              onClick={() => setSubHasShadow(!subHasShadow)}
                              className={cn(
                                'px-2 py-0.5 rounded text-[10px] font-medium border transition-all cursor-pointer',
                                subHasShadow
                                  ? 'border-[#006139] bg-emerald-50 text-[#006139] font-bold'
                                  : 'border-[var(--border)] text-[var(--muted)]'
                              )}
                            >
                              Bóng
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* TAB 3: TÙY CHỈNH MÀU SẮC TỪNG PHẦN */}
                {subEditorTab === 'colors' && (
                  <div className="flex flex-col gap-2">
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-[var(--border)] flex flex-col gap-0.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#006139] mb-1">
                        Màu Bảng Size (Bên trái)
                      </div>
                      <ColorPartControl label="Nền tiêu đề" value={sizeHeaderBg} onChange={setSizeHeaderBg} />
                      <ColorPartControl label="Chữ tiêu đề" value={sizeHeaderTextColor} onChange={setSizeHeaderTextColor} />
                      <ColorPartControl label="Nền các ô" value={sizeBodyBg} onChange={setSizeBodyBg} />
                      <ColorPartControl label="Chữ số size" value={sizeBodyTextColor} onChange={setSizeBodyTextColor} />
                      <ColorPartControl label="Đường viền" value={sizeBorderColor} onChange={setSizeBorderColor} />
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-[var(--border)] flex flex-col gap-0.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#006139] mb-1">
                        Màu Khung Nội Dung (Bên phải)
                      </div>
                      <ColorPartControl label="Màu chữ" value={subTextColor} onChange={setSubTextColor} />
                      <ColorPartControl label="Nền khung" value={subBoxBg} onChange={setSubBoxBg} allowTransparent />
                      <ColorPartControl label="Viền khung" value={subBoxBorderColor} onChange={setSubBoxBorderColor} allowTransparent />
                    </div>
                  </div>
                )}

                {/* Điều chỉnh tổng độ rộng & tỷ lệ chia trái/phải */}
                <div className="flex flex-col gap-1.5 pt-2 border-t border-[var(--border)]">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-[var(--muted)]" />
                      <span className="text-[11px] font-medium text-[var(--muted)]">Tổng bề rộng 2 cột:</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={60}
                        max={95}
                        value={subTextWidth}
                        onChange={(e) => setSubTextWidth(+e.target.value)}
                        className="w-24 accent-[#006139] cursor-pointer"
                      />
                      <span className="font-bold text-[#006139] text-[11px] w-8 text-right">{subTextWidth}%</span>
                    </div>
                  </div>
                  {hasSizeTable && hasRightText && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[11px] font-medium text-[var(--muted)]">Tỷ lệ Trái / Phải:</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={35}
                          max={70}
                          value={sizeTableRatio}
                          onChange={(e) => setSizeTableRatio(+e.target.value)}
                          className="w-24 accent-[#006139] cursor-pointer"
                        />
                        <span className="font-bold text-[#006139] text-[10px] w-14 text-right">
                          {sizeTableRatio}% / {100 - sizeTableRatio}%
                        </span>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-dashed border-[var(--border)]">
                    <span className="text-[11px] font-medium text-[var(--muted)]">Vị trí cao / thấp (Y):</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="range"
                        min={52}
                        max={82}
                        step={0.5}
                        value={subTextPos.y}
                        onChange={(e) => setSubTextPos((p) => ({ ...p, y: +e.target.value }))}
                        className="w-20 accent-[#006139] cursor-pointer"
                      />
                      <span className="font-bold text-[#006139] text-[10px] w-9 text-right">{subTextPos.y}%</span>
                      <button
                        type="button"
                        onClick={() => setSubTextPos((p) => ({ ...p, x: 50 }))}
                        className="px-1.5 py-0.5 rounded border border-[var(--border)] text-[9px] font-semibold text-[#006139] hover:bg-emerald-50 cursor-pointer"
                        title="Đưa khung về chính giữa ngang (50%)"
                      >
                        Căn giữa
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* ── 4. BƯỚC GẮN LOGO WATERMARK ── */}
          <div className="p-4 rounded-2xl border border-[var(--border)] bg-white dark:bg-slate-900/60 shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-50 text-[#006139] dark:bg-emerald-950/40">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text)]">
                  {productType === 'set' ? 'Logo Watermark (2 Sản Phẩm)' : 'Logo Watermark'}
                </h2>
              </div>

              <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full">
                {productType === 'set' ? '2 Logo chính giữa' : '1 Logo'}
              </span>
            </div>

            {/* Logo Preview & Nút đổi logo */}
            <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-[var(--border)]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 p-0.5 flex items-center justify-center shrink-0 overflow-hidden">
                  <img src={watermarkSrc} alt="Logo" className="w-full h-full object-contain" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-[var(--text)]">Logo Chuỗi Cung Ứng Dọc</span>
                  <span className="text-[10px] text-[var(--muted)]">
                    {productType === 'set' ? 'Tự động đặt vào chính giữa SP 1 & SP 2' : 'Tự động gắn vào chính giữa sản phẩm'}
                  </span>
                </div>
              </div>

              <input
                ref={watermarkInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleWatermarkFileChange}
              />

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => watermarkInputRef.current?.click()}
                  className="px-2 py-1 text-[10px] font-semibold text-[#006139] hover:underline cursor-pointer"
                >
                  Đổi logo
                </button>
                {watermarkSrc !== DEFAULT_WATERMARK_LOGO && (
                  <button
                    type="button"
                    onClick={() => setWatermarkSrc(DEFAULT_WATERMARK_LOGO)}
                    className="text-[10px] text-[var(--muted)] hover:text-black cursor-pointer"
                    title="Dùng lại logo gốc"
                  >
                    Mặc định
                  </button>
                )}
              </div>
            </div>

            {/* VỊ TRÍ WATERMARK: 1 SẢN PHẨM */}
            {productType === 'single' && (
              <div className="flex flex-col gap-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[var(--text)]">Vị trí gắn logo:</span>
                  <button
                    type="button"
                    onClick={() => setHasWatermark1(!hasWatermark1)}
                    className={cn(
                      'text-[10px] font-bold px-2 py-0.5 rounded cursor-pointer',
                      hasWatermark1 ? 'text-emerald-600 bg-emerald-50' : 'text-slate-400 bg-slate-100'
                    )}
                  >
                    {hasWatermark1 ? 'Bật' : 'Tắt'}
                  </button>
                </div>

                {hasWatermark1 && (
                  <>
                    <div className="grid grid-cols-4 gap-1.5">
                      {SINGLE_WATERMARK_PRESETS.map((p) => {
                        const isActive = watermarkPos1.x === p.x && watermarkPos1.y === p.y
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setWatermarkPos1({ x: p.x, y: p.y })}
                            className={cn(
                              'py-1 px-1 rounded-lg text-[10px] font-medium border text-center transition-all cursor-pointer truncate',
                              isActive
                                ? 'border-[#006139] bg-emerald-50 text-[#006139] font-bold'
                                : 'border-[var(--border)] text-[var(--muted)] hover:bg-slate-50'
                            )}
                          >
                            {p.label}
                          </button>
                        )
                      })}
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="text-[10px] font-semibold text-[var(--muted)]">Kích thước logo:</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={10}
                          max={35}
                          value={watermarkSize1}
                          onChange={(e) => setWatermarkSize1(+e.target.value)}
                          className="w-24 accent-[#006139] cursor-pointer"
                        />
                        <span className="font-bold text-[#006139] text-[10px] w-7 text-right">
                          {watermarkSize1}%
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* VỊ TRÍ WATERMARK: 2 SẢN PHẨM (CODE & VỊ TRÍ TƯƠNG ĐỒNG 100% GIỮA LOGO SP 1 VÀ LOGO SP 2) */}
            {productType === 'set' && (
              <div className="grid grid-cols-2 gap-2.5 pt-1 border-t border-[var(--border)]">
                {/* 1. Watermark SP 1 (Bên Trái) */}
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-[var(--border)] flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[var(--text)] flex items-center gap-1">
                      <span>🏷️ Logo SP 1</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setHasWatermark1(!hasWatermark1)}
                      className={cn(
                        'text-[9px] font-bold px-1.5 py-0.5 rounded cursor-pointer',
                        hasWatermark1 ? 'text-[#006139] bg-white shadow-2xs' : 'text-slate-400 bg-slate-100'
                      )}
                    >
                      {hasWatermark1 ? 'Bật' : 'Tắt'}
                    </button>
                  </div>

                  {hasWatermark1 && (
                    <>
                      <div className="grid grid-cols-2 gap-1">
                        {DUAL_WATERMARK_PRESETS.map((p) => {
                          const isActive = watermarkPos1.x === p.x && watermarkPos1.y === p.y
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => setWatermarkPos1({ x: p.x, y: p.y })}
                              className={cn(
                                'py-1 px-1 rounded-lg text-[9px] font-medium border text-center transition-all cursor-pointer truncate',
                                isActive
                                  ? 'border-[#006139] bg-white text-[#006139] font-bold shadow-2xs'
                                  : 'border-[var(--border)] text-[var(--muted)] hover:bg-white/60'
                              )}
                            >
                              {p.label}
                            </button>
                          )
                        })}
                      </div>

                      <div className="flex items-center justify-between text-xs pt-0.5">
                        <span className="text-[9px] font-medium text-[var(--muted)]">Cỡ:</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="range"
                            min={10}
                            max={35}
                            value={watermarkSize1}
                            onChange={(e) => setWatermarkSize1(+e.target.value)}
                            className="w-14 accent-[#006139] cursor-pointer"
                          />
                          <span className="font-bold text-[#006139] text-[9px] w-5 text-right">
                            {watermarkSize1}%
                          </span>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* 2. Watermark SP 2 (Bên Phải) - CODE VÀ VỊ TRÍ ĐỒNG NHẤT 100% VỚI LOGO SP 1 */}
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-[var(--border)] flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[var(--text)] flex items-center gap-1">
                      <span>🏷️ Logo SP 2</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setHasWatermark2(!hasWatermark2)}
                      className={cn(
                        'text-[9px] font-bold px-1.5 py-0.5 rounded cursor-pointer',
                        hasWatermark2 ? 'text-[#006139] bg-white shadow-2xs' : 'text-slate-400 bg-slate-100'
                      )}
                    >
                      {hasWatermark2 ? 'Bật' : 'Tắt'}
                    </button>
                  </div>

                  {hasWatermark2 && (
                    <>
                      <div className="grid grid-cols-2 gap-1">
                        {DUAL_WATERMARK_PRESETS.map((p) => {
                          const isActive = watermarkPos2.x === p.x && watermarkPos2.y === p.y
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => setWatermarkPos2({ x: p.x, y: p.y })}
                              className={cn(
                                'py-1 px-1 rounded-lg text-[9px] font-medium border text-center transition-all cursor-pointer truncate',
                                isActive
                                  ? 'border-[#006139] bg-white text-[#006139] font-bold shadow-2xs'
                                  : 'border-[var(--border)] text-[var(--muted)] hover:bg-white/60'
                              )}
                            >
                              {p.label}
                            </button>
                          )
                        })}
                      </div>

                      <div className="flex items-center justify-between text-xs pt-0.5">
                        <span className="text-[9px] font-medium text-[var(--muted)]">Cỡ:</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="range"
                            min={10}
                            max={35}
                            value={watermarkSize2}
                            onChange={(e) => setWatermarkSize2(+e.target.value)}
                            className="w-14 accent-[#006139] cursor-pointer"
                          />
                          <span className="font-bold text-[#006139] text-[9px] w-5 text-right">
                            {watermarkSize2}%
                          </span>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Độ mờ chung */}
            {(hasWatermark1 || (productType === 'set' && hasWatermark2)) && (
              <div className="flex items-center justify-between text-xs pt-1 border-t border-[var(--border)]">
                <span className="text-[10px] font-semibold text-[var(--muted)]">Độ mờ logo:</span>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={20}
                    max={100}
                    value={watermarkOpacity}
                    onChange={(e) => setWatermarkOpacity(+e.target.value)}
                    className="w-24 accent-[#006139] cursor-pointer"
                  />
                  <span className="font-bold text-[#006139] text-[10px] w-7 text-right">
                    {watermarkOpacity}%
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Mẹo thao tác */}
          <div className="mt-auto p-3 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-[var(--border)] text-[11px] text-[var(--muted)] flex flex-col gap-1">
            <span className="font-semibold text-[var(--text)]">💡 Căn chỉnh tự do:</span>
            <span>• Bấm chọn và kéo trực tiếp bất kỳ sản phẩm hoặc logo nào trên khung poster.</span>
            <span>• Kéo 4 góc của sản phẩm để thu phóng kích thước to/nhỏ.</span>
            <span>• Phím <kbd className="px-1 py-0.5 rounded bg-white border text-[10px]">↑</kbd> <kbd className="px-1 py-0.5 rounded bg-white border text-[10px]">↓</kbd> <kbd className="px-1 py-0.5 rounded bg-white border text-[10px]">←</kbd> <kbd className="px-1 py-0.5 rounded bg-white border text-[10px]">→</kbd> để dịch từng pixel.</span>
          </div>
        </div>

        {/* ▶▶ CỘT PHẢI: LIVE POSTER CANVAS PREVIEW (62%) ── KHUNG 2 SẢN PHẨM CÂN ĐỐI HOÀN HẢO */}
        <div
          className={cn(
            'lg:col-span-7 xl:col-span-8 h-full bg-slate-100 dark:bg-slate-950/60 p-2 sm:p-4 md:p-6 flex-col items-center justify-center relative overflow-hidden select-none',
            mobileTab === 'preview' ? 'flex' : 'hidden lg:flex'
          )}
        >
          {/* Thanh Toolbar trên Canvas */}
          <div className="absolute top-2 right-2 sm:top-4 sm:right-6 z-20 flex items-center gap-1.5 sm:gap-2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-[var(--border)] shadow-xs text-xs">
            <button
              type="button"
              onClick={() => setShowGuideLines(!showGuideLines)}
              className={cn(
                'px-2 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer',
                showGuideLines ? 'bg-[#006139] text-white font-bold' : 'text-[var(--muted)] hover:text-[var(--text)]'
              )}
              title="Bật/tắt đường gióng tâm"
            >
              📏 <span className="hidden sm:inline">Đường gióng</span>
            </button>

            <div className="h-4 w-px bg-[var(--border)]" />
            <div className="text-[11px] text-[var(--muted)] flex items-center gap-1 truncate max-w-[150px] sm:max-w-none">
              <span className="hidden sm:inline">Đang chọn:</span>
              <span className="font-bold text-[#006139] truncate">
                {activeLayer === 'single'
                  ? '🖼️ Sản phẩm'
                  : activeLayer === 'item1'
                    ? '🏷️ SP 1 (Bên Trái)'
                    : activeLayer === 'item2'
                      ? '🏷️ SP 2 (Bên Phải)'
                      : activeLayer === 'text'
                        ? '📝 Tên sản phẩm'
                        : activeLayer === 'subtext'
                          ? '📝 Chữ phụ dưới SP'
                          : activeLayer === 'wm1'
                            ? '🏷️ Logo SP 1'
                            : activeLayer === 'wm2'
                              ? '🏷️ Logo SP 2'
                              : 'Chưa chọn'}
              </span>
            </div>
          </div>

          {/* ── LIVE POSTER CANVAS (TỶ LỆ CHUẨN 941 / 1672) ── */}
          <div
            ref={canvasContainerRef}
            onClick={() => setActiveLayer(null)}
            className="relative h-full max-h-[calc(100vh-140px)] aspect-[941/1672] max-w-full w-auto rounded-2xl shadow-2xl border border-slate-300 dark:border-slate-800 bg-white overflow-hidden cursor-default transition-all"
            style={{
              boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0, 0, 0, 0.05)',
            }}
          >
            {/* 1. KHUNG POSTER NỀN (Background Image) */}
            <img
              src={DEFAULT_POSTER_FRAME}
              alt="Khung Poster"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none z-0"
              draggable={false}
            />

            {/* Đường gióng tâm căn giữa đối xứng (Sáng rực khi 3 khung hít khít tâm) */}
            {(showGuideLines || snapGuideActive) && (
              <div
                className={cn(
                  'absolute top-0 bottom-0 left-1/2 -translate-x-1/2 pointer-events-none z-30 transition-all',
                  snapGuideActive
                    ? 'w-0.5 border-l-2 border-solid border-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)]'
                    : 'w-px border-l border-dashed border-emerald-500/40'
                )}
              >
                {snapGuideActive && (
                  <span className="absolute top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-bold whitespace-nowrap shadow">
                    Đã khít căn giữa
                  </span>
                )}
              </div>
            )}

            {/* 2. RENDER: CHẾ ĐỘ 1 SẢN PHẨM */}
            {productType === 'single' && (
              <>
                {(singlePreviewMode === 'cutout' ? singleCutout : singleOriginal) ? (
                  <div
                    ref={singleContainerRef}
                    onClick={(e) => {
                      e.stopPropagation()
                      setActiveLayer('single')
                    }}
                    onMouseDown={(e) => startDrag(e, 'single')}
                    className={cn(
                      'absolute -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing transition-shadow z-10 p-1',
                      activeLayer === 'single'
                        ? 'ring-2 ring-[#006139] ring-offset-2 rounded-xl shadow-lg'
                        : 'hover:ring-1 hover:ring-emerald-400/60 rounded-xl'
                    )}
                    style={{
                      left: `${singlePos.x}%`,
                      top: `${singlePos.y}%`,
                      width: `${72 * singlePos.scale}%`,
                    }}
                  >
                    <div className="relative w-full h-auto">
                      <img
                        src={singlePreviewMode === 'cutout' && singleCutout ? singleCutout : singleOriginal!}
                        alt="Sản phẩm"
                        className="w-full h-auto object-contain filter drop-shadow-[0_6px_14px_rgba(0,0,0,0.08)] pointer-events-none"
                        draggable={false}
                      />

                      {/* Logo Watermark: Đặt chính giữa */}
                      {hasWatermark1 && watermarkSrc && (
                        <div
                          onClick={(e) => {
                            e.stopPropagation()
                            setActiveLayer('wm1')
                          }}
                          onMouseDown={(e) => startDragWatermark(e, 1)}
                          className={cn(
                            'absolute cursor-move select-none p-0.5 rounded-lg transition-transform group',
                            activeLayer === 'wm1'
                              ? 'ring-2 ring-emerald-500 ring-offset-1 bg-white/40'
                              : 'hover:ring-1 hover:ring-emerald-400'
                          )}
                          style={{
                            left: `${watermarkPos1.x}%`,
                            top: `${watermarkPos1.y}%`,
                            width: `${watermarkSize1}%`,
                            transform: 'translate(-50%, -50%)',
                            opacity: watermarkOpacity / 100,
                          }}
                          title="Bấm & giữ chuột để kéo logo đến vị trí mong muốn"
                        >
                          <img
                            src={watermarkSrc}
                            alt="Watermark"
                            className="w-full h-auto object-contain drop-shadow-xs pointer-events-none"
                          />
                        </div>
                      )}
                    </div>

                    {/* 4 Chốt góc thu phóng ảnh */}
                    {activeLayer === 'single' && (
                      <>
                        <div
                          onMouseDown={(e) => startResize(e, 'single', 'tl')}
                          className="absolute -top-2 -left-2 w-4 h-4 rounded-full bg-[#006139] border-2 border-white shadow-md cursor-nwse-resize z-30 hover:scale-125 transition-transform"
                        />
                        <div
                          onMouseDown={(e) => startResize(e, 'single', 'tr')}
                          className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-[#006139] border-2 border-white shadow-md cursor-nesw-resize z-30 hover:scale-125 transition-transform"
                        />
                        <div
                          onMouseDown={(e) => startResize(e, 'single', 'bl')}
                          className="absolute -bottom-2 -left-2 w-4 h-4 rounded-full bg-[#006139] border-2 border-white shadow-md cursor-nesw-resize z-30 hover:scale-125 transition-transform"
                        />
                        <div
                          onMouseDown={(e) => startResize(e, 'single', 'br')}
                          className="absolute -bottom-2 -right-2 w-4 h-4 rounded-full bg-[#006139] border-2 border-white shadow-md cursor-nwse-resize z-30 hover:scale-125 transition-transform"
                        />
                      </>
                    )}
                  </div>
                ) : (
                  /* Placeholder chờ tải ảnh */
                  <div
                    onClick={() => singleFileInputRef.current?.click()}
                    className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer border-2 border-dashed border-emerald-500/40 hover:border-[#006139] bg-white/40 hover:bg-white/70 backdrop-blur-xs rounded-2xl p-6 flex flex-col items-center justify-center gap-2 transition-all group z-10"
                    style={{
                      left: `${singlePos.x}%`,
                      top: `${singlePos.y}%`,
                      width: '66%',
                      minHeight: '220px',
                    }}
                  >
                    <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-[#006139] flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Upload className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-bold text-[var(--text)]">Bấm để tải ảnh sản phẩm</span>
                    <span className="text-[10px] text-[var(--muted)] text-center">
                      Tự động tách nền AI & gắn logo watermark Chuỗi Cung Ứng
                    </span>
                  </div>
                )}
              </>
            )}

            {/* 3. RENDER: CHẾ ĐỘ 2 SẢN PHẨM (ĐỐI XỨNG & ĐỒNG TRỤC 100%, LOGO MẶC ĐỊNH CHÍNH GIỮA) */}
            {productType === 'set' && (
              <>
                {/* ── 3A. SẢN PHẨM 1 (BÊN TRÁI: x=30%, y=52%) ── */}
                {(item1PreviewMode === 'cutout' ? item1Cutout : item1Original) ? (
                  <div
                    ref={item1ContainerRef}
                    onClick={(e) => {
                      e.stopPropagation()
                      setActiveLayer('item1')
                    }}
                    onMouseDown={(e) => startDrag(e, 'item1')}
                    className={cn(
                      'absolute -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing transition-shadow z-10 p-1',
                      activeLayer === 'item1'
                        ? 'ring-2 ring-[#006139] ring-offset-2 rounded-xl shadow-lg'
                        : 'hover:ring-1 hover:ring-emerald-400/60 rounded-xl'
                    )}
                    style={{
                      left: `${item1Pos.x}%`,
                      top: `${item1Pos.y}%`,
                      width: `${46 * item1Pos.scale}%`,
                    }}
                  >
                    <div className="relative w-full h-auto">
                      <img
                        src={item1PreviewMode === 'cutout' && item1Cutout ? item1Cutout : item1Original!}
                        alt="Sản phẩm 1 bên trái"
                        className="w-full h-auto object-contain filter drop-shadow-[0_6px_14px_rgba(0,0,0,0.08)] pointer-events-none"
                        draggable={false}
                      />

                      {/* Logo Watermark SP 1 (Mặc định ở giữa sản phẩm: 50%, 50%) */}
                      {hasWatermark1 && watermarkSrc && (
                        <div
                          onClick={(e) => {
                            e.stopPropagation()
                            setActiveLayer('wm1')
                          }}
                          onMouseDown={(e) => startDragWatermark(e, 1)}
                          className={cn(
                            'absolute cursor-move select-none p-0.5 rounded-lg transition-transform group',
                            activeLayer === 'wm1'
                              ? 'ring-2 ring-emerald-500 ring-offset-1 bg-white/40'
                              : 'hover:ring-1 hover:ring-emerald-400'
                          )}
                          style={{
                            left: `${watermarkPos1.x}%`,
                            top: `${watermarkPos1.y}%`,
                            width: `${watermarkSize1}%`,
                            transform: 'translate(-50%, -50%)',
                            opacity: watermarkOpacity / 100,
                          }}
                          title="Bấm & giữ chuột để kéo logo SP 1"
                        >
                          <img
                            src={watermarkSrc}
                            alt="Logo SP 1"
                            className="w-full h-auto object-contain drop-shadow-xs pointer-events-none"
                          />
                          <div className="absolute -top-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#006139] text-white text-[8px] font-bold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 shadow-xs pointer-events-none">
                            <Move className="w-2 h-2" />
                            <span>Logo SP 1</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 4 Chốt góc thu phóng SP 1 */}
                    {activeLayer === 'item1' && (
                      <>
                        <div
                          onMouseDown={(e) => startResize(e, 'item1', 'tl')}
                          className="absolute -top-2 -left-2 w-4 h-4 rounded-full bg-[#006139] border-2 border-white shadow-md cursor-nwse-resize z-30 hover:scale-125 transition-transform"
                        />
                        <div
                          onMouseDown={(e) => startResize(e, 'item1', 'tr')}
                          className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-[#006139] border-2 border-white shadow-md cursor-nesw-resize z-30 hover:scale-125 transition-transform"
                        />
                        <div
                          onMouseDown={(e) => startResize(e, 'item1', 'bl')}
                          className="absolute -bottom-2 -left-2 w-4 h-4 rounded-full bg-[#006139] border-2 border-white shadow-md cursor-nesw-resize z-30 hover:scale-125 transition-transform"
                        />
                        <div
                          onMouseDown={(e) => startResize(e, 'item1', 'br')}
                          className="absolute -bottom-2 -right-2 w-4 h-4 rounded-full bg-[#006139] border-2 border-white shadow-md cursor-nwse-resize z-30 hover:scale-125 transition-transform"
                        />
                        <div className="absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-[#006139] text-white text-[9px] font-bold shadow-xs whitespace-nowrap pointer-events-none">
                          SP 1 (Trái)
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  /* Placeholder SP 1 Chưa Tải (Kích thước & độ cao chuẩn xác) */
                  <div
                    onClick={() => item1FileInputRef.current?.click()}
                    className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer border-2 border-dashed border-emerald-500/40 hover:border-[#006139] bg-white/50 hover:bg-emerald-50/60 backdrop-blur-2xs rounded-2xl p-4 flex flex-col items-center justify-center gap-2 transition-all group z-10"
                    style={{
                      left: `${item1Pos.x}%`,
                      top: `${item1Pos.y}%`,
                      width: '41%',
                      height: '240px',
                    }}
                  >
                    <div className="w-10 h-10 rounded-full bg-emerald-500/10 text-[#006139] flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Upload className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-[#006139] text-center">
                      + Tải SP 1 (Trái)
                    </span>
                    <span className="text-[10px] text-[var(--muted)] text-center">
                      Bấm để tải ảnh & tách nền AI
                    </span>
                  </div>
                )}

                {/* ── 3B. SẢN PHẨM 2 (BÊN PHẢI: x=70%, y=52% - CÙNG ĐỘ CAO VÀ KÍCH THƯỚC) ── */}
                {(item2PreviewMode === 'cutout' ? item2Cutout : item2Original) ? (
                  <div
                    ref={item2ContainerRef}
                    onClick={(e) => {
                      e.stopPropagation()
                      setActiveLayer('item2')
                    }}
                    onMouseDown={(e) => startDrag(e, 'item2')}
                    className={cn(
                      'absolute -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing transition-shadow z-10 p-1',
                      activeLayer === 'item2'
                        ? 'ring-2 ring-[#006139] ring-offset-2 rounded-xl shadow-lg'
                        : 'hover:ring-1 hover:ring-emerald-400/60 rounded-xl'
                    )}
                    style={{
                      left: `${item2Pos.x}%`,
                      top: `${item2Pos.y}%`,
                      width: `${46 * item2Pos.scale}%`,
                    }}
                  >
                    <div className="relative w-full h-auto">
                      <img
                        src={item2PreviewMode === 'cutout' && item2Cutout ? item2Cutout : item2Original!}
                        alt="Sản phẩm 2 bên phải"
                        className="w-full h-auto object-contain filter drop-shadow-[0_6px_14px_rgba(0,0,0,0.08)] pointer-events-none"
                        draggable={false}
                      />

                      {/* Logo Watermark SP 2 (Mặc định ở giữa sản phẩm: 50%, 50% - HOÀN TOÀN TƯƠNG ĐỒNG LOGO SP 1) */}
                      {hasWatermark2 && watermarkSrc && (
                        <div
                          onClick={(e) => {
                            e.stopPropagation()
                            setActiveLayer('wm2')
                          }}
                          onMouseDown={(e) => startDragWatermark(e, 2)}
                          className={cn(
                            'absolute cursor-move select-none p-0.5 rounded-lg transition-transform group',
                            activeLayer === 'wm2'
                              ? 'ring-2 ring-emerald-500 ring-offset-1 bg-white/40'
                              : 'hover:ring-1 hover:ring-emerald-400'
                          )}
                          style={{
                            left: `${watermarkPos2.x}%`,
                            top: `${watermarkPos2.y}%`,
                            width: `${watermarkSize2}%`,
                            transform: 'translate(-50%, -50%)',
                            opacity: watermarkOpacity / 100,
                          }}
                          title="Bấm & giữ chuột để kéo logo SP 2"
                        >
                          <img
                            src={watermarkSrc}
                            alt="Logo SP 2"
                            className="w-full h-auto object-contain drop-shadow-xs pointer-events-none"
                          />
                          <div className="absolute -top-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#006139] text-white text-[8px] font-bold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 shadow-xs pointer-events-none">
                            <Move className="w-2 h-2" />
                            <span>Logo SP 2</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 4 Chốt góc thu phóng SP 2 */}
                    {activeLayer === 'item2' && (
                      <>
                        <div
                          onMouseDown={(e) => startResize(e, 'item2', 'tl')}
                          className="absolute -top-2 -left-2 w-4 h-4 rounded-full bg-[#006139] border-2 border-white shadow-md cursor-nwse-resize z-30 hover:scale-125 transition-transform"
                        />
                        <div
                          onMouseDown={(e) => startResize(e, 'item2', 'tr')}
                          className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-[#006139] border-2 border-white shadow-md cursor-nesw-resize z-30 hover:scale-125 transition-transform"
                        />
                        <div
                          onMouseDown={(e) => startResize(e, 'item2', 'bl')}
                          className="absolute -bottom-2 -left-2 w-4 h-4 rounded-full bg-[#006139] border-2 border-white shadow-md cursor-nesw-resize z-30 hover:scale-125 transition-transform"
                        />
                        <div
                          onMouseDown={(e) => startResize(e, 'item2', 'br')}
                          className="absolute -bottom-2 -right-2 w-4 h-4 rounded-full bg-[#006139] border-2 border-white shadow-md cursor-nwse-resize z-30 hover:scale-125 transition-transform"
                        />
                        <div className="absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-[#006139] text-white text-[9px] font-bold shadow-xs whitespace-nowrap pointer-events-none">
                          SP 2 (Phải)
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  /* Placeholder SP 2 Chưa Tải (Kích thước & độ cao đối xứng chuẩn 100%) */
                  <div
                    onClick={() => item2FileInputRef.current?.click()}
                    className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer border-2 border-dashed border-emerald-500/40 hover:border-[#006139] bg-white/50 hover:bg-emerald-50/60 backdrop-blur-2xs rounded-2xl p-4 flex flex-col items-center justify-center gap-2 transition-all group z-10"
                    style={{
                      left: `${item2Pos.x}%`,
                      top: `${item2Pos.y}%`,
                      width: '41%',
                      height: '240px',
                    }}
                  >
                    <div className="w-10 h-10 rounded-full bg-emerald-500/10 text-[#006139] flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Upload className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-[#006139] text-center">
                      + Tải SP 2 (Phải)
                    </span>
                    <span className="text-[10px] text-[var(--muted)] text-center">
                      Bấm để tải ảnh & tách nền AI
                    </span>
                  </div>
                )}
              </>
            )}

            {/* ── ANIMATION LOADING KHI TÁCH NỀN BẰNG AI ── */}
            {activeLoadingEntry && (
              <div className="absolute inset-0 z-30 bg-black/40 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-200">
                <div className="p-6 rounded-3xl bg-white/95 dark:bg-slate-900/95 shadow-2xl border border-white/20 flex flex-col items-center max-w-[280px] w-full">
                  <div className="relative w-20 h-20 mb-4 flex items-center justify-center">
                    <div className="absolute inset-0 rounded-full bg-emerald-500/20 animate-ping" />
                    <div className="w-16 h-16 rounded-full border-4 border-slate-100 border-t-[#006139] border-r-emerald-500 animate-spin" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Sparkles className="w-7 h-7 text-[#006139] animate-pulse" />
                    </div>
                  </div>

                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-1 leading-snug">
                    {activeLoadingEntry.text || 'Đang xử lý ảnh...'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-4">
                    AI đang nhận diện & bóc tách nền riêng biệt
                  </p>

                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-200 dark:border-slate-700">
                    <div
                      className="h-full bg-gradient-to-r from-[#006139] via-emerald-500 to-teal-400 rounded-full transition-all duration-300 ease-out"
                      style={{ width: `${activeLoadingEntry.percent}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between w-full mt-2 text-[10px] font-bold text-[#006139]">
                    <span>Tiến độ</span>
                    <span>{activeLoadingEntry.percent}%</span>
                  </div>
                </div>
              </div>
            )}

            {/* 4. TÊN SẢN PHẨM TRÊN CANVAS (KÉO THẢ & TỰ ĐỘNG KHÍT CĂN GIỮA) */}
            <div
              onMouseDown={(e) => startDrag(e, 'text')}
              onClick={(e) => {
                e.stopPropagation()
                setActiveLayer('text')
                if (!dragMovedRef.current) productNameInputRef.current?.focus()
              }}
              className={cn(
                'absolute -translate-x-1/2 text-center transition-shadow z-20 px-3 py-1 cursor-grab active:cursor-grabbing select-none',
                activeLayer === 'text'
                  ? 'ring-2 ring-[#006139] ring-offset-2 rounded-xl shadow-lg bg-white/40 backdrop-blur-2xs'
                  : productName.trim()
                    ? 'hover:ring-1 hover:ring-emerald-400/60 rounded-xl'
                    : 'border border-dashed border-slate-300 dark:border-slate-700 hover:border-[#006139]/60 hover:bg-white/40 rounded-xl bg-white/20'
              )}
              style={{
                left: `${textPos.x}%`,
                top: `${textPos.y}%`,
                width: `${textWidth}%`,
                maxWidth: `${textWidth}%`,
                fontFamily: selectedFont,
                color: textColor,
                fontSize: `${Math.round((fontSize / 380) * canvasWidth)}px`,
                lineHeight: 1.15,
                textShadow: hasShadow ? '0 2px 4px rgba(0,0,0,0.16)' : 'none',
              }}
              title="Kéo thả vị trí hoặc bấm để sửa tên sản phẩm"
            >
              {productName.trim() ? (
                <span className="font-bold tracking-tight break-words whitespace-pre-line pointer-events-none">
                  {isUppercase ? productName.toUpperCase() : productName}
                </span>
              ) : (
                <span className="text-xs font-medium text-slate-400 italic pointer-events-none block py-0.5">
                  + Nhập tên sản phẩm ...
                </span>
              )}
            </div>

            {/* 5. KHUNG DƯỚI SẢN PHẨM TRÊN CANVAS: CHIA 2 PHẦN (ĐIỀU CHỈNH VỊ TRÍ TỰ DO & TỰ KHÍT CĂN GIỮA) */}
            {hasSubText && (hasSizeTable || hasRightText) && (() => {
              const previewScale = canvasWidth / 380
              const gapPx = hasSizeTable && hasRightText ? 10 * previewScale : 0
              return (
                <div
                  onMouseDown={(e) => startDrag(e, 'subtext')}
                  onClick={(e) => {
                    e.stopPropagation()
                    setActiveLayer('subtext')
                  }}
                  className={cn(
                    'absolute -translate-x-1/2 -translate-y-1/2 z-20 flex items-center transition-shadow cursor-grab active:cursor-grabbing select-none',
                    activeLayer === 'subtext' ? 'ring-2 ring-[#006139] ring-offset-2 rounded-xl' : 'hover:ring-1 hover:ring-emerald-400/50 rounded-xl'
                  )}
                  style={{
                    left: `${subTextPos.x}%`,
                    top: `${subTextPos.y}%`,
                    width: `${subTextWidth}%`,
                    maxWidth: `${subTextWidth}%`,
                    gap: `${gapPx}px`,
                    fontFamily: subFont,
                  }}
                >
                  {/* BÊN TRÁI: BẢNG SIZE NHỎ GỌN */}
                  {hasSizeTable && sizeTable.columns.length > 0 && sizeTable.rows.length > 0 && (
                    <div
                      ref={leftTableBoxRef}
                      onClick={(e) => {
                        e.stopPropagation()
                        setActiveLayer('subtext')
                        if (!dragMovedRef.current) setSubEditorTab('size')
                      }}
                      className="overflow-hidden hover:ring-1 hover:ring-emerald-400/70 transition shrink-0"
                      style={{
                        width: hasRightText ? `calc((100% - ${gapPx}px) * ${sizeTableRatio / 100})` : '100%',
                        borderRadius: `${8 * previewScale}px`,
                        border: `1px solid ${sizeBorderColor}`,
                        backgroundColor: sizeBodyBg,
                      }}
                      title="Kéo để di chuyển khung hoặc bấm để sửa Bảng Size"
                    >
                      {sizeTable.title.trim() && (
                        <div
                          ref={leftTitleElRef}
                          className="text-center font-bold uppercase tracking-wide border-b"
                          style={{
                            backgroundColor: sizeHeaderBg,
                            color: sizeHeaderTextColor,
                            borderColor: 'rgba(255,255,255,0.22)',
                            fontSize: `${(sizeTableFontSize + 0.5) * previewScale}px`,
                            lineHeight: 1.25,
                            padding: `${3 * previewScale}px ${5 * previewScale}px`,
                          }}
                        >
                          {sizeTable.title.trim()}
                        </div>
                      )}
                      <table
                        ref={leftTableElRef}
                        className="w-full border-collapse text-center"
                        style={{
                          fontSize: `${sizeTableFontSize * previewScale}px`,
                          lineHeight: 1.25,
                        }}
                      >
                        <thead>
                          <tr style={{ backgroundColor: sizeHeaderBg, color: sizeHeaderTextColor }}>
                            {sizeTable.columns.map((col, ci) => (
                              <th
                                key={ci}
                                className="font-bold border-r last:border-r-0"
                                style={{
                                  borderColor: sizeBorderColor,
                                  padding: `${3 * previewScale}px ${3.5 * previewScale}px`,
                                }}
                              >
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {sizeTable.rows.map((row, ri) => (
                            <tr
                              key={ri}
                              style={{
                                backgroundColor: ri % 2 === 1 ? 'rgba(0,0,0,0.025)' : 'transparent',
                                color: sizeBodyTextColor,
                              }}
                            >
                              {sizeTable.columns.map((_, ci) => (
                                <td
                                  key={ci}
                                  className="font-semibold border-t border-r last:border-r-0"
                                  style={{
                                    borderColor: sizeBorderColor,
                                    padding: `${2.5 * previewScale}px ${3.5 * previewScale}px`,
                                  }}
                                >
                                  {row[ci] ?? ''}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* BÊN PHẢI: KHUNG NHẬP NỘI DUNG TÙY CHỈNH */}
                  {hasRightText && (
                    <div
                      ref={rightTextBoxRef}
                      onClick={(e) => {
                        e.stopPropagation()
                        setActiveLayer('subtext')
                        if (!dragMovedRef.current) {
                          setSubEditorTab('content')
                          subTextInputRef.current?.focus()
                        }
                      }}
                      className={cn(
                        'flex-1 cursor-pointer hover:ring-1 hover:ring-emerald-400/70 transition flex items-center min-w-0',
                        subTextAlign === 'center' ? 'justify-center text-center' : 'justify-start text-left'
                      )}
                      style={{
                        borderRadius: `${8 * previewScale}px`,
                        backgroundColor: subBoxBg === 'transparent' ? 'transparent' : subBoxBg,
                        border: subBoxBorderColor === 'transparent' ? 'none' : `1px solid ${subBoxBorderColor}`,
                        padding: `${10 * previewScale}px ${12 * previewScale}px`,
                        color: subTextColor,
                        fontSize: `${subFontSize * previewScale}px`,
                        lineHeight: 1.32,
                        textShadow: subHasShadow ? '0 1px 3px rgba(0,0,0,0.18)' : 'none',
                      }}
                      title="Bấm để chỉnh nội dung tùy chỉnh bên phải"
                    >
                      {subText.trim() ? (
                        <span className="font-semibold break-words whitespace-pre-line pointer-events-none w-full">
                          {subIsUppercase ? subText.toUpperCase() : subText}
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium text-slate-400 italic pointer-events-none block w-full text-center">
                          + Nhập nội dung tùy chỉnh...
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )
            })()}
          </div>
        </div>
      </div>

      {/* Modal dán nội dung bảng size theo dòng từ Text / Excel */}
      <PasteRowsModal
        isOpen={pasteModalState.isOpen}
        onClose={() => setPasteModalState((prev) => ({ ...prev, isOpen: false }))}
        columnLabels={sizeTable.columns}
        currentRowCount={sizeTable.rows.length}
        maxRows={7}
        initialMode={pasteModalState.mode}
        initialStartRow={pasteModalState.startRow}
        initialText={pasteModalState.initialText}
        onApply={(payload: PasteRowsApplyPayload) =>
          applyGridToPosterSizeTable(payload.parsedRows, {
            mode: payload.mode,
            startRow: payload.startRow,
            startCol: 0,
            useFirstRowAsHeader: payload.useFirstRowAsHeader,
          })
        }
      />

      {/* Toast thông báo copy/paste */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900/95 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 border border-slate-700 backdrop-blur-xs animate-in fade-in slide-in-from-bottom-3 duration-200">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  )
}

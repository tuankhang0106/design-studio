import { useState, useRef, useEffect, useCallback } from 'react'
import { toPng } from 'html-to-image'
import { cn } from '@/lib/utils'
import {
  Download,
  Plus,
  Trash2,
  TableProperties,
  ShieldCheck,
  Globe,
  Eye,
  Loader2,
  Building2,
  Shirt,
  Upload,
  Sparkles,
  BookmarkPlus,
  FolderOpen,
  Check,
  FileDown,
  FileUp,
  X,
  FilePlus2,
  Layers,
  Merge,
  Split,
  AlignCenter,
  AlignLeft,
  ChevronUp,
  ChevronDown,
  Copy,
  ClipboardPaste,
  ZoomIn,
} from 'lucide-react'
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
  blobToDataUrl,
  convertDataUrlToExportBlob,
  exportCanvasToBlob,
  upscaleImage2x,
  type ImageExportFormat,
} from '@/lib/imageUpscale'
import {
  SIZE_CHART_PRESETS,
  DEFAULT_ECOSYSTEM_BRANDS,
  PRINT_FRAME_OPTIONS,
  getBrandScale,
  type SizeColumn,
  type SizeRow,
  type BrandEcosystemItem,
  type PrintFrameFormat,
} from './size-chart/presetData'

// Key lưu trữ trong localStorage
const DRAFT_STORAGE_KEY = 'size_chart_auto_draft_v2'
const SAVED_TEMPLATES_KEY = 'size_chart_saved_templates_v2'
const CGDP_HOTLINE_MIGRATED_KEY = 'cgdp_hotline_migrated_0589_v1'

function migrateCgdpHotlineInBrands(list: BrandEcosystemItem[]): BrandEcosystemItem[] {
  if (!Array.isArray(list)) return list
  return list.map((b) => {
    if (!b || typeof b !== 'object') return b
    const website = typeof b.website === 'string' ? b.website : ''
    const isCgdp = b.id === 'b2' || website.toLowerCase().includes('cgdp.vn')
    const rawHotline = typeof b.hotline === 'string' ? b.hotline : String(b.hotline ?? '')
    const cleanPhone = rawHotline.replace(/^Zalo:\s*/i, '').trim()
    if (isCgdp && cleanPhone === '0582 877 799') {
      return { ...b, hotline: '0589 877 799' }
    }
    return b
  })
}

export interface SavedChartTemplate {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  chartTitle: string
  chartNotes: string
  columns: SizeColumn[]
  rows: SizeRow[]
  brands: BrandEcosystemItem[]
  isZebra: boolean
  watermarkEnabled: boolean
  watermarkOpacity: number
  productFrameWidth: number
  productImageSrc: string | null
  productRawImageSrc: string | null
  productCutoutSrc: string | null
  productViewMode: 'cutout' | 'original'
}

// Logo thương hiệu cố định bắt buộc cho Header 16:9
const MANDATORY_HEADER_LOGO = '/logo_company_horizontal.png'

// Dãy 6 màu nhận diện thương hiệu tương ứng với logo công ty Chuỗi Cung Ứng
const COMPANY_LOGO_COLORS = [
  '#FEBD13', // Vàng (Gold Yellow)
  '#FF1F3A', // Đỏ (Red)
  '#6E2EED', // Tím (Purple)
  '#00B882', // Xanh lá (Emerald Green)
  '#FF840C', // Cam (Orange)
  '#00A8E8', // Xanh dương (Sky Blue)
]

export default function SizeChartCreatorPage() {
  // Ref cho khung xem trước Live Preview (dùng để xuất ảnh WYSIWYG chuẩn 100% bản xem)
  const chartPreviewRef = useRef<HTMLDivElement>(null)

  // Khổ Khung Hình In & Xuất ảnh mặc định cố định: 'fit_2_1' (2:1 Vừa Khít Tinh Gọn)
  const frameFormat: PrintFrameFormat = 'fit_2_1'
  const currFrame = PRINT_FRAME_OPTIONS.find((f) => f.id === frameFormat) || PRINT_FRAME_OPTIONS[0]

  // Dữ liệu bảng thông số mặc định
  const initialPreset = SIZE_CHART_PRESETS[0]
  const DEFAULT_NOTES =
    'Đơn vị tính: Centimet (cm) / Cân nặng: Kilogram (kg)\nBảng thông số có thể chênh lệch ±1cm tùy chất liệu vải.'

  // Đọc bản nháp tự động lưu trước đó từ localStorage (nếu có)
  const initialDraft = (() => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })()

  // State quản lý Preset đang chọn
  const [activePresetId, setActivePresetId] = useState<string>('polo_standard')
  const [mobileTab, setMobileTab] = useState<'editor' | 'preview'>('editor')

  // Bảng thông số & Tiêu đề (Khởi tạo từ bản nháp auto-save nếu có)
  const [chartTitle, setChartTitle] = useState<string>(() => initialDraft?.chartTitle ?? '')
  const [chartNotes, setChartNotes] = useState<string>(() => initialDraft?.chartNotes ?? DEFAULT_NOTES)
  const [columns, setColumns] = useState<SizeColumn[]>(() => initialDraft?.columns ?? initialPreset.columns)
  const [rows, setRows] = useState<SizeRow[]>(() => initialDraft?.rows ?? initialPreset.rows)

  // Tùy biến thương hiệu & Thẩm mỹ
  const FIXED_HEADER_LOGO_HEIGHT = 52
  const FIXED_FOOTER_LOGO_HEIGHT = 28
  const footerLayout = 'stacked'
  const themeColor = '#006139'
  const [isZebra, setIsZebra] = useState<boolean>(() => initialDraft?.isZebra ?? true)
  const [watermarkEnabled, setWatermarkEnabled] = useState<boolean>(() => initialDraft?.watermarkEnabled ?? true)
  const [watermarkOpacity, setWatermarkOpacity] = useState<number>(() => initialDraft?.watermarkOpacity ?? 15)
  const watermarkSrc = '/logo_company_vertical.png'

  // Kiểm tra cờ migrate SĐT mặc định mới cho brand cgdp.vn (0582 877 799 -> 0589 877 799)
  const shouldMigrateCgdpHotline = (() => {
    try {
      return !localStorage.getItem(CGDP_HOTLINE_MIGRATED_KEY)
    } catch {
      return false
    }
  })()

  // Cụm 4 Brand & 4 Website Chân trang
  const [ecosystemEnabled, setEcosystemEnabled] = useState<boolean>(true)
  const [brands, setBrands] = useState<BrandEcosystemItem[]>(() => {
    try {
      if (initialDraft?.brands && Array.isArray(initialDraft.brands) && initialDraft.brands.length === 4) {
        return shouldMigrateCgdpHotline
          ? migrateCgdpHotlineInBrands(initialDraft.brands)
          : initialDraft.brands
      }
    } catch {
      // Fallback về mặc định nếu dữ liệu bản nháp cũ bị lỗi
    }
    return DEFAULT_ECOSYSTEM_BRANDS.map((b) => ({
      ...b,
      hotline: b.hotline.replace(/^Zalo:\s*/i, '').trim(),
    }))
  })
  const [activeBrandTab, setActiveBrandTab] = useState<number>(0)

  // Hình ảnh sản phẩm tượng trưng & Tách nền AI
  const [productImageSrc, setProductImageSrc] = useState<string | null>(() => initialDraft?.productImageSrc ?? null)
  const [productRawImageSrc, setProductRawImageSrc] = useState<string | null>(() => initialDraft?.productRawImageSrc ?? null)
  const [productCutoutSrc, setProductCutoutSrc] = useState<string | null>(() => initialDraft?.productCutoutSrc ?? null)
  const [productViewMode, setProductViewMode] = useState<'cutout' | 'original'>(() => initialDraft?.productViewMode ?? 'cutout')
  const [isRemovingBg, setIsRemovingBg] = useState<boolean>(false)
  const [isUpscalingProduct, setIsUpscalingProduct] = useState<boolean>(false)
  const [exportFormat, setExportFormat] = useState<ImageExportFormat>('png')
  const [bgStepText, setBgStepText] = useState<string>('')
  const [loadingPercent, setLoadingPercent] = useState<number>(0)
  const [rawProductFile, setRawProductFile] = useState<File | null>(null)
  const [bgRemovalOptions, setBgRemovalOptions] = useState<BgRemovalOptions>(DEFAULT_BG_REMOVAL_OPTIONS)
  const [bgEngineInfo, setBgEngineInfo] = useState<{ mode: 'ai' | 'canvas'; label: string } | null>(null)
  const [productFrameWidth, setProductFrameWidth] = useState<number>(() => initialDraft?.productFrameWidth ?? 24)
  const FIXED_CONTENT_HEIGHT = 230

  // ─── QUẢN LÝ BẢN LƯU & TỰ ĐỘNG LƯU (PHƯƠNG ÁN 3) ───
  const [savedTemplates, setSavedTemplates] = useState<SavedChartTemplate[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_TEMPLATES_KEY)
      if (!raw) return []
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) return []
      // Đảm bảo mỗi bản lưu có ID duy nhất, không bao giờ bị trùng hoặc chồng đè
      const seen = new Set<string>()
      const normalized = parsed.map((item, idx) => {
        let id = item.id
        if (!id || seen.has(id)) {
          id = `tpl_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`
        }
        seen.add(id)
        const migratedBrands =
          shouldMigrateCgdpHotline && Array.isArray(item.brands)
            ? migrateCgdpHotlineInBrands(item.brands)
            : item.brands
        return { ...item, id, brands: migratedBrands }
      })
      if (shouldMigrateCgdpHotline) {
        localStorage.setItem(SAVED_TEMPLATES_KEY, JSON.stringify(normalized))
      }
      return normalized
    } catch {
      return []
    }
  })

  const [activeSavedTemplateId, setActiveSavedTemplateId] = useState<string | null>(null)
  const [isSaveModalOpen, setIsSaveModalOpen] = useState<boolean>(false)
  const [isManageModalOpen, setIsManageModalOpen] = useState<boolean>(false)
  const [saveTemplateName, setSaveTemplateName] = useState<string>('')
  const [lastAutoSavedTime, setLastAutoSavedTime] = useState<string | null>(null)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (shouldMigrateCgdpHotline) {
      try {
        localStorage.setItem(CGDP_HOTLINE_MIGRATED_KEY, '1')
      } catch {
        // Bỏ qua nếu trình duyệt chặn localStorage
      }
    }
  }, [shouldMigrateCgdpHotline])

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg)
    const t = setTimeout(() => {
      setToastMessage(null)
    }, 3200)
    return () => clearTimeout(t)
  }, [])

  // Hàm gọi API tách nền AI (rembg: u2net / BiRefNet + session cache + auto-trim)
  const processImageBgRemoval = async (
    file: File,
    fallbackSrc?: string,
    optionsOverride?: BgRemovalOptions
  ) => {
    setIsRemovingBg(true)
    setLoadingPercent(15)
    setBgStepText('Đang nạp ảnh & khởi động AI tách nền...')

    const progressInterval = setInterval(() => {
      setLoadingPercent((prev) => {
        if (prev < 30) return prev + 5
        if (prev < 70) return prev + 3
        if (prev < 90) return prev + 1
        return prev
      })
    }, 350)

    try {
      setBgStepText('AI đang nhận diện & bóc tách phông nền...')
      const { blob, engine } = await removeBackgroundWithApi(file, optionsOverride ?? bgRemovalOptions)

      setLoadingPercent(92)
      setBgStepText('Hoàn tất bóc tách phông nền trong suốt...')

      const cutoutDataUrl = await new Promise<string>((res) => {
        const reader = new FileReader()
        reader.onload = (e) => res(e.target?.result as string)
        reader.readAsDataURL(blob)
      })

      setLoadingPercent(100)
      setBgEngineInfo({ mode: 'ai', label: `AI (${engine})` })
      setProductCutoutSrc(cutoutDataUrl)
      setProductViewMode('cutout')
      setProductImageSrc(cutoutDataUrl)
    } catch (err) {
      console.warn('Backend bận hoặc lỗi, chuyển sang thuật toán Canvas tách nền dự phòng:', err)
      setBgEngineInfo({
        mode: 'canvas',
        label: 'Canvas dự phòng — hãy bật hoặc khởi động lại server.py (8200) để dùng AI',
      })
      const srcToUse = fallbackSrc || productRawImageSrc
      if (srcToUse) {
        try {
          const fallbackDataUrl = await smartCanvasBackgroundRemoval(srcToUse)
          setProductCutoutSrc(fallbackDataUrl)
          setProductViewMode('cutout')
          setProductImageSrc(fallbackDataUrl)
        } catch {
          setProductViewMode('original')
        }
      }
    } finally {
      clearInterval(progressInterval)
      setTimeout(() => {
        setIsRemovingBg(false)
        setLoadingPercent(0)
        setBgStepText('')
      }, 400)
    }
  }

  const handleProductImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0]
    e.target.value = ''
    if (!rawFile) return

    let file = rawFile
    try {
      file = await prepareImageFileForUpload(rawFile, (msg) => {
        setIsRemovingBg(true)
        setLoadingPercent(8)
        setBgStepText(msg)
      })
    } catch (err) {
      console.error('Lỗi giải mã ảnh HEIC:', err)
      setIsRemovingBg(false)
      setLoadingPercent(0)
      setBgStepText('')
      alert(`Không thể đọc định dạng HEIC của file "${rawFile.name}". Vui lòng thử lại!`)
      return
    }

    setRawProductFile(file)
    const reader = new FileReader()
    reader.onload = (event) => {
      if (typeof event.target?.result === 'string') {
        const rawUrl = event.target.result
        setProductRawImageSrc(rawUrl)
        setProductImageSrc(rawUrl)
        setProductCutoutSrc(null)
        setProductViewMode('cutout')
        processImageBgRemoval(file, rawUrl)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleToggleProductView = (mode: 'cutout' | 'original') => {
    setProductViewMode(mode)
    if (mode === 'cutout' && productCutoutSrc) {
      setProductImageSrc(productCutoutSrc)
    } else if (productRawImageSrc) {
      setProductImageSrc(productRawImageSrc)
    }
  }

  const handleManualRemoveBg = () => {
    if (rawProductFile) {
      processImageBgRemoval(rawProductFile, productRawImageSrc || undefined)
    } else if (productRawImageSrc) {
      setIsRemovingBg(true)
      setBgStepText('Đang bóc tách nền sản phẩm...')
      smartCanvasBackgroundRemoval(productRawImageSrc)
        .then((cutout) => {
          setProductCutoutSrc(cutout)
          setProductViewMode('cutout')
          setProductImageSrc(cutout)
        })
        .finally(() => {
          setIsRemovingBg(false)
          setBgStepText('')
        })
    }
  }

  const handleUpscaleProduct2x = async () => {
    const useOriginal = productViewMode === 'original' || !productCutoutSrc
    const source = useOriginal
      ? rawProductFile || productRawImageSrc || productImageSrc
      : productCutoutSrc
    if (!source) return

    setIsUpscalingProduct(true)
    setBgStepText('Đang tăng nét 2x cho ảnh sản phẩm...')
    try {
      const res = await upscaleImage2x(source, { scale: 2, sharpen: 1.25 })
      const dataUrl = await blobToDataUrl(res.blob)
      if (useOriginal) {
        setProductRawImageSrc(dataUrl)
        setProductImageSrc(dataUrl)
        setRawProductFile(new File([res.blob], 'product_2x.png', { type: 'image/png' }))
      } else {
        setProductCutoutSrc(dataUrl)
        setProductViewMode('cutout')
        setProductImageSrc(dataUrl)
      }
      showToast(
        `Đã làm nét ảnh 2x (${res.width}×${res.height}px${res.engine === 'canvas' ? ' • Canvas' : ''})!`
      )
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể làm nét ảnh sản phẩm.')
    } finally {
      setIsUpscalingProduct(false)
      setBgStepText('')
    }
  }

  const handleRemoveProductImage = () => {
    setProductImageSrc(null)
    setProductRawImageSrc(null)
    setProductCutoutSrc(null)
    setRawProductFile(null)
    setProductViewMode('cutout')
  }

  // Trạng thái xuất ảnh HD
  const [isExporting, setIsExporting] = useState<boolean>(false)
  const [exportMessage, setExportMessage] = useState<string | null>(null)

  // Modal / Input thêm cột mới
  const [isAddingCol, setIsAddingCol] = useState<boolean>(false)
  const [newColLabel, setNewColLabel] = useState<string>('')

  // ─── ĐỔI PRESET ───
  const handleSelectPreset = (presetId: string) => {
    const found = SIZE_CHART_PRESETS.find((p) => p.id === presetId)
    if (!found) return
    setActivePresetId(presetId)
    setColumns(found.columns)
    setRows(found.rows)
  }

  // ─── CẬP NHẬT Ô DỮ LIỆU ───
  const handleCellChange = (rowId: string, colKey: string, value: string) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id === rowId) {
          return { ...r, [colKey]: value }
        }
        return r
      })
    )
  }

  // ─── SỬA TIÊU ĐỀ CỘT ───
  const handleRenameColumn = (colId: string, newLabel: string) => {
    setColumns((prev) =>
      prev.map((c) => (c.id === colId ? { ...c, label: newLabel } : c))
    )
  }

  // ─── THÊM CỘT ───
  const handleAddColumn = () => {
    if (!newColLabel.trim()) return
    const newKey = 'col_' + Date.now()
    const newCol: SizeColumn = {
      id: 'c_' + Date.now(),
      key: newKey,
      label: newColLabel.trim(),
    }
    setColumns((prev) => [...prev, newCol])
    setRows((prev) =>
      prev.map((r) => ({
        ...r,
        [newKey]: '-',
      }))
    )
    setNewColLabel('')
    setIsAddingCol(false)
  }

  // ─── XÓA CỘT ───
  const handleDeleteColumn = (colKey: string) => {
    if (columns.length <= 2) {
      alert('Bảng cần tối thiểu 2 cột thông số!')
      return
    }
    setColumns((prev) => prev.filter((c) => c.key !== colKey))
  }

  // ─── THÊM DÒNG (TỐI ĐA 10 DÒNG, TỐI ĐA 12 DÒNG NẾU CÓ DÒNG GỘP) ───
  const handleAddRow = () => {
    const hasMerged = rows.some((r) => r.isMerged)
    const maxLimit = hasMerged ? 12 : 10
    if (rows.length >= maxLimit) {
      alert(
        hasMerged
          ? 'Bảng thông số có dòng gộp hỗ trợ tối đa 12 dòng để đảm bảo bố cục chuẩn đẹp!'
          : 'Bảng thông số thông thường hỗ trợ tối đa 10 dòng size (hoặc tối đa 12 dòng khi có sử dụng dòng gộp)!'
      )
      return
    }
    const newId = 'row_' + Date.now()
    const defaultSizes = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL', '7XL', '8XL']
    const nextSize = defaultSizes[rows.length] || `Size ${rows.length + 1}`
    const newRow: SizeRow = {
      id: newId,
      size: nextSize,
    }
    columns.forEach((col) => {
      if (col.key !== 'size') {
        newRow[col.key] = '-'
      }
    })
    setRows((prev) => [...prev, newRow])
  }

  // ─── THÊM DÒNG GỘP (TIÊU ĐỀ PHÂN LOẠI HOẶC GHI CHÚ TÙY CHỈNH - TỐI ĐA 12 DÒNG) ───
  const handleAddMergedRow = () => {
    if (rows.length >= 12) {
      alert('Bảng thông số có dòng gộp hỗ trợ tối đa 12 dòng để đảm bảo vừa khít bố cục chuẩn!')
      return
    }
    const newId = 'row_merged_' + Date.now()
    const newRow: SizeRow = {
      id: newId,
      size: 'TIÊU ĐỀ PHÂN LOẠI',
      isMerged: true,
      mergedText: 'TIÊU ĐỀ PHÂN LOẠI / GHI CHÚ TÙY CHỈNH',
      mergedAlign: 'center',
      mergedStyle: 'highlight',
    }
    columns.forEach((col) => {
      if (col.key !== 'size') {
        newRow[col.key] = '-'
      }
    })
    setRows((prev) => [...prev, newRow])
  }

  // ─── BẬT / TẮT GỘP DÒNG ───
  const handleToggleMergeRow = (rowId: string) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id === rowId) {
          const willMerge = !r.isMerged
          return {
            ...r,
            isMerged: willMerge,
            mergedText: r.mergedText || r.size || 'TIÊU ĐỀ DÒNG GỘP',
            mergedAlign: r.mergedAlign || 'center',
            mergedStyle: r.mergedStyle || 'highlight',
          }
        }
        return r
      })
    )
  }

  // ─── CẬP NHẬT THÔNG TIN DÒNG GỘP ───
  const handleUpdateMergedRow = (
    rowId: string,
    field: 'mergedText' | 'mergedAlign' | 'mergedStyle',
    value: any
  ) => {
    setRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, [field]: value } : r))
    )
  }

  // ─── DI CHUYỂN DÒNG LÊN / XUỐNG ───
  const handleMoveRow = (index: number, direction: 'up' | 'down') => {
    setRows((prev) => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1
      if (targetIndex < 0 || targetIndex >= prev.length) return prev
      const newRows = [...prev]
      const temp = newRows[index]
      newRows[index] = newRows[targetIndex]
      newRows[targetIndex] = temp
      return newRows
    })
  }

  // ─── XÓA DÒNG ───
  const handleDeleteRow = (rowId: string) => {
    if (rows.length <= 1) {
      alert('Bảng cần tối thiểu 1 dòng thông số!')
      return
    }
    setRows((prev) => prev.filter((r) => r.id !== rowId))
  }

  // ─── COPY & PASTE NỘI DUNG THEO DÒNG / TỪ TEXT ───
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

  const buildSizeRowFromCells = (
    cells: string[],
    cols: SizeColumn[],
    startColIdx: number = 0,
    existingRow?: SizeRow
  ): SizeRow => {
    const base: SizeRow = existingRow
      ? { ...existingRow, isMerged: false }
      : {
          id: `row_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          size: '',
        }

    if (!existingRow) {
      cols.forEach((col) => {
        base[col.key] = '-'
      })
    }

    cells.forEach((val, offset) => {
      const targetCol = cols[startColIdx + offset]
      if (targetCol) {
        base[targetCol.key] = val.trim() || '-'
      }
    })
    return base
  }

  const applyGridToSizeChart = (
    parsedRows: string[][],
    options: {
      mode: PasteApplyMode
      startRow: number
      startCol?: number
      useFirstRowAsHeader?: boolean
    }
  ) => {
    if (parsedRows.length === 0) return
    const startCol = options.startCol ?? 0
    let activeColumns = columns
    let dataRows = parsedRows

    if (options.useFirstRowAsHeader && parsedRows.length > 0) {
      const headerRow = parsedRows[0]
      activeColumns = columns.map((col, idx) => ({
        ...col,
        label: headerRow[idx]?.trim() ? headerRow[idx].trim() : col.label,
      }))
      setColumns(activeColumns)
      dataRows = parsedRows.slice(1)
      if (dataRows.length === 0) {
        showToast('Đã cập nhật tiêu đề cột từ dòng đầu tiên!')
        return
      }
    }

    const hasMerged = options.mode === 'replace' ? false : rows.some((r) => r.isMerged)
    const maxLimit = hasMerged ? 12 : 10
    let appliedCount = 0
    let truncated = false

    if (options.mode === 'replace') {
      const limited = dataRows.slice(0, maxLimit)
      truncated = dataRows.length > maxLimit
      appliedCount = limited.length
      setRows(limited.map((cells) => buildSizeRowFromCells(cells, activeColumns, 0)))
    } else if (options.mode === 'append') {
      const remaining = Math.max(0, maxLimit - rows.length)
      const limited = dataRows.slice(0, remaining)
      truncated = dataRows.length > remaining
      appliedCount = limited.length
      if (limited.length > 0) {
        setRows((prev) => [
          ...prev,
          ...limited.map((cells) => buildSizeRowFromCells(cells, activeColumns, 0)),
        ])
      }
    } else {
      // mode === 'from_row'
      const nextRows = [...rows]
      let cursor = Math.max(0, options.startRow)
      for (let i = 0; i < dataRows.length; i++) {
        // Bỏ qua các dòng gộp ở giữa để không vô tình phá vỡ tiêu đề phân loại
        while (cursor < nextRows.length && nextRows[cursor]?.isMerged && i > 0) {
          cursor++
        }
        if (cursor < nextRows.length) {
          nextRows[cursor] = buildSizeRowFromCells(
            dataRows[i],
            activeColumns,
            startCol,
            nextRows[cursor]
          )
          appliedCount++
          cursor++
        } else if (nextRows.length < maxLimit) {
          nextRows.push(buildSizeRowFromCells(dataRows[i], activeColumns, startCol))
          appliedCount++
          cursor++
        } else {
          truncated = true
          break
        }
      }
      setRows(nextRows)
    }

    if (appliedCount === 0 && truncated) {
      showToast(`Bảng đã đạt tối đa ${maxLimit} dòng, không thể dán thêm!`)
    } else if (truncated) {
      showToast(`Đã dán ${appliedCount} dòng (đã chạm giới hạn tối đa ${maxLimit} dòng).`)
    } else {
      showToast(`Đã dán ${appliedCount} dòng vào bảng size!`)
    }
  }

  const handleCopyRow = async (row: SizeRow) => {
    const text = row.isMerged
      ? String(row.mergedText || '').trim()
      : formatRowForCopy(columns.map((c) => String(row[c.key] ?? '')))
    const ok = await copyTextToClipboard(text)
    if (ok) {
      showToast(
        row.isMerged
          ? 'Đã copy nội dung dòng gộp!'
          : `Đã copy dòng "${row.size || 'Size'}" — có thể dán vào dòng khác hoặc Excel.`
      )
    } else {
      showToast('Trình duyệt không cho phép copy tự động.')
    }
  }

  const handleCopyAllRows = async () => {
    const grid = rows.map((r) =>
      r.isMerged
        ? [String(r.mergedText || '').trim()]
        : columns.map((c) => String(r[c.key] ?? ''))
    )
    const ok = await copyTextToClipboard(formatRowsForCopy(grid))
    if (ok) {
      showToast(`Đã copy toàn bộ ${rows.length} dòng bảng size!`)
    } else {
      showToast('Trình duyệt không cho phép copy tự động.')
    }
  }

  const handlePasteRowButton = async (rIdx: number) => {
    const clipText = await readTextFromClipboard()
    if (clipText && clipText.trim()) {
      const parsed = parseTabularText(clipText, 'auto', { allowSingleLineComma: true })
      if (parsed.rows.length > 0) {
        applyGridToSizeChart(parsed.rows, {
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

  const handleCellPaste = (
    e: React.ClipboardEvent<HTMLInputElement>,
    rIdx: number,
    cIdx: number
  ) => {
    const rawText = e.clipboardData.getData('text/plain')
    if (!isMultiCellOrMultiLinePaste(rawText)) return
    e.preventDefault()
    const parsed = parseTabularText(rawText, 'auto')
    if (parsed.rows.length > 0) {
      applyGridToSizeChart(parsed.rows, {
        mode: 'from_row',
        startRow: rIdx,
        startCol: cIdx,
      })
    }
  }

  const handleApplyPasteModal = (payload: PasteRowsApplyPayload) => {
    applyGridToSizeChart(payload.parsedRows, {
      mode: payload.mode,
      startRow: payload.startRow,
      startCol: 0,
      useFirstRowAsHeader: payload.useFirstRowAsHeader,
    })
  }

  // ─── CẬP NHẬT THÔNG TIN BRAND CHÂN TRANG ───
  const handleBrandChange = (
    index: number,
    field: keyof BrandEcosystemItem,
    value: any
  ) => {
    setBrands((prev) =>
      prev.map((b, i) => (i === index ? { ...b, [field]: value } : b))
    )
  }

  // ─── TỰ ĐỘNG LƯU BẢN NHÁP (AUTO-SAVE DRAFT) ───
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const payload = {
          chartTitle,
          chartNotes,
          columns,
          rows,
          brands,
          isZebra,
          watermarkEnabled,
          watermarkOpacity,
          productFrameWidth,
          productImageSrc: productImageSrc && productImageSrc.length < 2000000 ? productImageSrc : null,
          productRawImageSrc: productRawImageSrc && productRawImageSrc.length < 2000000 ? productRawImageSrc : null,
          productCutoutSrc: productCutoutSrc && productCutoutSrc.length < 2000000 ? productCutoutSrc : null,
          productViewMode,
          updatedAt: Date.now(),
        }
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload))
        const now = new Date()
        setLastAutoSavedTime(
          `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`
        )
      } catch (err) {
        console.warn('Lỗi tự động lưu bản nháp:', err)
      }
    }, 600)

    return () => clearTimeout(timer)
  }, [
    chartTitle,
    chartNotes,
    columns,
    rows,
    brands,
    isZebra,
    watermarkEnabled,
    watermarkOpacity,
    productFrameWidth,
    productImageSrc,
    productRawImageSrc,
    productCutoutSrc,
    productViewMode,
  ])

  // ─── LƯU MẪU MỚI HOẶC CẬP NHẬT BẢN HIỆN TẠI (ĐẢM BẢO KHÔNG CHỒNG ĐÈ) ───
  const handleSaveTemplate = (overrideId?: string) => {
    const name = saveTemplateName.trim() || chartTitle.trim() || 'Bảng size mới'
    const now = Date.now()
    // ĐẢM BẢO KHÔNG CHỒNG ĐÈ:
    // - Khi người dùng bấm 'Cập nhật bản hiện tại': overrideId được truyền cụ thể -> cập nhật đúng bản mẫu đó.
    // - Khi người dùng bấm 'Lưu thành mẫu mới': overrideId là undefined -> LUÔN tạo ID mới duy nhất độc lập, không ghi đè bất kỳ bản cũ nào!
    const targetId = overrideId || `tpl_${now}_${Math.random().toString(36).slice(2, 7)}`

    const newTemplate: SavedChartTemplate = {
      id: targetId,
      name,
      createdAt: overrideId ? savedTemplates.find((t) => t.id === targetId)?.createdAt || now : now,
      updatedAt: now,
      chartTitle,
      chartNotes,
      columns,
      rows,
      brands,
      isZebra,
      watermarkEnabled,
      watermarkOpacity,
      productFrameWidth,
      productImageSrc: productImageSrc && productImageSrc.length < 2000000 ? productImageSrc : null,
      productRawImageSrc: productRawImageSrc && productRawImageSrc.length < 2000000 ? productRawImageSrc : null,
      productCutoutSrc: productCutoutSrc && productCutoutSrc.length < 2000000 ? productCutoutSrc : null,
      productViewMode,
    }

    setSavedTemplates((prev) => {
      const idx = prev.findIndex((t) => t.id === targetId)
      let updated: SavedChartTemplate[]
      if (idx >= 0) {
        updated = [...prev]
        updated[idx] = newTemplate
      } else {
        updated = [newTemplate, ...prev]
      }
      try {
        localStorage.setItem(SAVED_TEMPLATES_KEY, JSON.stringify(updated))
      } catch (err) {
        console.warn('Lỗi ghi localStorage:', err)
      }
      return updated
    })

    setActiveSavedTemplateId(targetId)
    setIsSaveModalOpen(false)
    showToast(overrideId ? `Đã cập nhật bản mẫu "${name}"!` : `Đã lưu bản mẫu mới "${name}" riêng biệt vào thư viện!`)
  }

  // ─── NẠP BẢN MẪU ĐÃ LƯU ───
  const handleLoadSavedTemplate = (template: SavedChartTemplate) => {
    setChartTitle(template.chartTitle || '')
    setChartNotes(template.chartNotes || DEFAULT_NOTES)
    setColumns(template.columns || initialPreset.columns)
    setRows(template.rows || initialPreset.rows)
    if (template.brands && Array.isArray(template.brands) && template.brands.length === 4) {
      setBrands(template.brands)
    }
    setIsZebra(template.isZebra ?? true)
    setWatermarkEnabled(template.watermarkEnabled ?? true)
    setWatermarkOpacity(template.watermarkOpacity ?? 15)
    setProductFrameWidth(template.productFrameWidth ?? 24)
    setProductImageSrc(template.productImageSrc ?? null)
    setProductRawImageSrc(template.productRawImageSrc ?? null)
    setProductCutoutSrc(template.productCutoutSrc ?? null)
    setProductViewMode(template.productViewMode ?? 'cutout')
    setActiveSavedTemplateId(template.id)
    setIsManageModalOpen(false)
    showToast(`Đã nạp bản mẫu "${template.name}"!`)
  }

  // ─── XÓA BẢN MẪU ĐÃ LƯU ───
  const handleDeleteSavedTemplate = (id: string, name: string) => {
    if (!window.confirm(`Bạn có chắc muốn xóa bản mẫu "${name}"?`)) return
    setSavedTemplates((prev) => {
      const filtered = prev.filter((t) => t.id !== id)
      try {
        localStorage.setItem(SAVED_TEMPLATES_KEY, JSON.stringify(filtered))
      } catch (e) {
        console.warn(e)
      }
      return filtered
    })
    if (activeSavedTemplateId === id) {
      setActiveSavedTemplateId(null)
    }
    showToast(`Đã xóa bản mẫu "${name}".`)
  }

  // ─── TẠO BẢNG MỚI (RESET VỀ MẶC ĐỊNH) ───
  const handleNewEmptyChart = () => {
    if (!window.confirm('Tạo bảng mới? Bản làm việc hiện tại sẽ được đặt lại về mẫu mặc định.')) return
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY)
    } catch {}
    setChartTitle('')
    setChartNotes(DEFAULT_NOTES)
    setColumns(initialPreset.columns)
    setRows(initialPreset.rows)
    setProductImageSrc(null)
    setProductRawImageSrc(null)
    setProductCutoutSrc(null)
    setActiveSavedTemplateId(null)
    showToast('Đã khởi tạo bảng mới thành công!')
  }

  // ─── XUẤT FILE JSON SAO LƯU ───
  const handleExportBackupJSON = () => {
    try {
      const backupData = {
        app: 'FlowKit Size Chart Creator',
        version: 2,
        exportedAt: new Date().toISOString(),
        currentDraft: {
          chartTitle,
          chartNotes,
          columns,
          rows,
          brands,
          isZebra,
          watermarkEnabled,
          watermarkOpacity,
          productFrameWidth,
          productViewMode,
        },
        savedTemplates,
      }
      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const now = new Date()
      const timeStr = `${now.getFullYear()}${(now.getMonth() + 1).toString().padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}_${now.getHours().toString().padStart(2, '0')}${now.getMinutes().toString().padStart(2, '0')}`
      a.download = `Sao_Luu_Bang_Size_${timeStr}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      showToast('Đã xuất file sao lưu JSON!')
    } catch (err) {
      console.error(err)
      showToast('Lỗi xuất file JSON.')
    }
  }

  // ─── NHẬP FILE JSON SAO LƯU (ĐẢM BẢO KHÔNG CHỒNG ĐÈ) ───
  const handleImportBackupJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string)
        if (parsed.savedTemplates && Array.isArray(parsed.savedTemplates)) {
          setSavedTemplates((prev) => {
            const existingIds = new Set(prev.map((t) => t.id))
            const newItems = parsed.savedTemplates.map((t: SavedChartTemplate, idx: number) => {
              let id = t.id
              if (!id || existingIds.has(id)) {
                id = `tpl_imp_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`
              }
              existingIds.add(id)
              return { ...t, id }
            })
            const merged = [...newItems, ...prev]
            try {
              localStorage.setItem(SAVED_TEMPLATES_KEY, JSON.stringify(merged))
            } catch (e) {
              console.warn(e)
            }
            return merged
          })
          showToast(`Đã nhập ${parsed.savedTemplates.length} bản mẫu từ file JSON!`)
        } else {
          showToast('File JSON không đúng định dạng bản mẫu Bảng Size.')
        }
      } catch {
        showToast('Không thể đọc file JSON.')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  // ─── XUẤT ẢNH CHUẨN WYSIWYG 100% ĐỒNG NHẤT VỚI BẢN PREVIEW ───
  const handleExportHD = async () => {
    setIsExporting(true)
    const currentFrameConfig =
      PRINT_FRAME_OPTIONS.find((f) => f.id === frameFormat) || PRINT_FRAME_OPTIONS[0]
    setExportMessage(`Đang xuất ảnh ${currentFrameConfig.resolution} đồng nhất 100% với bản xem trước...`)

    // PHƯƠNG ÁN 1: WYSIWYG TRỰC TIẾP TỪ DOM (Đảm bảo 100% pixel-perfect giống bản xem trước)
    if (chartPreviewRef.current) {
      try {
        const node = chartPreviewRef.current
        const clientWidth = node.clientWidth || 800
        const targetW = Math.round(currentFrameConfig.virtualWidth * currentFrameConfig.exportScale)
        const scaleRatio = targetW / clientWidth

        let dataUrl: string | null = null
        try {
          dataUrl = await toPng(node, {
            pixelRatio: scaleRatio,
            cacheBust: false,
            filter: (child: HTMLElement) => !child.classList?.contains('export-exclude'),
          })
        } catch (initialErr) {
          console.warn('toPng tải font ngoại tuyến bị chặn, tự động thử lại với skipFonts:', initialErr)
          dataUrl = await toPng(node, {
            pixelRatio: scaleRatio,
            cacheBust: false,
            skipFonts: true,
            filter: (child: HTMLElement) => !child.classList?.contains('export-exclude'),
          })
        }

        if (dataUrl) {
          const formatMeta =
            IMAGE_EXPORT_FORMAT_OPTIONS.find((f) => f.id === exportFormat) ||
            IMAGE_EXPORT_FORMAT_OPTIONS[0]
          const cleanName = chartTitle
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '_')
            .replace(/_+/g, '_')

          const fileSuffix = '2x1_1920x960'
          const timeSuffix = Date.now().toString().slice(-4)
          const filename = `Bang_Size_${cleanName || 'Chuan'}_${fileSuffix}_${timeSuffix}.${formatMeta.extension}`

          const exportBlob = await convertDataUrlToExportBlob(dataUrl, exportFormat, {
            quality: 0.92,
            jpegBackground: '#FFFFFF',
          })

          const a = document.createElement('a')
          a.download = filename
          if (exportBlob) {
            const blobUrl = URL.createObjectURL(exportBlob)
            a.href = blobUrl
            document.body.appendChild(a)
            a.click()
            document.body.removeChild(a)
            setTimeout(() => URL.revokeObjectURL(blobUrl), 4000)
            const sizeKb = Math.max(1, Math.round(exportBlob.size / 1024))
            showToast(`Đã xuất ${formatMeta.label} Bảng Size (${sizeKb} KB)!`)
          } else {
            a.href = dataUrl
            document.body.appendChild(a)
            a.click()
            document.body.removeChild(a)
          }

          setIsExporting(false)
          setExportMessage(null)
          return
        }
      } catch (toPngErr) {
        console.warn('toPng DOM export không khả dụng, chuyển sang chế độ Canvas fallback:', toPngErr)
        setExportMessage(`Đang vẽ lại bằng Canvas độ nét cao...`)
      }
    }

    // PHƯƠNG ÁN 2 (FALLBACK): CANVAS 2D ĐỒNG BỘ 100% PHÔNG CHỮ & THIẾT KẾ VỚI PREVIEW
    try {
      const canvas = document.createElement('canvas')
      const isA4 = false
      const is169 = false

      const virtualWidth = currentFrameConfig.virtualWidth // 1920
      const virtualHeight = currentFrameConfig.virtualHeight // 960 (2:1) | 1080 (16:9) | 1358 (A4)
      const exportScale = currentFrameConfig.exportScale // 1.0 or 2480/1920 for 300 DPI

      canvas.width = Math.round(virtualWidth * exportScale)
      canvas.height = Math.round(virtualHeight * exportScale)
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Không thể khởi tạo Canvas 2D')

      // Áp dụng scale cho bản in sắc nét 300 DPI nếu có
      if (exportScale !== 1) {
        ctx.scale(exportScale, exportScale)
      }

      // 1. NỀN CHUNG
      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(0, 0, virtualWidth, virtualHeight)

      // Khung viền tinh tế
      ctx.strokeStyle = '#E5E7EB'
      ctx.lineWidth = 4
      ctx.strokeRect(20, 20, virtualWidth - 40, virtualHeight - 40)

      // Viền dãy màu thương hiệu trên cùng (mỏng tinh tế 6px)
      const stripeTotalW = virtualWidth - 40
      const stripeStartX = 20
      const stripeH = 6
      const segW = stripeTotalW / COMPANY_LOGO_COLORS.length
      COMPANY_LOGO_COLORS.forEach((color, idx) => {
        ctx.fillStyle = color
        ctx.fillRect(stripeStartX + idx * segW, 20, segW, stripeH)
      })

      // 2. HEADER THƯƠNG HIỆU & TIÊU ĐỀ (BLOCK THÔNG TIN BÊN TRÁI, LOGO CÔNG TY GÓC PHẢI)
      // Block thông tin công ty bên trái (Canvas Fallback)
      ctx.textAlign = 'left'
      ctx.fillStyle = '#0F172A'
      ctx.font = '700 12px "Poppins", system-ui, sans-serif'
      ctx.fillText('CÔNG TY TNHH CHUỖI CUNG ỨNG VN', 60, 44)

      ctx.fillStyle = '#475569'
      ctx.font = '400 10px "Poppins", system-ui, sans-serif'
      ctx.fillText('MST: 0319430529', 60, 60)
      ctx.fillText('Địa chỉ: 29 Quách Văn Tuấn, P. Bảy Hiền, TP. Hồ Chí Minh', 60, 75)
      ctx.fillText('Số điện thoại: 0937 151 290', 60, 90)
      ctx.fillText('Email: info@chuoicungung.vn', 60, 105)

      // 3. TÍNH TOÁN BỐ CỤC: BẢNG BÊN TRÁI + HÌNH ẢNH SẢN PHẨM BÊN PHẢI (GỌN GÀNG, VỪA VẶN)
      const contentTotalWidth = virtualWidth - 120 // 1800px
      const gapX = 32
      const usableW = contentTotalWidth - gapX // 1768px
      const prodWidth = Math.round(usableW * (productFrameWidth / 100))
      const tableWidth = usableW - prodWidth
      const tableX = 60
      const prodX = tableX + tableWidth + gapX

      // Vạch ngăn cách dọc giữa block thông tin và tiêu đề
      const dividerX = 404
      ctx.strokeStyle = '#E5E7EB'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(dividerX, 34)
      ctx.lineTo(dividerX, 106)
      ctx.stroke()

      // Tiêu đề chính Bảng Size - Tăng cỡ chữ lớn nổi bật (32px), căn giữa 100% toàn bộ khung canvas, tăng khoảng trống trên bảo toàn dấu tiếng Việt
      if (chartTitle.trim()) {
        ctx.fillStyle = themeColor
        ctx.font = '900 32px "Poppins", system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        const frameCenterX = virtualWidth / 2
        const headerCenterY = 74
        ctx.fillText(chartTitle.toUpperCase(), frameCenterX, headerCenterY)
      }

      // Logo công ty ngang: Căn giữa theo trục ngang với khung tải ảnh sản phẩm bên dưới
      let headerLogoW = 0
      try {
        const logoImg = new Image()
        logoImg.crossOrigin = 'anonymous'
        await new Promise((res, rej) => {
          logoImg.onload = res
          logoImg.onerror = rej
          logoImg.src = MANDATORY_HEADER_LOGO
        })
        const targetLogoHeight = Math.round(FIXED_HEADER_LOGO_HEIGHT * 1.1)
        const logoRatio = (logoImg.naturalWidth || 1) / (logoImg.naturalHeight || 1)
        headerLogoW = Math.min(280, Math.round(targetLogoHeight * logoRatio))
        const logoX = Math.round(prodX + (prodWidth - headerLogoW) / 2)
        ctx.drawImage(logoImg, logoX, 40, headerLogoW, targetLogoHeight)
      } catch {
        headerLogoW = 0
      }

      // Đường kẻ phân cách nhẹ dưới header
      ctx.strokeStyle = '#E5E7EB'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(60, 114)
      ctx.lineTo(virtualWidth - 60, 114)
      ctx.stroke()

      // Footer Y & Chiều cao
      const ecoHeight = isA4 ? 90 : 82
      const ecoMarginBottom = isA4 ? 36 : is169 ? 32 : 24
      const ecoY = virtualHeight - ecoMarginBottom - ecoHeight

      // Khoảng không gian dọc khả dụng cho phần thân (Table + Product Card)
      const headerBottom = 114
      const availableMiddleHeight = ecoY - headerBottom - 20

      // Tính toán khoảng trống để bảo đảm bảng và ghi chú không bao giờ chèn vào footer
      const noteLines = chartNotes.split('\n').filter(Boolean)
      const noteLineHeight = isA4 ? 20 : 16
      const totalNotesHeight = noteLines.length * noteLineHeight + (isA4 ? 20 : 14)
      const footerSafetyMargin = isA4 ? 40 : 32

      // Chiều cao tối đa cho phép của bảng và khung ảnh (đảm bảo ghi chú cách xa footer)
      const maxAllowedContentH = availableMiddleHeight - totalNotesHeight - footerSafetyMargin
      const scaledTargetH = Math.round(FIXED_CONTENT_HEIGHT * (virtualWidth / (chartPreviewRef.current?.clientWidth || 800)))
      const targetProdH = Math.min(maxAllowedContentH, scaledTargetH || Math.round(prodWidth * 1.25))
      const prodHeight = targetProdH

      // Đồng bộ ngang hàng: Bảng và khung sản phẩm cùng bắt đầu ở cùng 1 tọa độ Y trên cùng
      const startY = headerBottom + 12
      const prodY = startY
      const tableY = startY

      // Tính toán chiều cao dòng cho bảng bên trái sao cho chiều cao bảng ngang bằng với khung ảnh
      const numCols = columns.length
      const numRows = rows.length
      const headerRowHeight =
        numRows >= 11
          ? isA4 ? 32 : 26
          : numRows >= 8
          ? isA4 ? 40 : 34
          : isA4 ? 48 : 42

      // Chiều cao dòng tự động dãn đều để tổng chiều cao bảng khớp ngang bằng với khung ảnh (hỗ trợ tối đa 12 dòng khi có gộp)
      const availableBodyHeight = prodHeight - headerRowHeight
      const rowHeight = Math.max(isA4 ? 20 : 16, Math.floor(availableBodyHeight / numRows))
      const totalTableRenderHeight = headerRowHeight + numRows * rowHeight
      const colWidth = tableWidth / numCols

      // 4. VẼ TIÊU ĐỀ CỘT (TABLE HEADER)
      ctx.fillStyle = themeColor
      ctx.fillRect(tableX, tableY, tableWidth, headerRowHeight)

      ctx.fillStyle = '#FFFFFF'
      const headerFontSize =
        numRows >= 11
          ? isA4 ? 13 : 11
          : numRows >= 8
          ? isA4 ? 15 : 13
          : isA4 ? 18 : 16
      ctx.font = `bold ${headerFontSize}px "Poppins", system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      columns.forEach((col, idx) => {
        const cx = tableX + idx * colWidth + colWidth / 2
        const cy = tableY + headerRowHeight / 2
        ctx.fillText(col.label.toUpperCase(), cx, cy)

        // Kẻ vạch ngăn cột trong header
        if (idx > 0) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(tableX + idx * colWidth, tableY + 8)
          ctx.lineTo(tableX + idx * colWidth, tableY + headerRowHeight - 8)
          ctx.stroke()
        }
      })

      // 5. VẼ CÁC DÒNG DỮ LIỆU (ROWS)
      rows.forEach((row, rIdx) => {
        const ry = tableY + headerRowHeight + rIdx * rowHeight

        // XỬ LÝ DÒNG GỘP Ô TOÀN BỘ (MERGED ROW)
        if (row.isMerged) {
          if (row.mergedStyle === 'subtle') {
            ctx.fillStyle = '#F3F4F6'
            ctx.fillRect(tableX, ry, tableWidth, rowHeight)
          } else if (row.mergedStyle === 'plain') {
            ctx.fillStyle = '#FFFFFF'
            ctx.fillRect(tableX, ry, tableWidth, rowHeight)
          } else {
            // 'highlight' (màu chủ đạo)
            ctx.fillStyle = '#FFFFFF'
            ctx.fillRect(tableX, ry, tableWidth, rowHeight)
            ctx.save()
            ctx.globalAlpha = 0.12
            ctx.fillStyle = themeColor
            ctx.fillRect(tableX, ry, tableWidth, rowHeight)
            ctx.restore()
          }

          // Viền ngang dưới dòng gộp
          ctx.strokeStyle = '#D1D5DB'
          ctx.lineWidth = 1.2
          ctx.beginPath()
          ctx.moveTo(tableX, ry + rowHeight)
          ctx.lineTo(tableX + tableWidth, ry + rowHeight)
          ctx.stroke()

          // Vẽ chữ dòng gộp
          const mergedFontSize =
            numRows >= 11
              ? isA4 ? 13 : 11.5
              : numRows >= 8
              ? isA4 ? 16 : 14
              : isA4 ? 19 : is169 ? 17 : 16
          ctx.font = `bold ${mergedFontSize}px "Poppins", system-ui, sans-serif`
          ctx.textBaseline = 'middle'

          if (row.mergedStyle === 'subtle') {
            ctx.fillStyle = '#374151'
          } else if (row.mergedStyle === 'plain') {
            ctx.fillStyle = '#111827'
          } else {
            ctx.fillStyle = themeColor
          }

          const cy = ry + rowHeight / 2
          const text = String(row.mergedText || '').trim()

          if (row.mergedAlign === 'left') {
            ctx.textAlign = 'left'
            ctx.fillText(text, tableX + (isA4 ? 22 : 18), cy)
          } else if (row.mergedAlign === 'right') {
            ctx.textAlign = 'right'
            ctx.fillText(text, tableX + tableWidth - (isA4 ? 22 : 18), cy)
          } else {
            ctx.textAlign = 'center'
            ctx.fillText(text, tableX + tableWidth / 2, cy)
          }

          ctx.textAlign = 'center'
          return
        }

        // Nền dòng thường (Zebra striping)
        if (isZebra && rIdx % 2 === 1) {
          ctx.fillStyle = '#F9FAFB'
        } else {
          ctx.fillStyle = '#FFFFFF'
        }
        ctx.fillRect(tableX, ry, tableWidth, rowHeight)

        // Viền ngang dưới mỗi dòng
        ctx.strokeStyle = '#E5E7EB'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(tableX, ry + rowHeight)
        ctx.lineTo(tableX + tableWidth, ry + rowHeight)
        ctx.stroke()

        // Điền nội dung từng ô (Tự động tinh chỉnh kích thước chữ khi có nhiều dòng)
        columns.forEach((col, cIdx) => {
          const cx = tableX + cIdx * colWidth + colWidth / 2
          const cy = ry + rowHeight / 2
          const cellVal = row[col.key] || '-'

          const fontSize =
            numRows >= 11
              ? isA4 ? 12 : 10.5
              : numRows >= 8
              ? isA4 ? 15 : 13
              : isA4 ? 19 : is169 ? 17 : 16

          const sizeColFontSize =
            numRows >= 11
              ? isA4 ? 13.5 : 12
              : numRows >= 8
              ? isA4 ? 17 : 15
              : isA4 ? 22 : is169 ? 19 : 18

          // Cột size in đậm hơn
          if (cIdx === 0 || col.key === 'size') {
            ctx.fillStyle = themeColor
            ctx.font = `bold ${sizeColFontSize}px "Poppins", system-ui, sans-serif`
          } else {
            ctx.fillStyle = '#1F2937'
            ctx.font = `500 ${fontSize}px "Poppins", system-ui, sans-serif`
          }
          ctx.fillText(String(cellVal), cx, cy)

          // Kẻ dọc giữa các cột
          if (cIdx > 0) {
            ctx.strokeStyle = '#F3F4F6'
            ctx.lineWidth = 1
            ctx.beginPath()
            ctx.moveTo(tableX + cIdx * colWidth, ry)
            ctx.lineTo(tableX + cIdx * colWidth, ry + rowHeight)
            ctx.stroke()
          }
        })
      })

      // 6. LOGO WATERMARK BẢN QUYỀN NẰM LÊN TRÊN LỚP TABLE ENTRY DATA
      if (watermarkEnabled && watermarkSrc) {
        try {
          const wmImg = new Image()
          wmImg.crossOrigin = 'anonymous'
          await new Promise((res, rej) => {
            wmImg.onload = res
            wmImg.onerror = rej
            wmImg.src = watermarkSrc
          })

          ctx.save()
          ctx.globalAlpha = watermarkOpacity / 100
          const wmMaxHeight = totalTableRenderHeight * 0.75
          const wmRatio = (wmImg.naturalWidth || 1) / (wmImg.naturalHeight || 1)
          const wmDrawHeight = wmMaxHeight
          const wmDrawWidth = wmDrawHeight * wmRatio
          const wmCenterX = tableX + tableWidth / 2
          const wmCenterY = tableY + totalTableRenderHeight / 2
          ctx.drawImage(
            wmImg,
            wmCenterX - wmDrawWidth / 2,
            wmCenterY - wmDrawHeight / 2,
            wmDrawWidth,
            wmDrawHeight
          )
          ctx.restore()
        } catch {
          // Bỏ qua lỗi load watermark
        }
      }

      // Viền bao quanh toàn bảng
      ctx.strokeStyle = themeColor
      ctx.lineWidth = 2
      ctx.strokeRect(tableX, tableY, tableWidth, totalTableRenderHeight)

      // 7. VẼ GHI CHÚ BÊN DƯỚI BẢNG (NOTES & TOLERANCE) - Xổ dọc từng dòng riêng biệt, nới rộng khoảng cách với bảng
      const notesY = tableY + totalTableRenderHeight + 22
      ctx.fillStyle = '#64748B'
      ctx.font = isA4 ? '500 13px system-ui, sans-serif' : '500 12px system-ui, sans-serif'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'top'

      noteLines.forEach((line, lIdx) => {
        const cleanLine = line.replace(/^[•·-]\s*/, '').trim()
        ctx.fillText(cleanLine, tableX + 8, notesY + lIdx * noteLineHeight)
      })

      // 7.5. VẼ HÌNH ẢNH SẢN PHẨM TƯỢNG TRƯNG (BÊN PHẢI BẢNG)
      // Khung chứa sản phẩm bo tròn
      ctx.fillStyle = '#F8FAFC'
      ctx.strokeStyle = '#E2E8F0'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.roundRect(prodX, prodY, prodWidth, prodHeight, 16)
      ctx.fill()
      ctx.stroke()

      // Vẽ ảnh sản phẩm nếu có (không thêm tiêu đề thừa, đồng bộ 100% bản xem trước)
      if (productImageSrc) {
        try {
          const prodImg = new Image()
          prodImg.crossOrigin = 'anonymous'
          await new Promise((res, rej) => {
            prodImg.onload = res
            prodImg.onerror = rej
            prodImg.src = productImageSrc
          })
          const pad = isA4 ? 24 : 18
          const maxW = prodWidth - pad * 2
          const maxH = prodHeight - pad * 2
          const pRatio = (prodImg.naturalWidth || 1) / (prodImg.naturalHeight || 1)
          let drawW = maxW
          let drawH = drawW / pRatio
          if (drawH > maxH) {
            drawH = maxH
            drawW = drawH * pRatio
          }
          const drawX = prodX + (prodWidth - drawW) / 2
          const drawY = prodY + (prodHeight - drawH) / 2

          ctx.save()
          ctx.shadowColor = 'rgba(0, 0, 0, 0.08)'
          ctx.shadowBlur = 12
          ctx.shadowOffsetX = 0
          ctx.shadowOffsetY = 4
          ctx.drawImage(prodImg, drawX, drawY, drawW, drawH)
          ctx.restore()
        } catch {
          // Bỏ qua lỗi vẽ ảnh sản phẩm
        }
      } else {
        // Placeholder nhẹ nhàng khi chưa tải ảnh
        ctx.fillStyle = '#94A3B8'
        ctx.font = '500 14px "Poppins", system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('Hình Ảnh Mẫu Sản Phẩm', prodX + prodWidth / 2, prodY + prodHeight / 2)
      }

      // 8. VẼ CỤM HỆ SINH THÁI 4 BRAND & WEBSITE CHÂN TRANG (KHÔNG KHUNG, TRẢI GIÃN CÁCH ĐỀU, GIỮ ĐÚNG ĐỊNH DẠNG LOGO)
      if (ecosystemEnabled) {
        const ecoX = 60
        const ecoWidth = contentTotalWidth // 1800px trải dài toàn bộ chân trang

        // Đường kẻ phân cách nhẹ tinh tế trên đỉnh footer (không dùng khung hộp)
        ctx.strokeStyle = '#E5E7EB'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(ecoX, ecoY)
        ctx.lineTo(ecoX + ecoWidth, ecoY)
        ctx.stroke()

        const numBrands = Math.max(1, brands.length)
        const brandColWidth = ecoWidth / numBrands // 450px mỗi brand
        const centerY = ecoY + ecoHeight / 2

        // Font chữ tinh gọn, tỉ lệ chuẩn để 4 brand không bao giờ tràn lấn
        const webFont = isA4
          ? 'bold 12px "Poppins", system-ui, sans-serif'
          : 'bold 11px "Poppins", system-ui, sans-serif'
        const phoneFont = isA4
          ? '600 10.5px "Poppins", system-ui, sans-serif'
          : '600 9.5px "Poppins", system-ui, sans-serif'

        for (let i = 0; i < brands.length; i++) {
          const b = brands[i]
          const colStartX = ecoX + i * brandColWidth
          const colCenterX = colStartX + brandColWidth / 2

          // Tải logo brand
          let bImg: HTMLImageElement | null = null
          const logoSrc =
            b.logoUrl ||
            (i === 0
              ? '/chuyengiadongphuc.png'
              : i === 1
              ? '/cgdp.png'
              : i === 2
              ? '/adameva.png'
              : '/piju.png')

          if (logoSrc) {
            try {
              const img = new Image()
              img.crossOrigin = 'anonymous'
              await new Promise((res, rej) => {
                img.onload = res
                img.onerror = rej
                img.src = logoSrc
              })
              bImg = img
            } catch {
              bImg = null
            }
          }

          // Giữ đúng tỉ lệ gốc của logo (Aspect Ratio), độ cao đồng bộ thanh thoát
          let drawW = 0
          let drawH = 0
          if (bImg) {
            const bRatio = (bImg.naturalWidth || 1) / (bImg.naturalHeight || 1)
            const brandScale = getBrandScale(b, i)
            let baseH = Math.round(FIXED_FOOTER_LOGO_HEIGHT * 1.3 * brandScale)
            drawW = Math.round(baseH * bRatio)
            drawH = baseH

            // Giới hạn chiều rộng tối đa 75px (hoặc 90px trên A4) giữ đúng tỉ lệ gốc
            const maxAllowedW = Math.round((isA4 ? 90 : 75) * brandScale)
            if (drawW > maxAllowedW) {
              drawW = maxAllowedW
              drawH = Math.round(drawW / bRatio)
            }
          }

          const cleanPhone = b.hotline.replace(/^Zalo:\s*/i, '').trim()

          if (footerLayout === 'stacked') {
            // BỐ CỤC XẾP DỌC: LOGO Ở TRÊN, WEBSITE & SĐT Ở DƯỚI (CĂN GIỮA HOÀN HẢO)
            const totalContentH = drawH + 30
            const logoY = centerY - totalContentH / 2
            const logoX = colCenterX - drawW / 2

            // 1. Vẽ logo căn giữa
            if (bImg && drawW > 0 && drawH > 0) {
              ctx.drawImage(bImg, logoX, logoY, drawW, drawH)
            }

            // 2. Dòng Website căn giữa (Không icon)
            ctx.fillStyle = themeColor
            ctx.font = webFont
            ctx.textAlign = 'center'
            ctx.textBaseline = 'top'
            ctx.fillText(b.website, colCenterX, logoY + drawH + 4)

            // 3. Dòng Hotline/SĐT căn giữa (Không icon, không tiền tố "Zalo:")
            ctx.fillStyle = '#64748B'
            ctx.font = phoneFont
            ctx.textAlign = 'center'
            ctx.textBaseline = 'top'
            ctx.fillText(cleanPhone, colCenterX, logoY + drawH + 18)
          } else {
            // BỐ CỤC DÀN NGANG: LOGO BÊN TRÁI, WEBSITE & SĐT BÊN PHẢI (KHÔNG ICON)
            ctx.font = webFont
            const webWidth = ctx.measureText(b.website).width
            ctx.font = phoneFont
            const phoneWidth = ctx.measureText(cleanPhone).width
            const textBlockWidth = Math.max(webWidth, phoneWidth)

            const gap = drawW > 0 ? 8 : 0
            const totalItemWidth = drawW + gap + textBlockWidth

            const itemStartX = colCenterX - totalItemWidth / 2
            const logoX = itemStartX
            const logoY = centerY - drawH / 2
            const textStartX = itemStartX + drawW + gap

            if (bImg && drawW > 0 && drawH > 0) {
              ctx.drawImage(bImg, logoX, logoY, drawW, drawH)
            }

            ctx.fillStyle = themeColor
            ctx.font = webFont
            ctx.textAlign = 'left'
            ctx.textBaseline = 'middle'
            ctx.fillText(b.website, textStartX, centerY - 8)

            ctx.fillStyle = '#64748B'
            ctx.font = phoneFont
            ctx.textAlign = 'left'
            ctx.textBaseline = 'middle'
            ctx.fillText(cleanPhone, textStartX, centerY + 8)
          }
        }
      }

      // 9. XUẤT FILE ẢNH THEO KHỔ & ĐỊNH DẠNG ĐÃ CHỌN
      const formatMeta =
        IMAGE_EXPORT_FORMAT_OPTIONS.find((f) => f.id === exportFormat) ||
        IMAGE_EXPORT_FORMAT_OPTIONS[0]
      setExportMessage(`Đang đóng gói file ${formatMeta.label} ${currentFrameConfig.resolution}...`)
      const blob = await exportCanvasToBlob(canvas, exportFormat, {
        quality: 0.92,
        jpegBackground: '#FFFFFF',
      })
      if (!blob) throw new Error('Không thể tạo file ảnh Blob')
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const cleanName = chartTitle
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '_')
        .replace(/_+/g, '_')

      const fileSuffix = '2x1_1920x960'
      const timeSuffix = Date.now().toString().slice(-4)

      a.href = url
      a.download = `Bang_Size_${cleanName || 'Chuan'}_${fileSuffix}_${timeSuffix}.${formatMeta.extension}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setTimeout(() => URL.revokeObjectURL(url), 4000)

      const sizeKb = Math.max(1, Math.round(blob.size / 1024))
      showToast(`Đã xuất ${formatMeta.label} Bảng Size (${sizeKb} KB)!`)
      setIsExporting(false)
      setExportMessage(null)
    } catch (err: any) {
      console.error('Lỗi khi xuất ảnh bảng size:', err)
      alert('Không thể xuất ảnh: ' + (err.message || 'Lỗi không xác định'))
      setIsExporting(false)
      setExportMessage(null)
    }
  }

  return (
    <div className="flex flex-col h-full w-full bg-[var(--bg)] text-[var(--text)] overflow-hidden">
      {/* ─── 1. STUDIO HEADER CHUYÊN BIỆT (RESPONSIVE) ─── */}
      <div className="flex-shrink-0 flex items-center justify-between px-3 sm:px-6 py-2.5 sm:py-3 border-b border-[var(--border)] bg-[var(--surface)] shadow-xs">
        {/* Left: Tên Bảng Size & Bộ chọn Preset */}
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center bg-[#006139]/10 text-[#006139] border border-[#006139]/20 shadow-xs shrink-0">
              <TableProperties className="w-4 h-4 sm:w-5 sm:h-5 text-[#006139]" />
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="text-xs sm:text-sm font-bold tracking-tight text-[var(--text)] truncate">
                  Studio Bảng Size
                </span>
                <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold bg-[#006139]/10 text-[#006139] border border-[#006139]/20 shrink-0">
                  {currFrame.ratioLabel}
                </span>
              </div>
              <span className="hidden md:block text-[11px] text-[var(--muted)] truncate">
                Tùy biến bảng thông số, mẫu áo & xuất ảnh {currFrame.resolution}
              </span>
            </div>
          </div>

          {/* Chọn Mẫu Preset & Bản Lưu Cá Nhân (Phương án 3) */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 pl-2 sm:pl-3 border-l border-[var(--border)] flex-wrap">
            {/* Preset có sẵn của xưởng */}
            <div className="flex items-center gap-1">
              <span className="hidden xl:inline text-[11px] font-medium text-[var(--muted)] shrink-0">Mẫu:</span>
              <select
                value={activePresetId}
                onChange={(e) => handleSelectPreset(e.target.value)}
                className="text-[11px] sm:text-xs font-semibold px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--text)] focus:ring-2 focus:ring-[#006139] outline-hidden cursor-pointer max-w-[110px] sm:max-w-[145px] truncate"
                title="Chọn mẫu bảng size sẵn có của xưởng"
              >
                {SIZE_CHART_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Nút Thư Viện Bản Lưu Của Tôi */}
            <button
              type="button"
              onClick={() => setIsManageModalOpen(true)}
              className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--surface)] text-[var(--text)] transition-all cursor-pointer shadow-2xs"
              title="Mở thư viện các bảng size bạn đã lưu"
            >
              <FolderOpen className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span className="hidden sm:inline">Bản lưu</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400">
                {savedTemplates.length}
              </span>
            </button>

            {/* Nút Lưu Mẫu Nhanh */}
            <button
              type="button"
              onClick={() => {
                setSaveTemplateName(chartTitle.trim() || 'Bảng size mới')
                setIsSaveModalOpen(true)
              }}
              className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-[#006139] bg-[#006139]/10 hover:bg-[#006139]/20 border border-[#006139]/25 transition-all cursor-pointer shadow-2xs"
              title="Lưu bảng số đo hiện tại vào thư viện mẫu cá nhân"
            >
              <BookmarkPlus className="w-3.5 h-3.5 shrink-0" />
              <span>Lưu mẫu</span>
            </button>

            {/* Huy hiệu tự động lưu */}
            <div
              className="hidden lg:flex items-center gap-1 text-[10px] text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 px-2 py-0.5 rounded-full select-none"
              title="Dữ liệu của bạn luôn được tự động lưu vào trình duyệt sau mỗi thao tác"
            >
              <Check className="w-3 h-3 text-emerald-600" />
              <span>Tự động lưu {lastAutoSavedTime ? `(${lastAutoSavedTime})` : 'bật'}</span>
            </div>
          </div>
        </div>

        {/* Right: Nút Xuất & Thao tác */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Bộ chọn định dạng xuất (PNG / JPG / WebP) */}
          <div
            className="flex items-center gap-0.5 p-0.5 rounded-xl bg-[var(--card)] border border-[var(--border)] text-[10px] sm:text-[10.5px] font-bold"
            title="Chọn định dạng ảnh Bảng Size khi xuất (PNG nét gốc, JPG/WebP nhẹ gửi Zalo)"
          >
            {IMAGE_EXPORT_FORMAT_OPTIONS.map((fmt) => (
              <button
                key={fmt.id}
                type="button"
                onClick={() => setExportFormat(fmt.id)}
                title={fmt.hint}
                className={`px-1.5 sm:px-2 py-1 rounded-lg transition-all cursor-pointer ${
                  exportFormat === fmt.id
                    ? 'bg-[#006139] text-white shadow-2xs'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {fmt.label}
              </button>
            ))}
          </div>

          {/* Nút Tạo Bảng Mới */}
          <button
            type="button"
            onClick={handleNewEmptyChart}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--card)] border border-transparent hover:border-[var(--border)] transition-all cursor-pointer"
            title="Tạo mới bảng thông số (xóa bản nháp hiện tại và bắt đầu lại)"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Tạo mới</span>
          </button>

          {/* NÚT CHÍNH: XUẤT ẢNH THEO KHỔ ĐÃ CHỌN */}
          <button
            type="button"
            onClick={handleExportHD}
            disabled={isExporting}
            className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-bold text-white bg-[#006139] hover:bg-[#004d2d] shadow-md shadow-[#006139]/25 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                <span className="hidden sm:inline">{exportMessage || 'Đang xuất...'}</span>
                <span className="sm:hidden">Đang xuất...</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">
                  XUẤT {exportFormat === 'jpeg' ? 'JPG' : exportFormat === 'webp' ? 'WebP' : 'PNG'}{' '}
                  {currFrame.shortLabel.toUpperCase()}
                </span>
                <span className="sm:hidden">XUẤT</span>
              </>
            )}
          </button>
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
          <TableProperties className="w-3.5 h-3.5" />
          <span>Dữ Liệu & Cài Đặt</span>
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
          <Eye className="w-3.5 h-3.5" />
          <span>Xem Trước Bảng Size (2:1)</span>
        </button>
      </div>

      {/* ─── 2. KHÔNG GIAN LÀM VIỆC STUDIO (CHIA 2 CỘT 45% / 55% TRÊN DESKTOP, TAB TRÊN MOBILE) ─── */}
      <div className="flex-1 flex overflow-hidden">
        {/* ─── CỘT TRÁI: DATA ENTRY & TÙY BIẾN NHẬN DIỆN ─── */}
        <div
          className={cn(
            'w-full lg:w-[45%] border-r border-[var(--border)] flex-col overflow-y-auto p-3.5 sm:p-5 gap-4 sm:gap-5 bg-[var(--surface)] scrollbar-thin',
            mobileTab === 'editor' ? 'flex' : 'hidden lg:flex'
          )}
        >
          {/* CARD 1: BẢNG DỮ LIỆU DATA ENTRY */}
          <div className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)] flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <TableProperties className="w-4 h-4 text-[#006139]" />
                <span className="text-xs font-bold tracking-wide uppercase text-[var(--text)]">
                  Bảng Nhập Liệu Thông Số
                </span>
              </div>

              {/* Nút thêm cột, copy/dán & dòng */}
              <div className="flex items-center gap-1.5 flex-wrap">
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
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-900/50 transition-all cursor-pointer"
                  title="Dán nhiều dòng từ văn bản (Text), Excel hoặc Zalo vào bảng"
                >
                  <ClipboardPaste className="w-3 h-3" />
                  <span>Dán Text</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyAllRows}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[var(--text)] bg-[var(--surface)] hover:bg-slate-200/70 dark:hover:bg-slate-800 border border-[var(--border)] transition-all cursor-pointer"
                  title="Copy toàn bộ các dòng trong bảng (dán được sang Excel hoặc bảng khác)"
                >
                  <Copy className="w-3 h-3" />
                  <span>Copy Bảng</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddingCol(true)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#006139] bg-[#006139]/10 hover:bg-[#006139]/20 transition-all cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Thêm Cột</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddMergedRow}
                  disabled={rows.length >= 12}
                  className={cn(
                    'flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer',
                    rows.length >= 12
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : 'text-amber-800 bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/40 dark:text-amber-200'
                  )}
                  title={rows.length >= 12 ? 'Đã đạt tối đa 12 dòng' : 'Thêm 1 dòng gộp ngang tùy chỉnh (Tối đa 12 dòng khi có gộp)'}
                >
                  <Merge className="w-3 h-3" />
                  <span>Thêm Dòng Gộp</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddRow}
                  disabled={rows.some((r) => r.isMerged) ? rows.length >= 12 : rows.length >= 10}
                  className={cn(
                    'flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer',
                    (rows.some((r) => r.isMerged) ? rows.length >= 12 : rows.length >= 10)
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : 'text-white bg-[#006139] hover:bg-[#004d2d]'
                  )}
                  title={
                    (rows.some((r) => r.isMerged) ? rows.length >= 12 : rows.length >= 10)
                      ? `Đã đạt tối đa ${rows.some((r) => r.isMerged) ? 12 : 10} dòng`
                      : 'Thêm 1 dòng size mới'
                  }
                >
                  <Plus className="w-3 h-3" />
                  <span>Thêm Dòng Size ({rows.length}/{rows.some((r) => r.isMerged) ? 12 : 10})</span>
                </button>
              </div>
            </div>

            {/* Input thêm cột mới khi bấm */}
            {isAddingCol && (
              <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-[var(--border)]">
                <input
                  type="text"
                  placeholder="Nhập tên cột mới (ví dụ: Dài tay, Vòng eo...)"
                  value={newColLabel}
                  onChange={(e) => setNewColLabel(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddColumn()}
                  autoFocus
                  className="flex-1 text-xs px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--text)] outline-hidden focus:ring-1 focus:ring-[#006139]"
                />
                <button
                  type="button"
                  onClick={handleAddColumn}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#006139]"
                >
                  Thêm
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddingCol(false)}
                  className="px-2.5 py-1.5 rounded-lg text-xs text-[var(--muted)] hover:text-[var(--text)]"
                >
                  Hủy
                </button>
              </div>
            )}

            {/* Bảng nhập liệu Spreadsheet tương tác (Tự động co giãn mượt mà, hỗ trợ tối đa 12 dòng khi có gộp) */}
            <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] max-h-[420px] overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-slate-100 dark:bg-slate-800 border-b border-[var(--border)]">
                    <th className="p-1.5 w-7 text-center text-[10px] text-[var(--muted)]">#</th>
                    {columns.map((col) => (
                      <th key={col.id} className="p-1.5 font-bold text-[var(--text)] min-w-[85px]">
                        <div className="flex items-center justify-between gap-1 group">
                          <input
                            type="text"
                            value={col.label}
                            onChange={(e) => handleRenameColumn(col.id, e.target.value)}
                            className="bg-transparent font-bold text-[11px] text-[var(--text)] focus:bg-[var(--card)] px-1 py-0.5 rounded outline-hidden border border-transparent focus:border-[var(--border)] w-full truncate"
                            title="Bấm để đổi tên cột"
                          />
                          {columns.length > 2 && (
                            <button
                              type="button"
                              onClick={() => handleDeleteColumn(col.key)}
                              className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 p-0.5 transition-opacity"
                              title="Xóa cột này"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </th>
                    ))}
                    <th className="p-1.5 min-w-[132px] text-center text-[10px] text-[var(--muted)]">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {rows.map((row, rIdx) => {
                    if (row.isMerged) {
                      return (
                        <tr
                          key={row.id}
                          className="bg-amber-50/50 dark:bg-amber-950/20 hover:bg-amber-100/50 transition-colors"
                        >
                          <td className="p-1 text-center text-[10px] font-semibold text-[var(--muted)] align-middle">
                            {rIdx + 1}
                          </td>
                          <td colSpan={columns.length} className="p-1.5">
                            <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                              <span className="shrink-0 px-1.5 py-0.5 text-[9px] font-bold uppercase rounded bg-amber-200/80 text-amber-900 dark:bg-amber-800 dark:text-amber-100 flex items-center gap-1">
                                <Merge className="w-2.5 h-2.5" />
                                Gộp dòng
                              </span>
                              <input
                                type="text"
                                value={row.mergedText ?? ''}
                                onChange={(e) =>
                                  handleUpdateMergedRow(row.id, 'mergedText', e.target.value)
                                }
                                placeholder="Nhập tiêu đề hoặc ghi chú dòng gộp (VD: PHOM REGULAR FIT, NGOẠI CỠ...)"
                                className="flex-1 min-w-[130px] px-2 py-1 text-xs font-bold rounded border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-[var(--text)] focus:ring-1 focus:ring-[#006139] outline-hidden"
                              />
                              {/* Căn lề */}
                              <div className="flex items-center bg-white dark:bg-slate-900 border border-[var(--border)] rounded p-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateMergedRow(row.id, 'mergedAlign', 'center')}
                                  className={cn(
                                    'p-1 rounded text-[10px] transition-colors',
                                    (row.mergedAlign || 'center') === 'center'
                                      ? 'bg-[#006139] text-white font-bold'
                                      : 'text-slate-400 hover:text-slate-700'
                                  )}
                                  title="Căn giữa nội dung"
                                >
                                  <AlignCenter className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateMergedRow(row.id, 'mergedAlign', 'left')}
                                  className={cn(
                                    'p-1 rounded text-[10px] transition-colors',
                                    row.mergedAlign === 'left'
                                      ? 'bg-[#006139] text-white font-bold'
                                      : 'text-slate-400 hover:text-slate-700'
                                  )}
                                  title="Căn trái nội dung"
                                >
                                  <AlignLeft className="w-3 h-3" />
                                </button>
                              </div>
                              {/* Kiểu hiển thị */}
                              <select
                                value={row.mergedStyle || 'highlight'}
                                onChange={(e) =>
                                  handleUpdateMergedRow(row.id, 'mergedStyle', e.target.value as any)
                                }
                                className="px-1.5 py-1 text-[10px] font-semibold rounded border border-[var(--border)] bg-white dark:bg-slate-900 text-[var(--text)] outline-hidden cursor-pointer shrink-0"
                                title="Kiểu màu hiển thị dòng gộp"
                              >
                                <option value="highlight">Màu chủ đạo</option>
                                <option value="subtle">Xám nhẹ</option>
                                <option value="plain">Nền trắng</option>
                              </select>
                              {/* Tách ô */}
                              <button
                                type="button"
                                onClick={() => handleToggleMergeRow(row.id)}
                                className="flex items-center gap-1 px-1.5 py-1 rounded text-[10px] font-medium text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors shrink-0"
                                title="Tách dòng thành các cột thông số thường"
                              >
                                <Split className="w-3 h-3" />
                                <span>Tách</span>
                              </button>
                            </div>
                          </td>
                          <td className="p-0.5 text-center align-middle">
                            <div className="flex items-center justify-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => handleCopyRow(row)}
                                className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors cursor-pointer"
                                title="Copy nội dung dòng này"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                              {rIdx > 0 && (
                                <button
                                  type="button"
                                  onClick={() => handleMoveRow(rIdx, 'up')}
                                  className="p-1 rounded text-slate-400 hover:text-[var(--text)] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                  title="Di chuyển lên trên"
                                >
                                  <ChevronUp className="w-3 h-3" />
                                </button>
                              )}
                              {rIdx < rows.length - 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleMoveRow(rIdx, 'down')}
                                  className="p-1 rounded text-slate-400 hover:text-[var(--text)] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                  title="Di chuyển xuống dưới"
                                >
                                  <ChevronDown className="w-3 h-3" />
                                </button>
                              )}
                              {rows.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRow(row.id)}
                                  className="p-1 rounded text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                                  title="Xóa dòng này"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    }

                    return (
                      <tr
                        key={row.id}
                        className={rIdx % 2 === 1 ? 'bg-slate-50/50 dark:bg-slate-900/20' : 'bg-[var(--card)]'}
                      >
                        <td className="p-1 text-center text-[10px] font-semibold text-[var(--muted)] align-middle">
                          {rIdx + 1}
                        </td>
                        {columns.map((col, cIdx) => (
                          <td key={col.id} className="p-0.5">
                            <input
                              type="text"
                              data-row={rIdx}
                              data-col={col.key}
                              value={row[col.key] || ''}
                              onChange={(e) => handleCellChange(row.id, col.key, e.target.value)}
                              onPaste={(e) => handleCellPaste(e, rIdx, cIdx)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault()
                                  if (rIdx < rows.length - 1) {
                                    const nextInput = document.querySelector<HTMLInputElement>(
                                      `input[data-row="${rIdx + 1}"][data-col="${col.key}"]`
                                    )
                                    nextInput?.focus()
                                    nextInput?.select()
                                  } else if (rows.length < (rows.some((r) => r.isMerged) ? 12 : 10)) {
                                    handleAddRow()
                                    setTimeout(() => {
                                      const nextInput = document.querySelector<HTMLInputElement>(
                                        `input[data-row="${rIdx + 1}"][data-col="${col.key}"]`
                                      )
                                      nextInput?.focus()
                                      nextInput?.select()
                                    }, 50)
                                  }
                                }
                              }}
                              className={`w-full px-1.5 py-1 h-7 rounded text-[11px] bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800/40 focus:bg-[var(--card)] focus:ring-1 focus:ring-[#006139] outline-hidden border border-transparent focus:border-[#006139]/40 ${
                                col.key === 'size' ? 'font-bold text-[#006139]' : 'text-[var(--text)]'
                              }`}
                            />
                          </td>
                        ))}
                        <td className="p-0.5 text-center align-middle">
                          <div className="flex items-center justify-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => handleCopyRow(row)}
                              className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors cursor-pointer"
                              title="Copy nội dung dòng này"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePasteRowButton(rIdx)}
                              className="p-1 rounded text-slate-400 hover:text-[#006139] hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors cursor-pointer"
                              title="Dán nội dung vào dòng này (từ clipboard hoặc text)"
                            >
                              <ClipboardPaste className="w-3 h-3" />
                            </button>
                            {rIdx > 0 && (
                              <button
                                type="button"
                                onClick={() => handleMoveRow(rIdx, 'up')}
                                className="p-1 rounded text-slate-400 hover:text-[var(--text)] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                title="Di chuyển lên trên"
                              >
                                <ChevronUp className="w-3 h-3" />
                              </button>
                            )}
                            {rIdx < rows.length - 1 && (
                              <button
                                type="button"
                                onClick={() => handleMoveRow(rIdx, 'down')}
                                className="p-1 rounded text-slate-400 hover:text-[var(--text)] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                title="Di chuyển xuống dưới"
                              >
                                <ChevronDown className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleToggleMergeRow(row.id)}
                              className="p-1 rounded text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors"
                              title="Gộp toàn bộ dòng này thành 1 ô tùy chỉnh"
                            >
                              <Merge className="w-3.5 h-3.5" />
                            </button>
                            {rows.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleDeleteRow(row.id)}
                                className="p-1 rounded text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                                title="Xóa dòng size này"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <span className="text-[10px] text-[var(--muted)] italic">
              💡 Mẹo: Bấm vào ô rồi nhấn Ctrl+V để dán 1 hoặc nhiều dòng từ Excel/Text; hoặc dùng nút Copy / Dán ở từng dòng. Phím Enter xuống dòng dưới, phím Tab sang cột kế tiếp.
            </span>
          </div>

          {/* CARD 2: TIÊU ĐỀ & NỘI DUNG GHI CHÚ */}
          <div className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-xs flex flex-col gap-3">
            <div className="flex items-center gap-2 pb-2 border-b border-[var(--border)]">
              <Building2 className="w-4 h-4 text-[#006139]" />
              <span className="text-xs font-bold tracking-wide uppercase text-[var(--text)]">
                Thông Tin Tiêu Đề & Ghi Chú
              </span>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="text-[11px] font-semibold text-[var(--muted)] mb-1 block">
                  Tiêu Đề Chính Bảng Size (Header)
                </label>
                <input
                  type="text"
                  value={chartTitle}
                  onChange={(e) => setChartTitle(e.target.value)}
                  className="w-full text-xs font-bold px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] outline-hidden focus:ring-1 focus:ring-[#006139]"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[var(--muted)] mb-1 block">
                  Ghi Chú Sai Số & Hướng Dẫn Đo
                </label>
                <textarea
                  rows={3}
                  value={chartNotes}
                  onChange={(e) => setChartNotes(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] outline-hidden focus:ring-1 focus:ring-[#006139] leading-relaxed resize-none"
                />
              </div>
            </div>
          </div>

          {/* CARD 3: HÌNH ẢNH SẢN PHẨM TƯỢNG TRƯNG (BÊN PHẢI BẢNG) */}
          <div className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <Shirt className="w-4 h-4 text-[#006139]" />
                <span className="text-xs font-bold tracking-wide uppercase text-[var(--text)]">
                  Hình Ảnh Sản Phẩm (Bên Phải)
                </span>
              </div>
              {productImageSrc && (
                <button
                  type="button"
                  onClick={handleRemoveProductImage}
                  className="text-[10px] font-semibold text-rose-500 hover:text-rose-700 flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  Xóa ảnh
                </button>
              )}
            </div>

            <div className="flex flex-col gap-2.5">
              <BgRemovalModeControl
                value={bgRemovalOptions}
                onChange={setBgRemovalOptions}
                compact
                engineStatus={bgEngineInfo}
              />

              {productImageSrc ? (
                <>
                  <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
                    <div className="w-14 h-16 rounded-lg bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0 shadow-2xs relative overflow-hidden">
                      <img
                        src={productImageSrc}
                        alt="Product Preview"
                        className="max-h-full max-w-full object-contain"
                      />
                      {productCutoutSrc && productViewMode === 'cutout' && (
                        <div className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white" title="Đã tách nền" />
                      )}
                    </div>
                    <div className="flex flex-col min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-[var(--text)] truncate">
                          Ảnh mẫu sản phẩm
                        </span>
                        {productCutoutSrc && (
                          <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-full flex items-center gap-0.5">
                            <Sparkles className="w-2.5 h-2.5 text-emerald-600" />
                            Đã tách nền AI
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-[var(--muted)]">
                        {isRemovingBg
                          ? bgStepText || 'Đang tách nền AI...'
                          : productViewMode === 'cutout' && productCutoutSrc
                          ? 'Đang hiển thị dạng trong suốt'
                          : 'Đang hiển thị ảnh gốc'}
                      </span>
                      <label className="text-[10px] font-bold text-[#006139] hover:underline cursor-pointer mt-1 flex items-center gap-1 w-fit">
                        <Upload className="w-3 h-3" />
                        Đổi ảnh khác
                        <input
                          type="file"
                          accept={ACCEPTED_IMAGE_TYPES}
                          className="hidden"
                          onChange={handleProductImageUpload}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Nhóm nút Chuyển đổi hiển thị & Tách nền AI */}
                  <div className="flex flex-col gap-1.5">
                    {productCutoutSrc && (
                      <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
                        <button
                          type="button"
                          onClick={() => handleToggleProductView('cutout')}
                          className={`py-1.5 px-2 rounded-md text-[10px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                            productViewMode === 'cutout'
                              ? 'bg-[#006139] text-white shadow-xs'
                              : 'text-[var(--muted)] hover:text-[var(--text)]'
                          }`}
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Đã Tách Nền</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleProductView('original')}
                          className={`py-1.5 px-2 rounded-md text-[10px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                            productViewMode === 'original'
                              ? 'bg-[#006139] text-white shadow-xs'
                              : 'text-[var(--muted)] hover:text-[var(--text)]'
                          }`}
                        >
                          <span>Ảnh Gốc</span>
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={handleManualRemoveBg}
                        disabled={isRemovingBg || isUpscalingProduct}
                        className="py-1.5 px-2.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
                      >
                        {isRemovingBg ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                            <span className="truncate">{bgStepText || 'Đang tách nền...'}</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{productCutoutSrc ? 'Tách nền AI lại' : 'Tách Nền AI'}</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleUpscaleProduct2x}
                        disabled={isRemovingBg || isUpscalingProduct}
                        className="py-1.5 px-2.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
                        title="Tăng độ phân giải 2x & làm nét ảnh sản phẩm mờ"
                      >
                        {isUpscalingProduct ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                            <span className="truncate">Đang nét 2x...</span>
                          </>
                        ) : (
                          <>
                            <ZoomIn className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">Làm nét 2x</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <label className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed border-[var(--border)] hover:border-[#006139] bg-[var(--surface)] hover:bg-[#006139]/5 transition-all cursor-pointer text-center">
                  <div className="w-8 h-8 rounded-full bg-[#006139]/10 text-[#006139] flex items-center justify-center">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-[var(--text)]">
                      Bấm để tải ảnh & Tự động tách nền AI
                    </span>
                    <span className="text-[10px] text-[var(--muted)] mt-0.5">
                      Hỗ trợ PNG, JPG, HEIC — Tự động bóc tách phông nền trong suốt
                    </span>
                  </div>
                  <input
                    type="file"
                    accept={ACCEPTED_IMAGE_TYPES}
                    className="hidden"
                    onChange={handleProductImageUpload}
                  />
                </label>
              )}

              {/* Thanh trượt điều chỉnh kích thước khung ảnh sản phẩm */}
              <div className="flex flex-col gap-1.5 p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[11px] font-semibold text-[var(--text)]">
                    Kích thước khung ảnh sản phẩm:
                  </span>
                  <span className="font-bold text-[#006139]">{productFrameWidth}%</span>
                </div>
                <input
                  type="range"
                  min={18}
                  max={32}
                  step={1}
                  value={productFrameWidth}
                  onChange={(e) => setProductFrameWidth(+e.target.value)}
                  className="w-full accent-[#006139] cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-[var(--muted)]">
                  <span>Rất gọn (18%)</span>
                  <span>Vừa vặn (24%)</span>
                  <span>Rộng rãi (32%)</span>
                </div>
              </div>
            </div>
          </div>

          {/* CARD 4: TÙY CHỌN WATERMARK & STYLE */}
          <div className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#006139]" />
                <span className="text-xs font-bold tracking-wide uppercase text-[var(--text)]">
                  Logo Watermark Bản Quyền
                </span>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={watermarkEnabled}
                  onChange={(e) => setWatermarkEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[#006139] rounded"
                />
                <span className="text-xs font-semibold text-[var(--text)]">
                  {watermarkEnabled ? 'Đang bật' : 'Tắt'}
                </span>
              </label>
            </div>

            {watermarkEnabled && (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--muted)]">Độ mờ Watermark phủ trên bảng:</span>
                  <span className="font-bold text-[#006139]">{watermarkOpacity}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={40}
                  value={watermarkOpacity}
                  onChange={(e) => setWatermarkOpacity(+e.target.value)}
                  className="w-full accent-[#006139] cursor-pointer"
                />

                <div className="flex items-center gap-3 mt-1">
                  <img
                    src={watermarkSrc}
                    alt="Logo"
                    className="w-9 h-9 object-contain p-1 rounded-lg border border-[var(--border)] bg-white"
                  />
                  <div className="flex flex-col text-[11px]">
                    <span className="font-semibold text-[var(--text)]">Logo công ty chính thức</span>
                    <span className="text-[10px] text-[var(--muted)]">Mặc định chuẩn Chuỗi Cung Ứng</span>
                  </div>
                </div>
              </div>
            )}

            {/* Kẻ sọc so le (Zebra striping) */}
            <div className="flex items-center justify-between text-xs pt-2 border-t border-[var(--border)]">
              <span className="text-[var(--text)] font-medium">Kẻ sọc so le (Zebra):</span>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isZebra}
                  onChange={(e) => setIsZebra(e.target.checked)}
                  className="w-4 h-4 accent-[#006139] rounded"
                />
                <span className="text-xs font-semibold text-[var(--muted)]">
                  {isZebra ? 'Bật' : 'Tắt'}
                </span>
              </label>
            </div>
          </div>

          {/* CARD 4: HỆ SINH THÁI 4 BRAND & WEBSITE CHÂN TRANG */}
          <div className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#006139]" />
                <span className="text-xs font-bold tracking-wide uppercase text-[var(--text)]">
                  Hệ Sinh Thái 4 Brand & Website
                </span>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ecosystemEnabled}
                  onChange={(e) => setEcosystemEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[#006139] rounded"
                />
                <span className="text-xs font-semibold text-[var(--text)]">
                  {ecosystemEnabled ? 'Hiển thị' : 'Ẩn'}
                </span>
              </label>
            </div>

            {ecosystemEnabled && (
              <div className="flex flex-col gap-3">
                {/* 4 Tab chọn Brand để sửa */}
                <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
                  {brands.map((b, idx) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setActiveBrandTab(idx)}
                      className={`py-2 px-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer flex flex-col items-center gap-1 ${
                        activeBrandTab === idx
                          ? 'bg-[#006139] text-white shadow-xs'
                          : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--card)]'
                      }`}
                    >
                      <div className="h-4.5 w-full flex items-center justify-center">
                        <img
                          src={b.logoUrl || (idx === 0 ? '/chuyengiadongphuc.png' : idx === 1 ? '/cgdp.png' : idx === 2 ? '/adameva.png' : '/piju.png')}
                          alt={`Brand ${idx + 1}`}
                          className="max-h-full max-w-full object-contain filter drop-shadow-xs"
                        />
                      </div>
                      <span className="text-[9.5px] font-semibold truncate">
                        Brand {idx + 1}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Form chi tiết của Brand đang chọn (Đã lược bỏ Tên Thương Hiệu) */}
                <div className="flex flex-col gap-2.5 p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
                  {/* Quản lý Logo Brand (Cố định chuẩn nhận diện) */}
                  <div className="flex items-center justify-between p-2 rounded-lg bg-[var(--card)] border border-[var(--border)]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-16 h-8 bg-white rounded border border-slate-200 p-0.5 flex items-center justify-center shrink-0">
                        <img
                          src={brands[activeBrandTab]?.logoUrl || (activeBrandTab === 0 ? '/chuyengiadongphuc.png' : activeBrandTab === 1 ? '/cgdp.png' : activeBrandTab === 2 ? '/adameva.png' : '/piju.png')}
                          alt={`Logo Brand ${activeBrandTab + 1}`}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <div className="flex flex-col text-[11px] min-w-0">
                        <span className="font-bold text-[var(--text)] truncate">Logo Brand {activeBrandTab + 1}</span>
                        <span className="text-[10px] text-[var(--muted)]">Logo trong suốt chuẩn nhận diện</span>
                      </div>
                    </div>
                  </div>

                  {/* Tùy chỉnh tỉ lệ kích thước logo riêng (Brand 1..4) */}
                  <div className="flex flex-col gap-1.5 p-2 rounded-lg bg-[var(--card)] border border-[var(--border)]">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[var(--text)]">Tỉ lệ kích thước logo riêng:</span>
                      <span className="font-bold text-[#006139]">
                        {Math.round(getBrandScale(brands[activeBrandTab], activeBrandTab) * 100)}%
                        <span className="text-[10px] text-[var(--muted)] font-normal ml-1">
                          ({Math.round(FIXED_FOOTER_LOGO_HEIGHT * getBrandScale(brands[activeBrandTab], activeBrandTab))}px)
                        </span>
                      </span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={140}
                      step={2}
                      value={Math.round(getBrandScale(brands[activeBrandTab], activeBrandTab) * 100)}
                      onChange={(e) => {
                        const newScale = +e.target.value / 100
                        handleBrandChange(activeBrandTab, 'scale', newScale)
                      }}
                      className="w-full accent-[#006139] cursor-pointer"
                    />
                    <div className="flex justify-between text-[9px] text-[var(--muted)]">
                      <span>Nhỏ (50%)</span>
                      <span>Mặc định ({activeBrandTab === 3 ? '78%' : activeBrandTab === 0 ? '105%' : '100%'})</span>
                      <span>Lớn (140%)</span>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-[var(--muted)] mb-1 block">
                      Địa chỉ Website chính thức (Brand {activeBrandTab + 1})
                    </label>
                    <div className="relative flex items-center">
                      <span className="absolute left-2.5 text-xs text-[var(--muted)]">🌐</span>
                      <input
                        type="text"
                        value={brands[activeBrandTab].website}
                        onChange={(e) => handleBrandChange(activeBrandTab, 'website', e.target.value)}
                        className="w-full text-xs pl-8 pr-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--text)] outline-hidden focus:ring-1 focus:ring-[#006139]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-[var(--muted)] mb-1 block">
                      Hotline / Số điện thoại (Brand {activeBrandTab + 1})
                    </label>
                    <div className="relative flex items-center">
                      <span className="absolute left-2.5 text-xs text-[var(--muted)]">📞</span>
                      <input
                        type="text"
                        value={brands[activeBrandTab].hotline}
                        onChange={(e) => handleBrandChange(activeBrandTab, 'hotline', e.target.value)}
                        placeholder="0589 877 799"
                        className="w-full text-xs pl-8 pr-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--text)] outline-hidden focus:ring-1 focus:ring-[#006139]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ─── CỘT PHẢI (55% TRÊN DESKTOP, TAB TRÊN MOBILE): LIVE CANVAS PREVIEW ─── */}
        <div
          className={cn(
            'w-full lg:w-[55%] flex-col items-center justify-start p-3 sm:p-6 bg-slate-900/5 dark:bg-black/30 overflow-y-auto',
            mobileTab === 'preview' ? 'flex' : 'hidden lg:flex'
          )}
        >
          {/* TIÊU ĐỀ KHUNG XEM TRƯỚC */}
          <div className="w-full max-w-4xl flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#006139]" />
              <span className="text-xs font-bold text-[var(--text)] tracking-wider uppercase">
                Khung Xem Trước Trực Quan
              </span>
            </div>
          </div>

          {/* KHUNG CANVAS CHUẨN RESPONSIVE THEO TỈ LỆ KHUNG IN */}
          <div className="w-full max-w-4xl flex justify-center overflow-x-auto pb-2">
            <div className="w-full min-w-[560px] sm:min-w-0 rounded-2xl shadow-xl border border-slate-200 overflow-hidden bg-white">
              <div
                ref={chartPreviewRef}
                className={`w-full ${currFrame.aspectClass} bg-white flex flex-col justify-between overflow-hidden relative select-none transition-all duration-300`}
              >
              {/* Dãy màu nhận diện thương hiệu mỏng tinh tế (3.5px) */}
              <div className="h-[3.5px] w-full shrink-0 flex">
                {COMPANY_LOGO_COLORS.map((color, idx) => (
                  <div key={idx} className="flex-1 h-full" style={{ backgroundColor: color }} />
                ))}
              </div>

            {/* Canvas Header: Block thông tin bên trái, Tiêu đề căn giữa 100% toàn bộ khung, Logo công ty bên phải */}
            <div className="px-5 py-3 sm:py-3.5 flex items-center justify-between gap-4 border-b border-slate-100 shrink-0 bg-white relative">
              {/* Block thông tin công ty (Bên trái) */}
              <div className="flex items-center gap-3.5 z-10">
                <div className="flex flex-col text-left leading-tight text-slate-600 shrink-0">
                  <span className="text-[9px] sm:text-[9.5px] font-bold text-slate-900 tracking-tight uppercase leading-none pb-0.5">
                    CÔNG TY TNHH CHUỖI CUNG ỨNG VN
                  </span>
                  <span className="text-[8px] sm:text-[8.5px]">MST: 0319430529</span>
                  <span className="text-[8px] sm:text-[8.5px]">
                    Địa chỉ: 29 Quách Văn Tuấn, P. Bảy Hiền, TP. Hồ Chí Minh
                  </span>
                  <span className="text-[8px] sm:text-[8.5px]">Số điện thoại: 0937 151 290</span>
                  <span className="text-[8px] sm:text-[8.5px]">Email: info@chuoicungung.vn</span>
                </div>

                <div className="w-px bg-slate-200 shrink-0 self-stretch my-0.5 hidden sm:block" />
              </div>

              {/* Khối Tiêu đề chính Bảng Size: Căn giữa 100% toàn bộ khung hình canvas, tăng khoảng trống trên bảo toàn dấu tiếng Việt */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none px-4 pt-2 sm:pt-2.5">
                <h1
                  style={{ color: themeColor }}
                  className="text-sm sm:text-base md:text-lg lg:text-xl font-black tracking-tight leading-normal uppercase font-heading truncate text-center max-w-[50%] pointer-events-auto py-1.5"
                >
                  {chartTitle}
                </h1>
              </div>

              {/* Logo công ty ngang: Căn giữa theo phương ngang với khung tải ảnh sản phẩm bên dưới */}
              <div
                style={{ width: `${productFrameWidth}%` }}
                className="shrink-0 flex items-center justify-center z-10"
              >
                <img
                  src={MANDATORY_HEADER_LOGO}
                  alt="LOGO CÔNG TY NGANG"
                  style={{ height: `${FIXED_HEADER_LOGO_HEIGHT}px` }}
                  className="max-w-full object-contain drop-shadow-xs"
                />
              </div>
            </div>

            {/* KHU VỰC TRUNG TÂM: BẢNG BÊN TRÁI + HÌNH ẢNH SẢN PHẨM BÊN PHẢI (230PX ĐỒNG BỘ CHUẨN) */}
            <div className="flex-1 px-5 py-1.5 flex items-start justify-between gap-4 min-h-0 relative">
              {/* CỘT TRÁI: BẢNG THÔNG SỐ VÀ GHI CHÚ */}
              <div className="flex-1 flex flex-col justify-start min-w-0 min-h-0">
                {/* Bảng Table: Chiều cao đồng bộ với khung ảnh 230px, không tràn lấn footer */}
                <div
                  className="w-full rounded-xl border border-slate-200 shadow-xs relative overflow-hidden bg-white flex flex-col justify-between shrink-0"
                  style={{ height: `${FIXED_CONTENT_HEIGHT}px` }}
                >
                  {/* LỚP WATERMARK BẢN QUYỀN NẰM LÊN TRÊN LỚP TABLE ENTRY DATA */}
                  {watermarkEnabled && (
                    <div
                      className="absolute inset-0 flex items-center justify-center pointer-events-none z-20"
                      style={{ opacity: watermarkOpacity / 100 }}
                    >
                      <img
                        src={watermarkSrc}
                        alt="Watermark Bản Quyền"
                        className="max-h-[75%] max-w-[65%] object-contain select-none"
                      />
                    </div>
                  )}

                  <table className="w-full h-full text-center border-collapse relative z-10 flex-1">
                    <thead>
                      <tr
                        style={{ backgroundColor: themeColor }}
                        className={cn(
                          'text-white transition-all',
                          rows.length >= 11 ? 'h-5 sm:h-5.5' : rows.length >= 8 ? 'h-6 sm:h-6.5' : 'h-7 sm:h-7.5'
                        )}
                      >
                        {columns.map((col) => (
                          <th
                            key={col.id}
                            className={cn(
                              'font-bold uppercase tracking-wider border-r last:border-r-0 border-white/20 align-middle',
                              rows.length >= 11
                                ? 'py-0 px-0.5 text-[7px] sm:text-[7.5px]'
                                : rows.length >= 8
                                ? 'py-0.5 px-1 text-[8px] sm:text-[8.5px]'
                                : 'py-1 px-1.5 text-[9px] sm:text-[9.5px]'
                            )}
                          >
                            {col.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-800">
                      {rows.map((row, rIdx) => {
                        if (row.isMerged) {
                          const alignClass =
                            row.mergedAlign === 'left'
                              ? 'text-left pl-3 sm:pl-4'
                              : row.mergedAlign === 'right'
                              ? 'text-right pr-3 sm:pr-4'
                              : 'text-center'

                          let bgStyle: React.CSSProperties = {}
                          let textClass = 'font-bold uppercase tracking-wider'

                          if (row.mergedStyle === 'subtle') {
                            textClass += ' text-slate-700 bg-slate-100/90'
                          } else if (row.mergedStyle === 'plain') {
                            textClass += ' text-slate-900 bg-white'
                          } else {
                            // 'highlight' (màu chủ đạo)
                            bgStyle = { backgroundColor: `${themeColor}18`, color: themeColor }
                            textClass += ' font-black'
                          }

                          return (
                            <tr key={row.id} className="transition-colors border-b border-slate-200">
                              <td
                                colSpan={columns.length}
                                style={bgStyle}
                                className={cn(
                                  'align-middle transition-all',
                                  alignClass,
                                  textClass,
                                  rows.length >= 11
                                    ? 'py-0 px-1.5 text-[7px] sm:text-[7.5px] leading-none'
                                    : rows.length >= 8
                                    ? 'py-0.5 px-2 text-[8px] sm:text-[9px] leading-tight'
                                    : 'py-1 sm:py-1.5 px-2.5 text-[9.5px] sm:text-[10.5px]'
                                )}
                              >
                                {row.mergedText || '---'}
                              </td>
                            </tr>
                          )
                        }

                        return (
                          <tr
                            key={row.id}
                            className={`${isZebra && rIdx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'} transition-colors`}
                          >
                            {columns.map((col, cIdx) => (
                              <td
                                key={col.id}
                                className={cn(
                                  'border-r last:border-r-0 border-slate-100 align-middle',
                                  rows.length >= 11
                                    ? 'py-0 px-0.5 text-[7px] sm:text-[7.5px] leading-none'
                                    : rows.length >= 8
                                    ? 'py-0 px-0.5 text-[8px] sm:text-[8.5px] leading-tight'
                                    : 'py-0.5 sm:py-1 px-1 text-[9.5px] sm:text-[10px]',
                                  cIdx === 0 || col.key === 'size'
                                    ? 'font-black text-slate-900'
                                    : 'font-medium'
                                )}
                              >
                                {row[col.key] || '-'}
                              </td>
                            ))}
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Ghi chú sai số nhỏ dưới bảng: Xổ dọc từng dòng riêng biệt, nới rộng khoảng cách thoáng với bảng */}
                <div
                  className={cn(
                    'text-[7.5px] sm:text-[8px] text-slate-500 leading-normal flex flex-col items-start gap-1 pl-1 shrink-0',
                    rows.length >= 11 ? 'mt-2' : 'mt-2.5 sm:mt-3'
                  )}
                >
                  {chartNotes.split('\n').filter(Boolean).map((line, idx) => (
                    <span key={idx} className="block text-left truncate max-w-full">
                      {line.replace(/^[•·-]\s*/, '').trim()}
                    </span>
                  ))}
                </div>
              </div>

              {/* CỘT PHẢI: HÌNH ẢNH SẢN PHẨM TƯỢNG TRƯNG (GỌN GÀNG, ĐỒNG BỘ ĐỘ CAO 230PX VỚI BẢNG) */}
              <div
                style={{ width: `${productFrameWidth}%` }}
                className="shrink-0 flex flex-col items-center justify-start min-w-0 min-h-0"
              >
                <div
                  className="w-full rounded-xl border border-slate-200/90 bg-slate-50/70 p-2 flex flex-col items-center justify-center relative overflow-hidden group shadow-2xs shrink-0"
                  style={{ height: `${FIXED_CONTENT_HEIGHT}px` }}
                >
                  {/* Trạng thái AI đang bóc tách phông nền */}
                  {isRemovingBg && (
                    <div className="absolute inset-0 bg-white/92 backdrop-blur-2xs flex flex-col items-center justify-center p-3 text-center gap-2 z-30 export-exclude">
                      <div className="w-9 h-9 rounded-full bg-emerald-50 text-[#006139] border border-emerald-200 flex items-center justify-center shadow-xs">
                        <Sparkles className="w-5 h-5 animate-spin text-[#006139]" />
                      </div>
                      <div className="flex flex-col items-center max-w-[90%]">
                        <span className="text-[10px] font-bold text-slate-800 leading-tight">
                          {bgStepText || 'Đang tách nền AI...'}
                        </span>
                        <span className="text-[8.5px] text-slate-400 mt-0.5">
                          Tạo hình ảnh mẫu áo trong suốt
                        </span>
                      </div>
                      <div className="w-3/4 max-w-[120px] h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#006139] transition-all duration-300"
                          style={{ width: `${loadingPercent}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {productImageSrc ? (
                    <>
                      <img
                        src={productImageSrc}
                        alt="Hình ảnh sản phẩm"
                        className="w-full h-full object-contain filter drop-shadow-md transition-transform duration-300 group-hover:scale-105"
                      />
                      {/* Lớp overlay nút đổi ảnh & tách nền khi hover */}
                      <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-1.5 text-white transition-opacity backdrop-blur-2xs export-exclude p-2">
                        <label className="flex items-center gap-1 text-[10px] font-bold py-1 px-2.5 rounded-lg bg-white/20 hover:bg-white/30 cursor-pointer transition-colors">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Đổi ảnh</span>
                          <input
                            type="file"
                            accept={ACCEPTED_IMAGE_TYPES}
                            className="hidden export-exclude"
                            onChange={handleProductImageUpload}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={handleManualRemoveBg}
                          disabled={isRemovingBg || isUpscalingProduct}
                          className="flex items-center gap-1 text-[10px] font-bold py-1 px-2.5 rounded-lg bg-[#006139] hover:bg-[#004e2e] text-white cursor-pointer transition-colors disabled:opacity-60"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{productCutoutSrc ? 'Tách nền lại' : 'Tách nền AI'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleUpscaleProduct2x}
                          disabled={isRemovingBg || isUpscalingProduct}
                          className="flex items-center gap-1 text-[10px] font-bold py-1 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white cursor-pointer transition-colors disabled:opacity-60"
                        >
                          <ZoomIn className="w-3.5 h-3.5" />
                          <span>{isUpscalingProduct ? 'Đang nét...' : 'Làm nét 2x'}</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <label className="w-full h-full flex flex-col items-center justify-center gap-1.5 cursor-pointer p-3 text-center border-2 border-dashed border-slate-300 hover:border-[#006139] rounded-lg transition-colors">
                      <div className="w-9 h-9 rounded-full bg-emerald-50 text-[#006139] flex items-center justify-center shadow-xs">
                        <Shirt className="w-5 h-5" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[11px] font-bold text-slate-800">
                          Tải ảnh & Tách nền AI
                        </span>
                        <span className="text-[9px] text-slate-400 mt-0.5">
                          Tự động bóc tách phông nền trong suốt
                        </span>
                      </div>
                      <input
                        type="file"
                        accept={ACCEPTED_IMAGE_TYPES}
                        className="hidden export-exclude"
                        onChange={handleProductImageUpload}
                      />
                    </label>
                  )}
                </div>
              </div>
            </div>

            {/* DẢI 4 BRAND & 4 WEBSITE (HỆ SINH THÁI) CHÂN TRANG - ĐA DẠNG BỐ CỤC (XẾP DỌC / DÀN NGANG) */}
            {ecosystemEnabled && (
              <div className="w-full grid grid-cols-4 items-center px-4 py-2 bg-transparent border-t border-slate-100 gap-2 shrink-0">
                {brands.map((b, idx) => (
                  <div
                    key={b.id}
                    className={`flex ${
                      footerLayout === 'stacked'
                        ? 'flex-col items-center justify-center text-center gap-1'
                        : 'items-center justify-center gap-1.5'
                    } min-w-0 overflow-hidden`}
                  >
                    {/* Logo: Giữ đúng định dạng tỉ lệ hình ảnh logo gốc */}
                    <div className="flex items-center justify-center shrink-0">
                      <img
                        src={
                          b.logoUrl ||
                          (idx === 0
                            ? '/chuyengiadongphuc.png'
                            : idx === 1
                            ? '/cgdp.png'
                            : idx === 2
                            ? '/adameva.png'
                            : '/piju.png')
                        }
                        alt={`Brand ${idx + 1}`}
                        style={{ height: `${Math.round(FIXED_FOOTER_LOGO_HEIGHT * getBrandScale(b, idx))}px` }}
                        className={`w-auto ${
                          footerLayout === 'stacked'
                            ? 'max-w-[75px] sm:max-w-[90px]'
                            : 'max-w-[50px] sm:max-w-[62px]'
                        } object-contain filter drop-shadow-xs shrink-0`}
                      />
                    </div>

                    {/* Căn chỉnh nội dung Website & Hotline (Đã bỏ icon và bỏ chữ Zalo:) */}
                    <div
                      className={`flex flex-col justify-center min-w-0 leading-tight overflow-hidden ${
                        footerLayout === 'stacked' ? 'items-center text-center' : 'items-start text-left'
                      }`}
                    >
                      <div
                        className={`min-w-0 w-full truncate ${
                          footerLayout === 'stacked' ? 'text-center' : 'text-left'
                        }`}
                      >
                        <span
                          className="text-[7.5px] sm:text-[8px] font-bold tracking-tight block truncate"
                          style={{ color: themeColor }}
                          title={b.website}
                        >
                          {b.website}
                        </span>
                      </div>
                      <div
                        className={`min-w-0 w-full truncate text-slate-600 mt-0.5 ${
                          footerLayout === 'stacked' ? 'text-center' : 'text-left'
                        }`}
                      >
                        <span
                          className="text-[7px] sm:text-[7.5px] font-medium block truncate"
                          title={b.hotline.replace(/^Zalo:\s*/i, '').trim()}
                        >
                          {b.hotline.replace(/^Zalo:\s*/i, '').trim()}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            </div>
          </div>
        </div>
        </div>
      </div>
      {/* ─── MODAL 1: LƯU BẢN MẪU (PHƯƠNG ÁN 3) ─── */}
      {isSaveModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-[var(--card)] border border-[var(--border)] rounded-2xl shadow-2xl p-5 flex flex-col gap-4 text-[var(--text)]">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#006139]/10 text-[#006139] flex items-center justify-center">
                  <BookmarkPlus className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold">Lưu Bảng Size Thành Bản Mẫu</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSaveModalOpen(false)}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="text-[11px] font-semibold text-[var(--muted)] mb-1 block">
                  Tên bản mẫu (để gợi nhớ khi cần nạp lại):
                </label>
                <input
                  type="text"
                  value={saveTemplateName}
                  onChange={(e) => setSaveTemplateName(e.target.value)}
                  placeholder="Ví dụ: BẢNG SIZE ÁO DÀI NỮ..."
                  autoFocus
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveTemplate()}
                  className="w-full text-xs font-semibold px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] outline-hidden focus:ring-2 focus:ring-[#006139]"
                />
              </div>

              {/* Thông tin tóm tắt */}
              <div className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex flex-col gap-1.5 text-xs text-[var(--muted)]">
                <div className="flex justify-between">
                  <span>Tiêu đề hiển thị:</span>
                  <span className="font-bold text-[var(--text)] truncate max-w-[200px]">
                    {chartTitle.trim() || '(Chưa đặt)'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Số dòng size:</span>
                  <span className="font-semibold text-[var(--text)]">{rows.length} dòng</span>
                </div>
                <div className="flex justify-between">
                  <span>Số cột đo:</span>
                  <span className="font-semibold text-[var(--text)]">{columns.length} cột</span>
                </div>
                <div className="flex justify-between">
                  <span>Ảnh sản phẩm:</span>
                  <span className="font-semibold text-[var(--text)]">
                    {productImageSrc ? 'Đã đính kèm ảnh' : 'Chưa có ảnh'}
                  </span>
                </div>
              </div>

              {/* Báo hiệu bản đang mở để người dùng chọn ghi đè hay tạo bản mới */}
              {activeSavedTemplateId && (
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2">
                  <span className="truncate">
                    Đang mở: <b>{savedTemplates.find((t) => t.id === activeSavedTemplateId)?.name || 'Bản lưu hiện tại'}</b>
                  </span>
                  <span className="text-[10px] text-amber-700 dark:text-amber-300 font-medium shrink-0">
                    (Chọn "Lưu thành mẫu mới" để tạo bản độc lập)
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)] flex-wrap">
              <button
                type="button"
                onClick={() => setIsSaveModalOpen(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-medium text-[var(--muted)] hover:text-[var(--text)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                Hủy
              </button>
              {activeSavedTemplateId && (
                <button
                  type="button"
                  onClick={() => handleSaveTemplate(activeSavedTemplateId)}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-amber-700 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 transition-all cursor-pointer"
                  title="Cập nhật đè lên bản mẫu đang mở này"
                >
                  Cập nhật bản hiện tại
                </button>
              )}
              <button
                type="button"
                onClick={() => handleSaveTemplate()}
                className="px-4 py-1.5 rounded-xl text-xs font-bold text-white bg-[#006139] hover:bg-[#004d2d] shadow-sm shadow-[#006139]/20 transition-all cursor-pointer"
                title="Lưu thành một bản mẫu hoàn toàn mới riêng biệt, không bao giờ ghi đè lên các bản cũ"
              >
                Lưu thành mẫu mới
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL 2: THƯ VIỆN BẢN MẪU ĐÃ LƯU (PHƯƠNG ÁN 3) ─── */}
      {isManageModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-2xl bg-[var(--card)] border border-[var(--border)] rounded-2xl shadow-2xl p-5 sm:p-6 flex flex-col gap-4 max-h-[85vh] text-[var(--text)]">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                  <FolderOpen className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">Thư Viện Bản Mẫu Bảng Size</h3>
                  <span className="text-[11px] text-[var(--muted)]">
                    Bạn đang có {savedTemplates.length} bản mẫu độc lập được lưu trên trình duyệt này
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsManageModalOpen(false)}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Danh sách bản mẫu (Đảm bảo mỗi bản mẫu là 1 card độc lập, có khoảng cách rõ ràng, không co rút hay chồng đè) */}
            <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-2.5 min-h-[160px] max-h-[460px]">
              {savedTemplates.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center gap-2">
                  <Layers className="w-10 h-10 text-[var(--muted)] opacity-40" />
                  <span className="text-xs font-semibold text-[var(--text)]">
                    Chưa có bản mẫu nào được lưu
                  </span>
                  <span className="text-[11px] text-[var(--muted)] max-w-sm">
                    Sau khi tùy biến các thông số bảng size và tiêu đề, hãy bấm nút <b>"Lưu mẫu"</b> để lưu trữ và nạp lại bất cứ lúc nào!
                  </span>
                </div>
              ) : (
                savedTemplates.map((item) => {
                  const isActive = item.id === activeSavedTemplateId
                  const dateText = new Date(item.updatedAt).toLocaleString('vi-VN', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                  return (
                    <div
                      key={item.id}
                      className={cn(
                        'p-3 sm:p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 shrink-0 shadow-2xs',
                        isActive
                          ? 'border-[#006139] bg-[#006139]/5 ring-1 ring-[#006139]/20'
                          : 'border-[var(--border)] bg-[var(--surface)] hover:border-[#006139]/40'
                      )}
                    >
                      <div className="flex flex-col min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs sm:text-sm font-bold text-[var(--text)] truncate">
                            {item.name}
                          </span>
                          {isActive && (
                            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-[#006139] text-white shrink-0">
                              Đang mở
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-[10px] text-[var(--muted)] mt-1 flex-wrap">
                          <span>Cập nhật: {dateText}</span>
                          <span>•</span>
                          <span>{item.rows?.length || 0} dòng size</span>
                          <span>•</span>
                          <span>{item.columns?.length || 0} cột thông số</span>
                          {item.productImageSrc && (
                            <>
                              <span>•</span>
                              <span className="text-emerald-600 font-medium">Có ảnh mẫu</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleLoadSavedTemplate(item)}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#006139] hover:bg-[#004d2d] transition-all cursor-pointer shadow-2xs"
                        >
                          Nạp mẫu
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSavedTemplate(item.id, item.name)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                          title="Xóa bản mẫu này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {/* Footer hành động: Sao lưu / Phục hồi JSON */}
            <div className="flex items-center justify-between pt-3 border-t border-[var(--border)] flex-wrap gap-2 text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportBackupJSON}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--card)] text-[var(--text)] font-semibold transition-all cursor-pointer"
                  title="Tải toàn bộ bản mẫu về máy tính dưới dạng file JSON"
                >
                  <FileDown className="w-3.5 h-3.5 text-blue-600" />
                  <span>Xuất file JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--card)] text-[var(--text)] font-semibold transition-all cursor-pointer"
                  title="Nạp lại các bản mẫu đã xuất từ file JSON"
                >
                  <FileUp className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Nhập file JSON</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsManageModalOpen(false)}
                className="px-4 py-1.5 rounded-xl font-bold text-[var(--text)] bg-[var(--surface)] hover:bg-[var(--border)] transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden file input cho Import JSON */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={handleImportBackupJSON}
      />

      {/* ─── MODAL 3: DÁN NỘI DUNG THEO DÒNG TỪ TEXT / EXCEL ─── */}
      <PasteRowsModal
        isOpen={pasteModalState.isOpen}
        onClose={() => setPasteModalState((prev) => ({ ...prev, isOpen: false }))}
        columnLabels={columns.map((c) => c.label)}
        currentRowCount={rows.length}
        maxRows={rows.some((r) => r.isMerged) ? 12 : 10}
        initialMode={pasteModalState.mode}
        initialStartRow={pasteModalState.startRow}
        initialText={pasteModalState.initialText}
        onApply={handleApplyPasteModal}
      />

      {/* ─── TOAST NOTIFICATION ─── */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-60 bg-slate-900/95 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 border border-slate-700 backdrop-blur-xs animate-in fade-in slide-in-from-bottom-3 duration-200">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  )
}

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import {
  Palette,
  Download,
  Copy,
  Upload,
  Sparkles,
  Check,
  Plus,
  Pipette,
  RotateCcw,
  Loader2,
  Trash2,
  Image as ImageIcon,
  Layers,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ACCEPTED_IMAGE_TYPES, prepareImageFileForUpload } from '@/lib/imageFileUtils'
import { removeBackgroundWithApi } from '@/lib/bgRemoval'
import {
  IMAGE_EXPORT_FORMAT_OPTIONS,
  exportCanvasToBlob,
  upscaleImage2x,
  type ImageExportFormat,
} from '@/lib/imageUpscale'
import {
  FABRIC_COLOR_PALETTE,
  buildMockupBufferFromImage,
  renderColorizedShirtToCanvas,
  rgbToHex,
  type CachedMockupBuffer,
  type ColorizeOptions,
  type FabricColorSwatch,
  type PlacketStyle,
  type ShirtColorZone,
  type ShirtZoneColors,
  type StripeStyle,
  type StripeTarget,
  type TrimCollarShape,
  type TrimTextureMode,
} from '@/lib/shirtColorizer'
import {
  FABRIC_MATERIAL_CATALOG,
  isFabricForProductCategory,
  type FabricMaterialItem,
  type FabricMaterialSwatch,
} from './mockup-color/fabricCatalog'
import { FabricMaterialPaletteCard } from './mockup-color/FabricMaterialPaletteCard'
import {
  DEFAULT_PRODUCT_CATEGORIES,
  SHIRT_MOCKUP_CATALOG,
  type CapBuckleStyle,
  type CapMeshStyle,
  type CapPanelStyle,
  type ShirtMockupItem,
  type ShirtSide,
  type ShirtViewMode,
} from './mockup-color/mockupCatalog'
import { ProductCatalogCard } from './mockup-color/ProductCatalogCard'
import {
  ShirtSideStage,
  type LogoResizeHandle,
  type SideLogoConfig,
} from './mockup-color/ShirtSideStage'

const CUSTOM_COLORS_STORAGE_KEY = 'mockup_custom_fabric_colors_v1'
const SWATCH_OVERRIDES_STORAGE_KEY = 'mockup_fabric_swatch_overrides_v1'
const FABRIC_ADDED_SWATCHES_STORAGE_KEY = 'mockup_fabric_added_swatches_v1'
const FABRIC_SWATCH_META_STORAGE_KEY = 'mockup_fabric_swatch_meta_v1'
const DEFAULT_COMPANY_LOGO = '/logo_company_vertical.png'

type PreviewBackdrop = 'checker' | 'white' | 'slate'

export default function MockupColorPage() {
  // ─── DANH MỤC & THƯ VIỆN PHÔI SẢN PHẨM (CẤU HÌNH SẴN TRONG CODE) ───
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>('all')
  const [selectedMockupId, setSelectedMockupId] = useState<string>(SHIRT_MOCKUP_CATALOG[0].id)
  const activeMockup =
    SHIRT_MOCKUP_CATALOG.find((m) => m.id === selectedMockupId) || SHIRT_MOCKUP_CATALOG[0]
  const activeCategory = useMemo(
    () => DEFAULT_PRODUCT_CATEGORIES.find((c) => c.id === activeMockup.categoryId) || null,
    [activeMockup.categoryId]
  )
  const isGarmentMockup = Boolean(
    activeMockup.isGarment ?? activeCategory?.isGarmentCategory ?? activeMockup.categoryId === 'ao'
  )

  const [mockupLoadError, setMockupLoadError] = useState<string | null>(null)
  const [isMockupReady, setIsMockupReady] = useState<boolean>(false)

  // ─── MÀU SẮC & BẢNG MÀU VẢI (HỖ TRỢ 1 MÀU HOẶC PHỐI THÂN / TAY / BO TAY / CỔ / SỌC) ───
  const [selectedHex, setSelectedHex] = useState<string>('#006139')
  const [hexInput, setHexInput] = useState<string>('#006139')
  const [activeZone, setActiveZone] = useState<ShirtColorZone>('body')
  const [zoneColors, setZoneColors] = useState<ShirtZoneColors>(() => ({
    body: '#F8FAFC',
    collar: '#006139',
    sleeves: '#F8FAFC',
    cuffs: '#006139',
    stripe: '#F8FAFC',
    stripe2: '#FACC15',
    placket: '#006139',
    ...SHIRT_MOCKUP_CATALOG[0]?.defaultZoneColors,
  }))
  const [stripeStyle, setStripeStyle] = useState<StripeStyle>('none')
  const [stripeTarget, setStripeTarget] = useState<StripeTarget>('both')
  const [placketStyle, setPlacketStyle] = useState<PlacketStyle>('none')
  const [trimMode, setTrimMode] = useState<TrimTextureMode>(
    SHIRT_MOCKUP_CATALOG[0]?.defaultTrimMode || 'same_fabric'
  )
  const [sideSlit, setSideSlit] = useState<boolean>(false)
  const [capPanels, setCapPanels] = useState<CapPanelStyle>('5_mui')
  const [capMesh, setCapMesh] = useState<CapMeshStyle>('vai_tron')
  const [capBuckle, setCapBuckle] = useState<CapBuckleStyle>('khoa_dan')
  const activeCapVariantKey = `${capPanels}_${capMesh}`
  const activeCapVariantBackKey = `${capPanels}_${capMesh}_${capBuckle}`
  const activeCapVariant = activeMockup.isCap
    ? activeMockup.capVariants?.[activeCapVariantBackKey] ||
      activeMockup.capVariants?.[activeCapVariantKey] ||
      activeMockup.capVariants?.[`5_mui_${capMesh}`] ||
      null
    : null
  const resolvedFrontImageUrl = activeCapVariant?.imageUrl || activeMockup.imageUrl
  const resolvedFrontZoneMaskUrl = activeCapVariant?.zoneMaskUrl || activeMockup.zoneMaskUrl
  const resolvedBackImageUrl = activeCapVariant?.backImageUrl || activeMockup.backImageUrl
  const resolvedBackZoneMaskUrl = activeCapVariant?.backZoneMaskUrl || activeMockup.backZoneMaskUrl
  const isZoneMode = Boolean(activeMockup.supportsZones && resolvedFrontZoneMaskUrl)
  const hasCuffsZone = isZoneMode && activeMockup.supportsCuffs !== false
  const hasCollarZone = isZoneMode && activeMockup.supportsCollar !== false
  const effectiveHex = isZoneMode ? zoneColors[activeZone] || zoneColors.collar : selectedHex
  const [customSwatches, setCustomSwatches] = useState<FabricColorSwatch[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_COLORS_STORAGE_KEY)
      const parsed = raw ? JSON.parse(raw) : []
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  })

  // Hút màu từ ảnh bảng màu vải
  const [swatchImageUrl, setSwatchImageUrl] = useState<string | null>(null)
  const swatchCanvasRef = useRef<HTMLCanvasElement>(null)

  // ─── CHẤT LIỆU VẢI & BẢNG MÀU XƯỞNG ───
  const [paletteSourceMode, setPaletteSourceMode] = useState<'fabric' | 'custom'>('fabric')
  const [selectedFabricId, setSelectedFabricId] = useState<string>('ca_sau_4c_6535')
  const [selectedSwatchId, setSelectedSwatchId] = useState<string | null>(null)
  const [swatchOverrides, setSwatchOverrides] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem(SWATCH_OVERRIDES_STORAGE_KEY)
      const parsed = raw ? JSON.parse(raw) : {}
      return parsed && typeof parsed === 'object' ? parsed : {}
    } catch {
      return {}
    }
  })
  const [addedSwatchesByFabric, setAddedSwatchesByFabric] = useState<
    Record<string, FabricMaterialSwatch[]>
  >(() => {
    try {
      const raw = localStorage.getItem(FABRIC_ADDED_SWATCHES_STORAGE_KEY)
      const parsed = raw ? JSON.parse(raw) : {}
      return parsed && typeof parsed === 'object' ? parsed : {}
    } catch {
      return {}
    }
  })
  const [swatchMetaOverrides, setSwatchMetaOverrides] = useState<
    Record<string, { code?: string; name?: string }>
  >(() => {
    try {
      const raw = localStorage.getItem(FABRIC_SWATCH_META_STORAGE_KEY)
      const parsed = raw ? JSON.parse(raw) : {}
      return parsed && typeof parsed === 'object' ? parsed : {}
    } catch {
      return {}
    }
  })

  const enrichedFabricCatalog = useMemo(() => {
    return FABRIC_MATERIAL_CATALOG.map((fab) => {
      if (fab.paletteLocked) return fab
      const extraSwatches = addedSwatchesByFabric[fab.id] || []
      const hasMetaEdits =
        extraSwatches.length > 0 ||
        fab.swatches.some((sw) => Boolean(swatchMetaOverrides[sw.id]))
      if (!hasMetaEdits) return fab

      const mapSwatchMeta = (sw: FabricMaterialSwatch): FabricMaterialSwatch => {
        const meta = swatchMetaOverrides[sw.id]
        if (!meta) return sw
        return {
          ...sw,
          code: meta.code !== undefined ? meta.code : sw.code,
          name: meta.name !== undefined ? meta.name : sw.name,
        }
      }

      return {
        ...fab,
        swatches: [
          ...fab.swatches.map(mapSwatchMeta),
          ...extraSwatches.map(mapSwatchMeta),
        ],
      }
    })
  }, [addedSwatchesByFabric, swatchMetaOverrides])

  const scopedFabricCatalog = useMemo(
    () => enrichedFabricCatalog.filter((f) => isFabricForProductCategory(f, activeMockup.categoryId)),
    [enrichedFabricCatalog, activeMockup.categoryId]
  )

  const selectedFabric = useMemo(
    () => scopedFabricCatalog.find((f) => f.id === selectedFabricId) || scopedFabricCatalog[0] || null,
    [scopedFabricCatalog, selectedFabricId]
  )
  const isSeamlessHem = !activeMockup.hemMaskUrl || selectedFabric?.group === 'Thun Mè'

  // ─── TINH CHỈNH NẾP VẢI & VÂN CHẤT LIỆU (CẤU HÌNH TRONG CODE, KHÔNG HIỆN TRÊN GIAO DIỆN) ───
  const [fabricTextureStrength, setFabricTextureStrength] = useState<number>(
    () => scopedFabricCatalog[0]?.defaultWeaveStrength ?? 0.8
  )
  const shadingStrength = 1.05
  const brightnessOffset = 0

  // ─── MẶT XEM 3D (TRƯỚC / SAU / 2 MẶT) & LOGO ĐỘC LẬP TỪNG MẶT ───
  const hasBackView = Boolean(activeMockup.backImageUrl)
  const [activeViewMode, setActiveViewMode] = useState<ShirtViewMode>('front')
  const [activeEditSide, setActiveEditSide] = useState<ShirtSide>('front')
  const [logosBySide, setLogosBySide] = useState<Record<ShirtSide, SideLogoConfig>>(() => ({
    front: {
      src: null,
      rawFile: null,
      pos: activeMockup.defaultLogoPos || { x: 50, y: 40 },
      size: activeMockup.defaultLogoSize || 18,
      opacity: 100,
    },
    back: {
      src: null,
      rawFile: null,
      pos: activeMockup.defaultBackLogoPos || { x: 50, y: 36 },
      size: activeMockup.defaultBackLogoSize || 22,
      opacity: 100,
    },
  }))
  const currentLogo = logosBySide[activeEditSide]

  const [isLogoRemovingBg, setIsLogoRemovingBg] = useState<boolean>(false)
  const [isLogoUpscaling, setIsLogoUpscaling] = useState<boolean>(false)
  const [autoRemoveLogoBg, setAutoRemoveLogoBg] = useState<boolean>(false)
  const [isLogoSelected, setIsLogoSelected] = useState<boolean>(false)
  const [isDraggingLogo, setIsDraggingLogo] = useState<boolean>(false)
  const [snapCenterGuide, setSnapCenterGuide] = useState<boolean>(false)
  const dragStartRef = useRef<{ startX: number; startY: number; initX: number; initY: number }>({
    startX: 0,
    startY: 0,
    initX: 50,
    initY: 40,
  })
  const [logoResizeState, setLogoResizeState] = useState<{
    active: boolean
    handle: LogoResizeHandle | null
    startX: number
    startY: number
    initSize: number
  }>({
    active: false,
    handle: null,
    startX: 0,
    startY: 0,
    initSize: 18,
  })

  // ─── PREVIEW & EXPORT STATE ───
  const [previewBackdrop, setPreviewBackdrop] = useState<PreviewBackdrop>('checker')
  const [previewZoom, setPreviewZoom] = useState<number>(1)
  const [previewPan, setPreviewPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [isPanningPreview, setIsPanningPreview] = useState<boolean>(false)
  const panStartRef = useRef<{ startX: number; startY: number; initX: number; initY: number }>({
    startX: 0,
    startY: 0,
    initX: 0,
    initY: 0,
  })
  const didPanRef = useRef<boolean>(false)
  const [exportFormat, setExportFormat] = useState<ImageExportFormat>('png')
  const [mobileTab, setMobileTab] = useState<'controls' | 'preview'>('controls')
  const [isExporting, setIsExporting] = useState<boolean>(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const frontCanvasRef = useRef<HTMLCanvasElement>(null)
  const backCanvasRef = useRef<HTMLCanvasElement>(null)
  const previewBoxRef = useRef<HTMLDivElement>(null)
  const frontBufferRef = useRef<CachedMockupBuffer | null>(null)
  const backBufferRef = useRef<CachedMockupBuffer | null>(null)
  const customBlobUrlsRef = useRef<string[]>([])
  const swatchImageUploadRef = useRef<HTMLInputElement>(null)
  const logoUploadRef = useRef<HTMLInputElement>(null)
  const card1Ref = useRef<HTMLDivElement>(null)
  const card2Ref = useRef<HTMLDivElement>(null)
  const logoCardRef = useRef<HTMLDivElement>(null)

  const updateSideLogo = useCallback(
    (side: ShirtSide, updater: (prev: SideLogoConfig) => SideLogoConfig) => {
      setLogosBySide((prev) => ({
        ...prev,
        [side]: updater(prev[side]),
      }))
    },
    []
  )

  const selectEditSide = useCallback((side: ShirtSide) => {
    setActiveEditSide(side)
    setActiveViewMode((prevMode) => (prevMode === 'both' ? 'both' : side))
  }, [])

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg)
    const t = setTimeout(() => setToastMessage(null), 2800)
    return () => clearTimeout(t)
  }, [])

  // Giải phóng blob URL khi unmount
  useEffect(() => {
    return () => {
      customBlobUrlsRef.current.forEach((u) => URL.revokeObjectURL(u))
    }
  }, [])

  // Lưu màu tùy chỉnh vào localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_COLORS_STORAGE_KEY, JSON.stringify(customSwatches))
    } catch {
      // Bỏ qua nếu localStorage bị giới hạn
    }
  }, [customSwatches])

  // Lưu các mã màu xưởng được người dùng tinh chỉnh lại theo mẫu vải thật
  useEffect(() => {
    try {
      localStorage.setItem(SWATCH_OVERRIDES_STORAGE_KEY, JSON.stringify(swatchOverrides))
    } catch {
      // Bỏ qua nếu localStorage bị giới hạn
    }
  }, [swatchOverrides])

  // Lưu các ô mã màu mới thêm và tên/mã chỉnh sửa theo từng chất liệu
  useEffect(() => {
    try {
      localStorage.setItem(FABRIC_ADDED_SWATCHES_STORAGE_KEY, JSON.stringify(addedSwatchesByFabric))
    } catch {
      // Bỏ qua nếu localStorage bị giới hạn
    }
  }, [addedSwatchesByFabric])

  useEffect(() => {
    try {
      localStorage.setItem(FABRIC_SWATCH_META_STORAGE_KEY, JSON.stringify(swatchMetaOverrides))
    } catch {
      // Bỏ qua nếu localStorage bị giới hạn
    }
  }, [swatchMetaOverrides])

  const applyHexColor = useCallback(
    (hex: string) => {
      const clean = hex.trim().startsWith('#') ? hex.trim().toUpperCase() : `#${hex.trim().toUpperCase()}`
      setHexInput(clean)
      if (/^#([0-9A-F]{3}|[0-9A-F]{6})$/.test(clean)) {
        if (isZoneMode) {
          setZoneColors((prev) => ({ ...prev, [activeZone]: clean }))
        } else {
          setSelectedHex(clean)
        }
      }
    },
    [isZoneMode, activeZone]
  )

  // Đồng bộ ô hexInput & trạng thái swatch khi chuyển tab vùng (Thân áo / Cổ áo / Tay áo)
  useEffect(() => {
    setHexInput(effectiveHex)
  }, [effectiveHex])

  useEffect(() => {
    setSelectedSwatchId(null)
  }, [activeZone])

  // Nạp phôi áo 3D (mặt trước + mặt sau nếu có) và mask vùng phối màu vào buffer khi đổi mẫu
  useEffect(() => {
    let cancelled = false
    setIsMockupReady(false)
    setMockupLoadError(null)
    frontBufferRef.current = null
    backBufferRef.current = null

    if (!resolvedBackImageUrl) {
      setActiveViewMode('front')
      setActiveEditSide('front')
    }

    const loadImg = (url: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image()
        if (!url.startsWith('blob:') && !url.startsWith('data:')) {
          image.crossOrigin = 'anonymous'
        }
        image.onload = () => resolve(image)
        image.onerror = () => reject(new Error(`Không tìm thấy file ảnh tại ${url}`))
        image.src = url
      })

    Promise.all([
      loadImg(resolvedFrontImageUrl),
      resolvedFrontZoneMaskUrl ? loadImg(resolvedFrontZoneMaskUrl).catch(() => null) : Promise.resolve(null),
      activeMockup.stripeMaskUrl ? loadImg(activeMockup.stripeMaskUrl).catch(() => null) : Promise.resolve(null),
      activeMockup.placketMaskUrl ? loadImg(activeMockup.placketMaskUrl).catch(() => null) : Promise.resolve(null),
      activeMockup.hemMaskUrl ? loadImg(activeMockup.hemMaskUrl).catch(() => null) : Promise.resolve(null),
      activeMockup.seamlessImageUrl ? loadImg(activeMockup.seamlessImageUrl).catch(() => null) : Promise.resolve(null),
      resolvedBackImageUrl ? loadImg(resolvedBackImageUrl).catch(() => null) : Promise.resolve(null),
      resolvedBackZoneMaskUrl ? loadImg(resolvedBackZoneMaskUrl).catch(() => null) : Promise.resolve(null),
      activeMockup.backStripeMaskUrl ? loadImg(activeMockup.backStripeMaskUrl).catch(() => null) : Promise.resolve(null),
      activeMockup.backHemMaskUrl ? loadImg(activeMockup.backHemMaskUrl).catch(() => null) : Promise.resolve(null),
      activeMockup.backSeamlessImageUrl
        ? loadImg(activeMockup.backSeamlessImageUrl).catch(() => null)
        : Promise.resolve(null),
    ])
      .then(
        ([
          frontImg,
          frontZoneImg,
          frontStripeImg,
          frontPlacketImg,
          frontHemImg,
          frontSeamlessImg,
          backImg,
          backZoneImg,
          backStripeImg,
          backHemImg,
          backSeamlessImg,
        ]) => {
          if (cancelled) return
          const frontBuf = buildMockupBufferFromImage(
            frontImg,
            1600,
            frontZoneImg,
            frontStripeImg,
            frontPlacketImg,
            frontHemImg,
            frontSeamlessImg
          )
          frontBufferRef.current = frontBuf

          const backBuf = backImg
            ? buildMockupBufferFromImage(backImg, 1600, backZoneImg, backStripeImg, null, backHemImg, backSeamlessImg)
            : null
          backBufferRef.current = backBuf

          setIsMockupReady(true)

          const frontTrimShape: TrimCollarShape = !isGarmentMockup
            ? 'none'
            : activeMockup.supportsCuffs === false
              ? 'round'
              : 'polo'
          const backTrimShape: TrimCollarShape = !isGarmentMockup
            ? 'none'
            : activeMockup.supportsCuffs === false
              ? 'round_back'
              : 'polo_back'

          const baseRenderOpts: ColorizeOptions = {
            hexColor: selectedHex,
            zoneColors: activeMockup.supportsZones && frontZoneImg ? zoneColors : undefined,
            stripeStyle: isGarmentMockup ? stripeStyle : 'none',
            stripeTarget,
            placketStyle: isGarmentMockup ? placketStyle : 'none',
            shadingStrength,
            brightnessOffset,
            fabricWeave: selectedFabric ? selectedFabric.weaveType : 'none',
            fabricTextureStrength,
            fabricSheen: selectedFabric ? selectedFabric.sheenStrength : 0,
            seamlessHem: isGarmentMockup ? isSeamlessHem : true,
            trimMode: isGarmentMockup ? trimMode : 'same_fabric',
            trimCollarShape: frontTrimShape,
            sideSlit: isGarmentMockup ? sideSlit : false,
          }
          if (frontCanvasRef.current) {
            renderColorizedShirtToCanvas(frontBuf, frontCanvasRef.current, baseRenderOpts)
          }
          if (backBuf && backCanvasRef.current) {
            renderColorizedShirtToCanvas(backBuf, backCanvasRef.current, {
              ...baseRenderOpts,
              zoneColors: activeMockup.supportsZones && backZoneImg ? zoneColors : undefined,
              trimCollarShape: backTrimShape,
            })
          }
        }
      )
      .catch((err) => {
        if (cancelled) return
        setMockupLoadError(err instanceof Error ? err.message : 'Không thể đọc dữ liệu ảnh phôi áo')
      })

    return () => {
      cancelled = true
    }
    // Chỉ chạy lại khi đổi file phôi áo; đổi màu sẽ re-render trực tiếp từ buffer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    resolvedFrontImageUrl,
    resolvedFrontZoneMaskUrl,
    activeMockup.stripeMaskUrl,
    activeMockup.placketMaskUrl,
    activeMockup.hemMaskUrl,
    activeMockup.seamlessImageUrl,
    resolvedBackImageUrl,
    resolvedBackZoneMaskUrl,
    activeMockup.backStripeMaskUrl,
    activeMockup.backHemMaskUrl,
    activeMockup.backSeamlessImageUrl,
  ])

  // Nhuộm lại tức thì cả Mặt trước & Mặt sau khi đổi màu / vùng / kiểu sọc / kiểu trụ / chất liệu bo / nếp vải
  useEffect(() => {
    if (!isMockupReady || !frontBufferRef.current || !frontCanvasRef.current) return
    const frontTrimShape: TrimCollarShape = !isGarmentMockup
      ? 'none'
      : activeMockup.supportsCuffs === false
        ? 'round'
        : 'polo'
    const backTrimShape: TrimCollarShape = !isGarmentMockup
      ? 'none'
      : activeMockup.supportsCuffs === false
        ? 'round_back'
        : 'polo_back'
    const opts: ColorizeOptions = {
      hexColor: selectedHex,
      zoneColors: isZoneMode ? zoneColors : undefined,
      stripeStyle: isGarmentMockup ? stripeStyle : 'none',
      stripeTarget,
      placketStyle: isGarmentMockup ? placketStyle : 'none',
      shadingStrength,
      brightnessOffset,
      fabricWeave: selectedFabric ? selectedFabric.weaveType : 'none',
      fabricTextureStrength,
      fabricSheen: selectedFabric ? selectedFabric.sheenStrength : 0,
      seamlessHem: isGarmentMockup ? isSeamlessHem : true,
      trimMode: isGarmentMockup ? trimMode : 'same_fabric',
      trimCollarShape: frontTrimShape,
      sideSlit: isGarmentMockup ? sideSlit : false,
    }
    renderColorizedShirtToCanvas(frontBufferRef.current, frontCanvasRef.current, opts)
    if (backBufferRef.current && backCanvasRef.current) {
      renderColorizedShirtToCanvas(backBufferRef.current, backCanvasRef.current, {
        ...opts,
        trimCollarShape: backTrimShape,
      })
    }
  }, [
    selectedHex,
    zoneColors,
    isZoneMode,
    isGarmentMockup,
    stripeStyle,
    stripeTarget,
    placketStyle,
    shadingStrength,
    brightnessOffset,
    selectedFabric?.weaveType,
    selectedFabric?.sheenStrength,
    fabricTextureStrength,
    isSeamlessHem,
    trimMode,
    sideSlit,
    activeMockup.supportsCuffs,
    isMockupReady,
  ])

  // Vẽ ảnh bảng màu vải lên canvas để hút màu
  useEffect(() => {
    if (!swatchImageUrl || !swatchCanvasRef.current) return
    const img = new Image()
    img.onload = () => {
      const c = swatchCanvasRef.current
      if (!c) return
      const maxW = 360
      const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1
      c.width = Math.max(1, Math.round(img.naturalWidth * scale))
      c.height = Math.max(1, Math.round(img.naturalHeight * scale))
      const ctx = c.getContext('2d')
      ctx?.drawImage(img, 0, 0, c.width, c.height)
    }
    img.src = swatchImageUrl
  }, [swatchImageUrl])

  // Kéo thả & thu phóng kích thước logo trên mặt áo đang chọn (hỗ trợ hít căn giữa x=50%)
  useEffect(() => {
    if (!isDraggingLogo && !logoResizeState.active) return
    const onMove = (e: MouseEvent) => {
      const activeCanvas =
        activeEditSide === 'back' && backCanvasRef.current
          ? backCanvasRef.current
          : frontCanvasRef.current
      const box = activeCanvas || previewBoxRef.current
      if (!box) return
      const rect = box.getBoundingClientRect()

      if (logoResizeState.active && logoResizeState.handle) {
        const dx = e.clientX - logoResizeState.startX
        const dy = e.clientY - logoResizeState.startY
        let delta = 0
        if (logoResizeState.handle === 'br') delta = dx + dy
        else if (logoResizeState.handle === 'tl') delta = -dx - dy
        else if (logoResizeState.handle === 'tr') delta = dx - dy
        else if (logoResizeState.handle === 'bl') delta = -dx + dy
        const deltaPct = (delta / Math.max(200, rect.width)) * 100
        const nextSize = Math.max(5, Math.min(60, Math.round(logoResizeState.initSize + deltaPct)))
        updateSideLogo(activeEditSide, (prev) => ({ ...prev, size: nextSize }))
        return
      }

      if (isDraggingLogo) {
        const dx = ((e.clientX - dragStartRef.current.startX) / Math.max(1, rect.width)) * 100
        const dy = ((e.clientY - dragStartRef.current.startY) / Math.max(1, rect.height)) * 100
        let nextX = Math.max(8, Math.min(92, +(dragStartRef.current.initX + dx).toFixed(1)))
        const nextY = Math.max(8, Math.min(92, +(dragStartRef.current.initY + dy).toFixed(1)))
        const snapped = Math.abs(nextX - 50) <= 2.2
        if (snapped) nextX = 50
        setSnapCenterGuide(snapped)
        updateSideLogo(activeEditSide, (prev) => ({ ...prev, pos: { x: nextX, y: nextY } }))
      }
    }
    const onUp = () => {
      setIsDraggingLogo(false)
      setSnapCenterGuide(false)
      setLogoResizeState((prev) => ({ ...prev, active: false, handle: null }))
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [isDraggingLogo, logoResizeState, activeEditSide, updateSideLogo])

  const updatePreviewZoom = useCallback((nextZoom: number) => {
    const clamped = Math.min(4, Math.max(0.5, +nextZoom.toFixed(2)))
    setPreviewZoom(clamped)
    if (clamped <= 1) {
      setPreviewPan({ x: 0, y: 0 })
    }
  }, [])

  // Lăn chuột trên khung Preview để Zoom In / Zoom Out mượt mà mà không cuộn trang
  useEffect(() => {
    const box = previewBoxRef.current
    if (!box) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const step = e.deltaY < 0 ? 0.15 : -0.15
      setPreviewZoom((prev) => {
        const next = Math.min(4, Math.max(0.5, +(prev + step).toFixed(2)))
        if (next <= 1) {
          setPreviewPan({ x: 0, y: 0 })
        }
        return next
      })
    }
    box.addEventListener('wheel', onWheel, { passive: false })
    return () => box.removeEventListener('wheel', onWheel)
  }, [])

  // Kéo trượt vùng xem (Pan) khi đang phóng to áo > 100%
  useEffect(() => {
    if (!isPanningPreview) return
    const onMove = (e: MouseEvent) => {
      const dx = e.clientX - panStartRef.current.startX
      const dy = e.clientY - panStartRef.current.startY
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        didPanRef.current = true
      }
      const maxOffset = Math.max(180, Math.round(previewZoom * 260))
      setPreviewPan({
        x: Math.max(-maxOffset, Math.min(maxOffset, Math.round(panStartRef.current.initX + dx))),
        y: Math.max(-maxOffset, Math.min(maxOffset, Math.round(panStartRef.current.initY + dy))),
      })
    }
    const onUp = () => {
      setIsPanningPreview(false)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [isPanningPreview, previewZoom])

  // Điều chỉnh nhanh vị trí / kích thước logo bằng phím mũi tên & +/- khi đang chọn logo
  useEffect(() => {
    if (!isLogoSelected || !currentLogo.src) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return
      }
      const step = e.shiftKey ? 2 : 0.5
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        updateSideLogo(activeEditSide, (p) => ({
          ...p,
          pos: { ...p.pos, x: Math.max(8, +(p.pos.x - step).toFixed(1)) },
        }))
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        updateSideLogo(activeEditSide, (p) => ({
          ...p,
          pos: { ...p.pos, x: Math.min(92, +(p.pos.x + step).toFixed(1)) },
        }))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        updateSideLogo(activeEditSide, (p) => ({
          ...p,
          pos: { ...p.pos, y: Math.max(8, +(p.pos.y - step).toFixed(1)) },
        }))
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        updateSideLogo(activeEditSide, (p) => ({
          ...p,
          pos: { ...p.pos, y: Math.min(92, +(p.pos.y + step).toFixed(1)) },
        }))
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault()
        updateSideLogo(activeEditSide, (p) => ({ ...p, size: Math.min(60, p.size + 1) }))
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault()
        updateSideLogo(activeEditSide, (p) => ({ ...p, size: Math.max(5, p.size - 1) }))
      } else if (e.key === 'Escape') {
        setIsLogoSelected(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isLogoSelected, currentLogo.src, activeEditSide, updateSideLogo])

  // Upload & tách nền Logo lên mặt áo đang chọn
  const handleLogoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.files?.[0]
    e.target.value = ''
    if (!raw) return
    const targetSide = activeEditSide

    setIsLogoRemovingBg(true)
    try {
      const prepared = await prepareImageFileForUpload(raw)

      let finalUrl = ''
      if (autoRemoveLogoBg) {
        try {
          const { blob } = await removeBackgroundWithApi(prepared, {
            mode: 'high',
            alphaMatting: false,
            autoTrim: true,
            whiteGarmentFix: true,
          })
          finalUrl = URL.createObjectURL(blob)
        } catch {
          finalUrl = URL.createObjectURL(prepared)
          showToast('Server AI chưa bật — đang dùng trực tiếp ảnh logo vừa tải.')
        }
      } else {
        finalUrl = URL.createObjectURL(prepared)
      }

      customBlobUrlsRef.current.push(finalUrl)
      updateSideLogo(targetSide, (prev) => ({ ...prev, src: finalUrl, rawFile: prepared }))
      setIsLogoSelected(true)
      showToast(`Đã tải Logo lên ${targetSide === 'front' ? 'mặt trước' : 'mặt sau'} áo!`)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Không thể đọc ảnh logo.')
    } finally {
      setIsLogoRemovingBg(false)
    }
  }

  const handleRemoveLogoBackground = async () => {
    const targetSide = activeEditSide
    const rawFile = logosBySide[targetSide].rawFile
    if (!rawFile) {
      showToast('Vui lòng tải ảnh logo mới để tách nền AI.')
      return
    }
    setIsLogoRemovingBg(true)
    try {
      const { blob } = await removeBackgroundWithApi(rawFile, {
        mode: 'high',
        alphaMatting: false,
        autoTrim: true,
        whiteGarmentFix: true,
      })
      const url = URL.createObjectURL(blob)
      customBlobUrlsRef.current.push(url)
      updateSideLogo(targetSide, (prev) => ({ ...prev, src: url }))
      showToast('Đã tách nền AI cho logo!')
    } catch {
      showToast('Không kết nối được Server AI (8200) để tách nền logo.')
    } finally {
      setIsLogoRemovingBg(false)
    }
  }

  const handleUpscaleLogo2x = async () => {
    const targetSide = activeEditSide
    const currentSideLogo = logosBySide[targetSide]
    const source = currentSideLogo.src || currentSideLogo.rawFile
    if (!source) return

    setIsLogoUpscaling(true)
    try {
      const res = await upscaleImage2x(source, { scale: 2, sharpen: 1.28 })
      const url = URL.createObjectURL(res.blob)
      customBlobUrlsRef.current.push(url)
      const nextRawFile = currentSideLogo.rawFile
        ? new File([res.blob], currentSideLogo.rawFile.name.replace(/\.[^.]+$/, '_2x.png'), {
            type: 'image/png',
          })
        : null
      updateSideLogo(targetSide, (prev) => ({
        ...prev,
        src: url,
        rawFile: nextRawFile,
      }))
      showToast(
        `Đã làm nét logo 2x (${res.width}×${res.height}px${res.engine === 'canvas' ? ' • Canvas' : ''})!`
      )
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể làm nét ảnh logo.')
    } finally {
      setIsLogoUpscaling(false)
    }
  }

  // ─── CHỌN SẢN PHẨM & CHẤT LIỆU VẢI THEO DANH MỤC ───
  const handleSelectMockup = useCallback(
    (item: ShirtMockupItem) => {
      setSelectedMockupId(item.id)
      setActiveZone('body')
      if (!item.backImageUrl) {
        setActiveViewMode('front')
        setActiveEditSide('front')
      }
      if (!item.stripeMaskUrl) setStripeStyle('none')
      if (!item.placketMaskUrl) setPlacketStyle('none')
      setTrimMode(item.defaultTrimMode || (item.supportsCuffs === false ? 'same_fabric' : 'ribbon'))
      if (item.defaultZoneColors) setZoneColors(item.defaultZoneColors)
      setLogosBySide((prev) => ({
        front: {
          ...prev.front,
          pos: item.defaultLogoPos || prev.front.pos,
          size: item.defaultLogoSize || prev.front.size,
        },
        back: {
          ...prev.back,
          pos: item.defaultBackLogoPos || prev.back.pos,
          size: item.defaultBackLogoSize || prev.back.size,
        },
      }))

      // Tự đồng bộ chất liệu vải tương thích với danh mục sản phẩm vừa chọn
      const nextScoped = enrichedFabricCatalog.filter((f) =>
        isFabricForProductCategory(f, item.categoryId)
      )
      if (nextScoped.length > 0 && !nextScoped.some((f) => f.id === selectedFabricId)) {
        const nextFab = nextScoped[0]
        setSelectedFabricId(nextFab.id)
        setSelectedSwatchId(null)
        setFabricTextureStrength(nextFab.defaultWeaveStrength)
      } else if (nextScoped.length === 0) {
        setSelectedSwatchId(null)
      }
    },
    [enrichedFabricCatalog, selectedFabricId]
  )

  const handleSelectFabric = useCallback(
    (fab: FabricMaterialItem) => {
      setSelectedFabricId(fab.id)
      setSelectedSwatchId(null)
      setFabricTextureStrength(fab.defaultWeaveStrength)
      showToast(`Đã chọn chất liệu ${fab.name} — ${fab.supplierName} (${fab.swatches.length} màu)`)
    },
    [showToast]
  )

  const handleSelectFabricSwatch = useCallback(
    (swatch: FabricMaterialSwatch, fab: FabricMaterialItem) => {
      if (fab.id !== selectedFabricId) {
        setFabricTextureStrength(fab.defaultWeaveStrength)
      }
      setSelectedFabricId(fab.id)
      setSelectedSwatchId(swatch.id)
      applyHexColor(fab.paletteLocked ? swatch.hex : swatchOverrides[swatch.id] || swatch.hex)
    },
    [applyHexColor, selectedFabricId, swatchOverrides]
  )

  const handleTuneSwatchHex = useCallback(
    (swatch: FabricMaterialSwatch, fab: FabricMaterialItem, hex: string) => {
      if (fab.paletteLocked) {
        showToast(`Bảng màu ${fab.name} đã được khóa chuẩn màu, không chỉnh sửa.`)
        return
      }
      const clean = hex.trim().startsWith('#') ? hex.trim().toUpperCase() : `#${hex.trim().toUpperCase()}`
      if (fab.id !== selectedFabricId) {
        setFabricTextureStrength(fab.defaultWeaveStrength)
      }
      setSelectedFabricId(fab.id)
      setSelectedSwatchId(swatch.id)
      if (/^#[0-9A-F]{6}$/.test(clean)) {
        setSwatchOverrides((prev) => {
          if (clean === swatch.hex.toUpperCase()) {
            const next = { ...prev }
            delete next[swatch.id]
            return next
          }
          return { ...prev, [swatch.id]: clean }
        })
      }
      applyHexColor(clean)
    },
    [applyHexColor, selectedFabricId, showToast]
  )

  const handleResetSwatchHex = useCallback(
    (swatch: FabricMaterialSwatch, fab: FabricMaterialItem) => {
      setSwatchOverrides((prev) => {
        const next = { ...prev }
        delete next[swatch.id]
        return next
      })
      if (fab.id !== selectedFabricId) {
        setFabricTextureStrength(fab.defaultWeaveStrength)
      }
      setSelectedFabricId(fab.id)
      setSelectedSwatchId(swatch.id)
      applyHexColor(swatch.hex)
      showToast(`Đã khôi phục ${swatch.code}. ${swatch.name} về mã gốc ${swatch.hex}`)
    },
    [applyHexColor, selectedFabricId, showToast]
  )

  const handleResetAllSwatchOverrides = useCallback(() => {
    if (!selectedFabric) return
    setSwatchOverrides((prev) => {
      const next = { ...prev }
      for (const sw of selectedFabric.swatches) {
        delete next[sw.id]
      }
      return next
    })
    if (selectedSwatchId) {
      const currentSw = selectedFabric.swatches.find((sw) => sw.id === selectedSwatchId)
      if (currentSw) applyHexColor(currentSw.hex)
    }
    showToast(`Đã đặt lại toàn bộ mã màu ${selectedFabric.name} về mặc định`)
  }, [selectedFabric, selectedSwatchId, applyHexColor, showToast])

  const handleAddFabricSwatch = useCallback(
    (fab: FabricMaterialItem, input: { code: string; name: string; hex: string }): string | null => {
      if (fab.paletteLocked) {
        showToast(`Bảng màu ${fab.name} đã khóa chuẩn màu, không thể thêm ô mới.`)
        return null
      }
      const cleanHexRaw = input.hex.trim().toUpperCase()
      const cleanHex = /^#[0-9A-F]{6}$/.test(cleanHexRaw.startsWith('#') ? cleanHexRaw : `#${cleanHexRaw}`)
        ? cleanHexRaw.startsWith('#')
          ? cleanHexRaw
          : `#${cleanHexRaw}`
        : '#FFFFFF'
      const nextNumericCode = String(fab.swatches.length + 1)
      const cleanCode = input.code.trim() || nextNumericCode
      const cleanName = input.name.trim() || `Màu ${cleanCode}`
      const newSwatch: FabricMaterialSwatch = {
        id: `${fab.id}_custom_${Date.now()}`,
        code: cleanCode,
        name: cleanName,
        hex: cleanHex,
        isCustom: true,
      }

      setAddedSwatchesByFabric((prev) => ({
        ...prev,
        [fab.id]: [...(prev[fab.id] || []), newSwatch],
      }))
      setSelectedFabricId(fab.id)
      setSelectedSwatchId(newSwatch.id)
      applyHexColor(cleanHex)
      showToast(`Đã thêm ô màu ${newSwatch.code}. ${newSwatch.name} vào ${fab.name}`)
      return newSwatch.id
    },
    [applyHexColor, showToast]
  )

  const handleUpdateSwatchMeta = useCallback(
    (swatch: FabricMaterialSwatch, fab: FabricMaterialItem, meta: { code: string; name: string }) => {
      if (fab.paletteLocked) return
      setSwatchMetaOverrides((prev) => ({
        ...prev,
        [swatch.id]: {
          code: meta.code,
          name: meta.name,
        },
      }))
    },
    []
  )

  const handleDeleteAddedSwatch = useCallback(
    (swatch: FabricMaterialSwatch, fab: FabricMaterialItem) => {
      if (!swatch.isCustom || fab.paletteLocked) return
      setAddedSwatchesByFabric((prev) => ({
        ...prev,
        [fab.id]: (prev[fab.id] || []).filter((s) => s.id !== swatch.id),
      }))
      setSwatchOverrides((prev) => {
        const next = { ...prev }
        delete next[swatch.id]
        return next
      })
      setSwatchMetaOverrides((prev) => {
        const next = { ...prev }
        delete next[swatch.id]
        return next
      })
      if (selectedSwatchId === swatch.id) {
        setSelectedSwatchId(null)
      }
      showToast(`Đã xóa ô màu ${swatch.code}. ${swatch.name}`)
    },
    [selectedSwatchId, showToast]
  )

  // Hút màu màn hình bằng EyeDropper API (Chrome/Edge)
  const pickScreenColorHex = useCallback(async (): Promise<string | null> => {
    const EyeDropperCtor = (window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper
    if (!EyeDropperCtor) {
      showToast('Trình duyệt hiện tại chưa hỗ trợ ống hút màu hệ thống.')
      return null
    }
    try {
      const result = await new EyeDropperCtor().open()
      return result?.sRGBHex ? result.sRGBHex.toUpperCase() : null
    } catch {
      // Người dùng nhấn Esc để hủy
      return null
    }
  }, [showToast])

  const handleNativeEyeDropper = async () => {
    const picked = await pickScreenColorHex()
    if (picked) {
      applyHexColor(picked)
      showToast(`Đã chọn màu ${picked}`)
    }
  }

  // Hút màu khi click lên ảnh bảng màu vải
  const handlePickFromSwatchCanvas = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = swatchCanvasRef.current
    if (!c) return
    const rect = c.getBoundingClientRect()
    const x = Math.min(c.width - 1, Math.max(0, Math.round(((e.clientX - rect.left) / rect.width) * c.width)))
    const y = Math.min(c.height - 1, Math.max(0, Math.round(((e.clientY - rect.top) / rect.height) * c.height)))
    const ctx = c.getContext('2d')
    if (!ctx) return
    const pixel = ctx.getImageData(x, y, 1, 1).data
    const hex = rgbToHex(pixel[0], pixel[1], pixel[2])
    applyHexColor(hex)
    showToast(`Đã lấy màu vải ${hex}`)
  }

  const handleSaveCustomSwatch = () => {
    const normalized = effectiveHex.toUpperCase()
    const exists =
      FABRIC_COLOR_PALETTE.some((s) => s.hex.toUpperCase() === normalized) ||
      customSwatches.some((s) => s.hex.toUpperCase() === normalized)
    if (exists) {
      showToast(`Màu ${normalized} đã có sẵn trong bảng màu!`)
      return
    }
    setCustomSwatches((prev) => [
      { id: `c_${Date.now()}`, name: normalized, hex: normalized, group: 'Cơ bản' },
      ...prev,
    ])
    showToast(`Đã lưu màu ${normalized} vào danh sách riêng!`)
  }

  // Kết hợp 1 mặt áo đã nhuộm + logo của mặt đó lên canvas riêng
  const renderSideToCanvas = async (
    shirtCanvas: HTMLCanvasElement,
    sideLogo: SideLogoConfig
  ): Promise<HTMLCanvasElement | null> => {
    const outCanvas = document.createElement('canvas')
    outCanvas.width = shirtCanvas.width
    outCanvas.height = shirtCanvas.height
    const ctx = outCanvas.getContext('2d')
    if (!ctx) return null

    ctx.drawImage(shirtCanvas, 0, 0)

    if (sideLogo.src) {
      try {
        const logoImg = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image()
          if (!sideLogo.src!.startsWith('blob:') && !sideLogo.src!.startsWith('data:')) {
            img.crossOrigin = 'anonymous'
          }
          img.onload = () => resolve(img)
          img.onerror = reject
          img.src = sideLogo.src!
        })
        const natW = logoImg.naturalWidth || logoImg.width || 1
        const natH = logoImg.naturalHeight || logoImg.height || 1
        const drawW = outCanvas.width * (sideLogo.size / 100)
        const drawH = drawW * (natH / natW)
        const drawX = (sideLogo.pos.x / 100) * outCanvas.width - drawW / 2
        const drawY = (sideLogo.pos.y / 100) * outCanvas.height - drawH / 2

        ctx.save()
        ctx.globalAlpha = sideLogo.opacity / 100
        ctx.drawImage(logoImg, drawX, drawY, drawW, drawH)
        ctx.restore()
      } catch {
        // Bỏ qua nếu logo không tải được
      }
    }

    return outCanvas
  }

  // Tạo file ảnh theo định dạng chọn (PNG nền trong suốt / JPG 92% nền trắng / WebP 92%)
  const buildFinalExportBlob = async (format: ImageExportFormat): Promise<Blob | null> => {
    const frontCanvas = frontCanvasRef.current
    const backCanvas = backCanvasRef.current
    if (!frontCanvas || !frontBufferRef.current) return null

    if (activeViewMode === 'both' && hasBackView && backCanvas && backBufferRef.current) {
      const [fOut, bOut] = await Promise.all([
        renderSideToCanvas(frontCanvas, logosBySide.front),
        renderSideToCanvas(backCanvas, logosBySide.back),
      ])
      if (!fOut || !bOut) return null
      const gap = Math.round(Math.max(fOut.height, bOut.height) * 0.04)
      const combined = document.createElement('canvas')
      combined.width = fOut.width + gap + bOut.width
      combined.height = Math.max(fOut.height, bOut.height)
      const ctx = combined.getContext('2d')
      if (!ctx) return null
      ctx.drawImage(fOut, 0, Math.round((combined.height - fOut.height) / 2))
      ctx.drawImage(bOut, fOut.width + gap, Math.round((combined.height - bOut.height) / 2))
      return exportCanvasToBlob(combined, format, { quality: 0.92, jpegBackground: '#FFFFFF' })
    }

    const useBack = activeViewMode === 'back' && hasBackView && backCanvas && backBufferRef.current
    const targetCanvas = useBack ? backCanvas! : frontCanvas
    const targetLogo = useBack ? logosBySide.back : logosBySide.front
    const outCanvas = await renderSideToCanvas(targetCanvas, targetLogo)
    if (!outCanvas) return null

    return exportCanvasToBlob(outCanvas, format, { quality: 0.92, jpegBackground: '#FFFFFF' })
  }

  const handleExportImage = async () => {
    if (!isMockupReady) return
    setIsExporting(true)
    try {
      const formatMeta =
        IMAGE_EXPORT_FORMAT_OPTIONS.find((f) => f.id === exportFormat) || IMAGE_EXPORT_FORMAT_OPTIONS[0]
      const blob = await buildFinalExportBlob(exportFormat)
      if (!blob) throw new Error(`Không thể tạo file ảnh ${formatMeta.label}`)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const cleanMockup = activeMockup.id.replace(/[^a-z0-9_-]/gi, '_')
      const colorTag = isZoneMode
        ? `${zoneColors.body.replace('#', '')}_${zoneColors.collar.replace('#', '')}_${zoneColors.sleeves.replace('#', '')}${
            hasCuffsZone ? `_${zoneColors.cuffs.replace('#', '')}` : ''
          }${
            stripeStyle === 'single'
              ? `_1soc_${zoneColors.stripe.replace('#', '')}`
              : stripeStyle === 'double'
                ? `_2soc_${zoneColors.stripe.replace('#', '')}-${(zoneColors.stripe2 || zoneColors.stripe).replace('#', '')}`
                : ''
          }${placketStyle !== 'none' ? `_tru_${placketStyle}_${(zoneColors.placket || zoneColors.collar).replace('#', '')}` : ''}`
        : selectedHex.replace('#', '')
      const sideTag =
        activeViewMode === 'both' && hasBackView
          ? '2mat'
          : activeViewMode === 'back' && hasBackView
            ? 'sau'
            : 'truoc'
      const fabricTag =
        selectedFabric && fabricTextureStrength > 0.02
          ? `_${selectedFabric.id.replace(/[^a-z0-9_-]/gi, '_')}`
          : ''
      a.href = url
      a.download = `Phoi_Ao_${cleanMockup}${fabricTag}_${colorTag}_${sideTag}.${formatMeta.extension}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setTimeout(() => URL.revokeObjectURL(url), 4000)
      const sizeKb = Math.max(1, Math.round(blob.size / 1024))
      showToast(
        activeViewMode === 'both' && hasBackView
          ? `Đã xuất ${formatMeta.label} ghép 2 mặt Trước & Sau (${sizeKb} KB)!`
          : isZoneMode
            ? `Đã xuất ${formatMeta.label} ${activeMockup.name} phối màu (${sizeKb} KB)!`
            : `Đã xuất ${formatMeta.label} áo màu ${selectedHex} (${sizeKb} KB)!`
      )
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Lỗi xuất ảnh.')
    } finally {
      setIsExporting(false)
    }
  }

  const handleCopyPng = async () => {
    if (!isMockupReady) return
    setIsExporting(true)
    try {
      const blob = await buildFinalExportBlob('png')
      if (!blob) throw new Error('Không thể tạo ảnh')
      if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        showToast('Đã copy ảnh áo (nền trong suốt) vào Clipboard!')
      } else {
        showToast('Trình duyệt không hỗ trợ copy ảnh trực tiếp — hãy dùng Xuất ảnh.')
      }
    } catch {
      showToast('Không thể copy ảnh vào Clipboard.')
    } finally {
      setIsExporting(false)
    }
  }

  const findColorName = (hex: string) => {
    const upper = hex.toUpperCase()
    const inFabric =
      selectedFabric &&
      ((selectedSwatchId ? selectedFabric.swatches.find((s) => s.id === selectedSwatchId) : null) ||
        selectedFabric.swatches.find(
          (s) => (selectedFabric.paletteLocked ? s.hex : swatchOverrides[s.id] || s.hex).toUpperCase() === upper
        ))
    if (inFabric) return `${inFabric.code}. ${inFabric.name}`
    return (
      FABRIC_COLOR_PALETTE.find((s) => s.hex.toUpperCase() === upper)?.name ||
      customSwatches.find((s) => s.hex.toUpperCase() === upper)?.name ||
      'Màu tùy chỉnh'
    )
  }

  const activeSwatchName = findColorName(effectiveHex)

  return (
    <div className="flex flex-col h-full w-full bg-[var(--bg)] text-[var(--text)] overflow-hidden">
      {/* ─── HEADER BAR ─── */}
      <div className="flex-shrink-0 flex items-center justify-between px-3 sm:px-6 py-2.5 sm:py-3 border-b border-[var(--border)] bg-[var(--surface)] shadow-xs">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center bg-[#006139]/10 text-[#006139] border border-[#006139]/20 shadow-xs shrink-0">
            <Layers className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="text-xs sm:text-sm font-bold tracking-tight truncate">
                Phối Màu
              </span>
              <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold bg-[#006139]/10 text-[#006139] border border-[#006139]/20 shrink-0">
                Mockup Studio
              </span>
            </div>
            <span className="hidden md:block text-[11px] text-[var(--muted)] truncate">
              Chọn danh mục sản phẩm, đổi màu theo chất liệu vải & giữ nguyên nếp gấp
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Bộ chọn định dạng ảnh xuất (PNG / JPG / WebP) */}
          <div
            className="flex items-center gap-0.5 p-0.5 rounded-xl bg-[var(--card)] border border-[var(--border)] text-[10px] sm:text-[10.5px] font-bold"
            title="Chọn định dạng ảnh khi tải về (PNG trong suốt, JPG/WebP dung lượng nhẹ gửi Zalo)"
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
            disabled={!isMockupReady || isExporting}
            onClick={handleCopyPng}
            className="text-xs gap-1.5 h-8 sm:h-8.5 px-2.5 sm:px-3 rounded-xl border-[var(--border)] cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Copy Ảnh</span>
          </Button>
          <Button
            type="button"
            disabled={!isMockupReady || isExporting}
            onClick={handleExportImage}
            className="text-xs font-bold gap-1.5 sm:gap-2 h-8 sm:h-8.5 px-3 sm:px-4 rounded-xl text-white bg-[#006139] hover:bg-[#004d2d] shadow-sm shadow-[#006139]/25 cursor-pointer"
          >
            {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span>
              {(() => {
                const fmtLabel = exportFormat === 'jpeg' ? 'JPG' : exportFormat === 'webp' ? 'WebP' : 'PNG'
                return activeViewMode === 'both' && hasBackView
                  ? `Xuất ${fmtLabel} (2 mặt)`
                  : activeViewMode === 'back' && hasBackView
                    ? `Xuất ${fmtLabel} (Sau)`
                    : `Xuất ${fmtLabel}`
              })()}
            </span>
          </Button>
        </div>
      </div>

      {/* ─── MOBILE TAB SWITCHER ─── */}
      <div className="flex lg:hidden items-center border-b border-[var(--border)] bg-[var(--surface)] p-1.5 gap-1 shrink-0">
        <button
          type="button"
          onClick={() => setMobileTab('controls')}
          className={cn(
            'flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5',
            mobileTab === 'controls'
              ? 'bg-[#006139] text-white shadow-xs'
              : 'text-[var(--muted)] hover:text-[var(--text)]'
          )}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>Phôi & Bảng Màu</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('preview')}
          className={cn(
            'flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5',
            mobileTab === 'preview'
              ? 'bg-[#006139] text-white shadow-xs'
              : 'text-[var(--muted)] hover:text-[var(--text)]'
          )}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Xem Trước</span>
        </button>
      </div>

      {/* ─── MAIN 2-COLUMN WORKSPACE ─── */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* CỘT TRÁI: CHỌN PHÔI, MÀU SẮC & LOGO */}
        <div
          className={cn(
            'w-full lg:w-[44%] xl:w-[42%] min-h-0 border-r border-[var(--border)] flex-col overflow-y-auto p-3.5 sm:p-5 gap-4 bg-[var(--surface)] scrollbar-thin',
            mobileTab === 'controls' ? 'flex' : 'hidden lg:flex'
          )}
        >
          {/* Thanh chuyển nhanh tới các bước trên giao diện */}
          <div className="sticky top-0 z-20 -mx-1 px-1 py-1 bg-[var(--surface)]/95 backdrop-blur-xs border-b border-[var(--border)] shrink-0">
            <div className="grid grid-cols-3 gap-1 text-[10px] font-bold">
              {(
                [
                  { label: '1. Phôi sản phẩm', ref: card1Ref },
                  { label: '2. Màu & Vải', ref: card2Ref },
                  { label: '3. Upload Logo', ref: logoCardRef },
                ] as const
              ).map((step) => (
                <button
                  key={step.label}
                  type="button"
                  onClick={() =>
                    step.ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className="py-1.5 px-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--muted)] hover:text-[#006139] hover:border-[#006139]/50 transition-colors cursor-pointer truncate"
                >
                  {step.label}
                </button>
              ))}
            </div>
          </div>

          {/* CARD 1: DANH MỤC & THƯ VIỆN PHÔI SẢN PHẨM (CẤU HÌNH SẴN TRONG CODE) */}
          <ProductCatalogCard
            cardRef={card1Ref}
            categories={DEFAULT_PRODUCT_CATEGORIES}
            activeCategoryFilter={activeCategoryFilter}
            onChangeCategoryFilter={setActiveCategoryFilter}
            products={SHIRT_MOCKUP_CATALOG}
            activeMockup={activeMockup}
            onSelectMockup={handleSelectMockup}
          />

          {/* CARD 2: CHẤT LIỆU VẢI & BẢNG MÀU XƯỞNG */}
          <div
            ref={card2Ref}
            className="shrink-0 p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-xs flex flex-col gap-3 scroll-mt-12"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)] gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Palette className="w-4 h-4 text-[#006139] shrink-0" />
                <span className="text-xs font-bold tracking-wide uppercase truncate">
                  2. Chất Liệu &amp; Bảng Màu
                </span>
              </div>
              <span className="text-[10px] font-bold text-[#006139] truncate max-w-[155px]">
                {activeSwatchName}
              </span>
            </div>

            {/* Chuyển nhanh: Kho chất liệu xưởng <-> Màu tự do & Hút ảnh */}
            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[10.5px] font-bold">
              <button
                type="button"
                onClick={() => setPaletteSourceMode('fabric')}
                className={cn(
                  'py-1.5 px-2 rounded-lg transition-all cursor-pointer truncate',
                  paletteSourceMode === 'fabric'
                    ? 'bg-[#006139] text-white shadow-2xs'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                )}
              >
                Chất liệu &amp; Bảng màu ({scopedFabricCatalog.length})
              </button>
              <button
                type="button"
                onClick={() => setPaletteSourceMode('custom')}
                className={cn(
                  'py-1.5 px-2 rounded-lg transition-all cursor-pointer truncate',
                  paletteSourceMode === 'custom'
                    ? 'bg-[#006139] text-white shadow-2xs'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                )}
              >
                Màu tự do & Hút ảnh
              </button>
            </div>

            {/* Bộ chọn vùng phối màu (Thân áo / Tay áo / Cổ áo, thêm Bo tay & Sọc nếu phôi có) */}
            {isZoneMode && (
              <div className="flex flex-col gap-2.5 p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[10.5px] font-semibold text-[var(--text)]">
                    Chọn vùng cần đổi màu:
                  </span>
                  <div className="flex items-center gap-1.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() =>
                        setZoneColors((prev) => ({
                          ...prev,
                          sleeves: prev.body,
                        }))
                      }
                      className="font-semibold text-[#006139] hover:underline cursor-pointer"
                      title={
                        isGarmentMockup
                          ? 'Cho màu tay áo giống màu thân áo'
                          : `Cho màu ${(activeMockup.zoneLabels?.sleeves || 'phụ').toLowerCase()} giống màu ${(activeMockup.zoneLabels?.body || 'thân').toLowerCase()}`
                      }
                    >
                      {isGarmentMockup
                        ? 'Tay = Thân'
                        : `${activeMockup.zoneLabels?.sleeves || 'Vùng 2'} = ${activeMockup.zoneLabels?.body || 'Thân'}`}
                    </button>
                    {hasCuffsZone && (
                      <>
                        <span className="text-[var(--border)]">•</span>
                        <button
                          type="button"
                          onClick={() =>
                            setZoneColors((prev) => ({
                              ...prev,
                              cuffs: prev.collar,
                            }))
                          }
                          className="font-semibold text-[#006139] hover:underline cursor-pointer"
                          title="Cho màu bo tay giống màu cổ áo"
                        >
                          Bo tay = Cổ
                        </button>
                      </>
                    )}
                    <span className="text-[var(--border)]">•</span>
                    <button
                      type="button"
                      onClick={() =>
                        setZoneColors((prev) => ({
                          ...prev,
                          body: prev.body,
                          collar: prev.body,
                          sleeves: prev.body,
                          cuffs: prev.body,
                        }))
                      }
                      className="font-semibold text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                      title="Đồng bộ tất cả các vùng theo màu chính"
                    >
                      {isGarmentMockup ? 'Áo 1 màu' : '1 màu đồng bộ'}
                    </button>
                  </div>
                </div>

                <div
                  className={cn(
                    'grid gap-1.5',
                    hasCuffsZone
                      ? 'grid-cols-2 sm:grid-cols-4'
                      : hasCollarZone
                        ? 'grid-cols-3'
                        : 'grid-cols-2'
                  )}
                >
                  {(
                    [
                      { id: 'body', label: activeMockup.zoneLabels?.body || 'Thân áo' },
                      { id: 'sleeves', label: activeMockup.zoneLabels?.sleeves || 'Tay áo' },
                      ...(hasCuffsZone
                        ? ([{ id: 'cuffs', label: activeMockup.zoneLabels?.cuffs || 'Bo tay' }] as const)
                        : []),
                      ...(hasCollarZone
                        ? ([{ id: 'collar', label: activeMockup.zoneLabels?.collar || 'Cổ áo' }] as const)
                        : []),
                    ] as const
                  ).map((z) => {
                    const isAct = activeZone === z.id
                    const zHex = zoneColors[z.id]
                    return (
                      <button
                        key={z.id}
                        type="button"
                        onClick={() => setActiveZone(z.id)}
                        className={cn(
                          'py-1.5 px-2 rounded-lg border text-[11px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5',
                          isAct
                            ? 'border-[#006139] bg-[#006139] text-white shadow-xs'
                            : 'border-[var(--border)] bg-[var(--card)] text-[var(--text)] hover:border-[#006139]/50'
                        )}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-black/20 shrink-0"
                          style={{ backgroundColor: zHex }}
                        />
                        <span className="truncate">{z.label}</span>
                      </button>
                    )
                  })}
                </div>

                {/* Chất liệu bo cổ & bo tay (chỉ hiển thị cho dòng sản phẩm Áo) */}
                {isGarmentMockup && (
                  <div className="flex flex-col gap-1.5 pt-2 border-t border-[var(--border)]">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[10.5px] font-semibold text-[var(--text)]">
                        {hasCuffsZone ? 'Chất liệu bo cổ & bo tay:' : 'Chất liệu bo cổ áo:'}
                      </span>
                      <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[var(--card)] border border-[var(--border)]">
                        {(
                          [
                            { id: 'same_fabric', label: 'Bo cùng chất liệu' },
                            { id: 'ribbon', label: 'Bo Ribbon' },
                          ] as const
                        ).map((tm) => (
                          <button
                            key={tm.id}
                            type="button"
                            onClick={() => setTrimMode(tm.id)}
                            className={cn(
                              'px-2.5 py-1 rounded-md text-[10.5px] font-bold transition-all cursor-pointer whitespace-nowrap',
                              trimMode === tm.id
                                ? 'bg-[#006139] text-white shadow-xs'
                                : 'text-[var(--muted)] hover:text-[var(--text)]'
                            )}
                          >
                            {tm.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <span className="text-[9.5px] text-[var(--muted)]">
                      {trimMode === 'ribbon'
                        ? 'Bo dệt gân kim rib mảnh chuyên dụng, tách biệt với vân vải thân áo'
                        : `Áp dụng vân ${selectedFabric?.name || 'mặc định'} đồng bộ lên ${hasCuffsZone ? 'bo cổ và bo tay' : 'viền cổ áo'}`}
                    </span>
                  </div>
                )}

                {/* Kiểu xẻ tà gấu áo (chỉ hiển thị cho dòng sản phẩm Áo) */}
                {isGarmentMockup && (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)] flex-wrap">
                    <span className="text-[10.5px] font-semibold text-[var(--text)]">
                      Xẻ tà hai bên hông:
                    </span>
                    <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[var(--card)] border border-[var(--border)]">
                      {(
                        [
                          { id: false, label: 'Không xẻ tà' },
                          { id: true, label: 'Có xẻ tà' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setSideSlit(opt.id)}
                          className={cn(
                            'px-2.5 py-1 rounded-md text-[10.5px] font-bold transition-all cursor-pointer whitespace-nowrap',
                            sideSlit === opt.id
                              ? 'bg-[#006139] text-white shadow-xs'
                              : 'text-[var(--muted)] hover:text-[var(--text)]'
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tùy chọn cấu hình Nón Lưỡi Trai (5/6 múi, phối lưới, loại khóa sau) */}
                {activeMockup.isCap && (
                  <div className="flex flex-col gap-2 pt-2 border-t border-[var(--border)]">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[10.5px] font-semibold text-[var(--text)]">
                        Kiểu múi nón:
                      </span>
                      <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[var(--card)] border border-[var(--border)]">
                        {(
                          [
                            { id: '5_mui', label: '5 múi' },
                            { id: '6_mui', label: '6 múi' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setCapPanels(opt.id)}
                            className={cn(
                              'px-2.5 py-1 rounded-md text-[10.5px] font-bold transition-all cursor-pointer whitespace-nowrap',
                              capPanels === opt.id
                                ? 'bg-[#006139] text-white shadow-xs'
                                : 'text-[var(--muted)] hover:text-[var(--text)]'
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[10.5px] font-semibold text-[var(--text)]">
                        Chất liệu thân sau:
                      </span>
                      <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[var(--card)] border border-[var(--border)]">
                        {(
                          [
                            { id: 'vai_tron', label: 'Vải trơn' },
                            { id: 'phoi_luoi', label: 'Phối lưới' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setCapMesh(opt.id)}
                            className={cn(
                              'px-2.5 py-1 rounded-md text-[10.5px] font-bold transition-all cursor-pointer whitespace-nowrap',
                              capMesh === opt.id
                                ? 'bg-[#006139] text-white shadow-xs'
                                : 'text-[var(--muted)] hover:text-[var(--text)]'
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <span className="text-[10.5px] font-semibold text-[var(--text)]">
                        Loại khóa phía sau:
                      </span>
                      <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[var(--card)] border border-[var(--border)]">
                        {(
                          [
                            { id: 'khoa_dan', label: 'Khóa dán' },
                            { id: 'khoa_dong', label: 'Khóa đồng' },
                            { id: 'khoa_nhua_bam', label: 'Nhựa bấm' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setCapBuckle(opt.id)}
                            className={cn(
                              'px-2 py-1 rounded-md text-[10.5px] font-bold transition-all cursor-pointer whitespace-nowrap',
                              capBuckle === opt.id
                                ? 'bg-[#006139] text-white shadow-xs'
                                : 'text-[var(--muted)] hover:text-[var(--text)]'
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {(capPanels === '6_mui' || !resolvedBackImageUrl) && (
                      <div className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-[10px] text-amber-800 leading-relaxed">
                        {capPanels === '6_mui'
                          ? 'Đang hiển thị tạm phôi 5 múi (phôi 6 múi sẽ bổ sung sau khi hồi quota tạo ảnh).'
                          : 'Đã lưu cấu hình khóa sau; phôi Mặt sau cho 3 loại khóa sẽ bổ sung sau khi hồi quota tạo ảnh.'}
                      </div>
                    )}
                  </div>
                )}

                {/* Kiểu bo cổ & bo tay: Trơn / 1 sọc / 2 sọc */}
                {isGarmentMockup && activeMockup.stripeMaskUrl && (
                  <div className="flex flex-col gap-2 pt-2 border-t border-[var(--border)]">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[10.5px] font-semibold text-[var(--text)]">
                        Kiểu bo cổ & bo tay:
                      </span>
                      <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[var(--card)] border border-[var(--border)]">
                        {(
                          [
                            { id: 'none', label: 'Trơn' },
                            { id: 'single', label: '1 sọc' },
                            { id: 'double', label: '2 sọc' },
                          ] as const
                        ).map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => {
                              setStripeStyle(st.id)
                              if (st.id === 'none' && (activeZone === 'stripe' || activeZone === 'stripe2')) {
                                setActiveZone('collar')
                              } else if (st.id === 'single' && activeZone === 'stripe2') {
                                setActiveZone('stripe')
                              }
                            }}
                            className={cn(
                              'px-2.5 py-1 rounded-md text-[10.5px] font-bold transition-all cursor-pointer',
                              stripeStyle === st.id
                                ? 'bg-[#006139] text-white shadow-xs'
                                : 'text-[var(--muted)] hover:text-[var(--text)]'
                            )}
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {stripeStyle !== 'none' && (
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1 text-[10px]">
                            {(
                              [
                                { id: 'both', label: 'Cả cổ & bo tay' },
                                { id: 'collar', label: 'Chỉ cổ áo' },
                                { id: 'cuffs', label: 'Chỉ bo tay' },
                              ] as const
                            ).map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => setStripeTarget(t.id)}
                                className={cn(
                                  'px-2 py-1 rounded-md font-semibold border transition-all cursor-pointer',
                                  stripeTarget === t.id
                                    ? 'border-[#006139] bg-emerald-50 text-[#006139] dark:bg-emerald-950/40 dark:text-emerald-300'
                                    : 'border-[var(--border)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--text)]'
                                )}
                              >
                                {t.label}
                              </button>
                            ))}
                          </div>

                          {stripeStyle === 'double' && (
                            <button
                              type="button"
                              onClick={() =>
                                setZoneColors((prev) => ({
                                  ...prev,
                                  stripe2: prev.stripe,
                                }))
                              }
                              className="text-[10px] font-semibold text-[#006139] hover:underline cursor-pointer"
                              title="Cho màu sọc 2 giống màu sọc 1"
                            >
                              Sọc 2 = Sọc 1
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => setActiveZone('stripe')}
                            className={cn(
                              'py-1 px-2.5 rounded-lg border text-[10.5px] font-bold transition-all cursor-pointer flex items-center gap-1.5',
                              activeZone === 'stripe'
                                ? 'border-[#006139] bg-[#006139] text-white shadow-xs'
                                : 'border-[var(--border)] bg-[var(--card)] text-[var(--text)] hover:border-[#006139]/50'
                            )}
                          >
                            <span
                              className="w-3 h-3 rounded-full border border-black/20 shrink-0"
                              style={{ backgroundColor: zoneColors.stripe }}
                            />
                            <span>Màu sọc 1</span>
                          </button>

                          {stripeStyle === 'double' && (
                            <button
                              type="button"
                              onClick={() => setActiveZone('stripe2')}
                              className={cn(
                                'py-1 px-2.5 rounded-lg border text-[10.5px] font-bold transition-all cursor-pointer flex items-center gap-1.5',
                                activeZone === 'stripe2'
                                  ? 'border-[#006139] bg-[#006139] text-white shadow-xs'
                                  : 'border-[var(--border)] bg-[var(--card)] text-[var(--text)] hover:border-[#006139]/50'
                              )}
                            >
                              <span
                                className="w-3 h-3 rounded-full border border-black/20 shrink-0"
                                style={{ backgroundColor: zoneColors.stripe2 || zoneColors.stripe }}
                              />
                              <span>Màu sọc 2</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Phối lé trụ & nẹp trụ áo Polo (Theo thân / Lé khe trụ / Nguyên bản trụ / Trụ trong) */}
                {activeMockup.placketMaskUrl && (
                  <div className="flex flex-col gap-2 pt-2 border-t border-[var(--border)]">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[10.5px] font-semibold text-[var(--text)]">
                        Phối trụ & lé trụ:
                      </span>
                      {placketStyle !== 'none' && (
                        <button
                          type="button"
                          onClick={() =>
                            setZoneColors((prev) => ({
                              ...prev,
                              placket: prev.collar,
                            }))
                          }
                          className="text-[10px] font-semibold text-[#006139] hover:underline cursor-pointer"
                          title="Cho màu trụ / lé trụ giống màu cổ áo"
                        >
                          Trụ = Cổ
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-0.5 rounded-lg bg-[var(--card)] border border-[var(--border)]">
                      {(
                        [
                          { id: 'none', label: 'Theo thân' },
                          { id: 'slit', label: 'Lé khe trụ' },
                          { id: 'full', label: 'Nguyên trụ' },
                          { id: 'inner', label: 'Trụ trong' },
                        ] as const
                      ).map((pk) => (
                        <button
                          key={pk.id}
                          type="button"
                          onClick={() => {
                            setPlacketStyle(pk.id)
                            if (pk.id === 'none' && activeZone === 'placket') {
                              setActiveZone('body')
                            } else if (pk.id !== 'none') {
                              setActiveZone('placket')
                            }
                          }}
                          className={cn(
                            'px-2 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer truncate',
                            placketStyle === pk.id
                              ? 'bg-[#006139] text-white shadow-xs'
                              : 'text-[var(--muted)] hover:text-[var(--text)]'
                          )}
                        >
                          {pk.label}
                        </button>
                      ))}
                    </div>

                    {placketStyle !== 'none' && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setActiveZone('placket')}
                          className={cn(
                            'py-1 px-2.5 rounded-lg border text-[10.5px] font-bold transition-all cursor-pointer flex items-center gap-1.5',
                            activeZone === 'placket'
                              ? 'border-[#006139] bg-[#006139] text-white shadow-xs'
                              : 'border-[var(--border)] bg-[var(--card)] text-[var(--text)] hover:border-[#006139]/50'
                          )}
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-black/20 shrink-0"
                            style={{ backgroundColor: zoneColors.placket || zoneColors.collar }}
                          />
                          <span>
                            {placketStyle === 'slit'
                              ? 'Màu lé khe trụ'
                              : placketStyle === 'full'
                                ? 'Màu nẹp trụ'
                                : 'Màu trụ trong'}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {paletteSourceMode === 'fabric' ? (
              <FabricMaterialPaletteCard
                catalogItems={scopedFabricCatalog}
                activeCategoryId={activeMockup.categoryId}
                activeCategoryName={activeMockup.category}
                onSwitchToCustomColors={() => setPaletteSourceMode('custom')}
                selectedFabric={selectedFabric}
                onSelectFabric={handleSelectFabric}
                activeColorHex={effectiveHex}
                selectedSwatchId={selectedSwatchId}
                onSelectSwatch={handleSelectFabricSwatch}
                fabricTextureStrength={fabricTextureStrength}
                swatchOverrides={swatchOverrides}
                onTuneSwatchHex={handleTuneSwatchHex}
                onResetSwatchHex={handleResetSwatchHex}
                onResetAllSwatchOverrides={handleResetAllSwatchOverrides}
                onAddSwatch={handleAddFabricSwatch}
                onUpdateSwatchMeta={handleUpdateSwatchMeta}
                onDeleteAddedSwatch={handleDeleteAddedSwatch}
                onPickScreenColor={pickScreenColorHex}
              />
            ) : (
              <>
                {/* Ô chọn màu tự do + Hex + Ống hút màu */}
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex-wrap">
              <input
                type="color"
                value={effectiveHex}
                onChange={(e) => applyHexColor(e.target.value)}
                className="w-9 h-9 rounded-lg border border-[var(--border)] cursor-pointer bg-transparent p-0.5 shrink-0"
                title="Bấm để mở bảng chọn màu tự do"
              />
              <div className="flex flex-col flex-1 min-w-[110px]">
                <label className="text-[9.5px] font-semibold text-[var(--muted)]">
                  {isZoneMode
                    ? `Mã màu (${
                        activeZone === 'body'
                          ? 'Thân áo'
                          : activeZone === 'sleeves'
                            ? 'Tay áo'
                            : activeZone === 'cuffs'
                              ? 'Bo tay'
                              : activeZone === 'collar'
                                ? 'Cổ áo'
                                : activeZone === 'placket'
                                  ? 'Trụ / lé trụ'
                                  : activeZone === 'stripe2'
                                    ? 'Đường sọc 2'
                                    : 'Đường sọc 1'
                      }):`
                    : 'Mã màu Hex:'}
                </label>
                <input
                  type="text"
                  value={hexInput}
                  onChange={(e) => applyHexColor(e.target.value)}
                  placeholder="#006139"
                  className="text-xs font-mono font-bold bg-transparent outline-hidden text-[var(--text)] uppercase"
                />
              </div>
              <button
                type="button"
                onClick={handleNativeEyeDropper}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-[var(--border)] bg-[var(--card)] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="Hút màu từ màn hình"
              >
                <Pipette className="w-3.5 h-3.5 text-[#006139]" />
                <span>Hút màu</span>
              </button>
              <button
                type="button"
                onClick={handleSaveCustomSwatch}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#006139] bg-[#006139]/10 hover:bg-[#006139]/20 cursor-pointer"
                title="Lưu mã màu hiện tại vào mục Màu đã lưu"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Lưu màu</span>
              </button>
            </div>

            {/* Màu đã lưu riêng */}
            {customSwatches.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[10.5px] font-semibold text-[var(--muted)]">
                  Màu đã lưu của bạn:
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {customSwatches.map((sw) => {
                    const isSelected = sw.hex.toUpperCase() === effectiveHex.toUpperCase()
                    return (
                      <div key={sw.id} className="relative group">
                        <button
                          type="button"
                          onClick={() => applyHexColor(sw.hex)}
                          title={sw.name}
                          className={cn(
                            'w-7 h-7 rounded-full border border-black/15 cursor-pointer transition-transform hover:scale-110 flex items-center justify-center',
                            isSelected ? 'ring-2 ring-[#006139] ring-offset-2 scale-110' : ''
                          )}
                          style={{ backgroundColor: sw.hex }}
                        >
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-white drop-shadow" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCustomSwatches((prev) => prev.filter((item) => item.id !== sw.id))
                          }
                          className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-slate-800 text-white text-[9px] hidden group-hover:flex items-center justify-center cursor-pointer"
                          title="Xóa màu đã lưu"
                        >
                          ×
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Bảng màu vải đồng phục chuẩn */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[10.5px] font-semibold text-[var(--muted)]">
                Bảng màu vải đồng phục phổ biến:
              </span>
              <div className="grid grid-cols-7 gap-2">
                {FABRIC_COLOR_PALETTE.map((swatch) => {
                  const isSelected = swatch.hex.toUpperCase() === effectiveHex.toUpperCase()
                  const isLight =
                    swatch.hex.toUpperCase() === '#F8FAFC' ||
                    swatch.hex.toUpperCase() === '#F3EDE0' ||
                    swatch.hex.toUpperCase() === '#FACC15' ||
                    swatch.hex.toUpperCase() === '#6EE7B7'
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      onClick={() => applyHexColor(swatch.hex)}
                      title={`${swatch.name} (${swatch.hex})`}
                      className={cn(
                        'w-full aspect-square rounded-xl border border-black/15 cursor-pointer transition-all hover:scale-105 flex items-center justify-center shadow-2xs',
                        isSelected ? 'ring-2 ring-[#006139] ring-offset-2 scale-105' : ''
                      )}
                      style={{ backgroundColor: swatch.hex }}
                    >
                      {isSelected && (
                        <Check
                          className={cn(
                            'w-3.5 h-3.5',
                            isLight ? 'text-slate-900' : 'text-white drop-shadow'
                          )}
                        />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Hút màu trực tiếp từ ảnh bảng màu vải */}
            <div className="flex flex-col gap-2 pt-2 border-t border-[var(--border)]">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-semibold text-[var(--muted)] flex items-center gap-1">
                  <ImageIcon className="w-3.5 h-3.5 text-[#006139]" />
                  <span>Chọn màu từ ảnh bảng màu vải:</span>
                </span>
                <div className="flex items-center gap-1.5">
                  {swatchImageUrl && (
                    <button
                      type="button"
                      onClick={() => setSwatchImageUrl(null)}
                      className="text-[10px] text-rose-500 hover:underline cursor-pointer"
                    >
                      Ẩn ảnh
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => swatchImageUploadRef.current?.click()}
                    className="px-2 py-1 rounded-lg text-[10.5px] font-semibold border border-[var(--border)] bg-[var(--surface)] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {swatchImageUrl ? 'Đổi ảnh vải' : 'Tải ảnh bảng màu'}
                  </button>
                </div>
                <input
                  ref={swatchImageUploadRef}
                  type="file"
                  accept={ACCEPTED_IMAGE_TYPES}
                  className="hidden"
                  onChange={async (e) => {
                    const raw = e.target.files?.[0]
                    e.target.value = ''
                    if (!raw) return
                    const prepared = await prepareImageFileForUpload(raw)
                    const url = URL.createObjectURL(prepared)
                    customBlobUrlsRef.current.push(url)
                    setSwatchImageUrl(url)
                  }}
                />
              </div>

              {swatchImageUrl && (
                <div className="flex flex-col gap-1 p-2 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
                  <span className="text-[10px] text-[var(--muted)]">
                    Bấm vào bất kỳ ô màu nào trên ảnh để áp lên áo:
                  </span>
                  <canvas
                    ref={swatchCanvasRef}
                    onClick={handlePickFromSwatchCanvas}
                    className="w-full h-auto rounded-lg cursor-crosshair border border-[var(--border)]"
                  />
                </div>
              )}
            </div>
              </>
            )}
          </div>

          {/* CARD 3: UPLOAD LOGO LÊN ÁO (KÍCH THƯỚC & VỊ TRÍ ĐỘC LẬP TRƯỚC / SAU) */}
          <div
            ref={logoCardRef}
            className="shrink-0 p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-xs flex flex-col gap-3 scroll-mt-12"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)] gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#006139]" />
                <span className="text-xs font-bold tracking-wide uppercase">
                  3. Upload Logo Lên Áo
                </span>
              </div>
              <div className="flex items-center gap-2">
                {hasBackView && (
                  <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[10px] font-bold">
                    {(
                      [
                        { id: 'front', label: 'Mặt trước' },
                        { id: 'back', label: 'Mặt sau' },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => selectEditSide(s.id)}
                        className={cn(
                          'px-2 py-0.5 rounded-md transition-all cursor-pointer flex items-center gap-1',
                          activeEditSide === s.id
                            ? 'bg-[#006139] text-white'
                            : 'text-[var(--muted)] hover:text-[var(--text)]'
                        )}
                      >
                        <span>{s.label}</span>
                        {logosBySide[s.id].src && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
                {currentLogo.src && (
                  <button
                    type="button"
                    onClick={() => {
                      updateSideLogo(activeEditSide, (prev) => ({ ...prev, src: null, rawFile: null }))
                      setIsLogoSelected(false)
                    }}
                    className="text-[10px] font-semibold text-rose-500 hover:text-rose-700 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Xóa logo</span>
                  </button>
                )}
              </div>
            </div>

            <input
              ref={logoUploadRef}
              type="file"
              accept={ACCEPTED_IMAGE_TYPES}
              className="hidden"
              onChange={handleLogoFileUpload}
            />

            <label className="flex items-center gap-1.5 text-[10.5px] text-[var(--muted)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoRemoveLogoBg}
                onChange={(e) => setAutoRemoveLogoBg(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#006139] rounded cursor-pointer"
              />
              <span>Tự tách nền AI khi tải logo (nếu logo có nền trắng)</span>
            </label>

            {currentLogo.src ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-11 h-11 rounded-lg border border-[var(--border)] bg-white p-1 flex items-center justify-center shrink-0">
                      <img src={currentLogo.src} alt="Logo" className="max-h-full max-w-full object-contain" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-[11px] font-bold truncate">
                        Logo {activeEditSide === 'front' ? 'Mặt trước' : 'Mặt sau'}
                      </span>
                      <span className="text-[10px] text-[var(--muted)]">
                        Giữ nguyên màu gốc • Kéo trực tiếp trên áo hoặc chỉnh bên dưới
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 flex-wrap justify-end">
                    <button
                      type="button"
                      disabled={isLogoRemovingBg || isLogoUpscaling}
                      onClick={() => logoUploadRef.current?.click()}
                      className="px-2.5 py-1 rounded-lg text-[10.5px] font-semibold border border-[var(--border)] bg-[var(--card)] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                    >
                      Đổi logo
                    </button>
                    <button
                      type="button"
                      disabled={isLogoRemovingBg || isLogoUpscaling}
                      onClick={handleUpscaleLogo2x}
                      className="px-2 py-1 rounded-lg text-[10.5px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-500/15 hover:bg-amber-500/25 cursor-pointer disabled:opacity-50 flex items-center gap-1"
                      title="Phóng to 2x & làm nét logo mờ khách gửi"
                    >
                      {isLogoUpscaling ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <ZoomIn className="w-3 h-3" />
                      )}
                      <span>{isLogoUpscaling ? 'Đang nét...' : 'Làm nét 2x'}</span>
                    </button>
                    {currentLogo.rawFile && (
                      <button
                        type="button"
                        disabled={isLogoRemovingBg || isLogoUpscaling}
                        onClick={handleRemoveLogoBackground}
                        className="px-2 py-1 rounded-lg text-[10.5px] font-semibold text-[#006139] bg-[#006139]/10 hover:bg-[#006139]/20 cursor-pointer disabled:opacity-50 flex items-center gap-1"
                        title="Tách nền trong suốt cho logo bằng AI"
                      >
                        {isLogoRemovingBg ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Sparkles className="w-3 h-3" />
                        )}
                        <span>Tách nền</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Vị trí gợi ý nhanh theo từng mặt */}
                <div className="flex flex-col gap-1">
                  <span className="text-[10.5px] font-semibold text-[var(--muted)]">
                    Vị trí đặt nhanh ({activeEditSide === 'front' ? 'Mặt trước' : 'Mặt sau'}):
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {(activeEditSide === 'front'
                      ? [
                          { label: 'Ngực trái', pos: { x: 60, y: 34 }, size: 10 },
                          { label: 'Giữa ngực', pos: { x: 50, y: 40 }, size: 18 },
                          { label: 'Ngực phải', pos: { x: 40, y: 34 }, size: 10 },
                          { label: 'Giữa lớn', pos: { x: 50, y: 45 }, size: 32 },
                        ]
                      : [
                          { label: 'Sau gáy', pos: { x: 50, y: 20 }, size: 10 },
                          { label: 'Giữa lưng', pos: { x: 50, y: 36 }, size: 22 },
                          { label: 'Lưng lớn', pos: { x: 50, y: 42 }, size: 32 },
                          { label: 'Gấu sau', pos: { x: 50, y: 74 }, size: 16 },
                        ]
                    ).map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          updateSideLogo(activeEditSide, (prev) => ({
                            ...prev,
                            pos: preset.pos,
                            size: preset.size,
                          }))
                          setIsLogoSelected(true)
                        }}
                        className="py-1.5 px-2 rounded-lg text-[10px] font-semibold border border-[var(--border)] bg-[var(--surface)] hover:border-[#006139] cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Kích thước & Độ mờ */}
                <div className="grid grid-cols-2 gap-3 text-[11px]">
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between">
                      <span className="text-[var(--muted)]">Kích thước logo:</span>
                      <span className="font-bold text-[#006139]">{currentLogo.size}%</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={60}
                      value={currentLogo.size}
                      onChange={(e) =>
                        updateSideLogo(activeEditSide, (prev) => ({ ...prev, size: +e.target.value }))
                      }
                      className="w-full accent-[#006139] cursor-pointer"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between">
                      <span className="text-[var(--muted)]">Độ mờ:</span>
                      <span className="font-bold text-[#006139]">{currentLogo.opacity}%</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={100}
                      value={currentLogo.opacity}
                      onChange={(e) =>
                        updateSideLogo(activeEditSide, (prev) => ({ ...prev, opacity: +e.target.value }))
                      }
                      className="w-full accent-[#006139] cursor-pointer"
                    />
                  </div>
                </div>

                {/* Tọa độ vị trí X / Y */}
                <div className="grid grid-cols-2 gap-3 text-[11px] pt-1 border-t border-[var(--border)]">
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between">
                      <span className="text-[var(--muted)]">Vị trí ngang (X):</span>
                      <span className="font-bold text-[#006139]">{currentLogo.pos.x}%</span>
                    </div>
                    <input
                      type="range"
                      min={8}
                      max={92}
                      step={0.5}
                      value={currentLogo.pos.x}
                      onChange={(e) =>
                        updateSideLogo(activeEditSide, (p) => ({
                          ...p,
                          pos: { ...p.pos, x: +e.target.value },
                        }))
                      }
                      className="w-full accent-[#006139] cursor-pointer"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between">
                      <span className="text-[var(--muted)]">Vị trí dọc (Y):</span>
                      <span className="font-bold text-[#006139]">{currentLogo.pos.y}%</span>
                    </div>
                    <input
                      type="range"
                      min={8}
                      max={92}
                      step={0.5}
                      value={currentLogo.pos.y}
                      onChange={(e) =>
                        updateSideLogo(activeEditSide, (p) => ({
                          ...p,
                          pos: { ...p.pos, y: +e.target.value },
                        }))
                      }
                      className="w-full accent-[#006139] cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={isLogoRemovingBg}
                  onClick={() => logoUploadRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-1.5 p-4 rounded-xl border-2 border-dashed border-[var(--border)] hover:border-[#006139] bg-[var(--surface)] hover:bg-[#006139]/5 transition-all cursor-pointer text-center disabled:opacity-60"
                >
                  <div className="w-8 h-8 rounded-full bg-[#006139]/10 text-[#006139] flex items-center justify-center">
                    {isLogoRemovingBg ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                  </div>
                  <span className="text-xs font-bold text-[var(--text)]">
                    {isLogoRemovingBg
                      ? 'Đang xử lý ảnh logo...'
                      : `Tải Logo cho ${activeEditSide === 'front' ? 'Mặt trước' : 'Mặt sau'}`}
                  </span>
                  <span className="text-[10px] text-[var(--muted)]">
                    Hỗ trợ PNG, JPG, HEIC — Kéo thả & chỉnh kích thước trực tiếp trên áo
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    updateSideLogo(activeEditSide, (prev) => ({
                      ...prev,
                      src: DEFAULT_COMPANY_LOGO,
                      rawFile: null,
                    }))
                    setIsLogoSelected(true)
                  }}
                  className="text-[10.5px] font-semibold text-[#006139] hover:underline self-end cursor-pointer"
                >
                  + Hoặc gắn nhanh logo công ty lên {activeEditSide === 'front' ? 'mặt trước' : 'mặt sau'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* CỘT PHẢI: LIVE PREVIEW ÁO 3D (MẶT TRƯỚC / MẶT SAU / SONG SONG 2 MẶT) */}
        <div
          className={cn(
            'flex-1 flex-col items-center justify-start p-4 sm:p-6 bg-slate-900/5 dark:bg-black/30 overflow-y-auto',
            mobileTab === 'preview' ? 'flex' : 'hidden lg:flex'
          )}
        >
          <div
            className={cn(
              'w-full flex items-center justify-between mb-3 flex-wrap gap-2',
              activeViewMode === 'both' && hasBackView ? 'max-w-4xl' : 'max-w-2xl'
            )}
          >
            <div className="flex items-center gap-2 flex-wrap">
              {isZoneMode ? (
                <>
                  <span className="text-xs font-bold text-[var(--text)]">{activeMockup.name}</span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[var(--muted)] border border-[var(--border)] text-[10px] font-semibold">
                    {activeMockup.category}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#006139]/10 text-[#006139] border border-[#006139]/20 text-[10px] font-bold">
                    {selectedFabric
                      ? `Vải: ${selectedFabric.name} (${selectedFabric.supplierName})`
                      : 'Bề mặt trơn mặc định'}
                  </span>
                  {isGarmentMockup && (
                    <>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[var(--text)] border border-[var(--border)] text-[10px] font-semibold">
                        {trimMode === 'ribbon' ? 'Bo Ribbon' : 'Bo cùng chất liệu'}
                      </span>
                      {sideSlit && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-[#006139] dark:text-emerald-300 border border-[#006139]/25 text-[10px] font-semibold">
                          Có xẻ tà
                        </span>
                      )}
                    </>
                  )}
                  <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-semibold text-[var(--muted)]">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--card)] border border-[var(--border)]">
                      <span className="w-2.5 h-2.5 rounded-full border border-black/15" style={{ backgroundColor: zoneColors.body }} />
                      {activeMockup.zoneLabels?.body || 'Thân'}
                    </span>
                    {hasCollarZone && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--card)] border border-[var(--border)]">
                        <span className="w-2.5 h-2.5 rounded-full border border-black/15" style={{ backgroundColor: zoneColors.collar }} />
                        {activeMockup.zoneLabels?.collar || 'Cổ'}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--card)] border border-[var(--border)]">
                      <span className="w-2.5 h-2.5 rounded-full border border-black/15" style={{ backgroundColor: zoneColors.sleeves }} />
                      {activeMockup.zoneLabels?.sleeves || 'Tay'}
                    </span>
                    {hasCuffsZone && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--card)] border border-[var(--border)]">
                        <span className="w-2.5 h-2.5 rounded-full border border-black/15" style={{ backgroundColor: zoneColors.cuffs }} />
                        {activeMockup.zoneLabels?.cuffs || 'Bo tay'}
                      </span>
                    )}
                    {activeMockup.stripeMaskUrl && stripeStyle !== 'none' && (
                      <>
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--card)] border border-[var(--border)]">
                          <span className="w-2.5 h-2.5 rounded-full border border-black/15" style={{ backgroundColor: zoneColors.stripe }} />
                          Sọc 1
                        </span>
                        {stripeStyle === 'double' && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--card)] border border-[var(--border)]">
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-black/15"
                              style={{ backgroundColor: zoneColors.stripe2 || zoneColors.stripe }}
                            />
                            Sọc 2
                          </span>
                        )}
                      </>
                    )}
                    {activeMockup.placketMaskUrl && placketStyle !== 'none' && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--card)] border border-[var(--border)]">
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-black/15"
                          style={{ backgroundColor: zoneColors.placket || zoneColors.collar }}
                        />
                        {placketStyle === 'slit'
                          ? 'Lé khe trụ'
                          : placketStyle === 'full'
                            ? 'Nguyên trụ'
                            : 'Trụ trong'}
                      </span>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <span
                    className="w-4 h-4 rounded-full border border-black/15 shadow-2xs shrink-0"
                    style={{ backgroundColor: selectedHex }}
                  />
                  <span className="text-xs font-bold text-[var(--text)]">
                    {activeMockup.name} — {activeSwatchName} ({selectedHex})
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#006139]/10 text-[#006139] border border-[#006139]/20 text-[10px] font-bold">
                    {selectedFabric
                      ? `Vải: ${selectedFabric.name} (${selectedFabric.supplierName})`
                      : 'Bề mặt trơn mặc định'}
                  </span>
                  {isGarmentMockup && (
                    <>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[var(--text)] border border-[var(--border)] text-[10px] font-semibold">
                        {trimMode === 'ribbon' ? 'Bo Ribbon' : 'Bo cùng chất liệu'}
                      </span>
                      {sideSlit && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-[#006139] dark:text-emerald-300 border border-[#006139]/25 text-[10px] font-semibold">
                          Có xẻ tà
                        </span>
                      )}
                    </>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Bộ chuyển góc nhìn: Mặt trước / Mặt sau / Xem 2 mặt */}
              {hasBackView && (
                <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[var(--card)] border border-[var(--border)] text-[10.5px] font-bold">
                  {(
                    [
                      { id: 'front', label: 'Mặt trước' },
                      { id: 'back', label: 'Mặt sau' },
                      { id: 'both', label: 'Xem 2 mặt' },
                    ] as const
                  ).map((vm) => (
                    <button
                      key={vm.id}
                      type="button"
                      onClick={() => {
                        setActiveViewMode(vm.id)
                        if (vm.id === 'front' || vm.id === 'back') {
                          setActiveEditSide(vm.id)
                        }
                      }}
                      className={cn(
                        'px-2.5 py-1 rounded-md transition-all cursor-pointer',
                        activeViewMode === vm.id
                          ? 'bg-[#006139] text-white shadow-2xs'
                          : 'text-[var(--muted)] hover:text-[var(--text)]'
                      )}
                    >
                      {vm.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Cụm điều khiển Zoom In / Zoom Out soi chi tiết vải & cổ áo */}
              <div
                className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[var(--card)] border border-[var(--border)] text-[10px] font-bold"
                title="Phóng to / thu nhỏ áo phôi (hỗ trợ lăn chuột trực tiếp trên áo)"
              >
                <button
                  type="button"
                  disabled={previewZoom <= 0.5}
                  onClick={() => updatePreviewZoom(previewZoom - 0.25)}
                  className="p-1 rounded-md text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] disabled:opacity-40 cursor-pointer"
                  title="Thu nhỏ (-25%)"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => updatePreviewZoom(1)}
                  className={cn(
                    'px-1.5 py-0.5 rounded-md min-w-[42px] text-center transition-colors cursor-pointer',
                    previewZoom !== 1
                      ? 'bg-[#006139]/12 text-[#006139]'
                      : 'text-[var(--text)] hover:bg-[var(--surface)]'
                  )}
                  title="Bấm để đưa về kích thước chuẩn 100%"
                >
                  {Math.round(previewZoom * 100)}%
                </button>
                <button
                  type="button"
                  disabled={previewZoom >= 4}
                  onClick={() => updatePreviewZoom(previewZoom + 0.25)}
                  className="p-1 rounded-md text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] disabled:opacity-40 cursor-pointer"
                  title="Phóng to (+25%)"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                {previewZoom !== 1 && (
                  <button
                    type="button"
                    onClick={() => updatePreviewZoom(1)}
                    className="p-1 rounded-md text-[var(--muted)] hover:text-[#006139] hover:bg-[var(--surface)] cursor-pointer"
                    title="Đặt lại 100%"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Chọn nền xem trước */}
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[var(--card)] border border-[var(--border)] text-[10px] font-semibold">
                {(
                  [
                    { id: 'checker', label: 'Trong suốt' },
                    { id: 'white', label: 'Nền trắng' },
                    { id: 'slate', label: 'Nền xám' },
                  ] as const
                ).map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => setPreviewBackdrop(bg.id)}
                    className={cn(
                      'px-2 py-1 rounded-md transition-all cursor-pointer',
                      previewBackdrop === bg.id
                        ? 'bg-[#006139] text-white'
                        : 'text-[var(--muted)] hover:text-[var(--text)]'
                    )}
                  >
                    {bg.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div
            ref={previewBoxRef}
            onMouseDown={(e) => {
              if (e.button !== 0 || previewZoom <= 1) return
              didPanRef.current = false
              panStartRef.current = {
                startX: e.clientX,
                startY: e.clientY,
                initX: previewPan.x,
                initY: previewPan.y,
              }
              setIsPanningPreview(true)
            }}
            onClick={() => {
              if (didPanRef.current) {
                didPanRef.current = false
                return
              }
              setIsLogoSelected(false)
            }}
            className={cn(
              'relative w-full rounded-2xl border border-[var(--border)] shadow-xl flex items-center justify-center p-5 sm:p-6 overflow-hidden select-none transition-colors',
              previewZoom > 1 ? (isPanningPreview ? 'cursor-grabbing' : 'cursor-grab') : '',
              activeViewMode === 'both' && hasBackView
                ? 'max-w-4xl min-h-[420px]'
                : 'max-w-xl aspect-square',
              previewBackdrop === 'white'
                ? 'bg-white'
                : previewBackdrop === 'slate'
                  ? 'bg-slate-200'
                  : 'bg-[length:20px_20px] bg-[position:0_0,10px_10px]'
            )}
            style={
              previewBackdrop === 'checker'
                ? {
                    backgroundColor: '#f8fafc',
                    backgroundImage:
                      'linear-gradient(45deg, #e2e8f0 25%, transparent 25%, transparent 75%, #e2e8f0 75%), linear-gradient(45deg, #e2e8f0 25%, transparent 25%, transparent 75%, #e2e8f0 75%)',
                  }
                : undefined
            }
          >
            {mockupLoadError ? (
              <div className="text-center text-xs text-rose-600 p-4 max-w-sm">
                <p className="font-bold mb-1">Chưa nạp được phôi sản phẩm</p>
                <p className="text-[var(--muted)]">{mockupLoadError}</p>
              </div>
            ) : (
              <>
                {!isMockupReady && (
                  <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#006139]" />
                    <span>Đang nạp phôi sản phẩm 3D...</span>
                  </div>
                )}

                <div
                  className={cn(
                    'w-full items-center justify-center origin-center',
                    !isPanningPreview && 'transition-transform duration-150 ease-out',
                    !isMockupReady && 'hidden',
                    activeViewMode === 'both' && hasBackView
                      ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
                      : 'flex'
                  )}
                  style={{
                    transform: `translate(${previewPan.x}px, ${previewPan.y}px) scale(${previewZoom})`,
                  }}
                >
                  {(
                    [
                      {
                        side: 'front' as const,
                        ref: frontCanvasRef,
                        visible: activeViewMode === 'front' || activeViewMode === 'both' || !hasBackView,
                        label: activeViewMode === 'both' ? 'Mặt trước' : undefined,
                      },
                      {
                        side: 'back' as const,
                        ref: backCanvasRef,
                        visible: hasBackView && (activeViewMode === 'back' || activeViewMode === 'both'),
                        label: activeViewMode === 'both' ? 'Mặt sau' : undefined,
                      },
                    ] as const
                  ).map((stage) => (
                    <ShirtSideStage
                      key={stage.side}
                      side={stage.side}
                      badgeLabel={stage.label}
                      canvasRef={stage.ref}
                      isReady={isMockupReady}
                      isVisible={stage.visible}
                      isSideActive={activeEditSide === stage.side}
                      compact={activeViewMode === 'both' && hasBackView}
                      logo={logosBySide[stage.side]}
                      isLogoSelected={isLogoSelected}
                      snapCenterGuide={snapCenterGuide}
                      onSelectSide={(side) => setActiveEditSide(side)}
                      onSelectLogo={(side) => {
                        setActiveEditSide(side)
                        setIsLogoSelected(true)
                      }}
                      onStartDrag={(side, e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        const sideLogo = logosBySide[side]
                        setActiveEditSide(side)
                        setIsLogoSelected(true)
                        dragStartRef.current = {
                          startX: e.clientX,
                          startY: e.clientY,
                          initX: sideLogo.pos.x,
                          initY: sideLogo.pos.y,
                        }
                        setIsDraggingLogo(true)
                      }}
                      onStartResize={(side, handle, e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        setActiveEditSide(side)
                        setIsLogoSelected(true)
                        setLogoResizeState({
                          active: true,
                          handle,
                          startX: e.clientX,
                          startY: e.clientY,
                          initSize: logosBySide[side].size,
                        })
                      }}
                    />
                  ))}
                </div>

                {/* Thanh gợi ý nhanh khi đang phóng to soi chi tiết */}
                {isMockupReady && previewZoom > 1 && (
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/80 text-white text-[10px] font-medium backdrop-blur-xs shadow-md pointer-events-auto">
                    <span>
                      Đang phóng to {Math.round(previewZoom * 100)}% • Kéo áo để soi cổ, trụ & vân vải
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        updatePreviewZoom(1)
                      }}
                      className="px-1.5 py-0.5 rounded bg-white/20 hover:bg-white/30 font-bold cursor-pointer"
                    >
                      100%
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* TOAST */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900/95 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 border border-slate-700 backdrop-blur-xs animate-in fade-in slide-in-from-bottom-3 duration-200">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  )
}

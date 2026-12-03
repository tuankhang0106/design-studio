import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
  Shirt,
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
  Sliders,
  Trash2,
  Image as ImageIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ACCEPTED_IMAGE_TYPES, prepareImageFileForUpload } from '@/lib/imageFileUtils'
import { removeBackgroundWithApi } from '@/lib/bgRemoval'
import {
  FABRIC_COLOR_PALETTE,
  buildMockupBufferFromImage,
  renderColorizedShirtToCanvas,
  rgbToHex,
  type CachedMockupBuffer,
  type ColorizeOptions,
  type FabricColorSwatch,
  type ShirtColorZone,
  type ShirtZoneColors,
  type StripeStyle,
  type StripeTarget,
} from '@/lib/shirtColorizer'
import {
  SHIRT_MOCKUP_CATALOG,
  type ShirtMockupItem,
  type ShirtSide,
  type ShirtViewMode,
} from './mockup-color/mockupCatalog'
import {
  ShirtSideStage,
  type LogoResizeHandle,
  type SideLogoConfig,
} from './mockup-color/ShirtSideStage'

const CUSTOM_COLORS_STORAGE_KEY = 'mockup_custom_fabric_colors_v1'
const DEFAULT_COMPANY_LOGO = '/logo_company_vertical.png'

type PreviewBackdrop = 'checker' | 'white' | 'slate'

export default function MockupColorPage() {
  // ─── THƯ VIỆN PHÔI ÁO ───
  const [customMockups, setCustomMockups] = useState<ShirtMockupItem[]>([])
  const allMockups = [...SHIRT_MOCKUP_CATALOG, ...customMockups]
  const [selectedMockupId, setSelectedMockupId] = useState<string>(SHIRT_MOCKUP_CATALOG[0].id)
  const activeMockup = allMockups.find((m) => m.id === selectedMockupId) || SHIRT_MOCKUP_CATALOG[0]

  const [autoRemoveBgOnUpload, setAutoRemoveBgOnUpload] = useState<boolean>(true)
  const [isUploadingMockup, setIsUploadingMockup] = useState<boolean>(false)
  const [mockupLoadError, setMockupLoadError] = useState<string | null>(null)
  const [isMockupReady, setIsMockupReady] = useState<boolean>(false)

  // ─── MÀU SẮC & BẢNG MÀU VẢI (HỖ TRỢ 1 MÀU HOẶC PHỐI THÂN / TAY / BO TAY / CỔ / SỌC) ───
  const [selectedHex, setSelectedHex] = useState<string>('#006139')
  const [hexInput, setHexInput] = useState<string>('#006139')
  const [activeZone, setActiveZone] = useState<ShirtColorZone>('body')
  const [zoneColors, setZoneColors] = useState<ShirtZoneColors>({
    body: '#F8FAFC',
    collar: '#006139',
    sleeves: '#F8FAFC',
    cuffs: '#006139',
    stripe: '#F8FAFC',
    stripe2: '#FACC15',
  })
  const [stripeStyle, setStripeStyle] = useState<StripeStyle>('none')
  const [stripeTarget, setStripeTarget] = useState<StripeTarget>('both')
  const isZoneMode = Boolean(activeMockup.supportsZones && activeMockup.zoneMaskUrl)
  const effectiveHex = isZoneMode ? zoneColors[activeZone] || zoneColors.stripe : selectedHex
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

  // ─── TINH CHỈNH NẾP VẢI ───
  const [shadingStrength, setShadingStrength] = useState<number>(1.05)
  const [brightnessOffset, setBrightnessOffset] = useState<number>(0)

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
  const [mobileTab, setMobileTab] = useState<'controls' | 'preview'>('controls')
  const [isExporting, setIsExporting] = useState<boolean>(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const frontCanvasRef = useRef<HTMLCanvasElement>(null)
  const backCanvasRef = useRef<HTMLCanvasElement>(null)
  const previewBoxRef = useRef<HTMLDivElement>(null)
  const frontBufferRef = useRef<CachedMockupBuffer | null>(null)
  const backBufferRef = useRef<CachedMockupBuffer | null>(null)
  const customBlobUrlsRef = useRef<string[]>([])
  const mockupUploadRef = useRef<HTMLInputElement>(null)
  const swatchImageUploadRef = useRef<HTMLInputElement>(null)
  const logoUploadRef = useRef<HTMLInputElement>(null)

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

  // Đồng bộ ô hexInput khi chuyển tab vùng (Thân áo / Cổ áo / Tay áo)
  useEffect(() => {
    setHexInput(effectiveHex)
  }, [effectiveHex])

  // Nạp phôi áo 3D (mặt trước + mặt sau nếu có) và mask vùng phối màu vào buffer khi đổi mẫu
  useEffect(() => {
    let cancelled = false
    setIsMockupReady(false)
    setMockupLoadError(null)
    frontBufferRef.current = null
    backBufferRef.current = null

    if (!activeMockup.backImageUrl) {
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
      loadImg(activeMockup.imageUrl),
      activeMockup.zoneMaskUrl ? loadImg(activeMockup.zoneMaskUrl).catch(() => null) : Promise.resolve(null),
      activeMockup.stripeMaskUrl ? loadImg(activeMockup.stripeMaskUrl).catch(() => null) : Promise.resolve(null),
      activeMockup.backImageUrl ? loadImg(activeMockup.backImageUrl).catch(() => null) : Promise.resolve(null),
      activeMockup.backZoneMaskUrl ? loadImg(activeMockup.backZoneMaskUrl).catch(() => null) : Promise.resolve(null),
      activeMockup.backStripeMaskUrl ? loadImg(activeMockup.backStripeMaskUrl).catch(() => null) : Promise.resolve(null),
    ])
      .then(([frontImg, frontZoneImg, frontStripeImg, backImg, backZoneImg, backStripeImg]) => {
        if (cancelled) return
        const frontBuf = buildMockupBufferFromImage(frontImg, 1200, frontZoneImg, frontStripeImg)
        frontBufferRef.current = frontBuf

        const backBuf = backImg
          ? buildMockupBufferFromImage(backImg, 1200, backZoneImg, backStripeImg)
          : null
        backBufferRef.current = backBuf

        setIsMockupReady(true)

        const baseRenderOpts: ColorizeOptions = {
          hexColor: selectedHex,
          zoneColors: activeMockup.supportsZones && frontZoneImg ? zoneColors : undefined,
          stripeStyle,
          stripeTarget,
          shadingStrength,
          brightnessOffset,
        }
        if (frontCanvasRef.current) {
          renderColorizedShirtToCanvas(frontBuf, frontCanvasRef.current, baseRenderOpts)
        }
        if (backBuf && backCanvasRef.current) {
          renderColorizedShirtToCanvas(backBuf, backCanvasRef.current, {
            ...baseRenderOpts,
            zoneColors: activeMockup.supportsZones && backZoneImg ? zoneColors : undefined,
          })
        }
      })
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
    activeMockup.imageUrl,
    activeMockup.zoneMaskUrl,
    activeMockup.stripeMaskUrl,
    activeMockup.backImageUrl,
    activeMockup.backZoneMaskUrl,
    activeMockup.backStripeMaskUrl,
  ])

  // Nhuộm lại tức thì cả Mặt trước & Mặt sau khi đổi màu / vùng / kiểu sọc / nếp vải
  useEffect(() => {
    if (!isMockupReady || !frontBufferRef.current || !frontCanvasRef.current) return
    const opts: ColorizeOptions = {
      hexColor: selectedHex,
      zoneColors: isZoneMode ? zoneColors : undefined,
      stripeStyle,
      stripeTarget,
      shadingStrength,
      brightnessOffset,
    }
    renderColorizedShirtToCanvas(frontBufferRef.current, frontCanvasRef.current, opts)
    if (backBufferRef.current && backCanvasRef.current) {
      renderColorizedShirtToCanvas(backBufferRef.current, backCanvasRef.current, opts)
    }
  }, [selectedHex, zoneColors, isZoneMode, stripeStyle, stripeTarget, shadingStrength, brightnessOffset, isMockupReady])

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

  // Upload thêm phôi áo tạm thời
  const handleUploadCustomMockup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0]
    e.target.value = ''
    if (!rawFile) return

    setIsUploadingMockup(true)
    try {
      const prepared = await prepareImageFileForUpload(rawFile)
      let finalUrl = ''

      if (autoRemoveBgOnUpload) {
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
          showToast('Server AI chưa bật — đang dùng trực tiếp ảnh vừa tải lên.')
        }
      } else {
        finalUrl = URL.createObjectURL(prepared)
      }

      customBlobUrlsRef.current.push(finalUrl)
      const cleanName = rawFile.name.replace(/\.[^.]+$/, '') || 'Phôi áo tải lên'
      const newItem: ShirtMockupItem = {
        id: `custom_${Date.now()}`,
        name: cleanName,
        category: 'Tải lên',
        description: 'Phôi áo tạm trong phiên làm việc',
        imageUrl: finalUrl,
        defaultLogoSize: 18,
        defaultLogoPos: { x: 50, y: 42 },
      }
      setCustomMockups((prev) => [...prev, newItem])
      setSelectedMockupId(newItem.id)
      showToast(`Đã nạp phôi áo "${cleanName}"!`)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Không thể nạp ảnh phôi áo.')
    } finally {
      setIsUploadingMockup(false)
    }
  }

  // Hút màu màn hình bằng EyeDropper API (Chrome/Edge)
  const handleNativeEyeDropper = async () => {
    const EyeDropperCtor = (window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper
    if (!EyeDropperCtor) {
      showToast('Trình duyệt hiện tại chưa hỗ trợ ống hút màu hệ thống.')
      return
    }
    try {
      const result = await new EyeDropperCtor().open()
      if (result?.sRGBHex) {
        applyHexColor(result.sRGBHex)
        showToast(`Đã chọn màu ${result.sRGBHex.toUpperCase()}`)
      }
    } catch {
      // Người dùng nhấn Esc để hủy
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

  // Tạo PNG nền trong suốt theo chế độ xem (Mặt trước / Mặt sau / Ghép ngang 2 mặt)
  const buildFinalExportBlob = async (): Promise<Blob | null> => {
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
      return new Promise<Blob | null>((resolve) => combined.toBlob((b) => resolve(b), 'image/png', 1.0))
    }

    const useBack = activeViewMode === 'back' && hasBackView && backCanvas && backBufferRef.current
    const targetCanvas = useBack ? backCanvas! : frontCanvas
    const targetLogo = useBack ? logosBySide.back : logosBySide.front
    const outCanvas = await renderSideToCanvas(targetCanvas, targetLogo)
    if (!outCanvas) return null

    return new Promise<Blob | null>((resolve) => outCanvas.toBlob((b) => resolve(b), 'image/png', 1.0))
  }

  const handleExportPng = async () => {
    if (!isMockupReady) return
    setIsExporting(true)
    try {
      const blob = await buildFinalExportBlob()
      if (!blob) throw new Error('Không thể tạo file ảnh PNG')
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const cleanMockup = activeMockup.id.replace(/[^a-z0-9_-]/gi, '_')
      const colorTag = isZoneMode
        ? `${zoneColors.body.replace('#', '')}_${zoneColors.collar.replace('#', '')}_${zoneColors.sleeves.replace('#', '')}_${zoneColors.cuffs.replace('#', '')}${
            stripeStyle === 'single'
              ? `_1soc_${zoneColors.stripe.replace('#', '')}`
              : stripeStyle === 'double'
                ? `_2soc_${zoneColors.stripe.replace('#', '')}-${(zoneColors.stripe2 || zoneColors.stripe).replace('#', '')}`
                : ''
          }`
        : selectedHex.replace('#', '')
      const sideTag =
        activeViewMode === 'both' && hasBackView
          ? '2mat'
          : activeViewMode === 'back' && hasBackView
            ? 'sau'
            : 'truoc'
      a.href = url
      a.download = `Phoi_Ao_${cleanMockup}_${colorTag}_${sideTag}.png`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setTimeout(() => URL.revokeObjectURL(url), 4000)
      showToast(
        activeViewMode === 'both' && hasBackView
          ? 'Đã xuất ảnh PNG ghép 2 mặt Trước & Sau!'
          : isZoneMode
            ? 'Đã xuất ảnh áo Polo 3D phối màu!'
            : `Đã xuất ảnh áo màu ${selectedHex}!`
      )
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Lỗi xuất ảnh PNG.')
    } finally {
      setIsExporting(false)
    }
  }

  const handleCopyPng = async () => {
    if (!isMockupReady) return
    setIsExporting(true)
    try {
      const blob = await buildFinalExportBlob()
      if (!blob) throw new Error('Không thể tạo ảnh')
      if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        showToast('Đã copy ảnh áo (nền trong suốt) vào Clipboard!')
      } else {
        showToast('Trình duyệt không hỗ trợ copy ảnh trực tiếp — hãy dùng Xuất PNG.')
      }
    } catch {
      showToast('Không thể copy ảnh vào Clipboard.')
    } finally {
      setIsExporting(false)
    }
  }

  const findColorName = (hex: string) =>
    FABRIC_COLOR_PALETTE.find((s) => s.hex.toUpperCase() === hex.toUpperCase())?.name ||
    customSwatches.find((s) => s.hex.toUpperCase() === hex.toUpperCase())?.name ||
    'Màu tùy chỉnh'

  const activeSwatchName = findColorName(effectiveHex)

  return (
    <div className="flex flex-col h-full w-full bg-[var(--bg)] text-[var(--text)] overflow-hidden">
      {/* ─── HEADER BAR ─── */}
      <div className="flex-shrink-0 flex items-center justify-between px-3 sm:px-6 py-2.5 sm:py-3 border-b border-[var(--border)] bg-[var(--surface)] shadow-xs">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center bg-[#006139]/10 text-[#006139] border border-[#006139]/20 shadow-xs shrink-0">
            <Shirt className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="text-xs sm:text-sm font-bold tracking-tight truncate">
                Phối Màu Phôi Áo
              </span>
              <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold bg-[#006139]/10 text-[#006139] border border-[#006139]/20 shrink-0">
                Mockup Studio
              </span>
            </div>
            <span className="hidden md:block text-[11px] text-[var(--muted)] truncate">
              Chọn phôi áo mặc định, đổi màu theo bảng màu vải & giữ nguyên nếp gấp vải
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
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
            onClick={handleExportPng}
            className="text-xs font-bold gap-1.5 sm:gap-2 h-8 sm:h-8.5 px-3 sm:px-4 rounded-xl text-white bg-[#006139] hover:bg-[#004d2d] shadow-sm shadow-[#006139]/25 cursor-pointer"
          >
            {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span>
              {activeViewMode === 'both' && hasBackView
                ? 'Xuất PNG (2 mặt)'
                : activeViewMode === 'back' && hasBackView
                  ? 'Xuất PNG (Sau)'
                  : 'Xuất PNG'}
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
          <Shirt className="w-3.5 h-3.5" />
          <span>Xem Trước Áo</span>
        </button>
      </div>

      {/* ─── MAIN 2-COLUMN WORKSPACE ─── */}
      <div className="flex-1 flex overflow-hidden">
        {/* CỘT TRÁI: CHỌN PHÔI, MÀU SẮC & LOGO */}
        <div
          className={cn(
            'w-full lg:w-[44%] xl:w-[42%] border-r border-[var(--border)] flex-col overflow-y-auto p-3.5 sm:p-5 gap-4 bg-[var(--surface)] scrollbar-thin',
            mobileTab === 'controls' ? 'flex' : 'hidden lg:flex'
          )}
        >
          {/* CARD 1: THƯ VIỆN PHÔI ÁO */}
          <div className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <Shirt className="w-4 h-4 text-[#006139]" />
                <span className="text-xs font-bold tracking-wide uppercase">
                  1. Chọn Phôi Áo Mặc Định
                </span>
              </div>
              <span className="text-[10px] font-semibold text-[var(--muted)]">
                {allMockups.length} mẫu
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {allMockups.map((item) => {
                const active = item.id === activeMockup.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedMockupId(item.id)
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
                    }}
                    className={cn(
                      'p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 bg-[var(--surface)] relative',
                      active
                        ? 'border-[#006139] ring-2 ring-[#006139]/25 bg-emerald-50/40 dark:bg-emerald-950/20'
                        : 'border-[var(--border)] hover:border-[#006139]/50'
                    )}
                  >
                    {item.backImageUrl && (
                      <span className="absolute top-2.5 right-2.5 z-10 px-1.5 py-0.5 rounded-md bg-[#006139]/90 text-white text-[8.5px] font-bold shadow-2xs">
                        3D • 2 mặt
                      </span>
                    )}
                    <div className="w-full aspect-square rounded-lg bg-slate-100 dark:bg-slate-800/80 p-1.5 flex items-center justify-center overflow-hidden">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-[11px] font-bold truncate text-[var(--text)]">
                        {item.name}
                      </span>
                      <span className="text-[9.5px] text-[var(--muted)] truncate">
                        {item.description}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Tải thêm phôi áo tạm */}
            <div className="flex flex-col gap-2 pt-2 border-t border-[var(--border)]">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label className="flex items-center gap-1.5 text-[10.5px] text-[var(--muted)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoRemoveBgOnUpload}
                    onChange={(e) => setAutoRemoveBgOnUpload(e.target.checked)}
                    className="w-3.5 h-3.5 accent-[#006139] rounded"
                  />
                  <span>Tự tách nền AI khi tải phôi mới</span>
                </label>

                <button
                  type="button"
                  disabled={isUploadingMockup}
                  onClick={() => mockupUploadRef.current?.click()}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#006139] bg-[#006139]/10 hover:bg-[#006139]/20 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isUploadingMockup ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Upload className="w-3 h-3" />
                  )}
                  <span>{isUploadingMockup ? 'Đang xử lý...' : 'Thử phôi áo khác'}</span>
                </button>
                <input
                  ref={mockupUploadRef}
                  type="file"
                  accept={ACCEPTED_IMAGE_TYPES}
                  className="hidden"
                  onChange={handleUploadCustomMockup}
                />
              </div>
              <span className="text-[10px] text-[var(--muted)] italic">
                💡 Để thêm phôi cố định vào thư viện, đặt ảnh áo trắng nền trong suốt vào thư mục{' '}
                <code>public/mockups/</code>.
              </span>
            </div>
          </div>

          {/* CARD 2: BẢNG MÀU VẢI (COLOR PALETTE) */}
          <div className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-[#006139]" />
                <span className="text-xs font-bold tracking-wide uppercase">
                  2. Chọn Màu Áo (Color Palette)
                </span>
              </div>
              <span className="text-[10px] font-bold text-[#006139] truncate max-w-[140px]">
                {activeSwatchName}
              </span>
            </div>

            {/* Bộ chọn vùng phối màu (Thân áo / Tay áo / Bo tay / Cổ áo) & Kiểu sọc cho phôi Polo */}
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
                      title="Cho màu tay áo giống màu thân áo"
                    >
                      Tay = Thân
                    </button>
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
                      title="Đồng bộ cả thân, tay, bo tay và cổ theo màu thân áo"
                    >
                      1 màu
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'body', label: 'Thân áo' },
                      { id: 'sleeves', label: 'Tay áo' },
                      { id: 'cuffs', label: 'Bo tay' },
                      { id: 'collar', label: 'Cổ áo' },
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

                {/* Kiểu bo cổ & bo tay: Trơn / 1 sọc / 2 sọc */}
                {activeMockup.stripeMaskUrl && (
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
              </div>
            )}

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
          </div>

          {/* CARD 3: TINH CHỈNH NẾP VẢI & ÁNH SÁNG */}
          <div className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#006139]" />
                <span className="text-xs font-bold tracking-wide uppercase">
                  3. Tinh Chỉnh Nếp Vải & Ánh Sáng
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShadingStrength(1.05)
                  setBrightnessOffset(0)
                }}
                className="flex items-center gap-1 text-[10.5px] text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Mặc định</span>
              </button>
            </div>

            <div className="flex flex-col gap-2.5 text-xs">
              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[var(--muted)]">Độ nổi nếp gấp vải:</span>
                  <span className="font-bold text-[#006139]">{Math.round(shadingStrength * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={170}
                  step={5}
                  value={Math.round(shadingStrength * 100)}
                  onChange={(e) => setShadingStrength(+e.target.value / 100)}
                  className="w-full accent-[#006139] cursor-pointer"
                />
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[var(--muted)]">Độ sáng tổng thể:</span>
                  <span className="font-bold text-[#006139]">
                    {brightnessOffset > 0 ? `+${brightnessOffset}` : brightnessOffset}
                  </span>
                </div>
                <input
                  type="range"
                  min={-25}
                  max={25}
                  step={1}
                  value={brightnessOffset}
                  onChange={(e) => setBrightnessOffset(+e.target.value)}
                  className="w-full accent-[#006139] cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* CARD 4: UPLOAD LOGO LÊN ÁO (KÍCH THƯỚC & VỊ TRÍ ĐỘC LẬP TRƯỚC / SAU) */}
          <div className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)] gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#006139]" />
                <span className="text-xs font-bold tracking-wide uppercase">
                  4. Upload Logo Lên Áo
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
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={isLogoRemovingBg}
                      onClick={() => logoUploadRef.current?.click()}
                      className="px-2.5 py-1 rounded-lg text-[10.5px] font-semibold border border-[var(--border)] bg-[var(--card)] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                    >
                      Đổi logo
                    </button>
                    {currentLogo.rawFile && (
                      <button
                        type="button"
                        disabled={isLogoRemovingBg}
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
                  <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-semibold text-[var(--muted)]">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--card)] border border-[var(--border)]">
                      <span className="w-2.5 h-2.5 rounded-full border border-black/15" style={{ backgroundColor: zoneColors.body }} />
                      Thân
                    </span>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--card)] border border-[var(--border)]">
                      <span className="w-2.5 h-2.5 rounded-full border border-black/15" style={{ backgroundColor: zoneColors.collar }} />
                      Cổ
                    </span>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--card)] border border-[var(--border)]">
                      <span className="w-2.5 h-2.5 rounded-full border border-black/15" style={{ backgroundColor: zoneColors.sleeves }} />
                      Tay
                    </span>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--card)] border border-[var(--border)]">
                      <span className="w-2.5 h-2.5 rounded-full border border-black/15" style={{ backgroundColor: zoneColors.cuffs }} />
                      Bo tay
                    </span>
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
            onClick={() => setIsLogoSelected(false)}
            className={cn(
              'relative w-full rounded-2xl border border-[var(--border)] shadow-xl flex items-center justify-center p-5 sm:p-6 overflow-hidden select-none transition-all',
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
                <p className="font-bold mb-1">Chưa nạp được phôi áo</p>
                <p className="text-[var(--muted)]">{mockupLoadError}</p>
              </div>
            ) : (
              <>
                {!isMockupReady && (
                  <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#006139]" />
                    <span>Đang nạp phôi áo 3D...</span>
                  </div>
                )}

                <div
                  className={cn(
                    'w-full items-center justify-center',
                    !isMockupReady && 'hidden',
                    activeViewMode === 'both' && hasBackView
                      ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
                      : 'flex'
                  )}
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

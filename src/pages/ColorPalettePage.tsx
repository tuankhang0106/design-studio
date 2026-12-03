import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
  Upload,
  Download,
  Copy,
  Trash2,
  Check,
  Image as ImageIcon,
  ZoomIn,
  ZoomOut,
  FileImage,
  CheckCircle2,
  Loader2,
} from 'lucide-react'
import { isHeicFile, isSupportedImageFile, prepareImageFileForUpload } from '@/lib/imageFileUtils'

// Logo công ty dọc chuẩn
const DEFAULT_WATERMARK_LOGO = '/logo_company_vertical.png'

interface UploadedFileItem {
  id: string
  file: File
  name: string
  url: string
  width: number
  height: number
  sizeText: string
}

export default function ColorPalettePage() {
  // ─── DANH SÁCH ẢNH & ẢNH ĐANG CHỌN ───
  const [items, setItems] = useState<UploadedFileItem[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  // ─── CÀI ĐẶT WATERMARK ───
  const [watermarkEnabled, setWatermarkEnabled] = useState(true)
  const [watermarkSrc, setWatermarkSrc] = useState<string>(DEFAULT_WATERMARK_LOGO)
  const [watermarkOpacity, setWatermarkOpacity] = useState<number>(65) // 5% - 100%
  const [watermarkSize, setWatermarkSize] = useState<number>(30) // 10% - 80% (tỉ lệ chiều rộng ảnh)
  const [watermarkPos, setWatermarkPos] = useState<{ x: number; y: number }>({ x: 50, y: 50 }) // Mặc định chính giữa 50%, 50%

  // ─── TÙY CHỌN XUẤT ───
  const [exportFormat, setExportFormat] = useState<'png' | 'jpeg'>('png')
  const [isExporting, setIsExporting] = useState(false)
  const [isBatchExporting, setIsBatchExporting] = useState(false)
  const [copySuccess, setCopySuccess] = useState(false)

  // ─── ZOOM & PREVIEW ───
  const [zoomLevel, setZoomLevel] = useState<number>(100) // %

  // ─── TRẠNG THÁI CHUYỂN ĐỔI HEIC (IPHONE) ───
  const [isConvertingHeic, setIsConvertingHeic] = useState(false)
  const [heicStatusText, setHeicStatusText] = useState('')

  // ─── REFS ───
  const fileInputRef = useRef<HTMLInputElement>(null)
  const watermarkInputRef = useRef<HTMLInputElement>(null)
  const previewContainerRef = useRef<HTMLDivElement>(null)

  // ─── XỬ LÝ NẠP FILE ẢNH (HỖ TRỢ CẢ HEIC, JPG, PNG, WEBP) ───
  const processFiles = useCallback(async (files: FileList | File[]) => {
    const candidateFiles = Array.from(files).filter(isSupportedImageFile)
    if (candidateFiles.length === 0) return

    for (const rawFile of candidateFiles) {
      let fileToLoad = rawFile
      let url = ''

      if (isHeicFile(rawFile)) {
        setIsConvertingHeic(true)
        try {
          fileToLoad = await prepareImageFileForUpload(rawFile, (msg) => setHeicStatusText(msg))
          url = URL.createObjectURL(fileToLoad)
        } catch (err) {
          console.error('Lỗi chuyển đổi HEIC:', err)
          alert(`Không thể đọc định dạng HEIC của file "${rawFile.name}". Vui lòng thử lại!`)
          setIsConvertingHeic(false)
          setHeicStatusText('')
          continue
        } finally {
          setIsConvertingHeic(false)
          setHeicStatusText('')
        }
      } else {
        url = URL.createObjectURL(fileToLoad)
      }

      await new Promise<void>((resolve) => {
        const img = new Image()
        img.onload = () => {
          const sizeKB = Math.round(fileToLoad.size / 1024)
          const sizeText = sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`
          const newItem: UploadedFileItem = {
            id: `img_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            file: fileToLoad,
            name: fileToLoad.name,
            url,
            width: img.naturalWidth || img.width,
            height: img.naturalHeight || img.height,
            sizeText,
          }
          setItems((prev) => {
            const next = [...prev, newItem]
            if (!activeId) {
              setActiveId(newItem.id)
            }
            return next
          })
          resolve()
        }
        img.onerror = () => {
          URL.revokeObjectURL(url)
          resolve()
        }
        img.src = url
      })
    }
  }, [activeId])

  // Lắng nghe Paste ảnh từ Clipboard (Ctrl + V)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (e.clipboardData && e.clipboardData.files && e.clipboardData.files.length > 0) {
        processFiles(e.clipboardData.files)
      }
    }
    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  }, [processFiles])

  // Cleanup blob URLs khi component unmount
  useEffect(() => {
    return () => {
      items.forEach((item) => {
        if (item.url.startsWith('blob:')) URL.revokeObjectURL(item.url)
      })
      if (watermarkSrc.startsWith('blob:')) URL.revokeObjectURL(watermarkSrc)
    }
  }, [items, watermarkSrc])

  const activeItem = items.find((i) => i.id === activeId) || items[0] || null

  // Đổi logo watermark riêng
  const handleCustomWatermarkUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (watermarkSrc.startsWith('blob:')) URL.revokeObjectURL(watermarkSrc)
    const url = URL.createObjectURL(file)
    setWatermarkSrc(url)
    e.target.value = ''
  }

  // Xóa ảnh hiện tại
  const handleDeleteActive = () => {
    if (!activeItem) return
    if (activeItem.url.startsWith('blob:')) URL.revokeObjectURL(activeItem.url)
    setItems((prev) => {
      const next = prev.filter((i) => i.id !== activeItem.id)
      if (next.length > 0) {
        setActiveId(next[0].id)
      } else {
        setActiveId(null)
      }
      return next
    })
  }

  // Xóa tất cả ảnh
  const handleClearAll = () => {
    items.forEach((i) => {
      if (i.url.startsWith('blob:')) URL.revokeObjectURL(i.url)
    })
    setItems([])
    setActiveId(null)
  }

  // ─── RENDER CANVAS ĐỂ XUẤT ẢNH ───
  const renderWatermarkedCanvas = async (item: UploadedFileItem): Promise<HTMLCanvasElement> => {
    return new Promise(async (resolve, reject) => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = item.width
        canvas.height = item.height
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('Cannot get canvas context'))

        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'

        // 1. Vẽ ảnh gốc bảng màu
        const baseImg = new Image()
        baseImg.crossOrigin = 'anonymous'
        await new Promise((res, rej) => {
          baseImg.onload = res
          baseImg.onerror = rej
          baseImg.src = item.url
        })
        ctx.drawImage(baseImg, 0, 0, canvas.width, canvas.height)

        // 2. Vẽ logo watermark nếu được bật
        if (watermarkEnabled && watermarkSrc) {
          const wmImg = new Image()
          wmImg.crossOrigin = 'anonymous'
          await new Promise((res, rej) => {
            wmImg.onload = res
            wmImg.onerror = rej
            wmImg.src = watermarkSrc
          })

          const wmNaturalW = wmImg.naturalWidth || wmImg.width
          const wmNaturalH = wmImg.naturalHeight || wmImg.height
          const wmRatio = wmNaturalH / wmNaturalW

          // Chiều rộng logo theo % chiều rộng ảnh gốc
          const wmW = canvas.width * (watermarkSize / 100)
          const wmH = wmW * wmRatio

          // Tọa độ tâm logo (Mặc định chính giữa: x=50%, y=50%)
          const centerX = (watermarkPos.x / 100) * canvas.width
          const centerY = (watermarkPos.y / 100) * canvas.height

          const drawX = centerX - wmW / 2
          const drawY = centerY - wmH / 2

          ctx.save()
          ctx.globalAlpha = watermarkOpacity / 100
          ctx.drawImage(wmImg, drawX, drawY, wmW, wmH)
          ctx.restore()
        }

        resolve(canvas)
      } catch (err) {
        reject(err)
      }
    })
  }

  // ─── TẢI 1 ẢNH ĐANG CHỌN ───
  const handleDownloadActive = async () => {
    if (!activeItem || isExporting) return
    setIsExporting(true)
    try {
      const canvas = await renderWatermarkedCanvas(activeItem)
      const mime = exportFormat === 'png' ? 'image/png' : 'image/jpeg'
      const quality = exportFormat === 'jpeg' ? 0.95 : undefined

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            setIsExporting(false)
            return
          }
          const baseName = activeItem.name.replace(/\.[^/.]+$/, '')
          const filename = `${baseName}_watermark_${Date.now()}.${exportFormat}`
          const link = document.createElement('a')
          link.download = filename
          link.href = URL.createObjectURL(blob)
          link.click()
          setTimeout(() => URL.revokeObjectURL(link.href), 1500)
          setIsExporting(false)
        },
        mime,
        quality
      )
    } catch (err) {
      console.error('Lỗi xuất ảnh:', err)
      setIsExporting(false)
      alert('Không thể xuất ảnh. Vui lòng thử lại!')
    }
  }

  // ─── SAO CHÉP ẢNH VÀO CLIPBOARD ───
  const handleCopyClipboard = async () => {
    if (!activeItem || copySuccess) return
    try {
      const canvas = await renderWatermarkedCanvas(activeItem)
      canvas.toBlob(async (blob) => {
        if (!blob) return
        try {
          // Clipboard Item requires image/png
          await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob }),
          ])
          setCopySuccess(true)
          setTimeout(() => setCopySuccess(false), 2200)
        } catch {
          alert('Trình duyệt không hỗ trợ sao chép ảnh trực tiếp. Vui lòng dùng nút Tải Về!')
        }
      }, 'image/png')
    } catch (err) {
      console.error(err)
    }
  }

  // ─── TẢI HÀNG LOẠT TẤT CẢ ẢNH ───
  const handleBatchDownload = async () => {
    if (items.length === 0 || isBatchExporting) return
    setIsBatchExporting(true)

    try {
      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        const canvas = await renderWatermarkedCanvas(item)
        const mime = exportFormat === 'png' ? 'image/png' : 'image/jpeg'
        const quality = exportFormat === 'jpeg' ? 0.95 : undefined

        await new Promise<void>((resolve) => {
          canvas.toBlob(
            (blob) => {
              if (blob) {
                const baseName = item.name.replace(/\.[^/.]+$/, '')
                const filename = `${baseName}_watermark_${Date.now()}_${i + 1}.${exportFormat}`
                const link = document.createElement('a')
                link.download = filename
                link.href = URL.createObjectURL(blob)
                link.click()
                setTimeout(() => URL.revokeObjectURL(link.href), 1500)
              }
              // Nghỉ 300ms giữa các lần tải để trình duyệt không chặn popup tải hàng loạt
              setTimeout(resolve, 350)
            },
            mime,
            quality
          )
        })
      }
    } catch (err) {
      console.error('Lỗi tải hàng loạt:', err)
    } finally {
      setIsBatchExporting(false)
    }
  }

  return (
    <div className="flex flex-col h-full w-full bg-[var(--bg)] text-[var(--text)] select-none overflow-hidden">
      {/* ─── THANH TIÊU ĐỀ STUDIO BẢNG MÀU ─── */}
      <header className="h-14 border-b border-[var(--border)] bg-[var(--card)] px-5 flex items-center justify-between shrink-0 shadow-xs z-10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#006139]/10 text-[#006139] flex items-center justify-center font-bold text-sm shadow-inner">
            <ImageIcon className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-[var(--text)] tracking-tight">
                Bảng Màu & Mẫu Vải Studio
              </h1>
              <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-[#006139]/10 text-[#006139] border border-[#006139]/20">
                Watermark Trung Tâm
              </span>
            </div>
            <p className="text-[11px] text-[var(--muted)]">
              Gắn logo watermark chính giữa bảng màu có sẵn, bảo vệ bản quyền & xuất ảnh sắc nét
            </p>
          </div>
        </div>

        {/* CÁC THAO TÁC XUẤT ẢNH TRÊN HEADER */}
        <div className="flex items-center gap-2">
          {activeItem && (
            <>
              <button
                type="button"
                onClick={handleCopyClipboard}
                disabled={copySuccess}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--hover)] text-xs font-medium text-[var(--text)] transition cursor-pointer"
                title="Sao chép ảnh đã gắn watermark vào clipboard"
              >
                {copySuccess ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-600 font-semibold">Đã sao chép!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[var(--muted)]" />
                    <span>Sao chép</span>
                  </>
                )}
              </button>

              {items.length > 1 && (
                <button
                  type="button"
                  onClick={handleBatchDownload}
                  disabled={isBatchExporting}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#006139]/30 bg-[#006139]/10 hover:bg-[#006139]/15 text-xs font-semibold text-[#006139] transition cursor-pointer"
                  title="Tải tất cả các ảnh đã đóng dấu watermark"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isBatchExporting ? 'Đang tải...' : `Tải tất cả (${items.length})`}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleDownloadActive}
                disabled={isExporting}
                className="flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-[#006139] hover:bg-[#004d2d] shadow-sm shadow-[#006139]/30 active:scale-[0.98] transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{isExporting ? 'Đang xử lý...' : 'Tải Ảnh HD Về'}</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* ─── NỘI DUNG CHÍNH: 2 CỘT (ĐIỀU KHIỂN & PREVIEW) ─── */}
      <div className="flex-1 flex overflow-hidden">
        {/* ─── CỘT TRÁI: ĐIỀU KHIỂN (350px) ─── */}
        <aside className="w-[360px] border-r border-[var(--border)] bg-[var(--card)] flex flex-col shrink-0 overflow-y-auto">
          <div className="p-4 space-y-4">
            {/* CARD 1: TẢI ẢNH BẢNG MÀU */}
            <div className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/50 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-md bg-[#006139]/10 text-[#006139] flex items-center justify-center font-bold text-xs">
                    1
                  </div>
                  <span className="text-xs font-bold text-[var(--text)]">Ảnh Bảng Màu Có Sẵn</span>
                </div>
                {items.length > 0 && (
                  <span className="text-[11px] text-[var(--muted)] font-medium">
                    {items.length} ảnh
                  </span>
                )}
              </div>

              {/* NÚT / KHU VỰC CHỌN ẢNH */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.heic,.HEIC,.heif,.HEIF"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) processFiles(e.target.files)
                  e.target.value = ''
                }}
              />

              {/* THÔNG BÁO CHUYỂN ĐỔI HEIC TỪ IPHONE */}
              {isConvertingHeic && (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs animate-pulse">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600 shrink-0" />
                  <span className="font-medium text-[11px]">{heicStatusText || 'Đang giải mã ảnh HEIC từ iPhone...'}</span>
                </div>
              )}

              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setIsDragging(false)
                  if (e.dataTransfer.files) processFiles(e.dataTransfer.files)
                }}
                className={`border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center gap-2 text-center cursor-pointer transition ${
                  isDragging
                    ? 'border-[#006139] bg-[#006139]/5'
                    : 'border-[var(--border)] hover:border-[#006139]/50 hover:bg-[var(--card)]'
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-[#006139]/10 text-[#006139] flex items-center justify-center">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-[var(--text)]">
                    Kéo thả hoặc bấm để chọn ảnh
                  </p>
                  <p className="text-[10px] text-[var(--muted)]">
                    Hỗ trợ JPG, PNG, WEBP, <b className="text-[#006139]">HEIC (iPhone)</b> • Cho phép chọn nhiều ảnh • Có thể dán nhanh <kbd className="px-1 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] text-[9px] font-mono">Ctrl+V</kbd>
                  </p>
                </div>
              </div>

              {/* DANH SÁCH ẢNH ĐÃ NẠP (NẾU CÓ NHIỀU ẢNH) */}
              {items.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-[11px] text-[var(--muted)]">
                    <span>Danh sách ảnh đã tải lên:</span>
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="text-red-500 hover:text-red-600 font-medium cursor-pointer"
                    >
                      Xóa tất cả
                    </button>
                  </div>
                  <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => setActiveId(item.id)}
                        className={`flex items-center gap-2 p-1.5 rounded-lg border text-xs cursor-pointer transition ${
                          item.id === activeItem?.id
                            ? 'border-[#006139] bg-[#006139]/5 font-semibold text-[#006139]'
                            : 'border-[var(--border)] hover:bg-[var(--hover)] text-[var(--text)]'
                        }`}
                      >
                        <img
                          src={item.url}
                          alt={item.name}
                          className="w-8 h-8 rounded object-cover border border-slate-200 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="truncate text-[11px] leading-tight">{item.name}</p>
                          <p className="text-[10px] text-[var(--muted)] leading-tight font-normal">
                            {item.width} × {item.height} px • {item.sizeText}
                          </p>
                        </div>
                        {item.id === activeItem?.id && (
                          <CheckCircle2 className="w-4 h-4 text-[#006139] shrink-0" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* CARD 2: CÀI ĐẶT LOGO WATERMARK (CHÍNH GIỮA) */}
            <div className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/50 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-md bg-[#006139]/10 text-[#006139] flex items-center justify-center font-bold text-xs">
                    2
                  </div>
                  <span className="text-xs font-bold text-[var(--text)]">Logo Watermark</span>
                </div>
                {/* BẬT / TẮT WATERMARK */}
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <span className="text-[11px] text-[var(--muted)] font-medium">Bật watermark</span>
                  <input
                    type="checkbox"
                    checked={watermarkEnabled}
                    onChange={(e) => setWatermarkEnabled(e.target.checked)}
                    className="w-3.5 h-3.5 accent-[#006139] rounded cursor-pointer"
                  />
                </label>
              </div>

              {/* LOGO HIỆN TẠI & THAY ĐỔI */}
              <div className="p-2.5 rounded-lg border border-[var(--border)] bg-[var(--card)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                    <img
                      src={watermarkSrc}
                      alt="Watermark Logo"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[var(--text)] truncate">
                      {watermarkSrc === DEFAULT_WATERMARK_LOGO
                        ? 'Logo Chuỗi Dọc Chuẩn'
                        : 'Logo Tùy Chỉnh'}
                    </p>
                    <p className="text-[10px] text-[var(--muted)]">Vị trí: Ngay tâm chính giữa (50%, 50%)</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    ref={watermarkInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleCustomWatermarkUpload}
                  />
                  <button
                    type="button"
                    onClick={() => watermarkInputRef.current?.click()}
                    className="px-2 py-1 rounded border border-[var(--border)] text-[10px] font-semibold text-[var(--text)] hover:bg-[var(--hover)] transition cursor-pointer"
                    title="Tải lên logo watermark khác"
                  >
                    Đổi logo
                  </button>
                  {watermarkSrc !== DEFAULT_WATERMARK_LOGO && (
                    <button
                      type="button"
                      onClick={() => setWatermarkSrc(DEFAULT_WATERMARK_LOGO)}
                      className="px-2 py-1 rounded text-[10px] font-semibold text-slate-500 hover:text-black cursor-pointer"
                      title="Dùng lại logo gốc chuẩn"
                    >
                      Mặc định
                    </button>
                  )}
                </div>
              </div>

              {/* THANH TRƯỢT 1: ĐỘ MỜ (OPACITY) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--text)]">Độ mờ (Opacity)</span>
                  <span className="font-bold text-[#006139]">{watermarkOpacity}%</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="100"
                  step="5"
                  value={watermarkOpacity}
                  disabled={!watermarkEnabled}
                  onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
                  className="w-full accent-[#006139] cursor-pointer disabled:opacity-40"
                />
                <div className="flex items-center justify-between gap-1 pt-0.5">
                  {[30, 50, 65, 85].map((val) => (
                    <button
                      key={val}
                      type="button"
                      disabled={!watermarkEnabled}
                      onClick={() => setWatermarkOpacity(val)}
                      className={`flex-1 py-1 rounded text-[10px] font-medium border transition cursor-pointer disabled:opacity-40 ${
                        watermarkOpacity === val
                          ? 'border-[#006139] bg-[#006139]/10 text-[#006139] font-bold'
                          : 'border-[var(--border)] bg-[var(--card)] hover:bg-[var(--hover)] text-[var(--muted)]'
                      }`}
                    >
                      {val}%
                    </button>
                  ))}
                </div>
              </div>

              {/* THANH TRƯỢT 2: KÍCH THƯỚC LOGO (SIZE / SCALE) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--text)]">Kích thước logo (Size)</span>
                  <span className="font-bold text-[#006139]">{watermarkSize}% ảnh</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="80"
                  step="2"
                  value={watermarkSize}
                  disabled={!watermarkEnabled}
                  onChange={(e) => setWatermarkSize(Number(e.target.value))}
                  className="w-full accent-[#006139] cursor-pointer disabled:opacity-40"
                />
                <div className="flex items-center justify-between gap-1 pt-0.5">
                  {[20, 30, 45, 60].map((val) => (
                    <button
                      key={val}
                      type="button"
                      disabled={!watermarkEnabled}
                      onClick={() => setWatermarkSize(val)}
                      className={`flex-1 py-1 rounded text-[10px] font-medium border transition cursor-pointer disabled:opacity-40 ${
                        watermarkSize === val
                          ? 'border-[#006139] bg-[#006139]/10 text-[#006139] font-bold'
                          : 'border-[var(--border)] bg-[var(--card)] hover:bg-[var(--hover)] text-[var(--muted)]'
                      }`}
                    >
                      {val}%
                    </button>
                  ))}
                </div>
              </div>

              {/* VỊ TRÍ GỢI Ý (MẶC ĐỊNH LÀ CHÍNH GIỮA) */}
              <div className="pt-1">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text)] mb-1.5">
                  <span>Vị trí logo:</span>
                  <span className="text-[10px] text-[#006139] font-bold">
                    {watermarkPos.x === 50 && watermarkPos.y === 50
                      ? 'Chính giữa (Mặc định chuẩn)'
                      : `${watermarkPos.x}%, ${watermarkPos.y}%`}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { label: 'Góc trên T', x: 20, y: 20 },
                    { label: 'Chính giữa', x: 50, y: 50 },
                    { label: 'Góc trên P', x: 80, y: 20 },
                    { label: 'Góc dưới T', x: 20, y: 80 },
                    { label: 'Trung tâm dưới', x: 50, y: 75 },
                    { label: 'Góc dưới P', x: 80, y: 80 },
                  ].map((pos) => {
                    const isSelected = watermarkPos.x === pos.x && watermarkPos.y === pos.y
                    return (
                      <button
                        key={pos.label}
                        type="button"
                        disabled={!watermarkEnabled}
                        onClick={() => setWatermarkPos({ x: pos.x, y: pos.y })}
                        className={`py-1 rounded text-[10px] font-medium border transition cursor-pointer disabled:opacity-40 ${
                          isSelected
                            ? 'border-[#006139] bg-[#006139] text-white font-bold'
                            : 'border-[var(--border)] bg-[var(--card)] hover:bg-[var(--hover)] text-[var(--text)]'
                        }`}
                      >
                        {pos.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* CARD 3: TÙY CHỌN ĐỊNH DẠNG XUẤT */}
            <div className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/50 space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-[#006139]/10 text-[#006139] flex items-center justify-center font-bold text-xs">
                  3
                </div>
                <span className="text-xs font-bold text-[var(--text)]">Định Dạng Xuất</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setExportFormat('png')}
                  className={`flex flex-col items-center justify-center p-2 rounded-lg border text-xs cursor-pointer transition ${
                    exportFormat === 'png'
                      ? 'border-[#006139] bg-[#006139]/10 font-bold text-[#006139]'
                      : 'border-[var(--border)] bg-[var(--card)] text-[var(--muted)] hover:bg-[var(--hover)]'
                  }`}
                >
                  <span className="font-bold text-xs">PNG</span>
                  <span className="text-[10px] opacity-80">Nét nhất 100%</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExportFormat('jpeg')}
                  className={`flex flex-col items-center justify-center p-2 rounded-lg border text-xs cursor-pointer transition ${
                    exportFormat === 'jpeg'
                      ? 'border-[#006139] bg-[#006139]/10 font-bold text-[#006139]'
                      : 'border-[var(--border)] bg-[var(--card)] text-[var(--muted)] hover:bg-[var(--hover)]'
                  }`}
                >
                  <span className="font-bold text-xs">JPG</span>
                  <span className="text-[10px] opacity-80">Dung lượng nhẹ</span>
                </button>
              </div>

              {activeItem && (
                <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between text-[11px] text-[var(--muted)]">
                  <span>Ảnh đang chọn:</span>
                  <button
                    type="button"
                    onClick={handleDeleteActive}
                    className="text-red-500 hover:text-red-600 font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xóa ảnh này</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* ─── CỘT PHẢI: KHUNG XEM TRƯỚC (LIVE PREVIEW) ─── */}
        <main className="flex-1 flex flex-col bg-slate-900/5 dark:bg-slate-950/40 relative overflow-hidden">
          {/* THANH ĐIỀU KHIỂN PREVIEW TRÊN CÙNG */}
          <div className="h-10 border-b border-[var(--border)] bg-[var(--card)]/80 backdrop-blur-xs px-4 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              {activeItem ? (
                <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                  <span className="font-semibold text-[var(--text)]">{activeItem.name}</span>
                  <span>•</span>
                  <span>
                    {activeItem.width} × {activeItem.height} px
                  </span>
                  <span>•</span>
                  <span>{activeItem.sizeText}</span>
                </div>
              ) : (
                <span className="text-xs text-[var(--muted)]">Chưa có ảnh nào được chọn</span>
              )}
            </div>

            {/* CÔNG CỤ ZOOM PREVIEW */}
            {activeItem && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => Math.max(25, z - 15))}
                  className="w-7 h-7 rounded border border-[var(--border)] flex items-center justify-center hover:bg-[var(--hover)] text-[var(--text)] cursor-pointer"
                  title="Thu nhỏ"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-mono font-medium w-12 text-center text-[var(--text)]">
                  {zoomLevel}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => Math.min(200, z + 15))}
                  className="w-7 h-7 rounded border border-[var(--border)] flex items-center justify-center hover:bg-[var(--hover)] text-[var(--text)] cursor-pointer"
                  title="Phóng to"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomLevel(100)}
                  className="px-2 py-1 rounded border border-[var(--border)] text-[10px] font-medium hover:bg-[var(--hover)] text-[var(--muted)] hover:text-[var(--text)] cursor-pointer ml-1"
                >
                  Chuẩn 100%
                </button>
              </div>
            )}
          </div>

          {/* VÙNG HIỂN THỊ ẢNH (CANVAS PREVIEW CONTAINER) */}
          <div
            ref={previewContainerRef}
            className="flex-1 overflow-auto p-6 flex items-center justify-center relative"
            style={{
              backgroundImage:
                'radial-gradient(var(--border) 1px, transparent 1px)',
              backgroundSize: '16px 16px',
            }}
          >
            {activeItem ? (
              <div
                className="relative shadow-2xl rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 transition-transform duration-100 ease-out"
                style={{
                  transform: `scale(${zoomLevel / 100})`,
                  transformOrigin: 'center center',
                  maxWidth: '90%',
                  maxHeight: '85vh',
                }}
              >
                {/* 1. Ảnh gốc bảng màu */}
                <img
                  src={activeItem.url}
                  alt={activeItem.name}
                  className="w-auto h-auto max-w-full max-h-[80vh] object-contain block pointer-events-none"
                />

                {/* 2. Logo Watermark hiển thị trực tiếp (Chính giữa) */}
                {watermarkEnabled && watermarkSrc && (
                  <div
                    className="absolute pointer-events-none flex items-center justify-center transition-all duration-75"
                    style={{
                      left: `${watermarkPos.x}%`,
                      top: `${watermarkPos.y}%`,
                      transform: 'translate(-50%, -50%)',
                      width: `${watermarkSize}%`,
                      opacity: watermarkOpacity / 100,
                    }}
                  >
                    <img
                      src={watermarkSrc}
                      alt="Watermark Overlay"
                      className="w-full h-auto object-contain drop-shadow-sm select-none"
                    />
                  </div>
                )}
              </div>
            ) : (
              /* EMPTY STATE: KHI CHƯA CÓ ẢNH */
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setIsDragging(false)
                  if (e.dataTransfer.files) processFiles(e.dataTransfer.files)
                }}
                className="flex flex-col items-center justify-center max-w-md p-10 rounded-2xl border-2 border-dashed border-[var(--border)] hover:border-[#006139] bg-[var(--card)]/60 text-center cursor-pointer transition group shadow-sm"
              >
                <div className="w-16 h-16 rounded-2xl bg-[#006139]/10 text-[#006139] flex items-center justify-center mb-4 group-hover:scale-105 transition">
                  <FileImage className="w-8 h-8" />
                </div>
                <h3 className="text-base font-bold text-[var(--text)] mb-1">
                  Chưa có ảnh bảng màu nào
                </h3>
                <p className="text-xs text-[var(--muted)] mb-5 max-w-xs leading-relaxed">
                  Kéo và thả bức ảnh bảng màu hoặc mẫu vải có sẵn của bạn vào đây (hỗ trợ JPG, PNG, WEBP và cả <b>HEIC từ iPhone</b>), hoặc bấm nút bên dưới để chọn ảnh từ máy tính.
                </p>
                <button
                  type="button"
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#006139] hover:bg-[#004d2d] shadow-sm shadow-[#006139]/20 transition"
                >
                  <Upload className="w-4 h-4" />
                  <span>Chọn Ảnh Bảng Màu</span>
                </button>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}

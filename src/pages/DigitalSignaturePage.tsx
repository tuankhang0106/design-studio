import { useState, useRef, useEffect, useCallback } from 'react'
import {
  BadgeCheck,
  CalendarClock,
  Clock,
  Copy,
  Download,
  Check,
  Palette,
  RotateCcw,
  Sparkles,
  Type,
  ZoomIn,
  ZoomOut,
  Loader2,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  IMAGE_EXPORT_FORMAT_OPTIONS,
  exportCanvasToBlob,
  type ImageExportFormat,
} from '@/lib/imageUpscale'
import {
  DATE_FORMAT_OPTIONS,
  SIGNATURE_FONT_OPTIONS,
  SIGNATURE_THEME_PRESETS,
  formatSignatureDateLine,
  getDefaultDigitalSignatureConfig,
  getNowDateTimeParts,
  renderDigitalSignatureToCanvas,
  type DigitalSignatureConfig,
  type RenderedSignatureMetrics,
  type SignatureBackgroundMode,
  type SignatureDateFormat,
} from '@/lib/digitalSignatureRenderer'

const STORAGE_KEY = 'design_studio_digital_signature_v1'
type PreviewBackdrop = 'checker' | 'white' | 'slate'

const EXPORT_WIDTH_PRESETS = [
  { value: 1200, label: '1200px (Nhẹ)' },
  { value: 2000, label: '2000px (Chuẩn)' },
  { value: 3000, label: '3000px (Siêu nét)' },
] as const

export default function DigitalSignaturePage() {
  const [config, setConfig] = useState<DigitalSignatureConfig>(() => {
    const defaults = getDefaultDigitalSignatureConfig()
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return defaults
      const parsed = JSON.parse(raw)
      if (!parsed || typeof parsed !== 'object') return defaults
      // Luôn tự động lấy ngày giờ hiện tại mỗi khi mở công cụ Chữ Ký Số
      const { dateValue: _ignoredDate, timeValue: _ignoredTime, customDateText: _ignoredCustom, ...savedPrefs } = parsed
      return {
        ...defaults,
        ...savedPrefs,
        dateValue: defaults.dateValue,
        timeValue: defaults.timeValue,
        customDateText: formatSignatureDateLine({
          dateValue: defaults.dateValue,
          timeValue: defaults.timeValue,
          dateFormat: 'dd-mm-yy_hms',
          customDateText: '',
        }),
      }
    } catch {
      return defaults
    }
  })

  const [previewBackdrop, setPreviewBackdrop] = useState<PreviewBackdrop>('checker')
  const [zoomLevel, setZoomLevel] = useState<number>(100)
  const [exportFormat, setExportFormat] = useState<ImageExportFormat>('png')
  const [isExporting, setIsExporting] = useState<boolean>(false)
  const [copySuccess, setCopySuccess] = useState<boolean>(false)
  const [metrics, setMetrics] = useState<RenderedSignatureMetrics>({
    width: 2000,
    height: 600,
    boxWidth: 1900,
    boxHeight: 520,
  })
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const toastTimerRef = useRef<number | null>(null)

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  // Lưu cấu hình nội dung & màu sắc gần nhất (không lưu ngày giờ cũ để lần sau tự nhận diện giờ hiện tại)
  useEffect(() => {
    try {
      const { dateValue: _d, timeValue: _t, customDateText: _c, ...persistentPrefs } = config
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persistentPrefs))
    } catch {
      // ignore storage quota errors
    }
  }, [config])

  // Vẽ lại tem chữ ký số tức thì mỗi khi thay đổi dữ liệu
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const nextMetrics = renderDigitalSignatureToCanvas(canvas, config)
    setMetrics(nextMetrics)
  }, [config])

  const updateConfig = useCallback(
    <K extends keyof DigitalSignatureConfig>(key: K, value: DigitalSignatureConfig[K]) => {
      setConfig((prev) => ({ ...prev, [key]: value }))
    },
    []
  )

  const handleSetNow = useCallback(() => {
    const now = getNowDateTimeParts()
    setConfig((prev) => ({
      ...prev,
      dateValue: now.dateValue,
      timeValue: now.timeValue,
      ...(prev.dateFormat === 'custom'
        ? {
            customDateText: formatSignatureDateLine({
              dateValue: now.dateValue,
              timeValue: now.timeValue,
              dateFormat: 'dd-mm-yy_hms',
              customDateText: prev.customDateText,
            }),
          }
        : {}),
    }))
    showToast(`Đã cập nhật theo giờ hiện tại (${now.dateValue} ${now.timeValue})`)
  }, [showToast])

  const handleResetDefault = useCallback(() => {
    const fresh = getDefaultDigitalSignatureConfig()
    setConfig(fresh)
    showToast('Đã khôi phục tem mẫu VN SUPPLY CHAIN CO., LTD.')
  }, [showToast])

  const handleDownload = async () => {
    const canvas = canvasRef.current
    if (!canvas) return
    setIsExporting(true)
    try {
      const opt =
        IMAGE_EXPORT_FORMAT_OPTIONS.find((f) => f.id === exportFormat) ||
        IMAGE_EXPORT_FORMAT_OPTIONS[0]
      const blob = await exportCanvasToBlob(canvas, exportFormat, {
        quality: 0.96,
        jpegBackground: '#FFFFFF',
      })
      if (!blob) throw new Error('Không thể tạo dữ liệu file ảnh.')
      const safeSigner = (config.signerName || 'chu-ky-so')
        .toLowerCase()
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/(^-|-$)/g, '')
      const safeDate = formatSignatureDateLine(config)
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/(^-|-$)/g, '')
      const fileName = `chu-ky-so-${safeSigner || 'stamp'}-${safeDate || 'export'}.${opt.extension}`

      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      showToast(`Đã tải xuống ${fileName}`)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xuất file ảnh.')
    } finally {
      setIsExporting(false)
    }
  }

  const handleCopyImage = async () => {
    const canvas = canvasRef.current
    if (!canvas) return
    try {
      const blob = await exportCanvasToBlob(canvas, 'png', { quality: 1 })
      if (!blob) throw new Error('Không thể tạo ảnh PNG.')
      if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
        throw new Error('Trình duyệt không hỗ trợ copy ảnh trực tiếp.')
      }
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      setCopySuccess(true)
      showToast('Đã copy tem Chữ Ký Số (PNG) vào Clipboard — Ctrl+V để dán!')
      window.setTimeout(() => setCopySuccess(false), 1800)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể copy ảnh vào Clipboard.')
    }
  }

  const previewDateText = formatSignatureDateLine(config)

  return (
    <div className="flex-1 h-full min-h-0 flex flex-col lg:flex-row overflow-hidden bg-[var(--bg)] text-[var(--text)] relative">
      {/* Toast notification */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900/95 text-white text-xs font-semibold shadow-lg border border-white/10 flex items-center gap-2">
          <BadgeCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ─── CỘT TRÁI: CÀI ĐẶT NỘI DUNG, NGÀY GIỜ & GIAO DIỆN TEM ─── */}
      <aside className="w-full lg:w-[410px] xl:w-[440px] shrink-0 border-b lg:border-b-0 lg:border-r border-[var(--border)] bg-[var(--surface)] overflow-y-auto p-4 flex flex-col gap-3.5">
        {/* Header card */}
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#006139]/8 to-emerald-50/40 border border-[#006139]/20 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#006139] text-white flex items-center justify-center shrink-0 shadow-xs">
              <BadgeCheck className="w-5 h-5" />
            </div>
            <div className="flex flex-col min-w-0">
              <h1 className="text-sm font-bold text-[var(--text)] truncate">Chữ Ký Số</h1>
              <p className="text-[11px] text-[var(--muted)] truncate">
                Tạo tem xác thực Signature Valid tùy chỉnh ngày giờ
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetDefault}
            className="h-8 px-2.5 text-[11px] font-semibold cursor-pointer shrink-0"
            title="Khôi phục thông số mặc định"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1" />
            Mặc định
          </Button>
        </div>

        {/* 1. Nội dung chữ ký */}
        <section className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-xs flex flex-col gap-3">
          <div className="flex items-center gap-2 pb-2 border-b border-[var(--border)]">
            <Type className="w-4 h-4 text-[#006139]" />
            <span className="text-xs font-bold tracking-wide uppercase">
              1. Nội Dung Chữ Ký
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-[var(--text)]">
              Dòng tiêu đề xác thực
            </label>
            <input
              type="text"
              value={config.statusText}
              onChange={(e) => updateConfig('statusText', e.target.value)}
              placeholder="Signature Valid"
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--border)] bg-[var(--surface)] focus:outline-hidden focus:ring-2 focus:ring-[#006139]/30 focus:border-[#006139]"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="flex flex-col gap-1 col-span-1">
              <label className="text-[11px] font-semibold text-[var(--text)]">Nhãn dòng 2</label>
              <input
                type="text"
                value={config.signedByPrefix}
                onChange={(e) => updateConfig('signedByPrefix', e.target.value)}
                placeholder="Signed by:"
                className="w-full px-2.5 py-2 text-xs rounded-xl border border-[var(--border)] bg-[var(--surface)] focus:outline-hidden focus:ring-2 focus:ring-[#006139]/30 focus:border-[#006139]"
              />
            </div>
            <div className="flex flex-col gap-1 col-span-2">
              <label className="text-[11px] font-semibold text-[var(--text)]">
                Đơn vị / Người ký
              </label>
              <input
                type="text"
                value={config.signerName}
                onChange={(e) => updateConfig('signerName', e.target.value)}
                placeholder="VN SUPPLY CHAIN CO., LTD."
                className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[var(--border)] bg-[var(--surface)] focus:outline-hidden focus:ring-2 focus:ring-[#006139]/30 focus:border-[#006139]"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-[var(--text)]">Kiểu chữ</label>
            <select
              value={config.fontFamily}
              onChange={(e) => updateConfig('fontFamily', e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--border)] bg-[var(--surface)] focus:outline-hidden focus:ring-2 focus:ring-[#006139]/30 focus:border-[#006139]"
            >
              {SIGNATURE_FONT_OPTIONS.map((f) => (
                <option key={f.id} value={f.cssFont}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* 2. Ngày giờ ký số */}
        <section className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-xs flex flex-col gap-3">
          <div className="flex items-center justify-between pb-2 border-b border-[var(--border)] gap-2">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#006139]" />
              <span className="text-xs font-bold tracking-wide uppercase">
                2. Ngày &amp; Giờ Ký
              </span>
            </div>
            <button
              type="button"
              onClick={handleSetNow}
              className="px-2.5 py-1 rounded-lg bg-[#006139]/10 text-[#006139] hover:bg-[#006139]/20 border border-[#006139]/20 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Clock className="w-3 h-3" />
              <span>Giờ hiện tại</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="flex flex-col gap-1 col-span-1">
              <label className="text-[11px] font-semibold text-[var(--text)]">Nhãn ngày</label>
              <input
                type="text"
                value={config.datePrefix}
                onChange={(e) => updateConfig('datePrefix', e.target.value)}
                placeholder="DATE:"
                className="w-full px-2.5 py-2 text-xs rounded-xl border border-[var(--border)] bg-[var(--surface)] focus:outline-hidden focus:ring-2 focus:ring-[#006139]/30 focus:border-[#006139]"
              />
            </div>
            <div className="flex flex-col gap-1 col-span-2">
              <label className="text-[11px] font-semibold text-[var(--text)]">
                Định dạng hiển thị
              </label>
              <select
                value={config.dateFormat}
                onChange={(e) => updateConfig('dateFormat', e.target.value as SignatureDateFormat)}
                className="w-full px-2.5 py-2 text-xs rounded-xl border border-[var(--border)] bg-[var(--surface)] focus:outline-hidden focus:ring-2 focus:ring-[#006139]/30 focus:border-[#006139]"
              >
                {DATE_FORMAT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {config.dateFormat !== 'custom' ? (
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-[var(--text)]">Chọn ngày</label>
                <input
                  type="date"
                  value={config.dateValue}
                  onChange={(e) => updateConfig('dateValue', e.target.value)}
                  className="w-full px-2.5 py-2 text-xs rounded-xl border border-[var(--border)] bg-[var(--surface)] focus:outline-hidden focus:ring-2 focus:ring-[#006139]/30 focus:border-[#006139]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-[var(--text)]">
                  Chọn giờ : phút : giây
                </label>
                <input
                  type="time"
                  step={1}
                  value={config.timeValue}
                  onChange={(e) => {
                    const val = e.target.value
                    updateConfig('timeValue', val.length === 5 ? `${val}:00` : val)
                  }}
                  className="w-full px-2.5 py-2 text-xs rounded-xl border border-[var(--border)] bg-[var(--surface)] focus:outline-hidden focus:ring-2 focus:ring-[#006139]/30 focus:border-[#006139]"
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-[var(--text)]">
                Nhập ngày giờ tùy chỉnh
              </label>
              <input
                type="text"
                value={config.customDateText}
                onChange={(e) => updateConfig('customDateText', e.target.value)}
                placeholder="18-12-16 12:03:01"
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-[var(--border)] bg-[var(--surface)] focus:outline-hidden focus:ring-2 focus:ring-[#006139]/30 focus:border-[#006139]"
              />
            </div>
          )}

          <div className="px-3 py-2 rounded-xl bg-slate-50 border border-[var(--border)] flex items-center justify-between text-[11px]">
            <span className="text-[var(--muted)] font-medium">Hiển thị thực tế:</span>
            <span className="font-bold font-mono text-[var(--text)]">
              {config.datePrefix ? `${config.datePrefix} ` : ''}
              {previewDateText}
            </span>
          </div>
        </section>

        {/* 3. Màu sắc & Nền khung */}
        <section className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-xs flex flex-col gap-3">
          <div className="flex items-center gap-2 pb-2 border-b border-[var(--border)]">
            <Palette className="w-4 h-4 text-[#006139]" />
            <span className="text-xs font-bold tracking-wide uppercase">
              3. Màu Sắc &amp; Kiểu Nền
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold text-[var(--text)]">Bảng màu nhanh:</span>
            <div className="grid grid-cols-2 gap-1.5">
              {SIGNATURE_THEME_PRESETS.map((preset) => {
                const active =
                  config.borderColor.toUpperCase() === preset.borderColor.toUpperCase() &&
                  config.textColor.toUpperCase() === preset.textColor.toUpperCase()
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        borderColor: preset.borderColor,
                        fillColor: preset.fillColor,
                        checkColor: preset.checkColor,
                        textColor: preset.textColor,
                      }))
                    }
                    className={cn(
                      'px-2.5 py-2 rounded-xl border text-left text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-2',
                      active
                        ? 'border-[#006139] bg-emerald-50/60 text-[#006139] ring-1 ring-[#006139]/25'
                        : 'border-[var(--border)] bg-[var(--surface)] hover:border-[#006139]/40'
                    )}
                  >
                    <span
                      className="w-4 h-4 rounded-md border-2 shrink-0 flex items-center justify-center text-[8px] font-bold"
                      style={{
                        borderColor: preset.borderColor,
                        backgroundColor: preset.fillColor,
                        color: preset.textColor,
                      }}
                    >
                      A
                    </span>
                    <span className="truncate">{preset.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Tinh chỉnh màu từng thành phần */}
          <div className="grid grid-cols-4 gap-2 pt-1">
            {(
              [
                { key: 'borderColor', label: 'Viền' },
                { key: 'fillColor', label: 'Nền hộp' },
                { key: 'checkColor', label: 'Dấu tích' },
                { key: 'textColor', label: 'Chữ' },
              ] as const
            ).map((item) => (
              <label
                key={item.key}
                className="flex flex-col items-center gap-1 p-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] cursor-pointer hover:border-[#006139]/50"
              >
                <input
                  type="color"
                  value={config[item.key]}
                  onChange={(e) => updateConfig(item.key, e.target.value.toUpperCase())}
                  className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
                />
                <span className="text-[10px] font-semibold text-[var(--muted)]">{item.label}</span>
              </label>
            ))}
          </div>

          {/* Chế độ nền khung */}
          <div className="flex flex-col gap-1.5 pt-1">
            <span className="text-[11px] font-semibold text-[var(--text)]">Nền khi xuất PNG:</span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'mint', label: 'Nền hộp màu' },
                  { id: 'transparent', label: 'Trong suốt hết' },
                  { id: 'white_outer', label: 'Nền trắng' },
                ] as ReadonlyArray<{ id: SignatureBackgroundMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => updateConfig('backgroundMode', m.id)}
                  className={cn(
                    'py-1.5 px-2 rounded-xl border text-[10.5px] font-bold transition-all cursor-pointer truncate',
                    config.backgroundMode === m.id
                      ? 'bg-[#006139] text-white border-[#006139] shadow-2xs'
                      : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--border)] hover:text-[var(--text)]'
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Xuất file */}
        <section className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-xs flex flex-col gap-3">
          <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#006139]" />
              <span className="text-xs font-bold tracking-wide uppercase">
                4. Xuất &amp; Sao Chép Tem
              </span>
            </div>
            <span className="text-[10px] font-mono text-[var(--muted)]">
              {metrics.width}×{metrics.height}px
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold text-[var(--text)]">Độ phân giải:</span>
            <div className="grid grid-cols-3 gap-1.5">
              {EXPORT_WIDTH_PRESETS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => updateConfig('exportWidth', p.value)}
                  className={cn(
                    'py-1.5 px-2 rounded-xl border text-[10.5px] font-bold transition-all cursor-pointer',
                    config.exportWidth === p.value
                      ? 'bg-[#006139] text-white border-[#006139]'
                      : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--border)] hover:text-[var(--text)]'
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {IMAGE_EXPORT_FORMAT_OPTIONS.map((fmt) => (
              <button
                key={fmt.id}
                type="button"
                onClick={() => setExportFormat(fmt.id)}
                title={fmt.hint}
                className={cn(
                  'py-1.5 px-2 rounded-xl border text-[11px] font-bold transition-all cursor-pointer',
                  exportFormat === fmt.id
                    ? 'border-[#006139] bg-emerald-50/70 text-[#006139] ring-1 ring-[#006139]/25'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]'
                )}
              >
                {fmt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={handleCopyImage}
              className="h-10 rounded-xl text-xs font-bold cursor-pointer border-[#006139]/30 text-[#006139] hover:bg-emerald-50"
            >
              {copySuccess ? (
                <>
                  <Check className="w-4 h-4 mr-1.5" />
                  Đã Copy PNG
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 mr-1.5" />
                  Copy Ảnh
                </>
              )}
            </Button>

            <Button
              type="button"
              onClick={handleDownload}
              disabled={isExporting}
              className="h-10 rounded-xl text-xs font-bold cursor-pointer bg-[#006139] hover:bg-[#004d2d] text-white"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                  Đang xuất...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-1.5" />
                  Tải Xuống
                </>
              )}
            </Button>
          </div>
        </section>
      </aside>

      {/* ─── CỘT PHẢI: XEM TRƯỚC TEM CHỮ KÝ SỐ TRỰC QUAN ─── */}
      <section className="flex-1 min-w-0 min-h-0 flex flex-col bg-slate-50/70 overflow-hidden">
        {/* Thanh công cụ xem trước */}
        <div className="px-5 py-3 border-b border-[var(--border)] bg-[var(--surface)] flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-bold text-[var(--text)]">Xem Trước Tem Chữ Ký Số</span>
            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-[#006139] border border-[#006139]/20 text-[10.5px] font-bold">
              {metrics.width}×{metrics.height} px
            </span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Nền xem trước */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-[var(--border)]">
              {(
                [
                  { id: 'checker', label: 'Caro trong suốt' },
                  { id: 'white', label: 'Nền trắng' },
                  { id: 'slate', label: 'Nền xám' },
                ] as ReadonlyArray<{ id: PreviewBackdrop; label: string }>
              ).map((bgOpt) => (
                <button
                  key={bgOpt.id}
                  type="button"
                  onClick={() => setPreviewBackdrop(bgOpt.id)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[10.5px] font-semibold transition-all cursor-pointer',
                    previewBackdrop === bgOpt.id
                      ? 'bg-white text-[var(--text)] shadow-2xs'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  )}
                >
                  {bgOpt.label}
                </button>
              ))}
            </div>

            {/* Zoom */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-[var(--border)]">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(50, z - 15))}
                className="p-1 rounded-lg hover:bg-white text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                title="Thu nhỏ"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="w-11 text-center text-[11px] font-bold tabular-nums">{zoomLevel}%</span>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(160, z + 15))}
                className="p-1 rounded-lg hover:bg-white text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                title="Phóng to"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Sân khấu hiển thị Canvas */}
        <div
          className="flex-1 overflow-auto flex items-center justify-center p-8"
          style={
            previewBackdrop === 'checker'
              ? {
                  backgroundColor: '#F8FAFC',
                  backgroundImage:
                    'linear-gradient(45deg, #E2E8F0 25%, transparent 25%), linear-gradient(-45deg, #E2E8F0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #E2E8F0 75%), linear-gradient(-45deg, transparent 75%, #E2E8F0 75%)',
                  backgroundSize: '24px 24px',
                  backgroundPosition: '0 0, 0 12px, 12px -12px, -12px 0px',
                }
              : previewBackdrop === 'white'
                ? { backgroundColor: '#FFFFFF' }
                : { backgroundColor: '#CBD5E1' }
          }
        >
          <div
            className="transition-transform duration-150 ease-out flex items-center justify-center"
            style={{ transform: `scale(${zoomLevel / 100})` }}
          >
            <canvas
              ref={canvasRef}
              className="max-w-[min(860px,92vw)] h-auto drop-shadow-[0_6px_24px_rgba(15,23,42,0.08)]"
            />
          </div>
        </div>

        {/* Thanh thông tin tóm tắt dưới cùng */}
        <div className="px-5 py-2.5 border-t border-[var(--border)] bg-[var(--surface)] flex items-center justify-between gap-3 flex-wrap text-[11px] text-[var(--muted)]">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-[var(--text)]">
              {config.statusText || 'Signature Valid'}
            </span>
            <span>•</span>
            <span>
              {config.signedByPrefix} {config.signerName}
            </span>
            <span>•</span>
            <span className="font-mono font-semibold text-[#006139]">
              {config.datePrefix} {previewDateText}
            </span>
          </div>
          <span>Mẹo: Chọn PNG + Copy Ảnh để dán trực tiếp vào Word, Excel, PDF hoặc Poster.</span>
        </div>
      </section>
    </div>
  )
}

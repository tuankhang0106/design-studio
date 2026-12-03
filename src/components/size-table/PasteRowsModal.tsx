import { useState, useEffect, useMemo } from 'react'
import { ClipboardPaste, X, Check, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { parseTabularText, type PasteDelimiterMode } from '@/lib/sizeTableClipboard'

export type PasteApplyMode = 'replace' | 'append' | 'from_row'

export interface PasteRowsApplyPayload {
  parsedRows: string[][]
  mode: PasteApplyMode
  startRow: number
  useFirstRowAsHeader: boolean
}

interface PasteRowsModalProps {
  isOpen: boolean
  onClose: () => void
  columnLabels: string[]
  currentRowCount: number
  maxRows: number
  initialMode?: PasteApplyMode
  initialStartRow?: number
  initialText?: string
  onApply: (payload: PasteRowsApplyPayload) => void
}

const DELIMITER_OPTIONS: { value: PasteDelimiterMode; label: string }[] = [
  { value: 'auto', label: 'Tự động nhận diện' },
  { value: 'tab', label: 'Tab (Excel / Sheets)' },
  { value: 'pipe', label: 'Dấu gạch đứng (|)' },
  { value: 'semicolon', label: 'Dấu chấm phẩy (;)' },
  { value: 'comma', label: 'Dấu phẩy (,)' },
  { value: 'spaces2', label: 'Nhiều dấu cách (2+)' },
  { value: 'space', label: 'Mỗi khoảng trắng' },
]

export function PasteRowsModal({
  isOpen,
  onClose,
  columnLabels,
  currentRowCount,
  maxRows,
  initialMode = 'replace',
  initialStartRow = 0,
  initialText = '',
  onApply,
}: PasteRowsModalProps) {
  const [rawText, setRawText] = useState<string>(initialText)
  const [delimiter, setDelimiter] = useState<PasteDelimiterMode>('auto')
  const [mode, setMode] = useState<PasteApplyMode>(initialMode)
  const [startRow, setStartRow] = useState<number>(initialStartRow)
  const [useFirstRowAsHeader, setUseFirstRowAsHeader] = useState<boolean>(false)

  useEffect(() => {
    if (isOpen) {
      setRawText(initialText)
      setDelimiter('auto')
      setMode(initialMode)
      setStartRow(Math.max(0, Math.min(initialStartRow, Math.max(0, currentRowCount - 1))))
      setUseFirstRowAsHeader(false)
    }
  }, [isOpen, initialMode, initialStartRow, initialText, currentRowCount])

  const parsed = useMemo(() => {
    return parseTabularText(rawText, delimiter, { allowSingleLineComma: true })
  }, [rawText, delimiter])

  const previewHeader = useMemo(() => {
    if (useFirstRowAsHeader && parsed.rows.length > 0) {
      return columnLabels.map((lbl, idx) => parsed.rows[0][idx] || lbl)
    }
    return columnLabels
  }, [useFirstRowAsHeader, parsed.rows, columnLabels])

  const dataRows = useMemo(() => {
    if (useFirstRowAsHeader && parsed.rows.length > 0) {
      return parsed.rows.slice(1)
    }
    return parsed.rows
  }, [useFirstRowAsHeader, parsed.rows])

  const capacityAvailable = useMemo(() => {
    if (mode === 'replace') return maxRows
    if (mode === 'append') return Math.max(0, maxRows - currentRowCount)
    return Math.max(0, maxRows - startRow)
  }, [mode, maxRows, currentRowCount, startRow])

  const willTruncate = dataRows.length > capacityAvailable

  if (!isOpen) return null

  const handleSubmit = () => {
    if (parsed.rows.length === 0) return
    onApply({
      parsedRows: parsed.rows,
      mode,
      startRow,
      useFirstRowAsHeader,
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-2xl bg-[var(--card)] border border-[var(--border)] rounded-2xl shadow-2xl p-5 flex flex-col gap-3.5 max-h-[90vh] text-[var(--text)]">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#006139]/10 text-[#006139] flex items-center justify-center shrink-0">
              <ClipboardPaste className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Dán Nội Dung Theo Dòng (Text / Excel)</h3>
              <p className="text-[11px] text-[var(--muted)]">
                Copy từ Excel, Google Sheets, Word hoặc tin nhắn Zalo rồi dán thẳng vào bên dưới
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Textarea nhập dữ liệu */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <label className="text-[11px] font-semibold text-[var(--muted)]">
              Dán nội dung text theo từng dòng (mỗi dòng 1 size):
            </label>
            <span className="text-[10px] text-[var(--muted)]">
              Hỗ trợ tách cột bằng Tab, <code>|</code>, <code>;</code>, <code>,</code> hoặc khoảng trắng
            </span>
          </div>
          <textarea
            rows={5}
            autoFocus
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={`Ví dụ:\nS | 150 - 160 | 45 - 53 | 90 - 92 | 64 | 40\nM | 160 - 167 | 54 - 61 | 94 - 96 | 66 | 42\nL | 167 - 173 | 62 - 69 | 98 - 100 | 68 | 44`}
            className="w-full text-xs font-mono px-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] outline-hidden focus:ring-2 focus:ring-[#006139] leading-relaxed resize-y min-h-[100px]"
          />
        </div>

        {/* Tùy chọn chế độ dán & dấu phân cách */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold text-[var(--text)]">Cách đưa vào bảng:</span>
            <div className="flex flex-col gap-1 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="paste-mode"
                  checked={mode === 'from_row'}
                  onChange={() => setMode('from_row')}
                  className="accent-[#006139]"
                />
                <span>Ghi đè bắt đầu từ dòng</span>
                <select
                  value={startRow}
                  onChange={(e) => {
                    setStartRow(+e.target.value)
                    setMode('from_row')
                  }}
                  className="px-1.5 py-0.5 rounded border border-[var(--border)] bg-[var(--card)] text-[11px] font-bold"
                >
                  {Array.from({ length: Math.max(1, currentRowCount) }).map((_, i) => (
                    <option key={i} value={i}>
                      #{i + 1}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="paste-mode"
                  checked={mode === 'replace'}
                  onChange={() => setMode('replace')}
                  className="accent-[#006139]"
                />
                <span>Thay thế toàn bộ các dòng hiện tại</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="paste-mode"
                  checked={mode === 'append'}
                  onChange={() => setMode('append')}
                  className="accent-[#006139]"
                />
                <span>Thêm nối tiếp vào cuối bảng</span>
              </label>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-[var(--text)]">Dấu phân cách cột:</label>
              <select
                value={delimiter}
                onChange={(e) => setDelimiter(e.target.value as PasteDelimiterMode)}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--text)] outline-hidden focus:ring-1 focus:ring-[#006139] cursor-pointer"
              >
                {DELIMITER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer mt-0.5">
              <input
                type="checkbox"
                checked={useFirstRowAsHeader}
                onChange={(e) => setUseFirstRowAsHeader(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#006139] rounded"
              />
              <span>Dòng đầu tiên là tiêu đề cột</span>
            </label>
          </div>
        </div>

        {/* Xem trước dữ liệu tách cột */}
        <div className="flex flex-col gap-1.5 min-h-0 flex-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[var(--text)]">
              Xem trước ({dataRows.length} dòng dữ liệu):
            </span>
            {willTruncate && (
              <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                Chỉ nhận tối đa {capacityAvailable} dòng theo giới hạn bảng ({maxRows} dòng)
              </span>
            )}
          </div>

          <div className="overflow-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] max-h-[180px]">
            {parsed.rows.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--muted)] italic">
                Chưa có dữ liệu — hãy dán nội dung vào ô phía trên để xem trước các cột được tách
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-[11px]">
                <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 border-b border-[var(--border)]">
                  <tr>
                    <th className="p-1.5 w-7 text-center text-[var(--muted)]">#</th>
                    {previewHeader.map((label, idx) => (
                      <th key={idx} className="p-1.5 font-bold text-[var(--text)] truncate max-w-[120px]">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {dataRows.slice(0, maxRows).map((r, rIdx) => {
                    const overCap = rIdx >= capacityAvailable
                    return (
                      <tr
                        key={rIdx}
                        className={cn(
                          overCap ? 'opacity-40 bg-red-50/40 dark:bg-red-950/20' : 'bg-[var(--card)]'
                        )}
                      >
                        <td className="p-1 text-center text-[10px] text-[var(--muted)]">{rIdx + 1}</td>
                        {columnLabels.map((_, cIdx) => (
                          <td key={cIdx} className="p-1.5 truncate max-w-[140px]">
                            {r[cIdx] ?? <span className="text-[var(--muted)]">-</span>}
                          </td>
                        ))}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-[var(--muted)] hover:text-[var(--text)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={parsed.rows.length === 0 || (useFirstRowAsHeader && dataRows.length === 0 && mode === 'replace')}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold text-white bg-[#006139] hover:bg-[#004d2d] shadow-sm shadow-[#006139]/20 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Áp dụng vào bảng</span>
          </button>
        </div>
      </div>
    </div>
  )
}

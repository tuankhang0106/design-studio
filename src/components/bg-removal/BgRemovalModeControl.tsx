import { Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  BG_REMOVAL_MODE_OPTIONS,
  type BgRemovalMode,
  type BgRemovalOptions,
} from '@/lib/bgRemoval'

interface BgRemovalModeControlProps {
  value: BgRemovalOptions
  onChange: (next: BgRemovalOptions) => void
  compact?: boolean
  engineStatus?: { mode: 'ai' | 'canvas'; label: string } | null
}

export function BgRemovalModeControl({
  value,
  onChange,
  compact = false,
  engineStatus,
}: BgRemovalModeControlProps) {
  const activeMeta = BG_REMOVAL_MODE_OPTIONS.find((m) => m.id === value.mode)

  const handleSelectMode = (mode: BgRemovalMode) => {
    onChange({
      ...value,
      mode,
      // Chế độ Người mẫu tự động gợi ý bật làm mịn viền tóc/áo
      alphaMatting: mode === 'portrait' ? true : value.alphaMatting,
    })
  }

  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)]',
        compact ? 'p-2.5' : 'p-3'
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[var(--text)] flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-[#006139]" />
          <span>Chế độ tách nền AI:</span>
        </span>
        {activeMeta && (
          <span className="text-[10px] text-[var(--muted)] truncate">{activeMeta.hint}</span>
        )}
      </div>

      <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[var(--card)] border border-[var(--border)]">
        {BG_REMOVAL_MODE_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => handleSelectMode(opt.id)}
            title={opt.hint}
            className={cn(
              'py-1 px-2 rounded-md text-[10px] font-bold transition-all cursor-pointer truncate',
              value.mode === opt.id
                ? 'bg-[#006139] text-white shadow-xs'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between gap-x-3 gap-y-1.5 pt-0.5 text-[10px] text-[var(--muted)] flex-wrap">
        <label className="flex items-center gap-1.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={value.whiteGarmentFix}
            onChange={(e) => onChange({ ...value, whiteGarmentFix: e.target.checked })}
            className="w-3.5 h-3.5 accent-[#006139] rounded cursor-pointer"
          />
          <span className="font-semibold text-[var(--text)]">Tối ưu áo trắng / nền sáng</span>
        </label>

        <label className="flex items-center gap-1.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={value.alphaMatting}
            onChange={(e) => onChange({ ...value, alphaMatting: e.target.checked })}
            className="w-3.5 h-3.5 accent-[#006139] rounded cursor-pointer"
          />
          <span>Làm mịn viền (tóc/ren)</span>
        </label>

        <label className="flex items-center gap-1.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={value.autoTrim}
            onChange={(e) => onChange({ ...value, autoTrim: e.target.checked })}
            className="w-3.5 h-3.5 accent-[#006139] rounded cursor-pointer"
          />
          <span>Cắt gọn viền thừa</span>
        </label>
      </div>

      {engineStatus && (
        <div
          className={cn(
            'px-2 py-1 rounded-lg text-[10px] font-semibold border',
            engineStatus.mode === 'canvas'
              ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
              : 'bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60'
          )}
        >
          {engineStatus.mode === 'canvas' ? '⚠️ ' : '✓ '}
          {engineStatus.label}
        </div>
      )}
    </div>
  )
}

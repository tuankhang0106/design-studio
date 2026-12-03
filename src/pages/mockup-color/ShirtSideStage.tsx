import React from 'react'
import { Move } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ShirtSide } from './mockupCatalog'

export interface SideLogoConfig {
  src: string | null
  rawFile: File | null
  pos: { x: number; y: number }
  size: number
  opacity: number
}

export type LogoResizeHandle = 'tl' | 'tr' | 'bl' | 'br'

interface ShirtSideStageProps {
  side: ShirtSide
  badgeLabel?: string
  canvasRef: React.RefObject<HTMLCanvasElement | null>
  isReady: boolean
  isVisible: boolean
  isSideActive: boolean
  compact?: boolean
  logo: SideLogoConfig
  isLogoSelected: boolean
  snapCenterGuide: boolean
  onSelectSide: (side: ShirtSide) => void
  onSelectLogo: (side: ShirtSide) => void
  onStartDrag: (side: ShirtSide, e: React.MouseEvent<HTMLDivElement>) => void
  onStartResize: (side: ShirtSide, handle: LogoResizeHandle, e: React.MouseEvent<HTMLDivElement>) => void
}

const RESIZE_HANDLES: ReadonlyArray<{ id: LogoResizeHandle; cls: string }> = [
  { id: 'tl', cls: '-top-1.5 -left-1.5 cursor-nwse-resize' },
  { id: 'tr', cls: '-top-1.5 -right-1.5 cursor-nesw-resize' },
  { id: 'bl', cls: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
  { id: 'br', cls: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
]

/**
 * Khung hiển thị một mặt áo 3D (Mặt trước hoặc Mặt sau) kèm lớp phủ logo kéo thả & thu phóng.
 */
export function ShirtSideStage({
  side,
  badgeLabel,
  canvasRef,
  isReady,
  isVisible,
  isSideActive,
  compact = false,
  logo,
  isLogoSelected,
  snapCenterGuide,
  onSelectSide,
  onSelectLogo,
  onStartDrag,
  onStartResize,
}: ShirtSideStageProps) {
  return (
    <div
      onClick={(e) => {
        e.stopPropagation()
        onSelectSide(side)
      }}
      className={cn(
        'relative flex-col items-center justify-center max-w-full max-h-full',
        isVisible && isReady ? 'inline-flex' : 'hidden',
        compact &&
          'p-2 rounded-xl border transition-all cursor-pointer bg-white/10 dark:bg-black/10',
        compact &&
          (isSideActive
            ? 'border-[#006139] ring-2 ring-[#006139]/25'
            : 'border-black/10 dark:border-white/10 hover:border-[#006139]/45')
      )}
    >
      {badgeLabel && (
        <span
          className={cn(
            'mb-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide transition-colors',
            isSideActive
              ? 'bg-[#006139] text-white'
              : 'bg-[var(--card)] text-[var(--muted)] border border-[var(--border)]'
          )}
        >
          {badgeLabel}
        </span>
      )}

      <div className="relative inline-flex items-center justify-center max-w-full max-h-full">
        <canvas
          ref={canvasRef}
          className={cn(
            'w-auto h-auto object-contain drop-shadow-[0_10px_22px_rgba(0,0,0,0.12)]',
            compact ? 'max-w-full max-h-[360px]' : 'max-w-full max-h-[520px]'
          )}
        />

        {/* Đường gióng căn giữa áo khi kéo logo gần tâm 50% */}
        {snapCenterGuide && isSideActive && (
          <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-0.5 border-l-2 border-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)] pointer-events-none z-20">
            <span className="absolute top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-bold whitespace-nowrap shadow">
              Căn giữa áo
            </span>
          </div>
        )}

        {logo.src && (
          <div
            onClick={(e) => {
              e.stopPropagation()
              onSelectSide(side)
              onSelectLogo(side)
            }}
            onMouseDown={(e) => onStartDrag(side, e)}
            className={cn(
              'absolute cursor-move p-0.5 rounded-lg group transition-shadow',
              isLogoSelected && isSideActive
                ? 'ring-2 ring-[#006139] ring-offset-1 bg-white/10'
                : 'hover:ring-2 hover:ring-[#006139]/70'
            )}
            style={{
              left: `${logo.pos.x}%`,
              top: `${logo.pos.y}%`,
              width: `${logo.size}%`,
              transform: 'translate(-50%, -50%)',
              opacity: logo.opacity / 100,
            }}
            title="Bấm chọn, kéo để di chuyển hoặc kéo 4 góc để đổi cỡ"
          >
            <img
              src={logo.src}
              alt={`Logo ${side === 'front' ? 'mặt trước' : 'mặt sau'}`}
              className="w-full h-auto object-contain pointer-events-none"
              draggable={false}
            />

            {isLogoSelected && isSideActive && (
              <>
                {RESIZE_HANDLES.map((h) => (
                  <div
                    key={h.id}
                    onMouseDown={(e) => onStartResize(side, h.id, e)}
                    className={cn(
                      'absolute w-3.5 h-3.5 rounded-full bg-[#006139] border-2 border-white shadow-md z-30 hover:scale-125 transition-transform',
                      h.cls
                    )}
                  />
                ))}
              </>
            )}

            <span className="absolute -top-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#006139] text-white text-[8px] font-bold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 pointer-events-none">
              <Move className="w-2 h-2" /> Kéo • {logo.size}%
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

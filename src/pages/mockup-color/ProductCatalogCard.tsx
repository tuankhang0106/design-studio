import React, { useMemo } from 'react'
import { Layers } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ProductCategoryItem, ShirtMockupItem } from './mockupCatalog'

interface ProductCatalogCardProps {
  cardRef?: React.RefObject<HTMLDivElement | null>
  categories: ReadonlyArray<ProductCategoryItem>
  activeCategoryFilter: string
  onChangeCategoryFilter: (categoryId: string) => void
  products: ReadonlyArray<ShirtMockupItem>
  activeMockup: ShirtMockupItem
  onSelectMockup: (item: ShirtMockupItem) => void
}

export const ProductCatalogCard: React.FC<ProductCatalogCardProps> = ({
  cardRef,
  categories,
  activeCategoryFilter,
  onChangeCategoryFilter,
  products,
  activeMockup,
  onSelectMockup,
}) => {
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: products.length }
    for (const p of products) {
      counts[p.categoryId] = (counts[p.categoryId] || 0) + 1
    }
    return counts
  }, [products])

  const selectedCategoryObj = useMemo(
    () => categories.find((c) => c.id === activeCategoryFilter) || null,
    [categories, activeCategoryFilter]
  )

  const visibleProducts = useMemo(
    () =>
      activeCategoryFilter === 'all'
        ? products
        : products.filter((p) => p.categoryId === activeCategoryFilter),
    [products, activeCategoryFilter]
  )

  return (
    <div
      ref={cardRef}
      className="shrink-0 p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-xs flex flex-col gap-3 scroll-mt-12"
    >
      <div className="flex items-center justify-between pb-2 border-b border-[var(--border)] gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Layers className="w-4 h-4 text-[#006139] shrink-0" />
          <span className="text-xs font-bold tracking-wide uppercase truncate">
            1. Chọn Phôi Sản Phẩm
          </span>
        </div>
        <span className="text-[10px] font-semibold text-[var(--muted)] shrink-0">
          {visibleProducts.length}/{products.length} mẫu
        </span>
      </div>

      {/* Bộ lọc Danh mục Sản phẩm (khai báo sẵn trong code) */}
      <div className="flex flex-col gap-1.5">
        <span className="text-[10.5px] font-semibold text-[var(--text)]">
          Danh mục sản phẩm:
        </span>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => onChangeCategoryFilter('all')}
            className={cn(
              'px-2.5 py-1 rounded-lg text-[10.5px] font-bold transition-all cursor-pointer border flex items-center gap-1',
              activeCategoryFilter === 'all'
                ? 'bg-[#006139] text-white border-[#006139] shadow-2xs'
                : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--border)] hover:text-[var(--text)]'
            )}
          >
            <span>Tất cả</span>
            <span
              className={cn(
                'px-1 rounded text-[9px]',
                activeCategoryFilter === 'all'
                  ? 'bg-white/20 text-white'
                  : 'bg-[var(--card)] text-[var(--muted)]'
              )}
            >
              {categoryCounts.all || 0}
            </span>
          </button>

          {categories.map((cat) => {
            const count = categoryCounts[cat.id] || 0
            const active = activeCategoryFilter === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onChangeCategoryFilter(cat.id)}
                title={cat.description}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[10.5px] font-bold transition-all cursor-pointer border flex items-center gap-1',
                  active
                    ? 'bg-[#006139] text-white border-[#006139] shadow-2xs'
                    : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--border)] hover:text-[var(--text)]'
                )}
              >
                <span>{cat.name}</span>
                <span
                  className={cn(
                    'px-1 rounded text-[9px]',
                    active ? 'bg-white/20 text-white' : 'bg-[var(--card)] text-[var(--muted)]'
                  )}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        {selectedCategoryObj?.description && (
          <span className="text-[9.5px] text-[var(--muted)]">
            {selectedCategoryObj.name}: {selectedCategoryObj.description}
          </span>
        )}
      </div>

      {/* Lưới Sản phẩm trong danh mục */}
      {visibleProducts.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {visibleProducts.map((item) => {
            const active = item.id === activeMockup.id
            const catLabel = categories.find((c) => c.id === item.categoryId)?.name || item.category
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectMockup(item)}
                className={cn(
                  'p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 bg-[var(--surface)] relative',
                  active
                    ? 'border-[#006139] ring-2 ring-[#006139]/25 bg-emerald-50/40 dark:bg-emerald-950/20'
                    : 'border-[var(--border)] hover:border-[#006139]/50'
                )}
              >
                <div className="w-full aspect-square rounded-lg bg-slate-100 dark:bg-slate-800/80 p-1.5 flex items-center justify-center overflow-hidden relative">
                  <span className="absolute top-1 left-1 z-10 px-1.5 py-0.5 rounded bg-slate-900/70 text-white text-[8px] font-bold">
                    {catLabel}
                  </span>
                  {item.backImageUrl && (
                    <span className="absolute top-1 right-1 z-10 px-1.5 py-0.5 rounded bg-[#006139]/90 text-white text-[8px] font-bold shadow-2xs">
                      3D • 2 mặt
                    </span>
                  )}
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
      ) : (
        <div className="p-4 rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)] text-center flex flex-col items-center gap-1">
          <span className="text-[11px] font-semibold text-[var(--text)]">
            Danh mục “{selectedCategoryObj?.name}” chưa có phôi sản phẩm
          </span>
          {selectedCategoryObj?.description && (
            <span className="text-[10px] text-[var(--muted)]">
              Sản phẩm dự kiến: {selectedCategoryObj.description}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy, Info, Layers, Lock, Palette, Pipette, Plus, RotateCcw, Search, ShieldCheck, SlidersHorizontal, Store, Trash2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { FABRIC_WEAVE_META, renderFabricWeaveSwatchPreview } from '@/lib/shirtColorizer'
import {
  FABRIC_GROUP_TABS,
  FABRIC_MATERIAL_CATALOG,
  FABRIC_SUPPLIER_PACKAGES,
  getSupplierPackagesForCategory,
  type FabricGroupName,
  type FabricMaterialItem,
  type FabricMaterialSwatch,
  type FabricSupplierId,
} from './fabricCatalog'

function normalizeViText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim()
}

function isBrightHex(hex: string): boolean {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return false
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return lum > 0.68
}

interface FabricMaterialPaletteCardProps {
  catalogItems?: FabricMaterialItem[]
  activeCategoryId?: string
  activeCategoryName?: string
  onSwitchToCustomColors?: () => void
  selectedFabric: FabricMaterialItem | null
  onSelectFabric: (fabric: FabricMaterialItem) => void
  activeColorHex: string
  selectedSwatchId?: string | null
  onSelectSwatch: (swatch: FabricMaterialSwatch, fabric: FabricMaterialItem) => void
  fabricTextureStrength: number
  swatchOverrides?: Record<string, string>
  onTuneSwatchHex?: (swatch: FabricMaterialSwatch, fabric: FabricMaterialItem, hex: string) => void
  onResetSwatchHex?: (swatch: FabricMaterialSwatch, fabric: FabricMaterialItem) => void
  onResetAllSwatchOverrides?: () => void
  onAddSwatch?: (
    fabric: FabricMaterialItem,
    input: { code: string; name: string; hex: string }
  ) => string | null
  onUpdateSwatchMeta?: (
    swatch: FabricMaterialSwatch,
    fabric: FabricMaterialItem,
    meta: { code: string; name: string }
  ) => void
  onDeleteAddedSwatch?: (swatch: FabricMaterialSwatch, fabric: FabricMaterialItem) => void
  onPickScreenColor?: () => Promise<string | null>
}

export const FabricMaterialPaletteCard: React.FC<FabricMaterialPaletteCardProps> = ({
  catalogItems,
  activeCategoryId,
  activeCategoryName,
  onSwitchToCustomColors,
  selectedFabric,
  onSelectFabric,
  activeColorHex,
  selectedSwatchId,
  onSelectSwatch,
  fabricTextureStrength,
  swatchOverrides = {},
  onTuneSwatchHex,
  onResetSwatchHex,
  onResetAllSwatchOverrides,
  onAddSwatch,
  onUpdateSwatchMeta,
  onDeleteAddedSwatch,
  onPickScreenColor,
}) => {
  const catalogList = catalogItems || FABRIC_MATERIAL_CATALOG
  const [supplierFilter, setSupplierFilter] = useState<'all' | FabricSupplierId>('all')
  const [groupFilter, setGroupFilter] = useState<'all' | FabricGroupName>('all')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [filterSwatchesBySearch, setFilterSwatchesBySearch] = useState<boolean>(true)
  const [editingSwatchId, setEditingSwatchId] = useState<string | null>(null)
  const [manualHexDraft, setManualHexDraft] = useState<string>('')
  const [isAddingSwatch, setIsAddingSwatch] = useState<boolean>(false)
  const [newSwatchCode, setNewSwatchCode] = useState<string>('')
  const [newSwatchName, setNewSwatchName] = useState<string>('')
  const [newSwatchHex, setNewSwatchHex] = useState<string>('#E5E7EB')
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false)
  const macroCanvasRef = useRef<HTMLCanvasElement>(null)

  const normalizedQuery = useMemo(() => normalizeViText(searchQuery), [searchQuery])

  const scopedSupplierPackages = useMemo(
    () =>
      activeCategoryId
        ? getSupplierPackagesForCategory(activeCategoryId, catalogList)
        : [...FABRIC_SUPPLIER_PACKAGES],
    [activeCategoryId, catalogList]
  )

  const supplierTabs = useMemo<ReadonlyArray<{ id: 'all' | FabricSupplierId; label: string }>>(
    () => [
      { id: 'all', label: 'Tất cả' },
      ...scopedSupplierPackages.map((pkg) => ({
        id: pkg.supplier.id,
        label: pkg.supplier.name,
      })),
    ],
    [scopedSupplierPackages]
  )

  const effectiveSupplierFilter: 'all' | FabricSupplierId =
    supplierFilter !== 'all' && !scopedSupplierPackages.some((pkg) => pkg.supplier.id === supplierFilter)
      ? 'all'
      : supplierFilter

  // Đếm số chất liệu theo từng nhà cung cấp trong phạm vi sản phẩm đang chọn
  const supplierCounts = useMemo(() => {
    const counts: Record<string, number> = { all: catalogList.length }
    for (const f of catalogList) {
      counts[f.supplierId] = (counts[f.supplierId] || 0) + 1
    }
    return counts
  }, [catalogList])

  const supplierFabrics = useMemo(
    () =>
      effectiveSupplierFilter === 'all'
        ? catalogList
        : catalogList.filter((f) => f.supplierId === effectiveSupplierFilter),
    [catalogList, effectiveSupplierFilter]
  )

  // Đếm số chất liệu theo nhóm trong phạm vi nhà cung cấp đang chọn
  const groupCounts = useMemo(() => {
    const counts: Record<string, number> = { all: supplierFabrics.length }
    for (const f of supplierFabrics) {
      counts[f.group] = (counts[f.group] || 0) + 1
    }
    return counts
  }, [supplierFabrics])

  const declaredGroupsInScope = useMemo(() => {
    const set = new Set<FabricGroupName>()
    const packages =
      effectiveSupplierFilter === 'all'
        ? scopedSupplierPackages
        : scopedSupplierPackages.filter((pkg) => pkg.supplier.id === effectiveSupplierFilter)
    for (const pkg of packages) {
      for (const grp of pkg.supplier.groups || []) {
        set.add(grp)
      }
    }
    return set
  }, [scopedSupplierPackages, effectiveSupplierFilter])

  const visibleGroupTabs = useMemo(
    () =>
      FABRIC_GROUP_TABS.filter(
        (tab) => tab.id === 'all' || (groupCounts[tab.id] || 0) > 0 || declaredGroupsInScope.has(tab.id)
      ),
    [groupCounts, declaredGroupsInScope]
  )

  const effectiveGroupFilter =
    groupFilter !== 'all' && (groupCounts[groupFilter] || 0) === 0 && !declaredGroupsInScope.has(groupFilter)
      ? 'all'
      : groupFilter

  const activeSupplierLabel = useMemo(
    () => supplierTabs.find((t) => t.id === effectiveSupplierFilter)?.label || 'Tất cả',
    [supplierTabs, effectiveSupplierFilter]
  )

  // Lọc danh sách chất liệu theo NCC + nhóm + từ khóa (NCC, tên vải, quy cách, tên màu, mã màu)
  const filteredFabrics = useMemo(() => {
    return supplierFabrics.filter((fab) => {
      if (effectiveGroupFilter !== 'all' && fab.group !== effectiveGroupFilter) return false
      if (!normalizedQuery) return true

      const fabricHaystack = normalizeViText(
        `${fab.supplierName} ${fab.name} ${fab.group} ${fab.composition} ${fab.stretch} ${fab.specs} ${fab.colorFastNote || ''}`
      )
      if (fabricHaystack.includes(normalizedQuery)) return true

      return fab.swatches.some((sw) => {
        const swText = normalizeViText(`${sw.code} ${sw.name} ${sw.note || ''} ${sw.hex}`)
        return swText.includes(normalizedQuery)
      })
    })
  }, [supplierFabrics, effectiveGroupFilter, normalizedQuery])

  // Lọc màu trong chất liệu đang chọn nếu người dùng gõ từ khóa tìm màu
  const visibleSwatches = useMemo(() => {
    if (!selectedFabric) return []
    if (!normalizedQuery || !filterSwatchesBySearch) return selectedFabric.swatches

    // Nếu từ khóa khớp trực tiếp tên chất liệu đang chọn và không khớp riêng màu nào -> hiện toàn bộ bảng màu của chất liệu đó
    const fabSelfMatch = normalizeViText(
      `${selectedFabric.name} ${selectedFabric.group} ${selectedFabric.composition} ${selectedFabric.stretch}`
    ).includes(normalizedQuery)
    const colorMatches = selectedFabric.swatches.filter((sw) =>
      normalizeViText(`${sw.code} ${sw.name} ${sw.note || ''} ${sw.hex}`).includes(normalizedQuery)
    )

    if (colorMatches.length > 0) return colorMatches
    return fabSelfMatch ? selectedFabric.swatches : []
  }, [selectedFabric, normalizedQuery, filterSwatchesBySearch])

  const isPaletteLocked = Boolean(selectedFabric?.paletteLocked)
  const canTuneSwatches = Boolean(onTuneSwatchHex && selectedFabric && !isPaletteLocked)

  const getSwatchEffectiveHex = (swatch: FabricMaterialSwatch) =>
    (isPaletteLocked ? swatch.hex : swatchOverrides[swatch.id] || swatch.hex).toUpperCase()

  const editingSwatch = useMemo(() => {
    if (!canTuneSwatches || !selectedFabric) return null
    const targetId = editingSwatchId || selectedSwatchId
    if (!targetId) return null
    return selectedFabric.swatches.find((sw) => sw.id === targetId) || null
  }, [canTuneSwatches, editingSwatchId, selectedSwatchId, selectedFabric])

  const fabricOverrideCount = useMemo(
    () =>
      !selectedFabric || isPaletteLocked
        ? 0
        : selectedFabric.swatches.filter(
            (sw) => swatchOverrides[sw.id] && swatchOverrides[sw.id].toUpperCase() !== sw.hex.toUpperCase()
          ).length,
    [isPaletteLocked, selectedFabric, swatchOverrides]
  )

  useEffect(() => {
    if (editingSwatch) {
      setManualHexDraft(getSwatchEffectiveHex(editingSwatch))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingSwatch?.id, swatchOverrides[editingSwatch?.id || '']])

  // Vẽ ô phóng to cận cảnh mặt dệt vải (zoom 2x) theo đúng màu đang chọn
  useEffect(() => {
    const canvas = macroCanvasRef.current
    if (!canvas || !selectedFabric) return
    renderFabricWeaveSwatchPreview(
      canvas,
      selectedFabric.weaveType,
      activeColorHex,
      fabricTextureStrength,
      selectedFabric.sheenStrength
    )
  }, [
    selectedFabric,
    activeColorHex,
    fabricTextureStrength,
  ])

  useEffect(() => {
    setIsAddingSwatch(false)
  }, [selectedFabric?.id])

  if (!selectedFabric || catalogList.length === 0) {
    return (
      <div className="p-4 rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)] text-center flex flex-col items-center gap-2">
        <Store className="w-5 h-5 text-[var(--muted)]" />
        <div className="flex flex-col gap-0.5">
          <span className="text-[11.5px] font-bold text-[var(--text)]">
            Danh mục “{activeCategoryName || 'Sản phẩm này'}” chưa có nhà cung cấp vải
          </span>
          <span className="text-[10px] text-[var(--muted)]">
            Các nhà cung cấp hiện tại (Vũ Vân, Hiếu Hảo, Hồng Tâm) chỉ áp dụng cho danh mục Áo.
          </span>
        </div>
        {onSwitchToCustomColors && (
          <button
            type="button"
            onClick={onSwitchToCustomColors}
            className="px-3 py-1.5 rounded-lg bg-[#006139] text-white text-[10.5px] font-bold hover:bg-[#004d2d] flex items-center gap-1.5 cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Dùng Màu tự do &amp; Hút ảnh</span>
          </button>
        )}
      </div>
    )
  }

  const openAddSwatchForm = () => {
    const nextCode = String(selectedFabric.swatches.length + 1)
    setNewSwatchCode(nextCode)
    setNewSwatchName(`Màu ${nextCode}`)
    setNewSwatchHex(/^#[0-9A-F]{6}$/i.test(activeColorHex) ? activeColorHex.toUpperCase() : '#E5E7EB')
    setIsAddingSwatch(true)
  }

  const handleConfirmAddSwatch = () => {
    if (!onAddSwatch) return
    const createdId = onAddSwatch(selectedFabric, {
      code: newSwatchCode,
      name: newSwatchName,
      hex: newSwatchHex,
    })
    if (createdId) {
      setEditingSwatchId(createdId)
      setIsAddingSwatch(false)
    }
  }

  const weaveMeta = FABRIC_WEAVE_META[selectedFabric.weaveType]

  return (
    <div className="flex flex-col gap-3">
      {/* 1. Thanh tìm kiếm chất liệu & mã màu */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value)
            setFilterSwatchesBySearch(true)
          }}
          placeholder="Tìm nhà cung cấp, chất liệu hoặc tên màu..."
          className="w-full pl-8 pr-8 py-1.5 text-[11px] rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-hidden focus:ring-2 focus:ring-[#006139]/35 focus:border-[#006139]"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
            title="Xóa tìm kiếm"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* 2. Bộ lọc Nhà cung cấp theo danh mục sản phẩm */}
      <div className="flex flex-col gap-1">
        <span className="text-[10px] font-semibold text-[var(--muted)] flex items-center gap-1">
          <Store className="w-3 h-3 text-[#006139]" />
          <span>Nhà cung cấp{activeCategoryName ? ` (${activeCategoryName})` : ''}:</span>
        </span>
        <div className="flex items-center gap-1 flex-wrap">
          {supplierTabs.map((tab) => {
            const count = supplierCounts[tab.id] || 0
            const active = effectiveSupplierFilter === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSupplierFilter(tab.id)
                  setGroupFilter('all')
                }}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[10.5px] font-bold transition-all cursor-pointer border flex items-center gap-1',
                  active
                    ? 'bg-[#006139] text-white border-[#006139] shadow-2xs'
                    : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--border)] hover:text-[var(--text)]'
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    'px-1 py-0.2 rounded text-[9px]',
                    active ? 'bg-white/20 text-white' : 'bg-[var(--card)] text-[var(--muted)]'
                  )}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* 3. Nhóm chất liệu theo thư mục trong NCC đang chọn */}
      <div className="flex items-center gap-1 flex-wrap">
        {visibleGroupTabs.map((tab) => {
          const count = groupCounts[tab.id] || 0
          const active = effectiveGroupFilter === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setGroupFilter(tab.id)}
              className={cn(
                'px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer border flex items-center gap-1',
                active
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-[#006139] dark:text-emerald-300 border-[#006139]/50'
                  : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--border)] hover:text-[var(--text)]'
              )}
            >
              <span>{tab.label}</span>
              <span className="text-[9px] opacity-80">({count})</span>
            </button>
          )
        })}
      </div>

      {/* 3. Danh sách chất liệu vải thực tế */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[10px] text-[var(--muted)]">
          <span className="font-semibold flex items-center gap-1">
            <Layers className="w-3 h-3 text-[#006139]" />
            <span>Chọn chất liệu vải ({filteredFabrics.length}):</span>
          </span>
          <span>Bấm chất liệu để đổi vân vải &amp; bảng màu</span>
        </div>

        {filteredFabrics.length === 0 ? (
          <div className="p-3 rounded-xl border border-dashed border-[var(--border)] text-center text-[11px] text-[var(--muted)]">
            {normalizedQuery
              ? `Không tìm thấy chất liệu hoặc màu khớp từ khóa “${searchQuery}”.`
              : `Danh mục ${effectiveGroupFilter === 'all' ? activeSupplierLabel : `${effectiveGroupFilter} • ${activeSupplierLabel}`} chưa có bảng màu nào (sẵn sàng để nạp ảnh bảng màu).`}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[168px] overflow-y-auto pr-0.5 scrollbar-thin">
            {filteredFabrics.map((fab) => {
              const isSelected = fab.id === selectedFabric.id
              return (
                <button
                  key={fab.id}
                  type="button"
                  onClick={() => onSelectFabric(fab)}
                  className={cn(
                    'p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1',
                    isSelected
                      ? 'border-[#006139] bg-emerald-50/70 dark:bg-emerald-950/30 ring-1 ring-[#006139]/40'
                      : 'border-[var(--border)] bg-[var(--surface)] hover:border-[#006139]/50'
                  )}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={cn(
                        'text-[11px] font-bold truncate',
                        isSelected ? 'text-[#006139]' : 'text-[var(--text)]'
                      )}
                    >
                      {fab.name}
                    </span>
                    <span className="px-1.5 py-0.2 rounded bg-[var(--card)] border border-[var(--border)] text-[9px] font-bold text-[var(--muted)] shrink-0">
                      {fab.swatches.length} màu
                    </span>
                  </div>
                  <div className="flex items-center gap-1 flex-wrap text-[9px] text-[var(--muted)]">
                    <span className="px-1.5 py-0.2 rounded bg-emerald-100/75 dark:bg-emerald-950/60 font-semibold text-[#006139] dark:text-emerald-300">
                      {fab.supplierName}
                    </span>
                    <span className="px-1.5 py-0.2 rounded bg-slate-200/70 dark:bg-slate-800 font-semibold text-[var(--text)]">
                      {fab.group}
                    </span>
                    <span>• {fab.composition}</span>
                    <span>• {fab.stretch}</span>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* 4. Thẻ chi tiết chất liệu + Xem cận cảnh bề mặt dệt vải */}
      <div className="p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center gap-3">
        <div className="flex flex-col items-center gap-1 shrink-0">
          <canvas
            ref={macroCanvasRef}
            width={112}
            height={68}
            className="w-[84px] h-[52px] rounded-lg border border-black/15 shadow-xs object-cover"
            title="Cận cảnh vân dệt bề mặt vải đang áp dụng lên áo"
          />
          <span className="text-[8.5px] font-bold text-[#006139] uppercase tracking-wide">
            {weaveMeta.label}
          </span>
        </div>

        <div className="flex flex-col min-w-0 flex-1 gap-0.5">
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[11.5px] font-bold text-[var(--text)] truncate">
                {selectedFabric.name}
              </span>
              <span className="px-1.5 py-0.2 rounded bg-emerald-100/80 dark:bg-emerald-950/60 border border-[#006139]/20 text-[9px] font-bold text-[#006139] dark:text-emerald-300 shrink-0">
                {selectedFabric.supplierName}
              </span>
            </div>
            <span className="text-[9.5px] font-semibold text-[#006139] shrink-0">
              {selectedFabric.swatches.length} màu thực tế
            </span>
          </div>
          <span className="text-[10px] text-[var(--muted)] leading-snug">
            {weaveMeta.shortDesc}
          </span>
          <span className="text-[10px] text-[var(--muted)] flex items-center gap-1">
            <Info className="w-3 h-3 text-[#006139] shrink-0" />
            <span className="truncate">{selectedFabric.specs}</span>
          </span>
          {selectedFabric.colorFastNote && (
            <span className="text-[9.5px] font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 shrink-0" />
              <span className="truncate">{selectedFabric.colorFastNote}</span>
            </span>
          )}
        </div>
      </div>

      {/* 5. Bảng màu chuẩn theo chất liệu đang chọn (chỉ hiện các màu có mẫu vải thật) */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2 text-[10px]">
          <span className="font-semibold text-[var(--muted)]">
            Bảng màu <b className="text-[var(--text)]">{selectedFabric.name}</b> ({visibleSwatches.length}
            {visibleSwatches.length !== selectedFabric.swatches.length
              ? `/${selectedFabric.swatches.length}`
              : ''}{' '}
            màu):
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {isPaletteLocked ? (
              <span
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-200/75 dark:bg-slate-800 text-[9.5px] font-semibold text-[var(--muted)]"
                title="Bảng màu chất liệu này đã chốt chuẩn, không cho chỉnh tay mã màu"
              >
                <Lock className="w-2.5 h-2.5 text-[#006139]" />
                <span>Đã khóa chuẩn màu</span>
              </span>
            ) : (
              canTuneSwatches && (
                <span className="hidden sm:inline text-[9.5px] text-[var(--muted)]">
                  Bấm vào <b className="font-mono text-[#006139]">#MÃ MÀU</b> để tự chỉnh
                </span>
              )
            )}
            {!isPaletteLocked && onAddSwatch && (
              <button
                type="button"
                onClick={() => (isAddingSwatch ? setIsAddingSwatch(false) : openAddSwatchForm())}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#006139] text-white text-[9.5px] font-bold hover:bg-[#004d2d] transition-colors cursor-pointer"
                title="Thêm ô mã màu mới vào bảng màu chất liệu này"
              >
                <Plus className="w-3 h-3" />
                <span>Thêm ô màu</span>
              </button>
            )}
            {normalizedQuery && visibleSwatches.length !== selectedFabric.swatches.length && (
              <button
                type="button"
                onClick={() => setFilterSwatchesBySearch(false)}
                className="text-[#006139] font-semibold hover:underline cursor-pointer"
              >
                Hiện đủ {selectedFabric.swatches.length} màu
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-[250px] overflow-y-auto pr-0.5 scrollbar-thin">
          {visibleSwatches.map((swatch) => {
            const currentHex = getSwatchEffectiveHex(swatch)
            const isTuned = Boolean(
              !isPaletteLocked &&
                swatchOverrides[swatch.id] &&
                swatchOverrides[swatch.id].toUpperCase() !== swatch.hex.toUpperCase()
            )
            const isSelected = selectedSwatchId
              ? selectedSwatchId === swatch.id
              : currentHex === activeColorHex.toUpperCase()
            const bright = isBrightHex(currentHex)
            return (
              <div
                key={swatch.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectSwatch(swatch, selectedFabric)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelectSwatch(swatch, selectedFabric)
                  }
                }}
                title={`${swatch.code}. ${swatch.name}${swatch.note ? ` (${swatch.note})` : ''} • ${currentHex}`}
                className={cn(
                  'p-1.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 min-w-0 select-none',
                  isSelected
                    ? 'border-[#006139] bg-emerald-50/70 dark:bg-emerald-950/30 ring-1 ring-[#006139]/40'
                    : 'border-[var(--border)] bg-[var(--surface)] hover:border-[#006139]/50'
                )}
              >
                <span
                  className="w-6 h-6 rounded-lg border border-black/15 shrink-0 flex items-center justify-center shadow-2xs relative"
                  style={{ backgroundColor: currentHex }}
                >
                  {isSelected && (
                    <Check
                      className={cn(
                        'w-3.5 h-3.5',
                        bright ? 'text-slate-900' : 'text-white drop-shadow'
                      )}
                    />
                  )}
                  {isTuned && (
                    <span
                      className="w-2 h-2 rounded-full bg-amber-400 border border-white absolute -top-0.5 -right-0.5"
                      title={`Đã chỉnh từ ${swatch.hex} -> ${currentHex}`}
                    />
                  )}
                </span>
                <div className="flex flex-col min-w-0 flex-1 leading-tight">
                  <span className="text-[10.5px] font-bold text-[var(--text)] truncate">
                    {swatch.code}. {swatch.name}
                  </span>
                  <div className="flex items-center gap-1 min-w-0">
                    {swatch.note && (
                      <span className="text-[9px] text-[var(--muted)] truncate shrink">
                        {swatch.note} •
                      </span>
                    )}
                    {canTuneSwatches ? (
                      <label
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelectSwatch(swatch, selectedFabric)
                          setEditingSwatchId(swatch.id)
                          setManualHexDraft(currentHex)
                        }}
                        title={`Bấm vào mã màu để mở bảng màu tự chỉnh ${swatch.code}. ${swatch.name}`}
                        className="relative inline-flex items-center gap-0.5 px-1 py-0.2 rounded hover:bg-[#006139]/12 text-[9px] font-mono text-[var(--muted)] hover:text-[#006139] font-semibold cursor-pointer transition-colors shrink-0"
                      >
                        <input
                          type="color"
                          value={/^#[0-9A-F]{6}$/i.test(currentHex) ? currentHex : '#FFFFFF'}
                          onChange={(e) => {
                            const nextHex = e.target.value.toUpperCase()
                            setEditingSwatchId(swatch.id)
                            setManualHexDraft(nextHex)
                            onTuneSwatchHex!(swatch, selectedFabric, nextHex)
                          }}
                          className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                          aria-label={`Chọn màu tùy chỉnh cho ${swatch.code}. ${swatch.name}`}
                        />
                        <span>{currentHex}</span>
                        <Palette className="w-2.5 h-2.5 opacity-60" />
                      </label>
                    ) : (
                      <span className="text-[9px] font-mono text-[var(--muted)] truncate">
                        {currentHex}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
          {!isPaletteLocked && onAddSwatch && (
            <button
              type="button"
              onClick={openAddSwatchForm}
              className="p-1.5 rounded-xl border border-dashed border-[#006139]/45 bg-emerald-50/25 dark:bg-emerald-950/15 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/35 text-[#006139] dark:text-emerald-300 transition-colors cursor-pointer flex items-center justify-center gap-1.5 min-h-[38px] text-[10.5px] font-bold"
              title="Thêm ô mã màu mới (nếu có)"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>Thêm ô màu</span>
            </button>
          )}
        </div>

        {/* Form thêm ô mã màu mới (chỉ hiện cho bảng màu chưa khóa) */}
        {!isPaletteLocked && onAddSwatch && isAddingSwatch && (
          <div className="p-2.5 rounded-xl border border-[#006139]/40 bg-emerald-50/45 dark:bg-emerald-950/25 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-bold text-[var(--text)] flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5 text-[#006139]" />
                <span>Thêm ô mã màu mới cho {selectedFabric.name}</span>
              </span>
              <button
                type="button"
                onClick={() => setIsAddingSwatch(false)}
                className="text-[var(--muted)] hover:text-[var(--text)] cursor-pointer p-0.5"
                title="Đóng"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-12 gap-1.5 items-center">
              <input
                type="text"
                value={newSwatchCode}
                onChange={(e) => setNewSwatchCode(e.target.value)}
                placeholder="Số/Mã"
                className="col-span-3 px-2 py-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[11px] font-bold text-[var(--text)] focus:outline-hidden focus:ring-1 focus:ring-[#006139]"
                title="Số thứ tự / mã màu"
              />
              <input
                type="text"
                value={newSwatchName}
                onChange={(e) => setNewSwatchName(e.target.value)}
                placeholder="Tên màu (vd: ĐỎ ĐÔ...)"
                className="col-span-9 px-2 py-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[11px] text-[var(--text)] focus:outline-hidden focus:ring-1 focus:ring-[#006139]"
                title="Tên màu vải"
              />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="color"
                value={/^#[0-9A-F]{6}$/i.test(newSwatchHex) ? newSwatchHex : '#E5E7EB'}
                onChange={(e) => setNewSwatchHex(e.target.value.toUpperCase())}
                className="w-8 h-8 rounded-lg border border-black/15 cursor-pointer bg-transparent p-0.5 shrink-0"
                title="Chọn màu"
              />
              <input
                type="text"
                value={newSwatchHex}
                onChange={(e) => {
                  const raw = e.target.value.toUpperCase()
                  setNewSwatchHex(raw.startsWith('#') ? raw : `#${raw}`)
                }}
                maxLength={7}
                placeholder="#FFFFFF"
                className="w-[82px] px-2 py-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[11px] font-mono font-bold text-[var(--text)] uppercase focus:outline-hidden focus:ring-1 focus:ring-[#006139]"
              />
              {onPickScreenColor && (
                <button
                  type="button"
                  onClick={async () => {
                    const picked = await onPickScreenColor()
                    if (picked) setNewSwatchHex(picked.toUpperCase())
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-semibold border border-[var(--border)] bg-[var(--card)] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Pipette className="w-3 h-3 text-[#006139]" />
                  <span>Hút màu</span>
                </button>
              )}
              <div className="ml-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsAddingSwatch(false)}
                  className="px-2.5 py-1 rounded-lg text-[10.5px] font-semibold border border-[var(--border)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAddSwatch}
                  className="px-2.5 py-1 rounded-lg text-[10.5px] font-bold bg-[#006139] text-white hover:bg-[#004d2d] cursor-pointer"
                >
                  Thêm ô màu
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 6. Bảng tinh chỉnh nhanh màu đang chọn dựa trên mẫu vải thực tế */}
        {onTuneSwatchHex && !isPaletteLocked && editingSwatch && (
          <div className="p-2.5 rounded-xl border border-[#006139]/35 bg-emerald-50/40 dark:bg-emerald-950/20 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#006139] shrink-0" />
                <span className="text-[10.5px] font-bold text-[var(--text)] truncate">
                  Tinh chỉnh: {editingSwatch.code}. {editingSwatch.name}
                </span>
                {swatchOverrides[editingSwatch.id] &&
                  swatchOverrides[editingSwatch.id].toUpperCase() !== editingSwatch.hex.toUpperCase() && (
                    <span className="text-[9px] font-mono text-[var(--muted)] shrink-0">
                      (Gốc: {editingSwatch.hex})
                    </span>
                  )}
              </div>
              <button
                type="button"
                onClick={() => setEditingSwatchId(null)}
                className="text-[var(--muted)] hover:text-[var(--text)] cursor-pointer p-0.5"
                title="Thu gọn bảng chỉnh màu"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="color"
                value={
                  /^#[0-9A-F]{6}$/i.test(getSwatchEffectiveHex(editingSwatch))
                    ? getSwatchEffectiveHex(editingSwatch)
                    : '#FFFFFF'
                }
                onChange={(e) => {
                  const nextHex = e.target.value.toUpperCase()
                  setManualHexDraft(nextHex)
                  onTuneSwatchHex(editingSwatch, selectedFabric, nextHex)
                }}
                className="w-8 h-8 rounded-lg border border-black/15 cursor-pointer bg-transparent p-0.5 shrink-0"
                title="Mở bảng chọn màu đầy đủ"
              />

              <input
                type="text"
                value={manualHexDraft}
                onChange={(e) => {
                  const raw = e.target.value.toUpperCase()
                  const formatted = raw.startsWith('#') ? raw : `#${raw}`
                  setManualHexDraft(formatted)
                  if (/^#[0-9A-F]{6}$/.test(formatted)) {
                    onTuneSwatchHex(editingSwatch, selectedFabric, formatted)
                  }
                }}
                placeholder="#FFFFFF"
                maxLength={7}
                className="w-[82px] px-2 py-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[11px] font-mono font-bold text-[var(--text)] uppercase focus:outline-hidden focus:ring-1 focus:ring-[#006139]"
              />

              {onPickScreenColor && (
                <button
                  type="button"
                  onClick={async () => {
                    const picked = await onPickScreenColor()
                    if (picked) {
                      const clean = picked.toUpperCase()
                      setManualHexDraft(clean)
                      onTuneSwatchHex(editingSwatch, selectedFabric, clean)
                    }
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-semibold border border-[var(--border)] bg-[var(--card)] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  title="Chấm hút trực tiếp từ ảnh bảng màu vải trên màn hình"
                >
                  <Pipette className="w-3 h-3 text-[#006139]" />
                  <span>Hút màu</span>
                </button>
              )}

              {onResetSwatchHex &&
                swatchOverrides[editingSwatch.id] &&
                swatchOverrides[editingSwatch.id].toUpperCase() !== editingSwatch.hex.toUpperCase() && (
                  <button
                    type="button"
                    onClick={() => {
                      onResetSwatchHex(editingSwatch, selectedFabric)
                      setManualHexDraft(editingSwatch.hex.toUpperCase())
                    }}
                    className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-semibold text-amber-700 bg-amber-500/10 hover:bg-amber-500/20 cursor-pointer"
                    title={`Khôi phục về mã gốc ${editingSwatch.hex}`}
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Về gốc</span>
                  </button>
                )}
              {editingSwatch.isCustom && onDeleteAddedSwatch && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteAddedSwatch(editingSwatch, selectedFabric)
                    setEditingSwatchId(null)
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-semibold text-rose-600 bg-rose-500/10 hover:bg-rose-500/20 cursor-pointer"
                  title="Xóa ô màu đã thêm"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Xóa ô</span>
                </button>
              )}
            </div>

            {onUpdateSwatchMeta && (
              <div className="grid grid-cols-12 gap-1.5 items-center">
                <input
                  type="text"
                  value={editingSwatch.code}
                  onChange={(e) =>
                    onUpdateSwatchMeta(editingSwatch, selectedFabric, {
                      code: e.target.value,
                      name: editingSwatch.name,
                    })
                  }
                  onBlur={(e) => {
                    const cleanCode = e.target.value.trim()
                    if (!cleanCode) {
                      onUpdateSwatchMeta(editingSwatch, selectedFabric, {
                        code: '1',
                        name: editingSwatch.name,
                      })
                    }
                  }}
                  placeholder="Mã"
                  className="col-span-3 px-2 py-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[10.5px] font-bold text-[var(--text)] focus:outline-hidden focus:ring-1 focus:ring-[#006139]"
                  title="Sửa số / mã ô màu"
                />
                <input
                  type="text"
                  value={editingSwatch.name}
                  onChange={(e) =>
                    onUpdateSwatchMeta(editingSwatch, selectedFabric, {
                      code: editingSwatch.code,
                      name: e.target.value,
                    })
                  }
                  onBlur={(e) => {
                    const cleanName = e.target.value.trim()
                    if (!cleanName) {
                      onUpdateSwatchMeta(editingSwatch, selectedFabric, {
                        code: editingSwatch.code,
                        name: `Màu ${editingSwatch.code || 'mới'}`,
                      })
                    }
                  }}
                  placeholder="Tên màu..."
                  className="col-span-9 px-2 py-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[10.5px] text-[var(--text)] focus:outline-hidden focus:ring-1 focus:ring-[#006139]"
                  title="Sửa tên ô màu"
                />
              </div>
            )}

            {fabricOverrideCount > 0 && (
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#006139]/15 text-[9.5px]">
                <span className="text-[var(--muted)]">
                  Đã tùy chỉnh <b>{fabricOverrideCount}</b> màu của {selectedFabric.name}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const lines = selectedFabric.swatches
                        .filter(
                          (sw) =>
                            swatchOverrides[sw.id] &&
                            swatchOverrides[sw.id].toUpperCase() !== sw.hex.toUpperCase()
                        )
                        .map((sw) => `${sw.code}. ${sw.name}: ${swatchOverrides[sw.id].toUpperCase()}`)
                      if (lines.length > 0 && navigator.clipboard) {
                        navigator.clipboard.writeText(lines.join('\n'))
                        setCopiedSummary(true)
                        setTimeout(() => setCopiedSummary(false), 1800)
                      }
                    }}
                    className="inline-flex items-center gap-1 font-semibold text-[#006139] hover:underline cursor-pointer"
                    title="Chép danh sách mã hex đã chỉnh để gửi hoặc lưu lại"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copiedSummary ? 'Đã chép mã!' : 'Chép mã đã chỉnh'}</span>
                  </button>
                  {onResetAllSwatchOverrides && (
                    <button
                      type="button"
                      onClick={onResetAllSwatchOverrides}
                      className="text-rose-600 hover:underline font-semibold cursor-pointer"
                    >
                      Đặt lại tất cả
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

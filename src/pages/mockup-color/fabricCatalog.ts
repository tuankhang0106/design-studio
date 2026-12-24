import type {
  FabricGroupName,
  FabricMaterialItem,
  FabricSupplierId,
  FabricSupplierInfo,
} from './fabricTypes'
import { HIEU_HAO_FABRICS, HIEU_HAO_SUPPLIER } from './suppliers/hieuHaoCatalog'
import { ATC_FABRICS, ATC_SUPPLIER } from './suppliers/atcCatalog'
import { HONG_TAM_FABRICS, HONG_TAM_SUPPLIER } from './suppliers/hongTamCatalog'
import { SONG_KING_FABRICS, SONG_KING_SUPPLIER } from './suppliers/songKingCatalog'
import { SON_TUYEN_PHAT_FABRICS, SON_TUYEN_PHAT_SUPPLIER } from './suppliers/sonTuyenPhatCatalog'
import { TIN_PHONG_FABRICS, TIN_PHONG_SUPPLIER } from './suppliers/tinPhongCatalog'
import { VAI_TAM_FABRICS, VAI_TAM_SUPPLIER } from './suppliers/vaiTamCatalog'
import { VU_VAN_FABRICS, VU_VAN_SUPPLIER } from './suppliers/vuVanCatalog'

export type {
  FabricGroupName,
  FabricMaterialBaseItem,
  FabricMaterialItem,
  FabricMaterialSwatch,
  FabricSupplierId,
  FabricSupplierInfo,
} from './fabricTypes'
export { ATC_FABRICS, ATC_SUPPLIER } from './suppliers/atcCatalog'
export { HIEU_HAO_FABRICS, HIEU_HAO_SUPPLIER } from './suppliers/hieuHaoCatalog'
export { HONG_TAM_FABRICS, HONG_TAM_SUPPLIER } from './suppliers/hongTamCatalog'
export { SONG_KING_FABRICS, SONG_KING_SUPPLIER } from './suppliers/songKingCatalog'
export { SON_TUYEN_PHAT_FABRICS, SON_TUYEN_PHAT_SUPPLIER } from './suppliers/sonTuyenPhatCatalog'
export { TIN_PHONG_FABRICS, TIN_PHONG_SUPPLIER } from './suppliers/tinPhongCatalog'
export { VAI_TAM_FABRICS, VAI_TAM_SUPPLIER } from './suppliers/vaiTamCatalog'
export { VU_VAN_FABRICS, VU_VAN_SUPPLIER } from './suppliers/vuVanCatalog'

export interface FabricSupplierPackage {
  supplier: FabricSupplierInfo
  fabrics: FabricMaterialItem[]
}

/** Danh sách các gói chất liệu & bảng màu đóng gói theo từng nhà cung cấp */
export const FABRIC_SUPPLIER_PACKAGES: ReadonlyArray<FabricSupplierPackage> = [
  { supplier: VU_VAN_SUPPLIER, fabrics: VU_VAN_FABRICS },
  { supplier: HIEU_HAO_SUPPLIER, fabrics: HIEU_HAO_FABRICS },
  { supplier: HONG_TAM_SUPPLIER, fabrics: HONG_TAM_FABRICS },
  { supplier: SON_TUYEN_PHAT_SUPPLIER, fabrics: SON_TUYEN_PHAT_FABRICS },
  { supplier: ATC_SUPPLIER, fabrics: ATC_FABRICS },
  { supplier: SONG_KING_SUPPLIER, fabrics: SONG_KING_FABRICS },
  { supplier: VAI_TAM_SUPPLIER, fabrics: VAI_TAM_FABRICS },
  { supplier: TIN_PHONG_SUPPLIER, fabrics: TIN_PHONG_FABRICS },
]

export const FABRIC_SUPPLIER_TABS: ReadonlyArray<{ id: 'all' | FabricSupplierId; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: VU_VAN_SUPPLIER.id, label: VU_VAN_SUPPLIER.name },
  { id: HIEU_HAO_SUPPLIER.id, label: HIEU_HAO_SUPPLIER.name },
  { id: HONG_TAM_SUPPLIER.id, label: HONG_TAM_SUPPLIER.name },
  { id: SON_TUYEN_PHAT_SUPPLIER.id, label: SON_TUYEN_PHAT_SUPPLIER.name },
  { id: ATC_SUPPLIER.id, label: ATC_SUPPLIER.name },
  { id: SONG_KING_SUPPLIER.id, label: SONG_KING_SUPPLIER.name },
  { id: VAI_TAM_SUPPLIER.id, label: VAI_TAM_SUPPLIER.name },
  { id: TIN_PHONG_SUPPLIER.id, label: TIN_PHONG_SUPPLIER.name },
]

export const FABRIC_GROUP_TABS: ReadonlyArray<{ id: 'all' | FabricGroupName; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'Cá Mập', label: 'Cá Mập' },
  { id: 'Cá Sấu', label: 'Cá Sấu' },
  { id: 'Cotton Trơn', label: 'Cotton Trơn' },
  { id: 'Thun Mè', label: 'Thun Mè' },
  { id: 'Vải Canvas', label: 'Vải Canvas' },
  { id: 'Kaki Thun', label: 'Kaki Thun' },
  { id: 'Vải Thể Thao Yoga', label: 'Vải Thể Thao Yoga' },
  { id: 'Kate Ford', label: 'Kate Ford' },
]

/**
 * Kho chất liệu & bảng màu thực tế theo từng nhà cung cấp:
 * - Vũ Vân: Cá Mập (2) & Cá Sấu (6)
 * - Hiếu Hảo: Thun Mè, Interlock & Cá Sấu (9)
 * - Hồng Tâm: Cá Sấu (4) & Cotton Trơn (1)
 * - Sơn Tuyên Phát: Vải Canvas (2) — Balo & Túi xách
 * - ATC: Kaki Thun (1) — Tạp dề, Nón, Balo & Túi xách
 * - Song King: Cá Sấu (3), Cotton Trơn (1) & Vải Thể Thao Yoga (1 — Áo & Quần)
 */
export const FABRIC_MATERIAL_CATALOG: FabricMaterialItem[] = FABRIC_SUPPLIER_PACKAGES.flatMap(
  (pkg) => pkg.fabrics
)

/** Kiểm tra một chất liệu vải có áp dụng cho danh mục sản phẩm đang chọn hay không */
export function isFabricForProductCategory(
  fabric: FabricMaterialItem,
  productCategoryId: string
): boolean {
  const cats = Array.isArray(fabric.productCategories) ? fabric.productCategories : ['ao']
  return cats.includes(productCategoryId)
}

/** Lọc danh sách nhà cung cấp phục vụ danh mục sản phẩm đang chọn */
export function getSupplierPackagesForCategory(
  productCategoryId: string,
  catalog: FabricMaterialItem[] = FABRIC_MATERIAL_CATALOG
): FabricSupplierPackage[] {
  return FABRIC_SUPPLIER_PACKAGES.filter((pkg) => {
    const supplierCats = Array.isArray(pkg.supplier?.productCategories)
      ? pkg.supplier.productCategories
      : []
    return (
      supplierCats.includes(productCategoryId) ||
      catalog.some(
        (f) => f.supplierId === pkg.supplier?.id && isFabricForProductCategory(f, productCategoryId)
      )
    )
  })
}

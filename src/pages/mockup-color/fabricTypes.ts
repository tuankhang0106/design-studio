import type { FabricWeaveType } from '@/lib/shirtColorizer'

export type FabricGroupName =
  | 'Cá Mập'
  | 'Cá Sấu'
  | 'Thun Mè'
  | 'Cotton'
  | 'Cotton Trơn'
  | 'Thun Lạnh'
  | 'Vải Canvas'
  | 'Kaki Thun'
  | 'Vải Thể Thao Yoga'
  | 'Kate Ford'

export type FabricSupplierId = 'vu_van' | 'hieu_hao' | 'hong_tam' | 'son_tuyen_phat' | 'atc' | 'song_king' | 'vai_tam' | 'tin_phong'

export interface FabricSupplierInfo {
  id: FabricSupplierId
  name: string
  description?: string
  /** Các danh mục sản phẩm mà nhà cung cấp này phục vụ (vd: ['ao']) */
  productCategories: string[]
  /** Các nhóm bảng màu con thuộc nhà cung cấp */
  groups?: FabricGroupName[]
}

export interface FabricMaterialSwatch {
  id: string
  code: string
  name: string
  hex: string
  note?: string
  /** Đánh dấu ô mã màu do người dùng thêm mới trực tiếp trên giao diện */
  isCustom?: boolean
}

export interface FabricMaterialItem {
  id: string
  supplierId: FabricSupplierId
  supplierName: string
  /** Danh mục sản phẩm áp dụng (kế thừa từ NCC hoặc ghi đè riêng theo chất liệu) */
  productCategories?: string[]
  folder: string
  group: FabricGroupName
  name: string
  stretch: string
  composition: string
  specs: string
  colorFastNote?: string
  weaveType: FabricWeaveType
  /** Độ nổi mặc định của vân dệt chất liệu (0.0 - 1.5) */
  defaultWeaveStrength: number
  /** Độ ánh bề mặt sợi tổng hợp (0.0 - 0.35) */
  sheenStrength: number
  /** Khóa chỉnh sửa bảng màu khi các mã màu đã được chốt chuẩn xưởng */
  paletteLocked?: boolean
  swatches: FabricMaterialSwatch[]
}

export type FabricMaterialBaseItem = Omit<FabricMaterialItem, 'supplierId' | 'supplierName'>

/** Đóng gói danh sách chất liệu & bảng màu gắn với một nhà cung cấp */
export function withSupplierPackage(
  supplier: FabricSupplierInfo,
  items: FabricMaterialBaseItem[]
): FabricMaterialItem[] {
  return items.map((item) => ({
    ...item,
    supplierId: supplier.id,
    supplierName: supplier.name,
    productCategories: item.productCategories ?? supplier.productCategories,
  }))
}

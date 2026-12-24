import type { ShirtZoneColors, TrimTextureMode } from '@/lib/shirtColorizer'

export type ShirtSide = 'front' | 'back'
export type ShirtViewMode = 'front' | 'back' | 'both'
export type CapPanelStyle = '5_mui' | '6_mui'
export type CapMeshStyle = 'vai_tron' | 'phoi_luoi'
export type CapBuckleStyle = 'khoa_dan' | 'khoa_dong' | 'khoa_nhua_bam'

export interface CapMockupVariantAssets {
  imageUrl?: string
  zoneMaskUrl?: string
  backImageUrl?: string
  backZoneMaskUrl?: string
}

export interface ProductCategoryItem {
  id: string
  name: string
  description: string
  /** Đánh dấu dòng sản phẩm dạng áo (hiển thị tùy chọn Bo cổ, Sọc bo, Trụ, Xẻ tà) */
  isGarmentCategory?: boolean
  isCustom?: boolean
}

export const DEFAULT_PRODUCT_CATEGORIES: ProductCategoryItem[] = [
  {
    id: 'ao',
    name: 'Áo',
    description: 'Áo cổ tròn, polo, tay dài, ...',
    isGarmentCategory: true,
  },
  {
    id: 'balo_tui',
    name: 'Balo & Túi xách',
    description: 'Balo dây rút, Túi tote, ...',
    isGarmentCategory: false,
  },
  {
    id: 'tap_de',
    name: 'Tạp dề',
    description: 'Tạp dề choàng cổ, Tạp dề nửa thân, ...',
    isGarmentCategory: false,
  },
  {
    id: 'non',
    name: 'Nón',
    description: 'Nón lưỡi trai, Nón nửa đầu, ...',
    isGarmentCategory: false,
  },
  {
    id: 'quan',
    name: 'Quần',
    description: 'Quần thể thao, quần short, quần yoga, ...',
    isGarmentCategory: false,
  },
]

export interface ShirtMockupItem {
  id: string
  name: string
  /** ID danh mục sản phẩm (ao, balo_tui, tap_de, non, ...) */
  categoryId: string
  category: string
  description: string
  /** Bật/tắt tùy chọn chi tiết may mặc của áo (Bo cổ, Sọc bo, Trụ, Xẻ tà) */
  isGarment?: boolean
  /** Đánh dấu dòng sản phẩm Nón lưỡi trai (hiển thị tùy chọn 5/6 múi, phối lưới, khóa sau) */
  isCap?: boolean
  /** Bản đồ ảnh phôi theo biến thể của Nón (vd: '5_mui_vai_tron', '5_mui_phoi_luoi', ...) */
  capVariants?: Record<string, CapMockupVariantAssets>
  /** Đánh dấu sản phẩm do người dùng tự tải lên / tạo mới */
  isCustom?: boolean
  /** Đường dẫn ảnh phôi mặt trước trong thư mục public/mockups/ (nền trong suốt, màu gốc trắng/xám sáng) */
  imageUrl: string
  /** Đường dẫn ảnh phôi mặt sau 3D (tùy chọn — giúp lật xem & in logo cả mặt sau) */
  backImageUrl?: string
  /** Ảnh mask phân vùng RGB mặt trước: R = Cổ áo, G = Tay áo, B = Bo tay */
  zoneMaskUrl?: string
  /** Ảnh mask phân vùng RGB mặt sau: R = Cổ áo, G = Tay áo, B = Bo tay */
  backZoneMaskUrl?: string
  /** Ảnh mask đường sọc & nút áo mặt trước: R = Sọc 1, G = Sọc 2, B = Nút áo */
  stripeMaskUrl?: string
  /** Ảnh mask đường sọc mặt sau: R = Sọc 1, G = Sọc 2 */
  backStripeMaskUrl?: string
  /** Ảnh mask phối trụ áo mặt trước: R = Lé khe trụ, G = Nguyên bản trụ, B = Trụ trong */
  placketMaskUrl?: string
  /** Ảnh mask phần tà/gấu áo mặt trước (kênh R): chặn vân dệt loang vào lai áo khi vải không liền thân */
  hemMaskUrl?: string
  /** Ảnh mask phần tà/gấu áo mặt sau (kênh R): chặn vân dệt loang vào lai áo khi vải không liền thân */
  backHemMaskUrl?: string
  /** Ảnh phôi mặt trước không có đường may gấu áo (dùng khi vải liền tà như Thun Mè trên Polo) */
  seamlessImageUrl?: string
  /** Ảnh phôi mặt sau không có đường may gấu áo (dùng khi vải liền tà như Thun Mè trên Polo) */
  backSeamlessImageUrl?: string
  /** Bật chế độ phối nhiều vùng độc lập (Thân / Tay / Cổ, kèm Bo tay / Sọc / Trụ nếu có) */
  supportsZones?: boolean
  /** Áo có bo tay riêng (mặc định true khi supportsZones=true; false với áo thun cổ tròn) */
  supportsCuffs?: boolean
  /** Bật chọn vùng cổ áo/phụ kiện R trong zone mask (mặc định true khi supportsZones=true) */
  supportsCollar?: boolean
  /** Nhãn hiển thị tùy chỉnh cho từng vùng phối màu (mặc định dùng nhãn của Áo) */
  zoneLabels?: Partial<Record<'body' | 'sleeves' | 'cuffs' | 'collar', string>>
  /** Chất liệu bo cổ & bo tay mặc định ('ribbon' hoặc 'same_fabric') */
  defaultTrimMode?: TrimTextureMode
  /** Bộ màu mặc định khi chọn phôi phối nhiều vùng */
  defaultZoneColors?: ShirtZoneColors
  /** Tỉ lệ kích thước gợi ý của logo mặt trước (%) */
  defaultLogoSize?: number
  /** Tọa độ gợi ý logo mặt trước (%) */
  defaultLogoPos?: { x: number; y: number }
  /** Tỉ lệ kích thước gợi ý của logo mặt sau (%) */
  defaultBackLogoSize?: number
  /** Tọa độ gợi ý logo mặt sau (%) */
  defaultBackLogoPos?: { x: number; y: number }
}

/**
 * Danh sách phôi áo 3D mặc định lưu trong thư mục public/mockups/.
 * Mỗi phôi mặc định đều có ảnh render 3D studio Mặt trước & Mặt sau đồng nhất tỉ lệ.
 */
export const SHIRT_MOCKUP_CATALOG: ShirtMockupItem[] = [
  {
    id: 'tshirt_round_plain',
    name: 'Áo Thun Cổ Tròn 3D',
    categoryId: 'ao',
    category: 'Áo',
    description: 'Phôi 3D 2 mặt Trước & Sau • Phối Thân / Tay / Cổ áo • Không bo tay, tà liền thân',
    isGarment: true,
    imageUrl: '/mockups/ao-thun-3d-front.png',
    backImageUrl: '/mockups/ao-thun-3d-back.png',
    zoneMaskUrl: '/mockups/ao-thun-3d-front-zones.png',
    backZoneMaskUrl: '/mockups/ao-thun-3d-back-zones.png',
    supportsZones: true,
    supportsCuffs: false,
    defaultTrimMode: 'same_fabric',
    defaultZoneColors: {
      body: '#F8FAFC',
      collar: '#F8FAFC',
      sleeves: '#F8FAFC',
      cuffs: '#F8FAFC',
      stripe: '#F8FAFC',
      stripe2: '#FACC15',
      placket: '#F8FAFC',
    },
    defaultLogoSize: 18,
    defaultLogoPos: { x: 50, y: 40 },
    defaultBackLogoSize: 24,
    defaultBackLogoPos: { x: 50, y: 36 },
  },
  {
    id: 'polo_colorblock',
    name: 'Áo Polo Phối 3D',
    categoryId: 'ao',
    category: 'Áo',
    description: 'Phôi 3D 2 mặt Trước & Sau • Phối Thân / Tay / Bo tay / Cổ & Sọc bo',
    isGarment: true,
    imageUrl: '/mockups/ao-polo-3d-front.png',
    backImageUrl: '/mockups/ao-polo-3d-back.png',
    zoneMaskUrl: '/mockups/ao-polo-3d-front-zones.png',
    backZoneMaskUrl: '/mockups/ao-polo-3d-back-zones.png',
    stripeMaskUrl: '/mockups/ao-polo-3d-front-stripes.png',
    backStripeMaskUrl: '/mockups/ao-polo-3d-back-stripes.png',
    placketMaskUrl: '/mockups/ao-polo-3d-front-placket.png',
    hemMaskUrl: '/mockups/ao-polo-3d-front-hem.png',
    backHemMaskUrl: '/mockups/ao-polo-3d-back-hem.png',
    seamlessImageUrl: '/mockups/ao-polo-3d-front-seamless.png',
    backSeamlessImageUrl: '/mockups/ao-polo-3d-back-seamless.png',
    supportsZones: true,
    supportsCuffs: true,
    defaultTrimMode: 'ribbon',
    defaultZoneColors: {
      body: '#F8FAFC',
      collar: '#006139',
      sleeves: '#F8FAFC',
      cuffs: '#006139',
      stripe: '#F8FAFC',
      stripe2: '#FACC15',
      placket: '#006139',
    },
    defaultLogoSize: 10,
    defaultLogoPos: { x: 60, y: 34 },
    defaultBackLogoSize: 22,
    defaultBackLogoPos: { x: 50, y: 36 },
  },
  {
    id: 'so_mi_tay_dai',
    name: 'Áo Sơ Mi Tay Dài 3D',
    categoryId: 'ao',
    category: 'Áo',
    description: 'Phôi 3D 2 mặt Trước & Sau • Phối Thân / Tay / Măng séc / Cổ áo',
    isGarment: true,
    imageUrl: '/mockups/ao-so-mi-tay-dai-3d-front.png',
    backImageUrl: '/mockups/ao-so-mi-tay-dai-3d-back.png',
    zoneMaskUrl: '/mockups/ao-so-mi-tay-dai-3d-front-zones.png',
    backZoneMaskUrl: '/mockups/ao-so-mi-tay-dai-3d-back-zones.png',
    supportsZones: true,
    supportsCuffs: true,
    zoneLabels: {
      body: 'Thân áo',
      sleeves: 'Tay áo',
      cuffs: 'Măng séc',
      collar: 'Cổ áo',
    },
    defaultTrimMode: 'same_fabric',
    defaultZoneColors: {
      body: '#F8FAFC',
      collar: '#F8FAFC',
      sleeves: '#F8FAFC',
      cuffs: '#F8FAFC',
      stripe: '#F8FAFC',
      stripe2: '#FACC15',
      placket: '#F8FAFC',
    },
    defaultLogoSize: 10,
    defaultLogoPos: { x: 60, y: 34 },
    defaultBackLogoSize: 22,
    defaultBackLogoPos: { x: 50, y: 36 },
  },
  {
    id: 'so_mi_tay_ngan',
    name: 'Áo Sơ Mi Tay Ngắn 3D',
    categoryId: 'ao',
    category: 'Áo',
    description: 'Phôi 3D 2 mặt Trước & Sau • Phối Thân / Tay / Cổ áo',
    isGarment: true,
    imageUrl: '/mockups/ao-so-mi-tay-ngan-3d-front.png',
    backImageUrl: '/mockups/ao-so-mi-tay-ngan-3d-back.png',
    zoneMaskUrl: '/mockups/ao-so-mi-tay-ngan-3d-front-zones.png',
    backZoneMaskUrl: '/mockups/ao-so-mi-tay-ngan-3d-back-zones.png',
    supportsZones: true,
    supportsCuffs: false,
    zoneLabels: {
      body: 'Thân áo',
      sleeves: 'Tay áo',
      collar: 'Cổ áo',
    },
    defaultTrimMode: 'same_fabric',
    defaultZoneColors: {
      body: '#F8FAFC',
      collar: '#F8FAFC',
      sleeves: '#F8FAFC',
      cuffs: '#F8FAFC',
      stripe: '#F8FAFC',
      stripe2: '#FACC15',
      placket: '#F8FAFC',
    },
    defaultLogoSize: 10,
    defaultLogoPos: { x: 60, y: 34 },
    defaultBackLogoSize: 22,
    defaultBackLogoPos: { x: 50, y: 36 },
  },
  {
    id: 'balo_day_rut',
    name: 'Balo Dây Rút',
    categoryId: 'balo_tui',
    category: 'Balo & Túi xách',
    description: 'Phôi studio 3D sạch logo • Phối Thân balo (liền đai góc dưới) / Dây rút',
    isGarment: false,
    imageUrl: '/mockups/balo-day-rut-3d-front.png',
    zoneMaskUrl: '/mockups/balo-day-rut-3d-front-zones.png',
    supportsZones: true,
    supportsCuffs: false,
    supportsCollar: false,
    zoneLabels: {
      body: 'Thân balo',
      sleeves: 'Dây rút',
    },
    defaultTrimMode: 'same_fabric',
    defaultZoneColors: {
      body: '#F8FAFC',
      collar: '#F8FAFC',
      sleeves: '#F8FAFC',
      cuffs: '#F8FAFC',
      stripe: '#F8FAFC',
      stripe2: '#FACC15',
      placket: '#F8FAFC',
    },
    defaultLogoSize: 28,
    defaultLogoPos: { x: 50, y: 54 },
  },
  {
    id: 'non_luoi_trai',
    name: 'Nón Lưỡi Trai 3D',
    categoryId: 'non',
    category: 'Nón',
    description: 'Phôi studio 3D • Tùy chọn 5/6 múi, vải trơn / phối lưới, khóa dán / đồng / nhựa bấm',
    isGarment: false,
    isCap: true,
    imageUrl: '/mockups/non-luoi-trai-5mui-vai-front.png',
    zoneMaskUrl: '/mockups/non-luoi-trai-5mui-vai-front-zones.png',
    capVariants: {
      '5_mui_vai_tron': {
        imageUrl: '/mockups/non-luoi-trai-5mui-vai-front.png',
        zoneMaskUrl: '/mockups/non-luoi-trai-5mui-vai-front-zones.png',
      },
      '5_mui_phoi_luoi': {
        imageUrl: '/mockups/non-luoi-trai-5mui-luoi-front.png',
        zoneMaskUrl: '/mockups/non-luoi-trai-5mui-luoi-front-zones.png',
      },
    },
    supportsZones: true,
    supportsCuffs: true,
    supportsCollar: true,
    zoneLabels: {
      body: 'Trán nón',
      sleeves: 'Múi hông / Lưới',
      collar: 'Lưỡi trai (Kết)',
      cuffs: 'Nút đỉnh',
    },
    defaultTrimMode: 'same_fabric',
    defaultZoneColors: {
      body: '#F8FAFC',
      collar: '#F8FAFC',
      sleeves: '#F8FAFC',
      cuffs: '#F8FAFC',
      stripe: '#F8FAFC',
      stripe2: '#FACC15',
      placket: '#F8FAFC',
    },
    defaultLogoSize: 22,
    defaultLogoPos: { x: 50, y: 36 },
  },
]

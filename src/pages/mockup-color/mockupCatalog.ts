import type { ShirtZoneColors } from '@/lib/shirtColorizer'

export type ShirtSide = 'front' | 'back'
export type ShirtViewMode = 'front' | 'back' | 'both'

export interface ShirtMockupItem {
  id: string
  name: string
  category: string
  description: string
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
  /** Bật chế độ phối nhiều vùng độc lập (Thân / Tay / Bo tay / Cổ / Sọc) */
  supportsZones?: boolean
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
    category: 'Áo Thun 3D',
    description: 'Phôi 3D 2 mặt Trước & Sau • Thân, cổ & tay đồng nhất 1 màu',
    imageUrl: '/mockups/ao-thun-3d-front.png',
    backImageUrl: '/mockups/ao-thun-3d-back.png',
    defaultLogoSize: 18,
    defaultLogoPos: { x: 50, y: 40 },
    defaultBackLogoSize: 24,
    defaultBackLogoPos: { x: 50, y: 36 },
  },
  {
    id: 'polo_colorblock',
    name: 'Áo Polo Phối 3D',
    category: 'Áo Polo 3D',
    description: 'Phôi 3D 2 mặt Trước & Sau • Phối Thân / Tay / Bo tay / Cổ & Sọc bo',
    imageUrl: '/mockups/ao-polo-3d-front.png',
    backImageUrl: '/mockups/ao-polo-3d-back.png',
    zoneMaskUrl: '/mockups/ao-polo-3d-front-zones.png',
    backZoneMaskUrl: '/mockups/ao-polo-3d-back-zones.png',
    stripeMaskUrl: '/mockups/ao-polo-3d-front-stripes.png',
    backStripeMaskUrl: '/mockups/ao-polo-3d-back-stripes.png',
    supportsZones: true,
    defaultZoneColors: {
      body: '#F8FAFC',
      collar: '#006139',
      sleeves: '#F8FAFC',
      cuffs: '#006139',
      stripe: '#F8FAFC',
      stripe2: '#FACC15',
    },
    defaultLogoSize: 10,
    defaultLogoPos: { x: 60, y: 34 },
    defaultBackLogoSize: 22,
    defaultBackLogoPos: { x: 50, y: 36 },
  },
]

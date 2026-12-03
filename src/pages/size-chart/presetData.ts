// ==========================================
// PRESET DATA & TYPES CHO BẢNG SIZE 16:9
// ==========================================

export interface SizeColumn {
  id: string
  key: string
  label: string
  width?: string
}

export interface SizeRow {
  id: string
  size: string
  isMerged?: boolean
  mergedText?: string
  mergedAlign?: 'left' | 'center' | 'right'
  mergedStyle?: 'highlight' | 'subtle' | 'plain'
  [key: string]: any
}

export interface BrandEcosystemItem {
  id: string
  name: string
  website: string
  hotline: string
  logoUrl?: string
  scale?: number // Tỉ lệ kích thước logo riêng (0.5 - 1.5, mặc định: 1.0)
}

export interface SizeChartData {
  title: string
  subtitle: string
  category: string
  notes: string
  columns: SizeColumn[]
  rows: SizeRow[]
  themeColor: string
  isZebra: boolean
  borderStyle: 'solid' | 'modern' | 'minimal'
  companyName: string
  watermarkEnabled: boolean
  watermarkOpacity: number // 5 - 50
  ecosystemEnabled: boolean
  ecosystemBrands: BrandEcosystemItem[]
}

// ==========================================
// ĐỊNH DẠNG KHUNG HÌNH IN & XUẤT ẢNH
// ==========================================
export type PrintFrameFormat = 'fit_2_1' | 'a4_landscape' | 'screen_16_9'

export interface FrameOption {
  id: PrintFrameFormat
  label: string
  shortLabel: string
  ratioLabel: string
  resolution: string
  aspectClass: string
  description: string
  virtualWidth: number
  virtualHeight: number
  exportScale: number
  badge: string
}

export const PRINT_FRAME_OPTIONS: FrameOption[] = [
  {
    id: 'fit_2_1',
    label: 'Khổ Vừa Khít (2:1)',
    shortLabel: '2:1 Vừa Khít',
    ratioLabel: '2:1 Tinh Gọn',
    resolution: '1920 × 960 px',
    aspectClass: 'aspect-[2/1]',
    description: 'Ôm khít bảng & ảnh sản phẩm, triệt tiêu khoảng trắng thừa. Đẹp nhất khi gửi Zalo, Mobile & Web.',
    virtualWidth: 1920,
    virtualHeight: 960,
    exportScale: 1.0,
    badge: 'Khuyên dùng',
  },
]

// 5 PALETTE MÀU TUYỂN CHỌN
export const THEME_PALETTES = [
  { id: 'emerald', name: 'Xanh Chuỗi Cung Ứng', hex: '#006139', accent: '#004d2d', text: '#FFFFFF', lightBg: '#f0fdf4' },
  { id: 'navy', name: 'Xanh Navy Hoàng Gia', hex: '#1E3A8A', accent: '#172554', text: '#FFFFFF', lightBg: '#eff6ff' },
  { id: 'dark', name: 'Đen Than Tối Giản', hex: '#18181B', accent: '#09090b', text: '#FFFFFF', lightBg: '#f4f4f5' },
  { id: 'teal', name: 'Xanh Mòng Két', hex: '#0F766E', accent: '#115E59', text: '#FFFFFF', lightBg: '#f0fdfa' },
  { id: 'burgundy', name: 'Đỏ Rượu Sang Trọng', hex: '#831843', accent: '#701a75', text: '#FFFFFF', lightBg: '#fdf2f8' },
]

// 4 BRAND MẶC ĐỊNH TRONG HỆ SINH THÁI
export const DEFAULT_ECOSYSTEM_BRANDS: BrandEcosystemItem[] = [
  {
    id: 'b1',
    name: 'Chuyên Gia Đồng Phục',
    website: 'chuyengiadongphuc.vn',
    hotline: '0582 877 799',
    logoUrl: '/chuyengiadongphuc.png',
    scale: 1.05,
  },
  {
    id: 'b2',
    name: 'CGDP Uniform',
    website: 'cgdp.vn',
    hotline: '0589 877 799',
    logoUrl: '/cgdp.png',
    scale: 1.0,
  },
  {
    id: 'b3',
    name: 'ADAMEVA Uniform',
    website: 'adameva.vn',
    hotline: '0586 377 799',
    logoUrl: '/adameva.png',
    scale: 1.0,
  },
  {
    id: 'b4',
    name: 'PIJU Uniform',
    website: 'piju.vn',
    hotline: '0589 877 799',
    logoUrl: '/piju.png',
    scale: 0.78, // Nhỏ lại 1 xíu để cân đối thị giác với các thương hiệu khác
  },
]

// Hàm tính tỉ lệ hiển thị của từng Brand Logo (Hỗ trợ tùy biến riêng từng brand)
export const getBrandScale = (b?: BrandEcosystemItem, idx: number = 0): number => {
  if (!b) return 1.0
  if (typeof b.scale === 'number') return b.scale
  if (idx === 3 || b.logoUrl?.includes('piju') || b.name?.toLowerCase().includes('piju')) {
    return 0.78
  }
  if (idx === 0) {
    return 1.05
  }
  return 1.0
}

export const AVAILABLE_HEADER_BRANDS = [
  { id: 'cydp', name: 'Chuyên Gia Đồng Phục', logoUrl: '/chuyengiadongphuc.png' },
  { id: 'cgdp', name: 'CGDP Uniform', logoUrl: '/cgdp.png' },
  { id: 'adameva', name: 'ADAMEVA Uniform', logoUrl: '/adameva.png' },
]

// 5 BỘ PRESET CHUẨN THÔNG SỐ NGÀNH MAY MẶC ĐỒNG PHỤC VIỆT NAM
export const SIZE_CHART_PRESETS: {
  id: string
  name: string
  category: string
  title: string
  subtitle: string
  notes: string
  columns: SizeColumn[]
  rows: SizeRow[]
}[] = [
  {
    id: 'polo_standard',
    name: 'Áo Polo Đồng Phục (Nam / Nữ)',
    category: 'Áo Polo',
    title: 'BẢNG THÔNG SỐ CHỌN SIZE ÁO POLO DOANH NGHIỆP',
    subtitle: 'FORM DÁNG TIÊU CHUẨN • CHẤT LIỆU CAO CẤP • CO GIÃN 4 CHIỀU',
    notes: 'Đơn vị tính: Centimet (cm) / Cân nặng: Kilogram (kg)\nBảng thông số có thể chênh lệch ±1cm tùy chất liệu vải.',
    columns: [
      { id: 'col_size', key: 'size', label: 'SIZE' },
      { id: 'col_height', key: 'height', label: 'CHIỀU CAO (cm)' },
      { id: 'col_weight', key: 'weight', label: 'CÂN NẶNG (kg)' },
      { id: 'col_chest', key: 'chest', label: 'VÒNG NGỰC' },
      { id: 'col_length', key: 'length', label: 'DÀI ÁO' },
      { id: 'col_shoulder', key: 'shoulder', label: 'RỘNG VAI' },
    ],
    rows: [
      { id: 'r_s', size: 'S', height: '150 - 160', weight: '45 - 53', chest: '90 - 92', length: '64', shoulder: '40' },
      { id: 'r_m', size: 'M', height: '160 - 167', weight: '54 - 61', chest: '94 - 96', length: '66', shoulder: '42' },
      { id: 'r_l', size: 'L', height: '167 - 173', weight: '62 - 69', chest: '98 - 100', length: '68', shoulder: '44' },
      { id: 'r_xl', size: 'XL', height: '173 - 178', weight: '70 - 77', chest: '102 - 104', length: '70', shoulder: '46' },
      { id: 'r_2xl', size: '2XL', height: '178 - 183', weight: '78 - 85', chest: '106 - 110', length: '72', shoulder: '48' },
      { id: 'r_3xl', size: '3XL', height: '180 - 188', weight: '86 - 95', chest: '112 - 116', length: '74', shoulder: '50' },
    ],
  },
  {
    id: 'shirt_office',
    name: 'Áo Sơ Mi Công Sở Nam / Nữ',
    category: 'Sơ Mi',
    title: 'BẢNG THÔNG SỐ CHỌN SIZE ÁO SƠ MI CÔNG SỞ',
    subtitle: 'DÁNG REGULAR FIT • ĐỨNG FORM LỊCH LÃM • DỄ SƠ VIN',
    notes: 'Khách hàng có tạng người đậm hoặc vai rộng vui lòng ưu tiên chỉ số vòng ngực và vai.\nĐơn vị đo tiêu chuẩn Việt Nam (sai số ±1cm).',
    columns: [
      { id: 'col_size', key: 'size', label: 'SIZE' },
      { id: 'col_neck', key: 'neck', label: 'VÒNG CỔ' },
      { id: 'col_shoulder', key: 'shoulder', label: 'RỘNG VAI' },
      { id: 'col_chest', key: 'chest', label: 'VÒNG NGỰC' },
      { id: 'col_length', key: 'length', label: 'DÀI ÁO' },
      { id: 'col_sleeve', key: 'sleeve', label: 'DÀI TAY' },
      { id: 'col_weight', key: 'weight', label: 'CÂN NẶNG (kg)' },
    ],
    rows: [
      { id: 'r_38', size: '38 (S)', neck: '38 - 39', shoulder: '42', chest: '96', length: '70', sleeve: '58', weight: '50 - 58' },
      { id: 'r_39', size: '39 (M)', neck: '39 - 40', shoulder: '44', chest: '100', length: '72', sleeve: '60', weight: '59 - 66' },
      { id: 'r_40', size: '40 (L)', neck: '40 - 41', shoulder: '46', chest: '104', length: '74', sleeve: '61', weight: '67 - 74' },
      { id: 'r_41', size: '41 (XL)', neck: '41 - 42', shoulder: '48', chest: '108', length: '76', sleeve: '62', weight: '75 - 82' },
      { id: 'r_42', size: '42 (2XL)', neck: '42 - 43', shoulder: '50', chest: '112', length: '78', sleeve: '63', weight: '83 - 90' },
    ],
  },
  {
    id: 'tshirt_casual',
    name: 'Áo Thun Cổ Tròn / Sự Kiện / Teambuilding',
    category: 'Áo Thun',
    title: 'BẢNG SIZE ÁO THUN CỔ TRÒN • TEAMBUILDING',
    subtitle: 'FORM OVERSAIZED / BASIC UNISEX • THOẢI MÁI NĂNG ĐỘNG',
    notes: 'Form áo Unisex rộng rãi phù hợp cho cả Nam và Nữ.\nChọn chuẩn theo cân nặng để mặc vừa vặn, tăng 1 size nếu thích mặc thụng.',
    columns: [
      { id: 'col_size', key: 'size', label: 'SIZE' },
      { id: 'col_height', key: 'height', label: 'CHIỀU CAO' },
      { id: 'col_weight', key: 'weight', label: 'CÂN NẶNG' },
      { id: 'col_chest', key: 'chest', label: 'RỘNG NGỰC' },
      { id: 'col_length', key: 'length', label: 'DÀI ÁO' },
    ],
    rows: [
      { id: 'r_xs', size: 'XS', height: '145 - 153 cm', weight: '38 - 44 kg', chest: '88 cm', length: '62 cm' },
      { id: 'r_s', size: 'S', height: '153 - 160 cm', weight: '45 - 52 kg', chest: '92 cm', length: '65 cm' },
      { id: 'r_m', size: 'M', height: '160 - 168 cm', weight: '53 - 62 kg', chest: '96 cm', length: '68 cm' },
      { id: 'r_l', size: 'L', height: '168 - 175 cm', weight: '63 - 72 kg', chest: '102 cm', length: '71 cm' },
      { id: 'r_xl', size: 'XL', height: '175 - 180 cm', weight: '73 - 82 kg', chest: '108 cm', length: '74 cm' },
      { id: 'r_2xl', size: '2XL', height: '178 - 185 cm', weight: '83 - 92 kg', chest: '114 cm', length: '76 cm' },
    ],
  },
  {
    id: 'pants_trousers',
    name: 'Quần Tây / Quần Kaki Công Sở',
    category: 'Quần',
    title: 'BẢNG THÔNG SỐ QUẦN TÂY & KAKI ĐỒNG PHỤC',
    subtitle: 'FORM DÁNG CHUẨN CÔNG SỞ • DỄ ĐIỀU CHỈNH GẤU QUẦN',
    notes: 'Ưu tiên đo vòng eo (ngang rốn) chính xác nhất khi đặt may quần.\nXưởng hỗ trợ lên lai (gấu quần) theo yêu cầu chiều cao thực tế.',
    columns: [
      { id: 'col_size', key: 'size', label: 'SIZE SỐ' },
      { id: 'col_waist', key: 'waist', label: 'VÒNG EO' },
      { id: 'col_hip', key: 'hip', label: 'VÒNG MÔNG' },
      { id: 'col_thigh', key: 'thigh', label: 'VÒNG ĐÙI' },
      { id: 'col_length', key: 'length', label: 'DÀI QUẦN' },
      { id: 'col_bottom', key: 'bottom', label: 'ỐNG QUẦN' },
    ],
    rows: [
      { id: 'r_28', size: 'Size 28', waist: '72 - 74 cm', hip: '88 - 90 cm', thigh: '52 cm', length: '96 cm', bottom: '16.5 cm' },
      { id: 'r_29', size: 'Size 29', waist: '74 - 76 cm', hip: '90 - 92 cm', thigh: '54 cm', length: '97 cm', bottom: '17 cm' },
      { id: 'r_30', size: 'Size 30', waist: '76 - 79 cm', hip: '92 - 95 cm', thigh: '55 cm', length: '98 cm', bottom: '17.5 cm' },
      { id: 'r_31', size: 'Size 31', waist: '79 - 82 cm', hip: '95 - 98 cm', thigh: '56 cm', length: '99 cm', bottom: '18 cm' },
      { id: 'r_32', size: 'Size 32', waist: '82 - 85 cm', hip: '98 - 101 cm', thigh: '58 cm', length: '100 cm', bottom: '18.5 cm' },
      { id: 'r_34', size: 'Size 34', waist: '87 - 90 cm', hip: '102 - 105 cm', thigh: '60 cm', length: '102 cm', bottom: '19.5 cm' },
    ],
  },
  {
    id: 'workwear_safety',
    name: 'Đồ Bảo Hộ Lao Động (BHLĐ Xây Dựng / Nhà Xưởng)',
    category: 'Bảo Hộ',
    title: 'BẢNG SIZE QUẦN ÁO BẢO HỘ LAO ĐỘNG',
    subtitle: 'FORM RỘNG DỄ CỬ ĐỘNG • VẢI KAKI PANGTRIM CHỐNG NẮNG CHỐNG BỤI',
    notes: 'Bảng size đồ BHLĐ được thiết kế phom rộng rãi để thuận tiện thao tác kỹ thuật và mang thêm lớp lót.\nĐơn vị đánh số từ Số 4 đến Số 8 theo quy chuẩn công nghiệp.',
    columns: [
      { id: 'col_size', key: 'size', label: 'SIZE BHLĐ' },
      { id: 'col_equiv', key: 'equiv', label: 'TƯƠNG ĐƯƠNG' },
      { id: 'col_height', key: 'height', label: 'CHIỀU CAO' },
      { id: 'col_weight', key: 'weight', label: 'CÂN NẶNG' },
      { id: 'col_shirt_len', key: 'shirt_len', label: 'DÀI ÁO' },
      { id: 'col_pants_len', key: 'pants_len', label: 'DÀI QUẦN' },
    ],
    rows: [
      { id: 'r_4', size: 'Số 4', equiv: 'S', height: '150 - 158 cm', weight: '45 - 53 kg', shirt_len: '66 cm', pants_len: '96 cm' },
      { id: 'r_5', size: 'Số 5', equiv: 'M', height: '158 - 165 cm', weight: '54 - 62 kg', shirt_len: '68 cm', pants_len: '98 cm' },
      { id: 'r_6', size: 'Số 6', equiv: 'L', height: '165 - 172 cm', weight: '63 - 70 kg', shirt_len: '70 cm', pants_len: '100 cm' },
      { id: 'r_7', size: 'Số 7', equiv: 'XL', height: '172 - 178 cm', weight: '71 - 80 kg', shirt_len: '72 cm', pants_len: '103 cm' },
      { id: 'r_8', size: 'Số 8', equiv: '2XL', height: '178 - 185 cm', weight: '81 - 92 kg', shirt_len: '74 cm', pants_len: '106 cm' },
    ],
  },
]


import {
  withSupplierPackage,
  type FabricMaterialBaseItem,
  type FabricMaterialItem,
  type FabricSupplierInfo,
} from '../fabricTypes'

export const SON_TUYEN_PHAT_SUPPLIER: FabricSupplierInfo = {
  id: 'son_tuyen_phat',
  name: 'Sơn Tuyên Phát',
  description: 'Vải Canvas mộc & nhuộm màu (STP)',
  productCategories: ['balo_tui'],
  groups: ['Vải Canvas'],
}

const SON_TUYEN_PHAT_BASE_FABRICS: FabricMaterialBaseItem[] = [
  {
    id: 'stp_13_canvas',
    folder: 'canvas',
    group: 'Vải Canvas',
    name: 'Vải Canvas STP 13',
    stretch: 'Không giãn',
    composition: '100% Cotton Canvas',
    specs: 'Bảng màu 12 màu dòng STP 13 — NCC Sơn Tuyên Phát',
    colorFastNote: 'Bảng màu 12 màu chuẩn dòng STP 13 — đã khóa chỉnh sửa',
    weaveType: 'vai_canvas',
    defaultWeaveStrength: 0.78,
    sheenStrength: 0.02,
    paletteLocked: true,
    swatches: [
      { id: 'stp_13_dep_moc', code: '1', name: 'STP 13 Đẹp Mộc', hex: '#CCC2AE', note: 'Mộc đốm bông tự nhiên' },
      { id: 'stp_13_kem', code: '2', name: 'STP 13 Kem', hex: '#D1C4A2' },
      { id: 'stp_13_vang', code: '3', name: 'STP 13 Vàng', hex: '#D49F04' },
      { id: 'stp_13_cam', code: '4', name: 'STP 13 Cam', hex: '#CB3606' },
      { id: 'stp_13_do_do', code: '5', name: 'STP 13 Đỏ Đô', hex: '#620515' },
      { id: 'stp_13_nau_dam', code: '6', name: 'STP 13 Nâu Đậm', hex: '#4D3122' },
      { id: 'stp_13_xanh_la', code: '7', name: 'STP 13 Xanh Lá', hex: '#28743B' },
      { id: 'stp_13_ve_chai', code: '8', name: 'STP 13 Ve Chai', hex: '#21392C' },
      { id: 'stp_13_reu_dam', code: '9', name: 'STP 13 Rêu Đậm', hex: '#393425' },
      { id: 'stp_13_bich_nhat', code: '10', name: 'STP 13 Bích Nhạt', hex: '#062769' },
      { id: 'stp_13_xam', code: '11', name: 'STP 13 Xám', hex: '#59534F' },
      { id: 'stp_13_den', code: '12', name: 'STP 13 Đen', hex: '#0B0A0E' },
    ],
  },
  {
    id: 'stp_moc_canvas',
    folder: 'canvas',
    group: 'Vải Canvas',
    name: 'Vải Canvas Mộc & Định Lượng STP',
    stretch: 'Không giãn',
    composition: 'Canvas Mộc / Cotton Pha',
    specs: '8 mã Canvas mộc & định lượng khác (STP 02, 03, 08, 09, 10, 16, 22, 28)',
    colorFastNote: 'Bảng màu 8 mã Canvas mộc chuẩn NCC Sơn Tuyên Phát — đã khóa chỉnh sửa',
    weaveType: 'vai_canvas',
    defaultWeaveStrength: 0.85,
    sheenStrength: 0.02,
    paletteLocked: true,
    swatches: [
      { id: 'stp_02', code: '1', name: 'STP 02', hex: '#B8B19F' },
      { id: 'stp_03', code: '2', name: 'STP 03', hex: '#CEC8B8' },
      { id: 'stp_08', code: '3', name: 'STP 08', hex: '#CEC8BC', note: 'Sợi to nổi gân dệt' },
      { id: 'stp_09_moc', code: '4', name: 'STP 09 Mộc', hex: '#D1C1AC' },
      { id: 'stp_10', code: '5', name: 'STP 10', hex: '#D4CDBE' },
      { id: 'stp_16_pho_600_moc', code: '6', name: 'STP 16 Pho 600 Mộc', hex: '#CAC8BD' },
      { id: 'stp_22', code: '7', name: 'STP 22', hex: '#CFCFC7', note: 'Bề mặt mịn sáng' },
      { id: 'stp_28_moc_day', code: '8', name: 'STP 28 Mộc Dày', hex: '#C3B39A', note: 'Mộc dày đốm bông' },
    ],
  },
]

export const SON_TUYEN_PHAT_FABRICS: FabricMaterialItem[] = withSupplierPackage(
  SON_TUYEN_PHAT_SUPPLIER,
  SON_TUYEN_PHAT_BASE_FABRICS
)

import { withSupplierPackage, type FabricMaterialBaseItem, type FabricMaterialItem, type FabricSupplierInfo } from '../fabricTypes'

export const HIEU_HAO_SUPPLIER: FabricSupplierInfo = {
  id: 'hieu_hao',
  name: 'Hiếu Hảo',
  description: 'Thun Mè, Interlock & Cá Sấu',
  productCategories: ['ao'],
  groups: ['Thun Mè', 'Cá Sấu'],
}

const HIEU_HAO_BASE_FABRICS: FabricMaterialBaseItem[] = [
  {
    "id": "thun_me_ca_sau",
    "folder": "THUN ME",
    "group": "Thun Mè",
    "name": "Mè Cá Sấu",
    "stretch": "Thun thể thao",
    "composition": "Poly mè",
    "specs": "Khổ vải 1m6 • Định lượng 1kg = 4m",
    "colorFastNote": "",
    "weaveType": "me_ca_sau",
    "defaultWeaveStrength": 0.75,
    "sheenStrength": 0.2,
    "paletteLocked": true,
    "swatches": [
      {
        "id": "thun_me_ca_sau_1",
        "code": "1",
        "name": "Ya",
        "hex": "#66B7EA"
      },
      {
        "id": "thun_me_ca_sau_2",
        "code": "2",
        "name": "Bích",
        "hex": "#1C3B98"
      },
      {
        "id": "thun_me_ca_sau_3",
        "code": "3",
        "name": "Đô",
        "hex": "#891B1E"
      },
      {
        "id": "thun_me_ca_sau_4",
        "code": "4",
        "name": "Chuối (ch)",
        "hex": "#E3FF4B"
      },
      {
        "id": "thun_me_ca_sau_5",
        "code": "5",
        "name": "Đen",
        "hex": "#161616"
      },
      {
        "id": "thun_me_ca_sau_6",
        "code": "6",
        "name": "Trắng",
        "hex": "#F4F4F4"
      },
      {
        "id": "thun_me_ca_sau_7",
        "code": "7",
        "name": "Biển",
        "hex": "#658ABB"
      },
      {
        "id": "thun_me_ca_sau_8",
        "code": "8",
        "name": "Cam",
        "hex": "#EC6F2F"
      },
      {
        "id": "thun_me_ca_sau_9",
        "code": "9",
        "name": "Xám lợt",
        "hex": "#98958B"
      },
      {
        "id": "thun_me_ca_sau_10",
        "code": "10",
        "name": "Đỏ",
        "hex": "#C12025"
      },
      {
        "id": "thun_me_ca_sau_11",
        "code": "11",
        "name": "Vàng",
        "hex": "#EECF15"
      },
      {
        "id": "thun_me_ca_sau_12",
        "code": "12",
        "name": "X. Đen",
        "hex": "#283B4E"
      },
      {
        "id": "thun_me_ca_sau_13",
        "code": "13",
        "name": "Két",
        "hex": "#59AF52"
      },
      {
        "id": "thun_me_ca_sau_14",
        "code": "14",
        "name": "X. Chì",
        "hex": "#6A7980"
      },
      {
        "id": "thun_me_ca_sau_15",
        "code": "15",
        "name": "X. Trắng (X.T')",
        "hex": "#BDC1B8"
      },
      {
        "id": "thun_me_ca_sau_16",
        "code": "16",
        "name": "Đỏ đậm",
        "hex": "#B6132E"
      },
      {
        "id": "thun_me_ca_sau_17",
        "code": "17",
        "name": "Xám xanh",
        "hex": "#7297A6"
      }
    ]
  },
  {
    "id": "thun_me_chieu",
    "folder": "THUN ME",
    "group": "Thun Mè",
    "name": "Mè Chiếu",
    "stretch": "Thun thể thao",
    "composition": "Poly mè",
    "specs": "Khổ vải 1m6 • Định lượng 1kg = 4m",
    "colorFastNote": "",
    "weaveType": "me_chieu",
    "defaultWeaveStrength": 0.82,
    "sheenStrength": 0.18,
    "swatches": [
      {
        "id": "thun_me_chieu_1",
        "code": "1",
        "name": "Đỏ",
        "hex": "#B0171E"
      },
      {
        "id": "thun_me_chieu_2",
        "code": "2",
        "name": "Cam",
        "hex": "#FE5E26"
      },
      {
        "id": "thun_me_chieu_3",
        "code": "3",
        "name": "Vàng",
        "hex": "#FFC823"
      },
      {
        "id": "thun_me_chieu_4",
        "code": "4",
        "name": "Két",
        "hex": "#3D7C4F"
      },
      {
        "id": "thun_me_chieu_5",
        "code": "5",
        "name": "Trắng",
        "hex": "#F2F3F7"
      },
      {
        "id": "thun_me_chieu_6",
        "code": "6",
        "name": "Ya",
        "hex": "#3BA0DE"
      },
      {
        "id": "thun_me_chieu_7",
        "code": "7",
        "name": "Bích",
        "hex": "#051E6D"
      },
      {
        "id": "thun_me_chieu_8",
        "code": "8",
        "name": "Đen",
        "hex": "#05090E"
      },
      {
        "id": "thun_me_chieu_9",
        "code": "9",
        "name": "Vàng Nghệ",
        "hex": "#FFB51D"
      },
      {
        "id": "thun_me_chieu_10",
        "code": "10",
        "name": "Vàng Đồng",
        "hex": "#CA8E37"
      },
      {
        "id": "thun_me_chieu_11",
        "code": "11",
        "name": "X. Trắng",
        "hex": "#B1B1A1"
      },
      {
        "id": "thun_me_chieu_12",
        "code": "12",
        "name": "Ngọc",
        "hex": "#4FB0A7"
      },
      {
        "id": "thun_me_chieu_13",
        "code": "13",
        "name": "Rêu",
        "hex": "#59643D"
      },
      {
        "id": "thun_me_chieu_14",
        "code": "14",
        "name": "X. Đen",
        "hex": "#0B192A"
      },
      {
        "id": "thun_me_chieu_15",
        "code": "15",
        "name": "X. Xanh",
        "hex": "#608E98"
      },
      {
        "id": "thun_me_chieu_16",
        "code": "16",
        "name": "X. Chì",
        "hex": "#475562"
      }
    ]
  },
  {
    "id": "thun_me_kim_cuong",
    "folder": "THUN ME",
    "group": "Thun Mè",
    "name": "Mè Kim Cương",
    "stretch": "Thun thể thao",
    "composition": "Poly mè",
    "specs": "Chưa ghi khổ vải / định lượng trên thẻ",
    "colorFastNote": "",
    "weaveType": "me_kim_cuong",
    "defaultWeaveStrength": 0.86,
    "sheenStrength": 0.18,
    "paletteLocked": true,
    "swatches": [
      {
        "id": "thun_me_kim_cuong_1",
        "code": "1",
        "name": "Ngọc mint",
        "hex": "#BDEAD7"
      },
      {
        "id": "thun_me_kim_cuong_2",
        "code": "2",
        "name": "Biển mint",
        "hex": "#BBD6EE"
      },
      {
        "id": "thun_me_kim_cuong_3",
        "code": "3",
        "name": "Ya",
        "hex": "#68AFC5"
      },
      {
        "id": "thun_me_kim_cuong_4",
        "code": "4",
        "name": "Bích",
        "hex": "#062A81"
      },
      {
        "id": "thun_me_kim_cuong_5",
        "code": "5",
        "name": "X. Đen",
        "hex": "#0C121E"
      },
      {
        "id": "thun_me_kim_cuong_6",
        "code": "6",
        "name": "Tím mint",
        "hex": "#C3BAC8"
      },
      {
        "id": "thun_me_kim_cuong_7",
        "code": "7",
        "name": "X. Chì",
        "hex": "#3F4349"
      },
      {
        "id": "thun_me_kim_cuong_8",
        "code": "8",
        "name": "Đỏ",
        "hex": "#B70F18"
      },
      {
        "id": "thun_me_kim_cuong_9",
        "code": "9",
        "name": "Cam",
        "hex": "#F85B28"
      },
      {
        "id": "thun_me_kim_cuong_10",
        "code": "10",
        "name": "Vàng",
        "hex": "#EBC11F"
      },
      {
        "id": "thun_me_kim_cuong_11",
        "code": "11",
        "name": "Trắng",
        "hex": "#F4F4F4"
      },
      {
        "id": "thun_me_kim_cuong_12",
        "code": "12",
        "name": "Đen",
        "hex": "#050505"
      }
    ]
  },
  {
    "id": "thun_me_vuong_nhi",
    "folder": "THUN ME",
    "group": "Thun Mè",
    "name": "Mè Vuông Nhí",
    "stretch": "Thun thể thao",
    "composition": "Poly mè",
    "specs": "Khổ vải 1m6 • Định lượng 1kg = 4m",
    "colorFastNote": "",
    "weaveType": "me_vuong_nhi",
    "defaultWeaveStrength": 0.84,
    "sheenStrength": 0.18,
    "paletteLocked": true,
    "swatches": [
      {
        "id": "thun_me_vuong_nhi_1",
        "code": "1",
        "name": "Ngọc mint",
        "hex": "#94D7D0"
      },
      {
        "id": "thun_me_vuong_nhi_2",
        "code": "2",
        "name": "Biển mint",
        "hex": "#98C8E1"
      },
      {
        "id": "thun_me_vuong_nhi_3",
        "code": "3",
        "name": "Ya",
        "hex": "#2693CC"
      },
      {
        "id": "thun_me_vuong_nhi_4",
        "code": "4",
        "name": "Bích",
        "hex": "#041559"
      },
      {
        "id": "thun_me_vuong_nhi_5",
        "code": "5",
        "name": "X. Đen",
        "hex": "#1D252E"
      },
      {
        "id": "thun_me_vuong_nhi_6",
        "code": "6",
        "name": "Tím mint",
        "hex": "#E0D6E4"
      },
      {
        "id": "thun_me_vuong_nhi_7",
        "code": "7",
        "name": "X. Chì",
        "hex": "#535A66"
      },
      {
        "id": "thun_me_vuong_nhi_8",
        "code": "8",
        "name": "Đỏ",
        "hex": "#9B060A"
      },
      {
        "id": "thun_me_vuong_nhi_9",
        "code": "9",
        "name": "Cam",
        "hex": "#FF4F22"
      },
      {
        "id": "thun_me_vuong_nhi_10",
        "code": "10",
        "name": "Vàng",
        "hex": "#FFBE24"
      },
      {
        "id": "thun_me_vuong_nhi_11",
        "code": "11",
        "name": "Trắng",
        "hex": "#F5F4F3"
      },
      {
        "id": "thun_me_vuong_nhi_12",
        "code": "12",
        "name": "Đen",
        "hex": "#05060A"
      },
      {
        "id": "thun_me_vuong_nhi_13",
        "code": "13",
        "name": "Tím",
        "hex": "#62629B"
      }
    ]
  },
  {
    "id": "thun_interlock",
    "folder": "THUN ME",
    "group": "Thun Mè",
    "name": "Thun Interlock",
    "stretch": "Thun thể thao / Interlock",
    "composition": "Poly",
    "specs": "Khổ vải 1m6 • Định lượng 1kg = 4m",
    "colorFastNote": "",
    "weaveType": "thun_interlock",
    "defaultWeaveStrength": 0.48,
    "sheenStrength": 0.22,
    "paletteLocked": true,
    "swatches": [
      {
        "id": "thun_interlock_1",
        "code": "1",
        "name": "Bích (l)",
        "hex": "#4076C1"
      },
      {
        "id": "thun_interlock_2",
        "code": "2",
        "name": "Bích",
        "hex": "#16359A"
      },
      {
        "id": "thun_interlock_3",
        "code": "3",
        "name": "Ya",
        "hex": "#56ABDD"
      },
      {
        "id": "thun_interlock_4",
        "code": "4",
        "name": "Ngọc",
        "hex": "#54BC98"
      },
      {
        "id": "thun_interlock_5",
        "code": "5",
        "name": "Đen",
        "hex": "#151616"
      },
      {
        "id": "thun_interlock_6",
        "code": "6",
        "name": "Vàng (ch)",
        "hex": "#F2EB50"
      },
      {
        "id": "thun_interlock_7",
        "code": "7",
        "name": "Biển",
        "hex": "#5E87BC"
      },
      {
        "id": "thun_interlock_8",
        "code": "8",
        "name": "Hồng",
        "hex": "#FF82AD"
      },
      {
        "id": "thun_interlock_9",
        "code": "9",
        "name": "X. Trắng (X.T')",
        "hex": "#C0C2B7"
      },
      {
        "id": "thun_interlock_10",
        "code": "10",
        "name": "Chuối (ch)",
        "hex": "#E9FF34"
      },
      {
        "id": "thun_interlock_11",
        "code": "11",
        "name": "Trắng",
        "hex": "#F6F4F2"
      },
      {
        "id": "thun_interlock_12",
        "code": "12",
        "name": "Cam (ch)",
        "hex": "#FF6633"
      },
      {
        "id": "thun_interlock_13",
        "code": "13",
        "name": "Kem Vàng",
        "hex": "#FFDB73"
      },
      {
        "id": "thun_interlock_14",
        "code": "14",
        "name": "Đỏ",
        "hex": "#C31C23"
      },
      {
        "id": "thun_interlock_15",
        "code": "15",
        "name": "Tím",
        "hex": "#64349A"
      },
      {
        "id": "thun_interlock_16",
        "code": "16",
        "name": "Két",
        "hex": "#56B65B"
      },
      {
        "id": "thun_interlock_17",
        "code": "17",
        "name": "Vàng",
        "hex": "#F4D31A"
      },
      {
        "id": "thun_interlock_18",
        "code": "18",
        "name": "Chuối",
        "hex": "#78BC4C"
      },
      {
        "id": "thun_interlock_19",
        "code": "19",
        "name": "X. Đen",
        "hex": "#233143"
      },
      {
        "id": "thun_interlock_20",
        "code": "20",
        "name": "Đô",
        "hex": "#98162F"
      },
      {
        "id": "thun_interlock_21",
        "code": "21",
        "name": "X. Chì",
        "hex": "#737B80"
      },
      {
        "id": "thun_interlock_22",
        "code": "22",
        "name": "Ve chai",
        "hex": "#336144"
      },
      {
        "id": "thun_interlock_23",
        "code": "23",
        "name": "Cam",
        "hex": "#E45E21"
      },
      {
        "id": "thun_interlock_24",
        "code": "24",
        "name": "Sen",
        "hex": "#B9335D"
      },
      {
        "id": "thun_interlock_25",
        "code": "25",
        "name": "Bò",
        "hex": "#A27F32"
      }
    ]
  },
  {
    "id": "thun_me_thuong",
    "folder": "THUN ME",
    "group": "Thun Mè",
    "name": "Thun Mè",
    "stretch": "Thun thể thao",
    "composition": "Poly mè",
    "specs": "Khổ vải 1m6 • Định lượng 1kg = 4m",
    "colorFastNote": "",
    "weaveType": "thun_me",
    "defaultWeaveStrength": 0.86,
    "sheenStrength": 0.18,
    "paletteLocked": true,
    "swatches": [
      {
        "id": "thun_me_thuong_1",
        "code": "1",
        "name": "Bích (l)",
        "hex": "#3C77C8"
      },
      {
        "id": "thun_me_thuong_2",
        "code": "2",
        "name": "Bích",
        "hex": "#061766"
      },
      {
        "id": "thun_me_thuong_3",
        "code": "3",
        "name": "Ya",
        "hex": "#55ADE5"
      },
      {
        "id": "thun_me_thuong_4",
        "code": "4",
        "name": "Ngọc",
        "hex": "#5AC1AB"
      },
      {
        "id": "thun_me_thuong_5",
        "code": "5",
        "name": "Vàng (ch)",
        "hex": "#F3F25F"
      },
      {
        "id": "thun_me_thuong_6",
        "code": "6",
        "name": "Biển (l)",
        "hex": "#A9B9D1"
      },
      {
        "id": "thun_me_thuong_7",
        "code": "7",
        "name": "Hồng",
        "hex": "#FFB5D4"
      },
      {
        "id": "thun_me_thuong_8",
        "code": "8",
        "name": "X. Trắng (X.T')",
        "hex": "#C5C6B9"
      },
      {
        "id": "thun_me_thuong_9",
        "code": "9",
        "name": "Chuối (ch)",
        "hex": "#E8FF2D"
      },
      {
        "id": "thun_me_thuong_10",
        "code": "10",
        "name": "Trắng",
        "hex": "#F6F4F2"
      },
      {
        "id": "thun_me_thuong_11",
        "code": "11",
        "name": "Cam (ch)",
        "hex": "#FF6329"
      },
      {
        "id": "thun_me_thuong_12",
        "code": "12",
        "name": "Đen",
        "hex": "#050505"
      },
      {
        "id": "thun_me_thuong_13",
        "code": "13",
        "name": "Biển (đ)",
        "hex": "#4472B3"
      },
      {
        "id": "thun_me_thuong_14",
        "code": "14",
        "name": "Kem Vàng",
        "hex": "#FFE081"
      },
      {
        "id": "thun_me_thuong_15",
        "code": "15",
        "name": "Đỏ",
        "hex": "#C1101A"
      },
      {
        "id": "thun_me_thuong_16",
        "code": "16",
        "name": "Tím",
        "hex": "#341259"
      },
      {
        "id": "thun_me_thuong_17",
        "code": "17",
        "name": "Két",
        "hex": "#2D723E"
      },
      {
        "id": "thun_me_thuong_18",
        "code": "18",
        "name": "Vàng",
        "hex": "#FCDA22"
      },
      {
        "id": "thun_me_thuong_19",
        "code": "19",
        "name": "Chuối",
        "hex": "#7CC34F"
      },
      {
        "id": "thun_me_thuong_20",
        "code": "20",
        "name": "X. Đen",
        "hex": "#090F1A"
      },
      {
        "id": "thun_me_thuong_21",
        "code": "21",
        "name": "Đô",
        "hex": "#620815"
      },
      {
        "id": "thun_me_thuong_22",
        "code": "22",
        "name": "X. Chì",
        "hex": "#313538"
      },
      {
        "id": "thun_me_thuong_23",
        "code": "23",
        "name": "Ve chai",
        "hex": "#0E2212"
      },
      {
        "id": "thun_me_thuong_24",
        "code": "24",
        "name": "Cam",
        "hex": "#EE5A25"
      },
      {
        "id": "thun_me_thuong_25",
        "code": "25",
        "name": "Sen",
        "hex": "#B82956"
      }
    ]
  },
  {
    "id": "thun_me_taro",
    "folder": "THUN ME",
    "group": "Thun Mè",
    "name": "Mè Taro",
    "stretch": "Thun thể thao",
    "composition": "Poly mè",
    "specs": "Chưa ghi khổ vải / định lượng trên thẻ",
    "colorFastNote": "",
    "weaveType": "me_taro",
    "defaultWeaveStrength": 0.86,
    "sheenStrength": 0.18,
    "paletteLocked": true,
    "swatches": [
      {
        "id": "thun_me_taro_1",
        "code": "1",
        "name": "Biển",
        "hex": "#5E92C6"
      },
      {
        "id": "thun_me_taro_2",
        "code": "2",
        "name": "Đỏ",
        "hex": "#B70F18"
      },
      {
        "id": "thun_me_taro_3",
        "code": "3",
        "name": "Ya",
        "hex": "#2894D8"
      },
      {
        "id": "thun_me_taro_4",
        "code": "4",
        "name": "Cam",
        "hex": "#F85B28"
      },
      {
        "id": "thun_me_taro_5",
        "code": "5",
        "name": "Trắng",
        "hex": "#F4F4F4"
      },
      {
        "id": "thun_me_taro_6",
        "code": "6",
        "name": "Đen",
        "hex": "#141414"
      },
      {
        "id": "thun_me_taro_7",
        "code": "7",
        "name": "Bích",
        "hex": "#143B9C"
      },
      {
        "id": "thun_me_taro_8",
        "code": "8",
        "name": "Vàng",
        "hex": "#EDC938"
      },
      {
        "id": "thun_me_taro_9",
        "code": "9",
        "name": "Xanh đen",
        "hex": "#0F1A2C"
      },
      {
        "id": "thun_me_taro_10",
        "code": "10",
        "name": "Xám chì",
        "hex": "#4A5058"
      },
      {
        "id": "thun_me_taro_11",
        "code": "11",
        "name": "Tím mint",
        "hex": "#C3BAC8"
      },
      {
        "id": "thun_me_taro_12",
        "code": "12",
        "name": "Ngọc mint",
        "hex": "#BDEAD7"
      },
      {
        "id": "thun_me_taro_13",
        "code": "13",
        "name": "Biển mint",
        "hex": "#BBD6EE"
      }
    ]
  },
  {
    "id": "thun_me_hkolk",
    "folder": "THUN ME",
    "group": "Thun Mè",
    "name": "Mè HKOLK",
    "stretch": "Thun thể thao",
    "composition": "Poly mè",
    "specs": "Chưa ghi khổ vải / định lượng trên thẻ",
    "colorFastNote": "",
    "weaveType": "me_hkolk",
    "defaultWeaveStrength": 0.78,
    "sheenStrength": 0.18,
    "paletteLocked": true,
    "swatches": [
      {
        "id": "thun_me_hkolk_1",
        "code": "1",
        "name": "Biển",
        "hex": "#5E92C6"
      },
      {
        "id": "thun_me_hkolk_2",
        "code": "2",
        "name": "Đỏ",
        "hex": "#B70F18"
      },
      {
        "id": "thun_me_hkolk_3",
        "code": "3",
        "name": "Ya",
        "hex": "#2894D8"
      },
      {
        "id": "thun_me_hkolk_4",
        "code": "4",
        "name": "Cam chói",
        "hex": "#FF5A1F"
      },
      {
        "id": "thun_me_hkolk_5",
        "code": "5",
        "name": "Trắng",
        "hex": "#F4F4F4"
      },
      {
        "id": "thun_me_hkolk_6",
        "code": "6",
        "name": "Đen",
        "hex": "#141414"
      },
      {
        "id": "thun_me_hkolk_7",
        "code": "7",
        "name": "Bích",
        "hex": "#143B9C"
      },
      {
        "id": "thun_me_hkolk_8",
        "code": "8",
        "name": "Vàng",
        "hex": "#EBC11F"
      },
      {
        "id": "thun_me_hkolk_9",
        "code": "9",
        "name": "Chuối",
        "hex": "#6BBF45"
      },
      {
        "id": "thun_me_hkolk_10",
        "code": "10",
        "name": "Xám chì",
        "hex": "#4A5058"
      },
      {
        "id": "thun_me_hkolk_11",
        "code": "11",
        "name": "Đô",
        "hex": "#7D1424"
      },
      {
        "id": "thun_me_hkolk_12",
        "code": "12",
        "name": "Gạch",
        "hex": "#C65136"
      },
      {
        "id": "thun_me_hkolk_13",
        "code": "13",
        "name": "San hô",
        "hex": "#FF7F6E"
      },
      {
        "id": "thun_me_hkolk_14",
        "code": "14",
        "name": "Ngọc",
        "hex": "#36B59C"
      },
      {
        "id": "thun_me_hkolk_15",
        "code": "15",
        "name": "Xám trắng",
        "hex": "#DCE0E4"
      },
      {
        "id": "thun_me_hkolk_16",
        "code": "16",
        "name": "Két",
        "hex": "#1B7D46"
      },
      {
        "id": "thun_me_hkolk_17",
        "code": "17",
        "name": "Chuối chói",
        "hex": "#D8FF33"
      }
    ]
  },
  {
    "id": "hieu_hao_ca_sau_4c",
    "folder": "CA SAU",
    "group": "Cá Sấu",
    "name": "Cá Sấu 4 Chiều",
    "stretch": "4 chiều",
    "composition": "Piqué 4 chiều",
    "specs": "Chưa ghi khổ vải / định lượng trên thẻ",
    "colorFastNote": "",
    "weaveType": "ca_sau_cotton",
    "defaultWeaveStrength": 0.78,
    "sheenStrength": 0.02,
    "paletteLocked": true,
    "swatches": [
      {
        "id": "hieu_hao_ca_sau_4c_1",
        "code": "1",
        "name": "Riêu",
        "hex": "#698352"
      },
      {
        "id": "hieu_hao_ca_sau_4c_2",
        "code": "2",
        "name": "Xám chì",
        "hex": "#4A5058"
      },
      {
        "id": "hieu_hao_ca_sau_4c_3",
        "code": "3",
        "name": "Đỏ",
        "hex": "#B70F18"
      },
      {
        "id": "hieu_hao_ca_sau_4c_4",
        "code": "4",
        "name": "Xám trắng",
        "hex": "#DCE0E4"
      },
      {
        "id": "hieu_hao_ca_sau_4c_5",
        "code": "5",
        "name": "Trắng",
        "hex": "#FFFFFF"
      },
      {
        "id": "hieu_hao_ca_sau_4c_6",
        "code": "6",
        "name": "Xám xanh",
        "hex": "#687A88"
      },
      {
        "id": "hieu_hao_ca_sau_4c_7",
        "code": "7",
        "name": "Vàng đồng",
        "hex": "#C29338"
      },
      {
        "id": "hieu_hao_ca_sau_4c_8",
        "code": "8",
        "name": "Ngọc",
        "hex": "#36B59C"
      },
      {
        "id": "hieu_hao_ca_sau_4c_9",
        "code": "9",
        "name": "Xám lợt",
        "hex": "#A8ADB3"
      },
      {
        "id": "hieu_hao_ca_sau_4c_10",
        "code": "10",
        "name": "Màu ruốc",
        "hex": "#B06A6A"
      },
      {
        "id": "hieu_hao_ca_sau_4c_11",
        "code": "11",
        "name": "Bích",
        "hex": "#143B9C"
      },
      {
        "id": "hieu_hao_ca_sau_4c_12",
        "code": "12",
        "name": "Xanh đen",
        "hex": "#0F1A2C"
      },
      {
        "id": "hieu_hao_ca_sau_4c_13",
        "code": "13",
        "name": "Ngọc lợt",
        "hex": "#9DE0D0"
      },
      {
        "id": "hieu_hao_ca_sau_4c_14",
        "code": "14",
        "name": "Vàng",
        "hex": "#EDC938"
      },
      {
        "id": "hieu_hao_ca_sau_4c_15",
        "code": "15",
        "name": "Cam",
        "hex": "#F25C24"
      },
      {
        "id": "hieu_hao_ca_sau_4c_16",
        "code": "16",
        "name": "Ya",
        "hex": "#2894D8"
      },
      {
        "id": "hieu_hao_ca_sau_4c_17",
        "code": "17",
        "name": "Đen",
        "hex": "#141414"
      }
    ]
  }
]

export const HIEU_HAO_FABRICS: FabricMaterialItem[] = withSupplierPackage(
  HIEU_HAO_SUPPLIER,
  HIEU_HAO_BASE_FABRICS
)

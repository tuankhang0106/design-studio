import { withSupplierPackage, type FabricMaterialBaseItem, type FabricMaterialItem, type FabricSupplierInfo } from '../fabricTypes'

export const VU_VAN_SUPPLIER: FabricSupplierInfo = {
  id: 'vu_van',
  name: 'Vũ Vân',
  description: 'Cá Mập & Cá Sấu chuẩn xưởng',
  productCategories: ['ao'],
  groups: ['Cá Mập', 'Cá Sấu'],
}

const VU_VAN_BASE_FABRICS: FabricMaterialBaseItem[] = [
  {
    "id": "ca_map_2c_65",
    "folder": "CA MAP",
    "group": "Cá Mập",
    "name": "Cá Mập 2 Chiều 65",
    "stretch": "2 chiều",
    "composition": "65/35",
    "specs": "Đang cập nhật khổ/định lượng từ xưởng",
    "colorFastNote": "",
    "weaveType": "ca_map",
    "defaultWeaveStrength": 0.9,
    "sheenStrength": 0.04,
    "paletteLocked": true,
    "swatches": [
      {
        "id": "ca_map_2c_65_1",
        "code": "1",
        "name": "TRẮNG",
        "hex": "#FAFAFA"
      },
      {
        "id": "ca_map_2c_65_2",
        "code": "2",
        "name": "GẠO",
        "hex": "#FFFEF2"
      },
      {
        "id": "ca_map_2c_65_3",
        "code": "3",
        "name": "KEM",
        "hex": "#FFFCDA"
      },
      {
        "id": "ca_map_2c_65_4",
        "code": "4",
        "name": "HỒNG",
        "hex": "#FECADA"
      },
      {
        "id": "ca_map_2c_65_5",
        "code": "5",
        "name": "VÀNG",
        "hex": "#FFEA81"
      },
      {
        "id": "ca_map_2c_65_6",
        "code": "6",
        "name": "THIÊN THANH",
        "hex": "#A1DCF9"
      },
      {
        "id": "ca_map_2c_65_7",
        "code": "7",
        "name": "BIỂN",
        "hex": "#CCDFFB"
      },
      {
        "id": "ca_map_2c_65_8",
        "code": "8",
        "name": "MÔN",
        "hex": "#AECAFF"
      },
      {
        "id": "ca_map_2c_65_9",
        "code": "9",
        "name": "YAMAHA",
        "hex": "#3B7AC4"
      },
      {
        "id": "ca_map_2c_65_10",
        "code": "10",
        "name": "YA ĐẬM",
        "hex": "#2A91C8"
      },
      {
        "id": "ca_map_2c_65_11",
        "code": "11",
        "name": "LÝ",
        "hex": "#2E969F"
      },
      {
        "id": "ca_map_2c_65_12",
        "code": "12",
        "name": "CỐM",
        "hex": "#CBED54"
      },
      {
        "id": "ca_map_2c_65_13",
        "code": "13",
        "name": "RÊU LỢT",
        "hex": "#456F3E"
      },
      {
        "id": "ca_map_2c_65_14",
        "code": "14",
        "name": "KÉT",
        "hex": "#1d8b48"
      },
      {
        "id": "ca_map_2c_65_15",
        "code": "15",
        "name": "VE CHAI",
        "hex": "#0B2608"
      },
      {
        "id": "ca_map_2c_65_16",
        "code": "16",
        "name": "MUỐI TIÊU",
        "hex": "#C9C8CA"
      },
      {
        "id": "ca_map_2c_65_17",
        "code": "17",
        "name": "XÁM ĐẬM",
        "hex": "#6D6E6F"
      },
      {
        "id": "ca_map_2c_65_18",
        "code": "18",
        "name": "BÍCH",
        "hex": "#00034D"
      },
      {
        "id": "ca_map_2c_65_19",
        "code": "19",
        "name": "TÍM",
        "hex": "#4A2269"
      },
      {
        "id": "ca_map_2c_65_20",
        "code": "20",
        "name": "CAM",
        "hex": "#FF6C21"
      },
      {
        "id": "ca_map_2c_65_21",
        "code": "21",
        "name": "ĐỎ",
        "hex": "#AC000D"
      },
      {
        "id": "ca_map_2c_65_22",
        "code": "22",
        "name": "ĐỎ ĐÔ",
        "hex": "#720009"
      },
      {
        "id": "ca_map_2c_65_23",
        "code": "23",
        "name": "NÂU",
        "hex": "#32080A"
      },
      {
        "id": "ca_map_2c_65_24",
        "code": "24",
        "name": "XANH ĐEN",
        "hex": "#000218"
      },
      {
        "id": "ca_map_2c_65_25",
        "code": "25",
        "name": "ĐEN",
        "hex": "#050505"
      },
      {
        "id": "ca_map_2c_65_26",
        "code": "26",
        "name": "YA LỢT",
        "hex": "#4A99D3"
      },
      {
        "id": "ca_map_2c_65_27",
        "code": "27",
        "name": "VÀNG ĐẬM",
        "hex": "#FFD746"
      },
      {
        "id": "ca_map_2c_65_28",
        "code": "28",
        "name": "XÁM KHÓI",
        "hex": "#D8CAC5"
      },
      {
        "id": "ca_map_2c_65_29",
        "code": "29",
        "name": "ĐÔ ĐẬM",
        "hex": "#680210"
      },
      {
        "id": "ca_map_2c_65_30",
        "code": "30",
        "name": "CỔ VỊT",
        "hex": "#0B4474"
      },
      {
        "id": "ca_map_2c_65_31",
        "code": "31",
        "name": "NGỌC",
        "hex": "#93DAD3"
      },
      {
        "id": "ca_map_2c_65_32",
        "code": "32",
        "name": "CAM ĐẬM",
        "hex": "#EF411F"
      },
      {
        "id": "ca_map_2c_65_33",
        "code": "33",
        "name": "VÀNG LỢT",
        "hex": "#FEE465"
      }
    ]
  },
  {
    "id": "ca_map_2c_pe",
    "folder": "CA MAP",
    "group": "Cá Mập",
    "name": "Cá Mập 2 Chiều PE",
    "stretch": "2 chiều",
    "composition": "PE",
    "specs": "Đang cập nhật khổ/định lượng từ xưởng",
    "colorFastNote": "",
    "weaveType": "ca_map_pe",
    "defaultWeaveStrength": 0.95,
    "sheenStrength": 0.14,
    "paletteLocked": true,
    "swatches": [
      {
        "id": "ca_map_2c_pe_1",
        "code": "1",
        "name": "TRẮNG",
        "hex": "#FFFFFF"
      },
      {
        "id": "ca_map_2c_pe_2",
        "code": "2",
        "name": "GẠO",
        "hex": "#FAFAFB"
      },
      {
        "id": "ca_map_2c_pe_3",
        "code": "3",
        "name": "KEM",
        "hex": "#FAF6D8"
      },
      {
        "id": "ca_map_2c_pe_4",
        "code": "4",
        "name": "HỒNG",
        "hex": "#FFC1CD"
      },
      {
        "id": "ca_map_2c_pe_5",
        "code": "5",
        "name": "VÀNG",
        "hex": "#F4DE89"
      },
      {
        "id": "ca_map_2c_pe_6",
        "code": "6",
        "name": "THIÊN THANH",
        "hex": "#B0E8FF"
      },
      {
        "id": "ca_map_2c_pe_7",
        "code": "7",
        "name": "BIỂN",
        "hex": "#9DB9E9"
      },
      {
        "id": "ca_map_2c_pe_8",
        "code": "8",
        "name": "MÔN",
        "hex": "#A7BEDC"
      },
      {
        "id": "ca_map_2c_pe_9",
        "code": "9",
        "name": "YAMAHA",
        "hex": "#2469B2"
      },
      {
        "id": "ca_map_2c_pe_11",
        "code": "11",
        "name": "LÝ",
        "hex": "#23947E"
      },
      {
        "id": "ca_map_2c_pe_12",
        "code": "12",
        "name": "CỐM",
        "hex": "#8BCB32"
      },
      {
        "id": "ca_map_2c_pe_14",
        "code": "14",
        "name": "KÉT",
        "hex": "#1D8B48"
      },
      {
        "id": "ca_map_2c_pe_16",
        "code": "16",
        "name": "MUỐI TIÊU",
        "hex": "#939597"
      },
      {
        "id": "ca_map_2c_pe_18",
        "code": "18",
        "name": "BÍCH",
        "hex": "#071561"
      },
      {
        "id": "ca_map_2c_pe_19",
        "code": "19",
        "name": "TÍM",
        "hex": "#350946"
      },
      {
        "id": "ca_map_2c_pe_20",
        "code": "20",
        "name": "CAM",
        "hex": "#FF6729"
      },
      {
        "id": "ca_map_2c_pe_21",
        "code": "21",
        "name": "ĐỎ",
        "hex": "#B90314"
      },
      {
        "id": "ca_map_2c_pe_22",
        "code": "22",
        "name": "ĐÔ ĐẬM",
        "hex": "#620003"
      },
      {
        "id": "ca_map_2c_pe_24",
        "code": "24",
        "name": "XANH ĐEN",
        "hex": "#020618"
      },
      {
        "id": "ca_map_2c_pe_25",
        "code": "25",
        "name": "ĐEN",
        "hex": "#050505"
      },
      {
        "id": "ca_map_2c_pe_26",
        "code": "26",
        "name": "YA LỢT",
        "hex": "#2982C2"
      },
      {
        "id": "ca_map_2c_pe_27",
        "code": "27",
        "name": "VÀNG ĐẬM",
        "hex": "#FFD63A"
      },
      {
        "id": "ca_map_2c_pe_29",
        "code": "29",
        "name": "NGỌC ĐẬM",
        "hex": "#52CC82"
      }
    ]
  },
  {
    "id": "ca_sau_2c_pe",
    "folder": "CA SAU",
    "group": "Cá Sấu",
    "name": "Cá Sấu 2 Chiều PE",
    "stretch": "2 chiều",
    "composition": "PE",
    "specs": "Khổ 1m8 và Khổ 2m4",
    "colorFastNote": "",
    "weaveType": "ca_sau_pe",
    "defaultWeaveStrength": 0.78,
    "sheenStrength": 0.12,
    "paletteLocked": true,
    "swatches": [
      {
        "id": "ca_sau_2c_pe_1",
        "code": "1",
        "name": "TRẮNG TINH",
        "hex": "#FFFFFF"
      },
      {
        "id": "ca_sau_2c_pe_2",
        "code": "2",
        "name": "XÁM",
        "hex": "#999999"
      },
      {
        "id": "ca_sau_2c_pe_3",
        "code": "3",
        "name": "CÀ PHÊ",
        "hex": "#C09258"
      },
      {
        "id": "ca_sau_2c_pe_5",
        "code": "5",
        "name": "VÀNG",
        "hex": "#F3C830"
      },
      {
        "id": "ca_sau_2c_pe_6",
        "code": "6",
        "name": "TÍM",
        "hex": "#230242"
      },
      {
        "id": "ca_sau_2c_pe_7",
        "code": "7",
        "name": "DÂU",
        "hex": "#E96C56"
      },
      {
        "id": "ca_sau_2c_pe_8",
        "code": "8",
        "name": "HỒNG PHẤN",
        "hex": "#FFCCDC"
      },
      {
        "id": "ca_sau_2c_pe_9",
        "code": "9",
        "name": "SEN",
        "hex": "#BD0C38"
      },
      {
        "id": "ca_sau_2c_pe_10",
        "code": "10",
        "name": "HỒNG ĐÀO",
        "hex": "#DD6080"
      },
      {
        "id": "ca_sau_2c_pe_11",
        "code": "11",
        "name": "CAM LỢT",
        "hex": "#FF8E31"
      },
      {
        "id": "ca_sau_2c_pe_12",
        "code": "12",
        "name": "CAM ĐẬM",
        "hex": "#DB421E"
      },
      {
        "id": "ca_sau_2c_pe_13",
        "code": "13",
        "name": "ĐỎ",
        "hex": "#B30617",
        "note": "1M8, 2M4"
      },
      {
        "id": "ca_sau_2c_pe_14",
        "code": "14",
        "name": "ĐEN",
        "hex": "#050505",
        "note": "1M8, 2M4"
      },
      {
        "id": "ca_sau_2c_pe_15",
        "code": "15",
        "name": "BIỂN MÔN",
        "hex": "#A5BADE"
      },
      {
        "id": "ca_sau_2c_pe_16",
        "code": "16",
        "name": "ĐÔ",
        "hex": "#9A0A1E"
      },
      {
        "id": "ca_sau_2c_pe_17",
        "code": "17",
        "name": "THIÊN THANH",
        "hex": "#90D4FF"
      },
      {
        "id": "ca_sau_2c_pe_18",
        "code": "18",
        "name": "MUỐI TIÊU",
        "hex": "#BEBABA"
      },
      {
        "id": "ca_sau_2c_pe_21",
        "code": "21",
        "name": "CỐM",
        "hex": "#9CE346"
      },
      {
        "id": "ca_sau_2c_pe_22",
        "code": "22",
        "name": "CHUỐI",
        "hex": "#57B54D"
      },
      {
        "id": "ca_sau_2c_pe_23",
        "code": "23",
        "name": "KÉT",
        "hex": "#3EAE52"
      },
      {
        "id": "ca_sau_2c_pe_24",
        "code": "24",
        "name": "BÍCH",
        "hex": "#0D2782",
        "note": "1M8, 2M4"
      },
      {
        "id": "ca_sau_2c_pe_25",
        "code": "25",
        "name": "XANH ĐEN",
        "hex": "#000228",
        "note": "1M8, 2M4"
      },
      {
        "id": "ca_sau_2c_pe_26",
        "code": "26",
        "name": "NÂU",
        "hex": "#260500"
      },
      {
        "id": "ca_sau_2c_pe_27",
        "code": "27",
        "name": "ĐÔ ĐẬM",
        "hex": "#580006"
      },
      {
        "id": "ca_sau_2c_pe_28",
        "code": "28",
        "name": "YAMAHA",
        "hex": "#1157A3",
        "note": "1M8, 2M4"
      },
      {
        "id": "ca_sau_2c_pe_29",
        "code": "29",
        "name": "YA LỢT",
        "hex": "#3790EE",
        "note": "1M8, 2M4"
      },
      {
        "id": "ca_sau_2c_pe_30",
        "code": "30",
        "name": "VÀNG ĐẬM",
        "hex": "#FFEE32"
      },
      {
        "id": "ca_sau_2c_pe_31",
        "code": "31",
        "name": "LÝ",
        "hex": "#3C9D79",
        "note": "2M4"
      },
      {
        "id": "ca_sau_2c_pe_33",
        "code": "33",
        "name": "HẢI QUÂN",
        "hex": "#274176",
        "note": "2M4"
      },
      {
        "id": "ca_sau_2c_pe_34",
        "code": "34",
        "name": "BIỂN ĐẬM",
        "hex": "#76BACD",
        "note": "2M4"
      },
      {
        "id": "ca_sau_2c_pe_35",
        "code": "35",
        "name": "RÊU",
        "hex": "#252A0E",
        "note": "2M4"
      },
      {
        "id": "ca_sau_2c_pe_37",
        "code": "37",
        "name": "TÍM CÀ",
        "hex": "#CEB7EE",
        "note": "2M4"
      }
    ]
  },
  {
    "id": "ca_sau_4c_6535",
    "folder": "CA SAU",
    "group": "Cá Sấu",
    "name": "Cá Sấu 4 Chiều 65/35",
    "stretch": "4 chiều",
    "composition": "65/35",
    "specs": "Khổ Ống (ỐNG) & Căng Kim (CK)",
    "colorFastNote": "Có hàng cầm màu: Đô, Bích, Đỏ, Đen, Xanh Đen",
    "weaveType": "ca_sau_6535",
    "defaultWeaveStrength": 0.72,
    "sheenStrength": 0.03,
    "paletteLocked": true,
    "swatches": [
      {
        "id": "ca_sau_4c_6535_1",
        "code": "1",
        "name": "SEN",
        "hex": "#A71234",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_6535_2",
        "code": "2",
        "name": "THIÊN THANH",
        "hex": "#64D5FF",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_3",
        "code": "3",
        "name": "NGỌC",
        "hex": "#44B764",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_6535_4",
        "code": "4",
        "name": "BIỂN",
        "hex": "#83D6D6",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_5",
        "code": "5",
        "name": "TRẮNG TINH",
        "hex": "#FFFFFF",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_6",
        "code": "6",
        "name": "CHUỐI",
        "hex": "#44AA58",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_7",
        "code": "7",
        "name": "CAM ĐẬM",
        "hex": "#EB400B",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_8",
        "code": "8",
        "name": "HỒNG ĐÀO",
        "hex": "#EF3073",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_6535_9",
        "code": "9",
        "name": "TRẮNG GẠO",
        "hex": "#F2F4E7",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_10",
        "code": "10",
        "name": "ĐỎ",
        "hex": "#AD0116",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_11",
        "code": "11",
        "name": "BÍCH",
        "hex": "#000957",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_12",
        "code": "12",
        "name": "CAM LỢT",
        "hex": "#FC8836",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_6535_13",
        "code": "13",
        "name": "ĐEN",
        "hex": "#050505",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_14",
        "code": "14",
        "name": "XÁM ĐẬM",
        "hex": "#565757",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_15",
        "code": "15",
        "name": "VÀNG LỢT",
        "hex": "#FFF674",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_16",
        "code": "16",
        "name": "TÍM",
        "hex": "#471960",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_17",
        "code": "17",
        "name": "KÉT",
        "hex": "#379351",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_18",
        "code": "18",
        "name": "XANH E",
        "hex": "#126DB8",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_19",
        "code": "19",
        "name": "VÀNG CHANH",
        "hex": "#FFEF35",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_20",
        "code": "20",
        "name": "HỒNG PHẤN",
        "hex": "#F1B1BE",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_6535_21",
        "code": "21",
        "name": "CÀ PHÊ",
        "hex": "#D6B289",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_22",
        "code": "22",
        "name": "VÀNG ĐẬM",
        "hex": "#FFDB4E",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_23",
        "code": "23",
        "name": "MUỐI TIÊU",
        "hex": "#CED0CE",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_24",
        "code": "24",
        "name": "XANH ĐEN",
        "hex": "#050C26",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_25",
        "code": "25",
        "name": "CAM TƯƠI",
        "hex": "#EB5305",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_26",
        "code": "26",
        "name": "CÀ RỐT",
        "hex": "#F04242",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_6535_27",
        "code": "27",
        "name": "CỐM",
        "hex": "#8CD643",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_6535_28",
        "code": "28",
        "name": "NÂU",
        "hex": "#260000",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_6535_29",
        "code": "29",
        "name": "DÂU",
        "hex": "#FF6F73",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_6535_30",
        "code": "30",
        "name": "ĐÔ LỢT",
        "hex": "#930E26",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_31",
        "code": "31",
        "name": "KEM",
        "hex": "#FFFCD2",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_32",
        "code": "32",
        "name": "VE CHAI",
        "hex": "#17381B",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_33",
        "code": "33",
        "name": "CỔ VỊT",
        "hex": "#002B53",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_34",
        "code": "34",
        "name": "YA ĐẬM",
        "hex": "#096DA7",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_35",
        "code": "35",
        "name": "LÝ",
        "hex": "#1C9574",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_36",
        "code": "36",
        "name": "BIỂN MÔN",
        "hex": "#B3CFEA",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_37",
        "code": "37",
        "name": "TÍM CÀ",
        "hex": "#EBC8F2",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_6535_38",
        "code": "38",
        "name": "YAMAHA",
        "hex": "#1354A4",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_39",
        "code": "39",
        "name": "VÀNG CÚC",
        "hex": "#FFEA56",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_6535_40",
        "code": "40",
        "name": "BÒ",
        "hex": "#984B20",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_6535_41",
        "code": "41",
        "name": "TÍM CẨM",
        "hex": "#250013",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_6535_42",
        "code": "42",
        "name": "THIÊN THANH LỢT",
        "hex": "#B4EBE8",
        "note": "CK"
      },
      {
        "id": "ca_sau_4c_6535_43",
        "code": "43",
        "name": "BÍCH LỢT",
        "hex": "#0E348A",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_6535_44",
        "code": "44",
        "name": "BIỂN ĐẬM",
        "hex": "#A6C3F9",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_6535_45",
        "code": "45",
        "name": "ĐỐM DÂU",
        "hex": "#FF6866",
        "note": "CK"
      },
      {
        "id": "ca_sau_4c_6535_48",
        "code": "48",
        "name": "NGÓI",
        "hex": "#CB121A",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_6535_49",
        "code": "49",
        "name": "ĐỐM ĐỎ",
        "hex": "#BF4957",
        "note": "CK"
      },
      {
        "id": "ca_sau_4c_6535_50",
        "code": "50",
        "name": "ĐỐM BÍCH",
        "hex": "#637CB8",
        "note": "CK"
      },
      {
        "id": "ca_sau_4c_6535_51",
        "code": "51",
        "name": "ĐỐM ĐEN",
        "hex": "#505252",
        "note": "CK"
      },
      {
        "id": "ca_sau_4c_6535_52",
        "code": "52",
        "name": "ĐỐM VỊT",
        "hex": "#5F6E86",
        "note": "CK"
      },
      {
        "id": "ca_sau_4c_6535_53",
        "code": "53",
        "name": "ĐỐM VE CHAI",
        "hex": "#557968",
        "note": "CK"
      },
      {
        "id": "ca_sau_4c_6535_54",
        "code": "54",
        "name": "ĐỐM TÍM CÀ",
        "hex": "#B38FC8",
        "note": "CK"
      },
      {
        "id": "ca_sau_4c_6535_55",
        "code": "55",
        "name": "ĐỐM KÉT",
        "hex": "#89C692",
        "note": "CK"
      },
      {
        "id": "ca_sau_4c_6535_56",
        "code": "56",
        "name": "ĐỐM NÂU",
        "hex": "#AA8166",
        "note": "CK"
      },
      {
        "id": "ca_sau_4c_6535_57",
        "code": "57",
        "name": "DƯA CẢI",
        "hex": "#A7A21D",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_6535_58",
        "code": "58",
        "name": "LAM",
        "hex": "#B0B3BB",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_6535_59",
        "code": "59",
        "name": "XÁM KHÓI",
        "hex": "#E4E2CD",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_6535_60",
        "code": "60",
        "name": "ĐẤT",
        "hex": "#8B7252",
        "note": "CK"
      },
      {
        "id": "ca_sau_4c_6535_61",
        "code": "61",
        "name": "XÁM XANH",
        "hex": "#374359",
        "note": "CK"
      }
    ]
  },
  {
    "id": "ca_sau_4c_pe",
    "folder": "CA SAU",
    "group": "Cá Sấu",
    "name": "Cá Sấu 4 Chiều PE",
    "stretch": "4 chiều",
    "composition": "PE",
    "specs": "Khổ căng kim 2,2m - 1kg = 1m8 | Khổ ống 2,25m - 1kg = 1m8",
    "colorFastNote": "Có hàng cầm màu: Xanh Đen, Đen",
    "weaveType": "ca_sau_4c_pe",
    "defaultWeaveStrength": 0.78,
    "sheenStrength": 0.12,
    "paletteLocked": true,
    "swatches": [
      {
        "id": "ca_sau_4c_pe_1",
        "code": "1",
        "name": "SEN",
        "hex": "#B40E3A",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_2",
        "code": "2",
        "name": "THIÊN THANH",
        "hex": "#82C3F3",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_3",
        "code": "3",
        "name": "NGỌC",
        "hex": "#97FDA2",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_4",
        "code": "4",
        "name": "BIỂN",
        "hex": "#9CD7D5",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_pe_5",
        "code": "5",
        "name": "TRẮNG TINH",
        "hex": "#FFFFFF",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_6",
        "code": "6",
        "name": "CHUỐI",
        "hex": "#3A9128",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_7",
        "code": "7",
        "name": "CAM ĐẬM",
        "hex": "#CC6006",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_8",
        "code": "8",
        "name": "HỒNG ĐÀO",
        "hex": "#D7444F",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_pe_9",
        "code": "9",
        "name": "TRẮNG GẠO",
        "hex": "#FEFFFD",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_10",
        "code": "10",
        "name": "ĐỎ",
        "hex": "#A30D13",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_11",
        "code": "11",
        "name": "BÍCH",
        "hex": "#050C5D",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_12",
        "code": "12",
        "name": "CAM LỢT",
        "hex": "#FA9D41",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_pe_13",
        "code": "13",
        "name": "ĐEN",
        "hex": "#050505",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_14",
        "code": "14",
        "name": "XÁM ĐẬM",
        "hex": "#8E9193",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_15",
        "code": "15",
        "name": "VÀNG LỢT",
        "hex": "#F3EC58",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_16",
        "code": "16",
        "name": "TÍM",
        "hex": "#330048",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_17",
        "code": "17",
        "name": "KÉT",
        "hex": "#0A9425",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_18",
        "code": "18",
        "name": "YA LỢT",
        "hex": "#2F85CC",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_19",
        "code": "19",
        "name": "VÀNG CHANH",
        "hex": "#FFDE2C",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_20",
        "code": "20",
        "name": "HỒNG PHẤN",
        "hex": "#F1BAC9",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_21",
        "code": "21",
        "name": "CÀ PHÊ",
        "hex": "#C7A284",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_22",
        "code": "22",
        "name": "VÀNG ĐẬM",
        "hex": "#FDD255",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_23",
        "code": "23",
        "name": "MUỐI TIÊU",
        "hex": "#A7A7AC",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_24",
        "code": "24",
        "name": "XANH ĐEN",
        "hex": "#000437",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_25",
        "code": "25",
        "name": "CAM TƯƠI",
        "hex": "#FF5E06",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_26",
        "code": "26",
        "name": "CÀ RỐT",
        "hex": "#FF5E3C",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_27",
        "code": "27",
        "name": "CỐM",
        "hex": "#8AE311",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_28",
        "code": "28",
        "name": "NÂU",
        "hex": "#1C0703",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_29",
        "code": "29",
        "name": "DÂU",
        "hex": "#E35B5F",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_pe_30",
        "code": "30",
        "name": "ĐÔ LỢT",
        "hex": "#76000C",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_pe_31",
        "code": "31",
        "name": "KEM",
        "hex": "#FFEBB7",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_32",
        "code": "32",
        "name": "VE CHAI",
        "hex": "#1F3E22",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_33",
        "code": "33",
        "name": "CỔ VỊT",
        "hex": "#09395E",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_34",
        "code": "34",
        "name": "YA ĐẬM",
        "hex": "#147DAB",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_35",
        "code": "35",
        "name": "LÝ",
        "hex": "#0A7C52",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_36",
        "code": "36",
        "name": "BIỂN MÔN",
        "hex": "#CBD7E9",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_37",
        "code": "37",
        "name": "TÍM CÀ",
        "hex": "#B8A0CD",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_38",
        "code": "38",
        "name": "YAMAHA",
        "hex": "#0F4E9B",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_39",
        "code": "39",
        "name": "VÀNG CÚC",
        "hex": "#FFEB4E",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_40",
        "code": "40",
        "name": "BÒ",
        "hex": "#9E693E",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_41",
        "code": "41",
        "name": "TÍM CẨM",
        "hex": "#320A17",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_42",
        "code": "42",
        "name": "THIÊN THANH LỢT",
        "hex": "#96E0D9",
        "note": "CK"
      },
      {
        "id": "ca_sau_4c_pe_43",
        "code": "43",
        "name": "BỘ ĐỘI",
        "hex": "#312B09",
        "note": "CK"
      },
      {
        "id": "ca_sau_4c_pe_44",
        "code": "44",
        "name": "BIỂN ĐẬM",
        "hex": "#99B7ED",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_45",
        "code": "45",
        "name": "XÁM TRO",
        "hex": "#6E6F6D",
        "note": "ỐNG, CK"
      },
      {
        "id": "ca_sau_4c_pe_46",
        "code": "46",
        "name": "ĐÔ ĐẬM",
        "hex": "#69000A",
        "note": "ỐNG"
      },
      {
        "id": "ca_sau_4c_pe_50",
        "code": "50",
        "name": "VỎ ĐẬU",
        "hex": "#46631E",
        "note": "CK"
      },
      {
        "id": "ca_sau_4c_pe_51",
        "code": "51",
        "name": "ĐẤT",
        "hex": "#886E51",
        "note": "CK"
      },
      {
        "id": "ca_sau_4c_pe_53",
        "code": "53",
        "name": "BÍCH LỢT",
        "hex": "#001A6C",
        "note": "ỐNG"
      }
    ]
  },
  {
    "id": "ca_sau_4c_poly",
    "folder": "CA SAU",
    "group": "Cá Sấu",
    "name": "Cá Sấu 4 Chiều Poly",
    "stretch": "4 chiều",
    "composition": "Poly",
    "specs": "Khổ căng kim 1,85m, 1kg 2m2",
    "colorFastNote": "Có Đỏ, Đô, Đen, X Đen, Bích cầm màu",
    "weaveType": "ca_sau_poly",
    "defaultWeaveStrength": 0.75,
    "sheenStrength": 0.2,
    "paletteLocked": true,
    "swatches": [
      {
        "id": "ca_sau_4c_poly_1",
        "code": "1",
        "name": "TRẮNG TINH",
        "hex": "#FFFFFF"
      },
      {
        "id": "ca_sau_4c_poly_2",
        "code": "2",
        "name": "VÀNG",
        "hex": "#FFF58A"
      },
      {
        "id": "ca_sau_4c_poly_3",
        "code": "3",
        "name": "THIÊN THANH",
        "hex": "#7AB9CE"
      },
      {
        "id": "ca_sau_4c_poly_4",
        "code": "4",
        "name": "NGỌC",
        "hex": "#3DC296"
      },
      {
        "id": "ca_sau_4c_poly_5",
        "code": "5",
        "name": "ĐÔ",
        "hex": "#5B0C1B"
      },
      {
        "id": "ca_sau_4c_poly_6",
        "code": "6",
        "name": "CAM ĐẬM",
        "hex": "#FF6D17"
      },
      {
        "id": "ca_sau_4c_poly_7",
        "code": "7",
        "name": "SEN",
        "hex": "#F14D78"
      },
      {
        "id": "ca_sau_4c_poly_8",
        "code": "8",
        "name": "ĐỎ",
        "hex": "#A7121A"
      },
      {
        "id": "ca_sau_4c_poly_9",
        "code": "9",
        "name": "KÉT",
        "hex": "#1D8B48"
      },
      {
        "id": "ca_sau_4c_poly_10",
        "code": "10",
        "name": "BÍCH",
        "hex": "#071C55"
      },
      {
        "id": "ca_sau_4c_poly_11",
        "code": "11",
        "name": "ĐEN",
        "hex": "#060707"
      },
      {
        "id": "ca_sau_4c_poly_12",
        "code": "12",
        "name": "XÁM ĐẬM",
        "hex": "#333936"
      },
      {
        "id": "ca_sau_4c_poly_13",
        "code": "13",
        "name": "XANH ĐEN",
        "hex": "#0C111C"
      },
      {
        "id": "ca_sau_4c_poly_14",
        "code": "14",
        "name": "YA",
        "hex": "#2781BC"
      },
      {
        "id": "ca_sau_4c_poly_15",
        "code": "15",
        "name": "GẠO",
        "hex": "#F5F5EC"
      },
      {
        "id": "ca_sau_4c_poly_16",
        "code": "16",
        "name": "HẢI QUÂN",
        "hex": "#275783"
      },
      {
        "id": "ca_sau_4c_poly_17",
        "code": "17",
        "name": "CAM LỢT",
        "hex": "#FF9A39"
      },
      {
        "id": "ca_sau_4c_poly_18",
        "code": "18",
        "name": "LÝ",
        "hex": "#00A870"
      },
      {
        "id": "ca_sau_4c_poly_19",
        "code": "19",
        "name": "CHUỐI",
        "hex": "#46C351"
      },
      {
        "id": "ca_sau_4c_poly_20",
        "code": "20",
        "name": "CAM TƯƠI",
        "hex": "#EA6A34"
      },
      {
        "id": "ca_sau_4c_poly_21",
        "code": "21",
        "name": "CỐM",
        "hex": "#B3E857"
      },
      {
        "id": "ca_sau_4c_poly_22",
        "code": "22",
        "name": "XÁM CHÌ",
        "hex": "#565A4F"
      },
      {
        "id": "ca_sau_4c_poly_23",
        "code": "23",
        "name": "XÁM TRẮNG",
        "hex": "#848E9A"
      },
      {
        "id": "ca_sau_4c_poly_24",
        "code": "24",
        "name": "YAMAHA",
        "hex": "#06477E"
      },
      {
        "id": "ca_sau_4c_poly_25",
        "code": "25",
        "name": "VỎ ĐẬU",
        "hex": "#77883C"
      },
      {
        "id": "ca_sau_4c_poly_26",
        "code": "26",
        "name": "TÍM",
        "hex": "#260F3A"
      },
      {
        "id": "ca_sau_4c_poly_27",
        "code": "27",
        "name": "CA CAO",
        "hex": "#87462A"
      },
      {
        "id": "ca_sau_4c_poly_28",
        "code": "28",
        "name": "CỔ VỊT",
        "hex": "#0D5287"
      },
      {
        "id": "ca_sau_4c_poly_29",
        "code": "29",
        "name": "MÍA",
        "hex": "#AD7F17"
      },
      {
        "id": "ca_sau_4c_poly_30",
        "code": "30",
        "name": "CHUỐI LỢT",
        "hex": "#4A9F3F"
      },
      {
        "id": "ca_sau_4c_poly_31",
        "code": "31",
        "name": "VE CHAI",
        "hex": "#005C28"
      },
      {
        "id": "ca_sau_4c_poly_32",
        "code": "32",
        "name": "BIỂN",
        "hex": "#95B3D8"
      },
      {
        "id": "ca_sau_4c_poly_33",
        "code": "33",
        "name": "HỒNG PHẤN",
        "hex": "#FFC2CE"
      },
      {
        "id": "ca_sau_4c_poly_34",
        "code": "34",
        "name": "VÀNG ĐẬM",
        "hex": "#F0D727"
      },
      {
        "id": "ca_sau_4c_poly_35",
        "code": "35",
        "name": "VÀNG BÒ",
        "hex": "#C28528"
      },
      {
        "id": "ca_sau_4c_poly_36",
        "code": "36",
        "name": "XÁM XANH",
        "hex": "#6A849C"
      },
      {
        "id": "ca_sau_4c_poly_37",
        "code": "37",
        "name": "BỘ ĐỘI",
        "hex": "#2C2913"
      },
      {
        "id": "ca_sau_4c_poly_38",
        "code": "38",
        "name": "KEM",
        "hex": "#FFF1B4"
      },
      {
        "id": "ca_sau_4c_poly_39",
        "code": "39",
        "name": "CA CAO LỢT",
        "hex": "#81462C"
      },
      {
        "id": "ca_sau_4c_poly_40",
        "code": "40",
        "name": "TÍM CÀ",
        "hex": "#836A9B"
      },
      {
        "id": "ca_sau_4c_poly_41",
        "code": "41",
        "name": "NÂU",
        "hex": "#361D0C"
      },
      {
        "id": "ca_sau_4c_poly_42",
        "code": "42",
        "name": "XI MĂNG",
        "hex": "#8C8C74"
      },
      {
        "id": "ca_sau_4c_poly_43",
        "code": "43",
        "name": "RUỐC",
        "hex": "#D2A097"
      },
      {
        "id": "ca_sau_4c_poly_44",
        "code": "44",
        "name": "BE",
        "hex": "#CBB28C"
      },
      {
        "id": "ca_sau_4c_poly_45",
        "code": "45",
        "name": "HỘT GÀ",
        "hex": "#E1CBAE"
      },
      {
        "id": "ca_sau_4c_poly_46",
        "code": "46",
        "name": "CÀ PHÊ",
        "hex": "#6C593E"
      },
      {
        "id": "ca_sau_4c_poly_47",
        "code": "47",
        "name": "THẠCH",
        "hex": "#2E5A6D"
      },
      {
        "id": "ca_sau_4c_poly_48",
        "code": "48",
        "name": "XI MĂNG XANH",
        "hex": "#697A6C"
      },
      {
        "id": "ca_sau_4c_poly_49",
        "code": "49",
        "name": "CÀ PHÊ LỢT",
        "hex": "#A79177"
      },
      {
        "id": "ca_sau_4c_poly_50",
        "code": "50",
        "name": "BE LỢT",
        "hex": "#E4C49C"
      },
      {
        "id": "ca_sau_4c_poly_51",
        "code": "51",
        "name": "XÁM LỢT",
        "hex": "#A0A3AE"
      },
      {
        "id": "ca_sau_4c_poly_52",
        "code": "52",
        "name": "XÁM CHÌ LỢT",
        "hex": "#818683"
      },
      {
        "id": "ca_sau_4c_poly_53",
        "code": "53",
        "name": "ĐÔ LỢT",
        "hex": "#8C122B"
      },
      {
        "id": "ca_sau_4c_poly_54",
        "code": "54",
        "name": "YAMAHA LỢT",
        "hex": "#054895"
      }
    ]
  },
  {
    "id": "ca_sau_4c_cotton",
    "folder": "CA SAU",
    "group": "Cá Sấu",
    "name": "Cá Sấu 4 Chiều Cotton 100%",
    "stretch": "4 chiều",
    "composition": "100% Cotton",
    "specs": "Đang cập nhật khổ/định lượng từ xưởng",
    "colorFastNote": "",
    "weaveType": "ca_sau_cotton",
    "defaultWeaveStrength": 0.78,
    "sheenStrength": 0.02,
    "paletteLocked": true,
    "swatches": [
      {
        "id": "ca_sau_4c_cotton_1",
        "code": "1",
        "name": "TRẮNG GẠO",
        "hex": "#F7F5EE"
      },
      {
        "id": "ca_sau_4c_cotton_2",
        "code": "2",
        "name": "NÂU",
        "hex": "#442620"
      },
      {
        "id": "ca_sau_4c_cotton_3",
        "code": "3",
        "name": "YAMAHA",
        "hex": "#164BA7"
      },
      {
        "id": "ca_sau_4c_cotton_4",
        "code": "4",
        "name": "VE CHAI",
        "hex": "#15311B"
      },
      {
        "id": "ca_sau_4c_cotton_5",
        "code": "5",
        "name": "VÀNG LỢT",
        "hex": "#FBE862"
      },
      {
        "id": "ca_sau_4c_cotton_6",
        "code": "6",
        "name": "RÊU",
        "hex": "#98952E"
      },
      {
        "id": "ca_sau_4c_cotton_7",
        "code": "7",
        "name": "KÉT",
        "hex": "#008F3E"
      },
      {
        "id": "ca_sau_4c_cotton_8",
        "code": "8",
        "name": "TRẮNG TINH",
        "hex": "#FFFFFF"
      },
      {
        "id": "ca_sau_4c_cotton_9",
        "code": "9",
        "name": "ĐỎ ĐÔ",
        "hex": "#8A0D1E"
      },
      {
        "id": "ca_sau_4c_cotton_10",
        "code": "10",
        "name": "ĐỎ",
        "hex": "#C40A14"
      },
      {
        "id": "ca_sau_4c_cotton_11",
        "code": "11",
        "name": "ĐEN",
        "hex": "#050505"
      },
      {
        "id": "ca_sau_4c_cotton_12",
        "code": "12",
        "name": "XANH ĐEN",
        "hex": "#0B0D1F"
      },
      {
        "id": "ca_sau_4c_cotton_13",
        "code": "13",
        "name": "CỔ VỊT",
        "hex": "#134A66"
      },
      {
        "id": "ca_sau_4c_cotton_14",
        "code": "14",
        "name": "CAM",
        "hex": "#F5590D"
      },
      {
        "id": "ca_sau_4c_cotton_15",
        "code": "15",
        "name": "VÀNG ĐẬM",
        "hex": "#FFD91F"
      },
      {
        "id": "ca_sau_4c_cotton_16",
        "code": "16",
        "name": "BÍCH",
        "hex": "#08116B"
      },
      {
        "id": "ca_sau_4c_cotton_17",
        "code": "17",
        "name": "BE",
        "hex": "#E3C596"
      },
      {
        "id": "ca_sau_4c_cotton_18",
        "code": "18",
        "name": "LAM",
        "hex": "#C6D5DC"
      },
      {
        "id": "ca_sau_4c_cotton_21",
        "code": "21",
        "name": "NHỚT",
        "hex": "#255B54"
      }
    ]
  },
  {
    "id": "ca_sau_mat_chim",
    "folder": "CA SAU",
    "group": "Cá Sấu",
    "name": "Cá Sấu Mắt Chim",
    "stretch": "4 chiều",
    "composition": "Cá Sấu Mắt Chim",
    "specs": "Bảng màu 9 màu hiện có NCC Vũ Vân — vân dệt Mắt Chim thực tế",
    "colorFastNote": "",
    "weaveType": "ca_sau_mat_chim",
    "defaultWeaveStrength": 0.78,
    "sheenStrength": 0.08,
    "paletteLocked": true,
    "swatches": [
      {
        "id": "ca_sau_mat_chim_1",
        "code": "1",
        "name": "ĐEN",
        "hex": "#050505"
      },
      {
        "id": "ca_sau_mat_chim_2",
        "code": "2",
        "name": "CÀ PHÊ",
        "hex": "#C09258"
      },
      {
        "id": "ca_sau_mat_chim_3",
        "code": "3",
        "name": "XÁM XANH",
        "hex": "#8493A3"
      },
      {
        "id": "ca_sau_mat_chim_4",
        "code": "4",
        "name": "GẠO",
        "hex": "#FFFEF2"
      },
      {
        "id": "ca_sau_mat_chim_5",
        "code": "5",
        "name": "XANH ĐEN",
        "hex": "#000218"
      },
      {
        "id": "ca_sau_mat_chim_6",
        "code": "6",
        "name": "BE",
        "hex": "#DED0B1"
      },
      {
        "id": "ca_sau_mat_chim_7",
        "code": "7",
        "name": "VỎ ĐẬU",
        "hex": "#AEE6DB"
      },
      {
        "id": "ca_sau_mat_chim_8",
        "code": "8",
        "name": "HỘT GÀ",
        "hex": "#E1CBAE"
      },
      {
        "id": "ca_sau_mat_chim_9",
        "code": "9",
        "name": "NÂU",
        "hex": "#32080A"
      }
    ]
  },
]

export const VU_VAN_FABRICS: FabricMaterialItem[] = withSupplierPackage(
  VU_VAN_SUPPLIER,
  VU_VAN_BASE_FABRICS
)

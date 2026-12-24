// Danh mục hàng của đại lý (KHÔNG có giá). Giá nằm trong secret PRICES_JSON của Worker.
export interface Prod { id: string; name: string; type: 'TILE' | 'ROLL' | 'ART' | 'ACCESSORY'; unit: string; wpu: number; boxSize?: number; boxType?: string; width?: number; isThin?: boolean; thick?: number }
export const PRODUCTS: Prod[] = [
 {
  "id": "SAPPHIRE_C",
  "name": "Sapphire C (C01/C02/C05/C09/C10/C11)",
  "type": "TILE",
  "unit": "m²",
  "wpu": 4.0,
  "boxSize": 6,
  "boxType": "square"
 },
 {
  "id": "MELODY_C",
  "name": "Melody C (C2/C3/C4/C5/C6)",
  "type": "TILE",
  "unit": "m²",
  "wpu": 4.0,
  "boxSize": 6,
  "boxType": "square"
 },
 {
  "id": "MELODY_X",
  "name": "Melody X (X01/X02/X05/X09)",
  "type": "TILE",
  "unit": "m²",
  "wpu": 4.0,
  "boxSize": 6,
  "boxType": "square"
 },
 {
  "id": "MELODY_DK",
  "name": "Melody DK (DK-01/02/03/04)",
  "type": "TILE",
  "unit": "m²",
  "wpu": 4.0,
  "boxSize": 6,
  "boxType": "square"
 },
 {
  "id": "MELODY_FOREST",
  "name": "Melody Forest (F-01/02/03/04/05)",
  "type": "TILE",
  "unit": "m²",
  "wpu": 4.0,
  "boxSize": 7,
  "boxType": "long_forest"
 },
 {
  "id": "SHINING_AL",
  "name": "Shining AL (AL-01/02/03/04/05)",
  "type": "TILE",
  "unit": "m²",
  "wpu": 4.0,
  "boxSize": 6,
  "boxType": "square"
 },
 {
  "id": "SHINING_KN",
  "name": "Shining KN (KN-01/02/03/04/05/06)",
  "type": "TILE",
  "unit": "m²",
  "wpu": 4.0,
  "boxSize": 6,
  "boxType": "long_kn"
 },
 {
  "id": "RAINBOW_C100",
  "name": "Rainbow C101-C106 (khổ 3.66m)",
  "type": "ROLL",
  "unit": "m²",
  "wpu": 1.9,
  "width": 3.66,
  "thick": 0.0055
 },
 {
  "id": "RAINBOW_C200",
  "name": "Rainbow C201-C207 (khổ 4.0m)",
  "type": "ROLL",
  "unit": "m²",
  "wpu": 1.9,
  "width": 4.0,
  "thick": 0.0055
 },
 {
  "id": "RAINBOW_866",
  "name": "Rainbow 866 - Mỏng (khổ 4.0m)",
  "type": "ROLL",
  "unit": "m²",
  "wpu": 1.4,
  "width": 4.0,
  "isThin": true,
  "thick": 0.005
 },
 {
  "id": "RAINBOW_PT",
  "name": "Rainbow PT 03-08 (khổ 3.66m)",
  "type": "ROLL",
  "unit": "m²",
  "wpu": 1.65,
  "width": 3.66,
  "thick": 0.01
 },
 {
  "id": "MANILA",
  "name": "Manila Sunset/Sea/M (khổ 4.0m)",
  "type": "ROLL",
  "unit": "m²",
  "wpu": 1.85,
  "width": 4.0,
  "thick": 0.0075
 },
 {
  "id": "THAISILK_SHR",
  "name": "ThaiSilk SHR (khổ 3.98m)",
  "type": "ROLL",
  "unit": "m²",
  "wpu": 1.55,
  "width": 3.98,
  "thick": 0.007
 },
 {
  "id": "DIAMOND",
  "name": "Diamond D01-D18 (khổ 4.0m)",
  "type": "ROLL",
  "unit": "m²",
  "wpu": 1.4,
  "width": 4.0,
  "thick": 0.006
 },
 {
  "id": "SKY_BASIC",
  "name": "Sky QD/BG/JZ/T (khổ 3.66-4m)",
  "type": "ROLL",
  "unit": "m²",
  "wpu": 2.2,
  "width": 4.0,
  "thick": 0.008
 },
 {
  "id": "SKY_CLP",
  "name": "Sky CL-P (khổ 3.66-4m)",
  "type": "ROLL",
  "unit": "m²",
  "wpu": 2.6,
  "width": 4.0,
  "thick": 0.009
 },
 {
  "id": "WILTON",
  "name": "Wilton RP (khổ 4.0m; VG: liên hệ)",
  "type": "ROLL",
  "unit": "m²",
  "wpu": 2.0,
  "width": 4.0,
  "thick": 0.01
 },
 {
  "id": "BROADWAY",
  "name": "Broadway BRW-01~04 (khổ 4.0m)",
  "type": "ROLL",
  "unit": "m²",
  "wpu": 1.865,
  "width": 4.0,
  "thick": 0.0075
 },
 {
  "id": "BORDEAUX_01",
  "name": "Bordeaux BOD-01 (khổ 4.0m)",
  "type": "ROLL",
  "unit": "m²",
  "wpu": 1.865,
  "width": 4.0,
  "thick": 0.0075
 },
 {
  "id": "BORDEAUX_02",
  "name": "Bordeaux BOD-02 (khổ 3.66m)",
  "type": "ROLL",
  "unit": "m²",
  "wpu": 1.865,
  "width": 3.66,
  "thick": 0.0075
 },
 {
  "id": "ART_MS_16",
  "name": "Thảm MT MS (1.6m × 2.3m)",
  "type": "ART",
  "unit": "tấm",
  "wpu": 8.1
 },
 {
  "id": "ART_MS_20",
  "name": "Thảm MT MS (2m × 3m)",
  "type": "ART",
  "unit": "tấm",
  "wpu": 13.2
 },
 {
  "id": "ART_SN_16",
  "name": "Thảm MT SN (1.6m × 2.3m)",
  "type": "ART",
  "unit": "tấm",
  "wpu": 6.8
 },
 {
  "id": "ART_SN_20",
  "name": "Thảm MT SN (2m × 3m)",
  "type": "ART",
  "unit": "tấm",
  "wpu": 11.1
 },
 {
  "id": "ART_LY_16",
  "name": "Thảm MT LY (1.6m × 2.3m)",
  "type": "ART",
  "unit": "tấm",
  "wpu": 6.3
 },
 {
  "id": "ART_LY_20",
  "name": "Thảm MT LY (2m × 3m)",
  "type": "ART",
  "unit": "tấm",
  "wpu": 10.2
 },
 {
  "id": "ART_MOKA_16",
  "name": "Thảm MT MOKA (1.6m × 2.3m)",
  "type": "ART",
  "unit": "tấm",
  "wpu": 8.6
 },
 {
  "id": "ART_MOKA_20",
  "name": "Thảm MT MOKA (2m × 3m)",
  "type": "ART",
  "unit": "tấm",
  "wpu": 14.1
 },
 {
  "id": "ART_MOUSSE_16",
  "name": "Thảm MT MOUSSE (1.6m × 2.3m)",
  "type": "ART",
  "unit": "tấm",
  "wpu": 8.3
 },
 {
  "id": "ART_MOUSSE_20",
  "name": "Thảm MT MOUSSE (2m × 3m)",
  "type": "ART",
  "unit": "tấm",
  "wpu": 13.6
 },
 {
  "id": "ART_NATURAL_16",
  "name": "Thảm MT NATURAL (1.6m × 2.3m)",
  "type": "ART",
  "unit": "tấm",
  "wpu": 7.0
 },
 {
  "id": "ART_NATURAL_20",
  "name": "Thảm MT NATURAL (2m × 3m)",
  "type": "ART",
  "unit": "tấm",
  "wpu": 11.4
 },
 {
  "id": "ART_SILENT_16",
  "name": "Thảm MT SILENT (1.6m × 2.3m)",
  "type": "ART",
  "unit": "tấm",
  "wpu": 8.3
 },
 {
  "id": "ART_SILENT_20",
  "name": "Thảm MT SILENT (2m × 3m)",
  "type": "ART",
  "unit": "tấm",
  "wpu": 13.6
 },
 {
  "id": "ACC_UL5",
  "name": "Underlay 5mm",
  "type": "ACCESSORY",
  "unit": "m²",
  "wpu": 0.55
 },
 {
  "id": "ACC_UL8",
  "name": "Underlay 8mm",
  "type": "ACCESSORY",
  "unit": "m²",
  "wpu": 0.88
 },
 {
  "id": "ACC_UL10",
  "name": "Underlay 10mm",
  "type": "ACCESSORY",
  "unit": "m²",
  "wpu": 1.1
 },
 {
  "id": "ACC_KICH",
  "name": "Kích thảm",
  "type": "ACCESSORY",
  "unit": "cái",
  "wpu": 5.0
 },
 {
  "id": "ACC_CONLAN",
  "name": "Con lăn 15cm",
  "type": "ACCESSORY",
  "unit": "cái",
  "wpu": 1.0
 },
 {
  "id": "ACC_LUOIRANG",
  "name": "Lưỡi răng kích (hộp 3 cái)",
  "type": "ACCESSORY",
  "unit": "hộp",
  "wpu": 0.5
 },
 {
  "id": "ACC_BANLA",
  "name": "Bàn là băng keo",
  "type": "ACCESSORY",
  "unit": "cái",
  "wpu": 2.0
 },
 {
  "id": "ACC_BANGKEO",
  "name": "Băng keo (cuộn 20m)",
  "type": "ACCESSORY",
  "unit": "cuộn",
  "wpu": 0.5
 },
 {
  "id": "ACC_NEPDINH",
  "name": "Nẹp đinh (hộp 84md)",
  "type": "ACCESSORY",
  "unit": "hộp",
  "wpu": 10.0
 }
];

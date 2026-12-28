// Logic tính giá, chọn xe, hỗ trợ ship: PORT NGUYÊN VĂN từ "Ông Goma đại lý" (bản 24/12/2026), chỉ nhánh HCM.
// Hàm thuần: không đụng mạng, không đọc biến toàn cục. Giá được truyền vào qua Prices (lấy từ secret).
import type { Prod } from './products';
import { congVat } from './vat.ts';

export interface Prices { bac: Record<string, number[]>; one: Record<string, number> }
export interface CartItem { product: Prod; quantity: number; price: number; manual?: boolean }

export const VEHICLES = {
  MOTORBIKE: { label: 'Xe máy', maxShip: 150000, ppk: 7500 },
  VAN_500: { label: 'Xe Van 500kg', maxShip: 300000, ppk: 15000 },
  VAN_1000: { label: 'Xe Van 1000kg', maxShip: 400000, ppk: 20000 },
  TRUCK_2T: { label: 'Xe Tải 2 Tấn', maxShip: 600000, ppk: 30000 },
} as const;
export type VKey = keyof typeof VEHICLES;
export const LOAI_XE: Record<VKey, string> = { MOTORBIKE: 'Xe Máy', VAN_500: 'Van Nhỏ', VAN_1000: 'Van Lớn', TRUCK_2T: 'Xe Tải' };

export const dongHang = (id: string) => (id === 'RAINBOW_C100' || id === 'RAINBOW_C200' ? 'RAINBOW_C' : id);
export const bacGia = (m2: number) => (m2 < 20 ? 0 : m2 <= 100 ? 1 : m2 <= 200 ? 2 : m2 < 300 ? 3 : m2 < 500 ? 4 : m2 < 700 ? 5 : m2 < 900 ? 6 : 7);

/** Giá đại lý (đ/m², chưa VAT) theo tổng m² cùng dòng trong đơn. 0 = chưa có giá, báo liên hệ. */
export function giaDaiLy(p: Prod, m2Dong: number, prices: Prices): number {
  const t = prices.bac[dongHang(p.id)];
  if (t) return t[bacGia(m2Dong)] ?? 0;
  return prices.one[p.id] ?? 0;
}

export function tinhLaiGia(arr: CartItem[], prices: Prices) {
  const tong: Record<string, number> = {};
  for (const i of arr) { const k = dongHang(i.product.id); tong[k] = (tong[k] || 0) + i.quantity; }
  for (const i of arr) if (!i.manual) i.price = giaDaiLy(i.product, tong[dongHang(i.product.id)], prices);
}

export interface DonResult {
  totalM2: number; totalWeight: number; totalValue: number; totalIncVat: number;
  actKey: VKey; capXeMay: string; actLabel: string; freeEligible: boolean; notes: string[];
}

export function tinhDonHang(cart: CartItem[], prices: Prices): DonResult | null {
  if (!cart.length) return null;
  const notes: string[] = [];
  tinhLaiGia(cart, prices);
  let totalWeight = 0, totalValue = 0, totalM2 = 0, hasLargeRoll = false, hasUnderlay = false;
  for (const { product: p, quantity: qty, price } of cart) {
    totalWeight += qty * p.wpu; totalValue += qty * price;
    if (p.unit === 'm²') totalM2 += qty;
    if (p.type === 'ROLL' && p.width && p.width >= 3.66) hasLargeRoll = true;
    if (p.id.startsWith('ACC_UL')) hasUnderlay = true;
  }
  const totalIncVat = congVat(totalValue);

  let moto = true, v500 = true, v1000 = true, totalBoxes = 0, hasThin = false, hasCDia = false, hasOther = false;
  let thinM2 = 0, cdiaM2 = 0, otherM2 = 0, thinMD = 0, cdiaMD = 0, otherMD = 0;
  for (const { product: p, quantity: qty } of cart) {
    const md = qty / (p.width || 4);
    if (p.type === 'TILE' && p.boxSize) totalBoxes += qty / p.boxSize;
    else if (p.type === 'ROLL') {
      if (p.isThin) { hasThin = true; thinM2 += qty; thinMD = Math.max(thinMD, md); }
      else if (p.id.startsWith('RAINBOW_C') || p.id === 'DIAMOND') { hasCDia = true; cdiaM2 += qty; cdiaMD = Math.max(cdiaMD, md); }
      else { hasOther = true; otherM2 += qty; otherMD = Math.max(otherMD, md); }
    }
  }
  let hasSq = false, hasLong = false, sqM2 = 0, longM2 = 0;
  for (const { product: p, quantity: qty } of cart) {
    if (p.type === 'TILE' && p.boxSize) { if (p.boxType === 'square') { hasSq = true; sqM2 += qty; } else { hasLong = true; longM2 += qty; } }
  }
  if (hasSq && sqM2 >= 24) moto = false;
  if (hasLong && longM2 >= 13) moto = false;
  if (totalWeight > 100) moto = false;
  if (totalBoxes > 3.5) moto = false;
  if (hasThin && thinM2 >= 60) moto = false;
  if (hasCDia && cdiaM2 >= 40) moto = false;
  if (hasOther && otherM2 >= 30) moto = false;
  if (hasUnderlay) { moto = false; notes.push('Underlay → mặc định xe Van do kích thước cồng kềnh'); }
  if (totalWeight > 460) v500 = false;
  if (hasThin && (thinM2 > 300 || thinMD >= 22)) v500 = false;
  if (hasCDia && (cdiaM2 > 200 || cdiaMD >= 15)) v500 = false;
  if (hasOther && (otherM2 > 150 || otherMD >= 13)) v500 = false;
  if (totalWeight > 950) v1000 = false;
  if (hasThin && thinMD >= 27.5) v1000 = false;
  if (hasCDia && cdiaMD >= 19.8) v1000 = false;
  if (hasOther && otherMD >= 16.5) v1000 = false;

  let bulky = 0;
  if (hasThin) bulky = Math.max(bulky, thinM2 / 60);
  if (hasCDia) bulky = Math.max(bulky, cdiaM2 / 40);
  if (hasOther) bulky = Math.max(bulky, otherM2 / 30);
  if (hasSq) bulky = Math.max(bulky, sqM2 / 24);
  if (hasLong) bulky = Math.max(bulky, longM2 / 13);
  let capXeMay = 'M';
  if (bulky > 0.55) capXeMay = '2XL'; else if (bulky > 0.30) capXeMay = 'XL'; else if (bulky > 0.10) capXeMay = 'L';

  let actKey: VKey = moto ? 'MOTORBIKE' : v500 ? 'VAN_500' : v1000 ? 'VAN_1000' : 'TRUCK_2T';
  if (hasLargeRoll && false) actKey = 'TRUCK_2T'; // allowFolding luôn true trong bản gốc
  if (totalM2 > 350) { if (actKey !== 'TRUCK_2T') notes.push('Nâng cấp xe tải 2T: diện tích >350m²'); actKey = 'TRUCK_2T'; }
  return {
    totalM2, totalWeight, totalValue, totalIncVat, actKey, capXeMay,
    actLabel: actKey === 'MOTORBIKE' ? `${VEHICLES[actKey].label} ${capXeMay}` : VEHICLES[actKey].label,
    freeEligible: totalIncVat > 3000000, notes,
  };
}

export interface AhamoveData { khoangCach: number; phiGoc: number; phiSauGiam: number }

/** Hỗ trợ + số khách bù, đúng hàm tinhHoTroAhamoveThat() của Ông Goma. */
export function hoTroAhamove(r: DonResult, key: VKey, d: AhamoveData) {
  const maxShip = VEHICLES[key].maxShip;
  const phi20 = d.khoangCach > 0 ? (d.phiSauGiam / d.khoangCach) * 20 : d.phiSauGiam;
  const hoTro = r.freeEligible ? Math.min(r.totalValue * 0.05, maxShip, phi20, d.phiGoc) : 0;
  return { hoTro, khachTra: Math.max(0, d.phiSauGiam - hoTro) };
}

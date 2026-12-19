// Ước tính khối lượng và loại xe cho đơn trong nội thành TP.HCM. Chỉ là gợi ý, kho sẽ chốt xe thực tế.
export type Group = 'rainbow-c' | 'rainbow-866' | 'rainbow-pt' | 'sapphire';
export interface Line { group: Group; m2: number; width: number } // width: khổ cuộn (m), bỏ qua với thảm tấm
export type VehicleKey = 'xe-may' | 'van-500' | 'van-1000' | 'tai-2t';
export const vehicleLabel: Record<VehicleKey, string> = { 'xe-may': 'Xe máy', 'van-500': 'Xe van 500 kg', 'van-1000': 'Xe van 1000 kg', 'tai-2t': 'Xe tải 2 tấn' };

export const KG_PER_M2: Record<Group, number> = { 'rainbow-c': 1.9, 'rainbow-866': 1.4, 'rainbow-pt': 1.65, sapphire: 4.0 };
const BOX_M2 = 6; // thùng thảm tấm
// Ba nhóm cuộn có ngưỡng khác nhau: mỏng (866), dày C, dày khác (PT)
const ROLL_KIND = { 'rainbow-866': 'thin', 'rainbow-c': 'c', 'rainbow-pt': 'other' } as const;
const MOTO_M2 = { thin: 60, c: 40, other: 30 };
const V500 = { thin: { m2: 300, md: 22 }, c: { m2: 200, md: 15 }, other: { m2: 150, md: 13 } };
const V1000_MD = { thin: 27.5, c: 19.8, other: 16.5 };

export type MotoSize = 'M' | 'L' | 'XL' | '2XL';
export interface Estimate { vehicle: VehicleKey; weightKg: number; totalM2: number; longestM: number; notes: string[]; motoSize?: MotoSize; supportByArea: boolean }

// Cấp xe máy theo bảng phân cấp: cận trên (không gồm) của M, L, XL; còn lại là 2XL. Thảm tấm tính theo số tấm (4 tấm/m²).
const SIZE_CUT = { thin: [6, 21, 31], c: [5, 13, 26], other: [6, 11, 16], tile: [25, 36, 49] } as const;
const SIZES: MotoSize[] = ['M', 'L', 'XL', '2XL'];
const sizeRank = (kind: keyof typeof SIZE_CUT, v: number) => { const c = SIZE_CUT[kind]; return v < c[0] ? 0 : v < c[1] ? 1 : v < c[2] ? 2 : 3; };

export function estimate(lines: Line[], canFold: boolean): Estimate | null {
  const ls = lines.filter((l) => l.m2 > 0);
  if (!ls.length) return null;
  const notes: string[] = [];
  let weight = 0, total = 0, boxes = 0, longest = 0, rank = 0;
  const m2By = { thin: 0, c: 0, other: 0 }, mdBy = { thin: 0, c: 0, other: 0 };
  let tileM2 = 0, largeRoll = false;
  for (const l of ls) {
    weight += l.m2 * KG_PER_M2[l.group]; total += l.m2;
    if (l.group === 'sapphire') { boxes += l.m2 / BOX_M2; tileM2 += l.m2; continue; }
    const k = ROLL_KIND[l.group], md = l.m2 / l.width;
    m2By[k] += l.m2; mdBy[k] = Math.max(mdBy[k], md); longest = Math.max(longest, md);
    if (l.width >= 3.66) largeRoll = true;
  }
  let moto = weight <= 100 && boxes <= 3.5;
  if (!canFold && (m2By.thin || m2By.c || m2By.other)) moto = false;
  (['thin', 'c', 'other'] as const).forEach((k) => { if (m2By[k] >= MOTO_M2[k]) moto = false; if (m2By[k] > 0) rank = Math.max(rank, sizeRank(k, m2By[k])); });
  if (tileM2 >= 24) moto = false;
  if (tileM2 > 0) rank = Math.max(rank, sizeRank('tile', tileM2 * 4));
  let v500 = weight <= 460, v1000 = weight <= 950;
  (['thin', 'c', 'other'] as const).forEach((k) => {
    if (m2By[k] > V500[k].m2 || mdBy[k] >= V500[k].md) v500 = false;
    if (mdBy[k] >= V1000_MD[k]) v1000 = false;
  });
  let vehicle: VehicleKey = moto ? 'xe-may' : v500 ? 'van-500' : v1000 ? 'van-1000' : 'tai-2t';
  if (!canFold && largeRoll && vehicle !== 'tai-2t') { vehicle = 'tai-2t'; notes.push('Thảm cuộn khổ lớn không gấp được nên cần xe tải.'); }
  if (total > 350 && vehicle !== 'tai-2t') { vehicle = 'tai-2t'; notes.push('Khối lượng hàng lớn nên cần xe tải.'); }
  const motoSize = vehicle === 'xe-may' ? SIZES[rank] : undefined;
  if (longest > 0) notes.push(`Tấm cuộn dài nhất khoảng ${Math.round(longest * 10) / 10} m.`);
  if (tileM2 > 0) notes.push(`Thảm tấm khoảng ${Math.ceil(boxes - 1e-9)} thùng.`);
  // Điều kiện hỗ trợ phí vận chuyển theo diện tích: từ 20 m². Điều kiện theo giá trị đơn cần báo giá xác nhận nên không tính ở đây.
  return { vehicle, weightKg: Math.round(weight), totalM2: total, longestM: longest, notes, motoSize, supportByArea: total >= 20 };
}

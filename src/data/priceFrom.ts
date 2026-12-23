/**
 * GIÁ BÁN công khai theo mốc số lượng. Đơn vị: đồng/m², chưa VAT.
 *
 * QUY TẮC: file này chạy trên trình duyệt, ai cũng đọc được.
 * Chỉ ghi giá BÁN cho khách. Không ghi bất kỳ số liệu nội bộ nào.
 * Mã không khớp dòng nào ở đây thì trang ghi "liên hệ", KHÔNG suy giá từ dòng khác.
 */
export const RETAIL_LIMIT_M2 = 20;
export const BULK_NOTE = `Đơn từ ${RETAIL_LIMIT_M2} m² vui lòng liên hệ để có giá tốt nhất.`;
export const PRICE_DATE = '23/12/2026';

const KEYS: [RegExp, string][] = [
  [/^c[12]0[1-7]$/, 'rc'],
  [/^866-/, 'r866'],
  [/^pt0[3-8]$/, 'pt'],
  [/^d\d\d$/, 'd'],
  [/^cl-p/, 'sky'],
  [/^rp/, 'rp'],
  [/^(sunset|sea|m19\d\d)/, 'manila'],
  [/^(brw|bod)-/, 'bl'],
  [/^shr-0/, 'shr'],
  [/^c(01|02|05|09|10|11)$/, 'sap'],
  [/^c[1-6]$/, 'melc'],
  [/^x0[1259]$/, 'melx'],
  [/^(dk|forest)-0/, 'dk'],
  [/^kn-0/, 'kn'],
  [/^al-0/, 'al'],
];

// Mỗi mức: [từ số m², đơn giá bán]. Số m² tính trên tổng các mã cùng dòng trong một đơn.
const TIERS: Record<string, [number, number][]> = {
  rc: [[0, 100000], [20, 89000], [100.01, 87000], [200.01, 86000], [300, 85000], [700, 84000], [900, 83000]],
  r866: [[0, 80000], [20, 77000], [100.01, 75000], [200.01, 74000], [300, 73000], [500, 72000], [900, 71000]],
  pt: [[0, 220000], [20, 207000], [100.01, 203000], [200.01, 199000], [500, 198000], [900, 197000]],
  sap: [[0, 194000], [20, 176000], [100.01, 167000], [200.01, 164000], [300, 158000], [500, 157000], [700, 156000], [900, 155000]],
  melc: [[0, 269000], [20, 257000], [100.01, 251000], [200.01, 246000], [300, 241000], [500, 236000], [700, 232000], [900, 227000]],
  melx: [[0, 203000], [20, 180000], [100.01, 173000], [200.01, 170000], [300, 165000], [500, 163000], [700, 162000], [900, 161000]],
  shr: [[0, 210000], [20, 183000], [100.01, 177000], [200.01, 174000], [300, 172000], [500, 170000], [700, 168000], [900, 165000]],
  d: [[0, 188000]],
  sky: [[0, 257000]],
  rp: [[0, 325000]],
  manila: [[0, 307000]],
  bl: [[0, 323000]],
  dk: [[0, 248000]],
  kn: [[0, 363000]],
  al: [[0, 360000]],
};

export const priceKey = (slug: string): string | null => KEYS.find(([re]) => re.test(slug))?.[1] ?? null;

export const retailPriceOf = (slug: string): number | null => unitPrice(slug, 0);

export function unitPrice(slug: string, m2: number): number | null {
  const k = priceKey(slug);
  if (!k) return null;
  return [...TIERS[k]].reverse().find(([from]) => m2 >= from)?.[1] ?? TIERS[k][0][1];
}

export const money = (n: number) => Math.round(n).toLocaleString('vi-VN');

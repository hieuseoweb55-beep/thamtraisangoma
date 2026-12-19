/**
 * GIÁ HIỂN THỊ CÔNG KHAI (giá báo cho khách).
 *
 * QUY TẮC: file này chạy trên trình duyệt, ai cũng đọc được.
 * KHÔNG ghi giá đại lý, giá sàn, biên lợi nhuận hay chi phí vào đây.
 * Để trống = site hiển thị "Báo giá theo số lượng".
 *
 * Ví dụ khi đã chốt giá báo đầu cho một nhóm (đơn vị: đồng/m²):
 *
 *   'rainbow-866': [
 *     { from: 0,   price: 105000 },
 *     { from: 20,  price: 98000 },
 *     { from: 100, price: 92000 },
 *   ],
 *
 * `from` là số m² tối thiểu để áp mức giá đó (mức lớn nhất thỏa điều kiện sẽ được chọn).
 */
export type PriceTier = { from: number; price: number };

export const publicPrices: Record<string, PriceTier[]> = {};

export function publicPrice(group: string, qtyM2: number): number | null {
  const tiers = publicPrices[group];
  if (!tiers || tiers.length === 0) return null;
  const ok = tiers.filter((t) => qtyM2 >= t.from).sort((a, b) => b.from - a.from);
  return ok.length ? ok[0].price : null;
}

export const hasAnyPublicPrice = (group: string) => (publicPrices[group]?.length ?? 0) > 0;

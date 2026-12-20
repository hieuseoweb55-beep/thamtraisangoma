/**
 * GIÁ "TỪ" HIỂN THỊ CÔNG KHAI, THEO DÒNG THẢM (phương án B). Đơn vị: đồng/m², chưa VAT.
 *
 * QUY TẮC: file này chạy trên trình duyệt, ai cũng đọc được.
 * KHÔNG ghi giá đại lý, giá sàn, biên lợi nhuận, chi phí hay tồn kho vào đây.
 * Chỉ ghi giá BÁN cho khách ở mức thấp nhất của dòng (bậc số lượng lớn nhất đã chốt).
 * Để trống = trang chi tiết hiện "Báo giá theo m² và địa điểm".
 *
 * Ví dụ: 'Shining': 250000,
 * Khóa là tên dòng đúng như trong catalog.json (Shining, Rainbow, JD-CPT, Art Rug, Melody, Manila, ...).
 */
export const fromPrices: Record<string, number> = {};

export const fromPriceOf = (line: string): number | null => fromPrices[line] ?? null;

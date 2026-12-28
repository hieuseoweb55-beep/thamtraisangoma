// Mức VAT theo ngày, giờ Việt Nam. NƠI DUY NHẤT khai báo VAT của phần báo giá.
// 8% theo Nghị quyết 204/2025/QH15 đến hết 31/12/2026, từ 1/1/2027 về 10%.
// Nếu Nhà nước gia hạn mức 8%: chỉ cần dời VAT_10_TU sang ngày đầu tiên tính 10%.
export const VAT_10_TU = '2027-01-01';

/** Phần trăm VAT áp dụng tại một thời điểm (ms). Gọi lúc xử lý yêu cầu, không gọi khi nạp module. */
export const vatPct = (now: number = Date.now()): number => (now >= Date.parse(`${VAT_10_TU}T00:00:00+07:00`) ? 10 : 8);

/** Tiền gồm VAT, chưa làm tròn. */
export const congVat = (tien: number, pct: number = vatPct()): number => (tien * (100 + pct)) / 100;

/** Mức VAT của đơn đã lưu, suy từ số tiền đã chốt để đơn cũ luôn hiện đúng mức lúc lập. */
export const vatPctDaLuu = (tienHang: number, tienHangVat: number): number => (tienHang > 0 ? Math.round((tienHangVat / tienHang - 1) * 100) : 0);

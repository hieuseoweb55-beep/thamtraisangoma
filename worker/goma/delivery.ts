// Ước tính giờ giao theo tri thức của anh Hiếu (25/12/2026): xe máy 4 phút/km, van 6 phút/km, xe tải 7 phút/km.
// Xe máy và van chạy được từ 7:00. Xe tải vào nội thành chỉ được chạy 9:00-16:00 và 20:00-6:00, nên sáng chỉ bắt đầu từ 9:00.
// Chỉ tính thời gian đi đường từ lúc xe xuất kho; chưa gồm cắt hàng, xếp xe, kẹt xe bất thường.
export type XeKey = 'MOTORBIKE' | 'VAN_500' | 'VAN_1000' | 'TRUCK_2T';

export const PHUT_MOI_KM: Record<XeKey, number> = { MOTORBIKE: 4, VAN_500: 6, VAN_1000: 6, TRUCK_2T: 7 };
const SOM_NHAT: Record<XeKey, number> = { MOTORBIKE: 7 * 60, VAN_500: 7 * 60, VAN_1000: 7 * 60, TRUCK_2T: 9 * 60 };
// Khung được chạy trong ngày (phút từ 0h). Xe tải: 0-6h, 9-16h, 20-24h.
const KHUNG_TAI: [number, number][] = [[0, 360], [540, 960], [1200, 1440]];

export const toMin = (hhmm: unknown): number | null => {
  const m = String(hhmm ?? '').trim().match(/^(\d{1,2})[:h](\d{2})?$/i);
  if (!m) return null;
  const h = Number(m[1]), mi = Number(m[2] ?? 0);
  return h <= 23 && mi <= 59 ? h * 60 + mi : null;
};
export const hhmm = (t: number) => { const d = Math.floor(t / 1440); const x = Math.round(t) - d * 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}${d > 0 ? ' (hôm sau)' : ''}`; };

// Mô phỏng chạy: xe tải dừng lại khi vào giờ cấm và đi tiếp khi hết cấm.
export function denLuc(xe: XeKey, start: number, phutDi: number): number {
  if (xe !== 'TRUCK_2T') return start + phutDi;
  let t = start, left = phutDi;
  for (let guard = 0; guard < 40 && left > 0; guard++) {
    const day = Math.floor(t / 1440), tod = t - day * 1440;
    const w = KHUNG_TAI.find(([a, b]) => tod >= a && tod < b);
    if (!w) { const next = KHUNG_TAI.find(([a]) => a > tod); t = next ? day * 1440 + next[0] : (day + 1) * 1440; continue; }
    const room = w[1] - tod;
    if (left <= room) return t + left;
    left -= room; t += room;
  }
  return t + left;
}

export const PHUT_CAT_HANG = 30; // sau khi cọc được xác nhận, kho cắt hàng 30 phút rồi xe mới xuất
export const PHUT_KE_TOAN = 30; // dư giả cho tiền chưa kịp về và kế toán kiểm tra (con số tạm, anh Hiếu chỉnh)
const PHUT_TRUOC_XUAT = PHUT_CAT_HANG + PHUT_KE_TOAN;

export function uocGioGiao(xe: XeKey, km: number, gioXuat?: unknown, gioKhachCan?: unknown, gioCocXong?: unknown) {
  if (!(km > 0) || km > 300) return { loi: 'Khoảng cách chưa đúng.' };
  const phutDi = Math.round(km * PHUT_MOI_KM[xe]);
  const som = SOM_NHAT[xe];
  let xuat = toMin(gioXuat);
  const coc = toMin(gioCocXong);
  if (coc !== null && (xuat === null || xuat < coc + PHUT_TRUOC_XUAT)) xuat = coc + PHUT_TRUOC_XUAT;
  if (xuat === null || xuat < som) xuat = som;
  const den = denLuc(xe, xuat, phutDi);
  const out: Record<string, unknown> = {
    phut_di_duong: phutDi, xuat_kho_luc: hhmm(xuat), den_noi_luc: hhmm(den),
    ghi_chu: 'Ước tính, chỉ tính thời gian đi đường từ lúc xe xuất kho. Đã tính dư giả 30 phút cho kế toán kiểm tra tiền và 30 phút cắt hàng sau khi khách chuyển cọc (nếu có giờ chuyển). Chưa gồm kẹt xe. Không hứa chắc giờ giao, tư vấn viên xác nhận lịch giao sau khi nhận cọc.',
  };
  if (xe === 'TRUCK_2T') out.luu_y_tai = 'Xe tải vào nội thành chỉ chạy 9:00-16:00 và 20:00-6:00, nên sáng chỉ xuất phát từ 9:00. Đang cấm giờ thì xe dừng chờ hết cấm.';
  const can = toMin(gioKhachCan);
  if (can !== null) {
    out.kip_gio_khach_can = den <= can;
    if (den > can) out.goi_y = `Xe đến sớm nhất ${hhmm(den)}, chưa kịp ${hhmm(can)}. Đề nghị khách nhận muộn hơn hoặc đổi loại xe nếu hàng cho phép.`;
    else { let late = xuat; for (let t = xuat; t <= can; t++) { if (denLuc(xe, t, phutDi) <= can) late = t; } out.xuat_kho_muon_nhat_de_kip = hhmm(late); out.khach_coc_xong_muon_nhat = hhmm(late - PHUT_TRUOC_XUAT); }
  }
  return out;
}

import type { D1Like } from "../hub/db.ts";
// Công cụ cho trợ lý: port từ tab Trợ lý của "Ông Goma đại lý". Mọi con số đều do hàm thuần tính, model chỉ hiểu lời khách.
import { PRODUCTS, type Prod } from './products.ts';
import { uocGioGiao, type XeKey } from './delivery.ts';
import { tinhDonHang, hoTroAhamove, giaDaiLy, dongHang, bacGia, LOAI_XE, type CartItem, type Prices } from './calc.ts';
import { congVat, vatPct } from './vat.ts';
import { searchKb, thongSoMa, timHangTheoTieuChi, noDau as boDau } from './kb.ts';
import { loadVision, type VisionRow } from './vision.ts';

export interface ToolEnv {
  PRICES_JSON?: string; GAS_SHIP_URL?: string; GAS_STOCK_URL?: string; GAS_IMG_URL?: string;
  TELEGRAM_BOT_TOKEN?: string; TELEGRAM_CHAT_ID?: string;
  DB?: D1Like; ADMIN_TOKEN?: string;
  ALLOWED_ORIGIN?: string;
  BANK_ACCOUNTS?: string; // Secret, mỗi dòng: Ngân hàng|Số tài khoản|Tên chủ tài khoản. Không để trong repo.
}
export interface ToolCtx { env: ToolEnv; images: string[]; codes?: string[]; leadSent: boolean; orderSent?: boolean; donMoi?: Record<string, unknown>; thu?: boolean; events: { kind: 'quyet' | 'ai'; title: string; detail?: string }[]; contact?: { name?: string; phone?: string } }

export const chuanHoaMa = (s: unknown) => String(s ?? '').toUpperCase().replace(/[\s\-_]/g, '');
const fmt = (n: number) => Math.round(n).toLocaleString('vi-VN') + 'đ';

export function parsePrices(raw?: string): Prices | null {
  try {
    const p = JSON.parse(raw || '');
    if (p && typeof p === 'object' && p.bac && p.one) return p as Prices;
  } catch { /* thiếu hoặc hỏng secret */ }
  return null;
}

/** Mã nằm trong dải số của dòng hàng nhưng không có thật: Rainbow PT 03-08 không có PT07. */
const KHONG_CO = /PT0?7$/;

/** Tìm sản phẩm theo mã khách gõ (khớp đúng, theo tiền tố, theo dải số trong tên). */
export function timSanPham(maNhap: unknown): Prod | null {
  const u = String(maNhap ?? '').toUpperCase().replace(/[\s_]/g, '');
  const tienTo = ([[/^CL-?P/, 'SKY_CLP'], [/^866/, 'RAINBOW_866'], [/^SHR/, 'THAISILK_SHR'], [/^(SUNSET|SEA|M19)/, 'MANILA'], [/^RP\d/, 'WILTON'], [/^FOREST/, 'MELODY_FOREST']] as [RegExp, string][]).find((x) => x[0].test(u));
  if (tienTo) return PRODUCTS.find((p) => p.id === tienTo[1]) ?? null;
  const ma = chuanHoaMa(maNhap);
  if (!ma || KHONG_CO.test(ma)) return null;
  let p = PRODUCTS.find((x) => chuanHoaMa(x.id) === ma);
  if (p) return p;
  p = PRODUCTS.find((x) => chuanHoaMa(x.name).includes(ma));
  if (p) return p;
  const so = String(maNhap).trim().toUpperCase().match(/\d+/);
  if (so) {
    const can = parseInt(so[0], 10);
    const tuGoc = String(maNhap).toUpperCase().replace(/[\d\s\-_]/g, '').trim();
    for (const prod of PRODUCTS) {
      for (const m of prod.name.matchAll(/([A-Za-zÀ-ỹ]*)(\d+)\s*[-–]\s*([A-Za-zÀ-ỹ]*)(\d+)/g)) {
        const a = parseInt(m[2], 10), b = parseInt(m[4], 10);
        const tt = (m[1] || m[3] || '').toUpperCase();
        if (can >= a && can <= b && (!tuGoc || tt === tuGoc || prod.id.toUpperCase().includes(tuGoc))) return prod;
      }
    }
  }
  return null;
}

type Args = Record<string, unknown>;
const num = (v: unknown) => (typeof v === 'number' && isFinite(v) ? v : typeof v === 'string' && isFinite(Number(v)) && v.trim() !== '' ? Number(v) : NaN);

// ---- bước 1+2: giá, xe, khối lượng ----
export function tinhDon(args: Args, prices: Prices) {
  const ds = Array.isArray(args.danh_sach_hang) ? (args.danh_sach_hang as Args[]).slice(0, 12) : [];
  const items: CartItem[] = [];
  for (const d of ds) {
    const p = timSanPham(d.ma_hang);
    const m2 = num(d.m2);
    if (!p) return { loi: `Không tìm thấy mã hàng "${String(d.ma_hang).slice(0, 30)}" trong danh mục.` };
    if (!(m2 > 0) || m2 > 100000) return { loi: `Thiếu hoặc sai số lượng của mã "${p.name}". Hỏi lại khách.` };
    const ex = items.find((i) => i.product.id === p.id);
    if (ex) ex.quantity += m2; else items.push({ product: p, quantity: m2, price: 0 });
  }
  if (!items.length) return { loi: 'Chưa có mã hàng nào để tính.' };
  // giá theo bậc tính trên tổng m² cùng dòng
  const tong: Record<string, number> = {};
  for (const i of items) tong[dongHang(i.product.id)] = (tong[dongHang(i.product.id)] || 0) + i.quantity;
  for (const i of items) i.price = giaDaiLy(i.product, tong[dongHang(i.product.id)], prices);
  const chuaGia = items.filter((i) => !i.price).map((i) => i.product.name);
  if (chuaGia.length) return { loi: 'Chưa có giá bán cho: ' + chuaGia.join(', ') + '. Mã này báo liên hệ, tuyệt đối không tự đặt giá.' };
  return { items };
}

// Cọc theo chính sách trong kho kiến thức, tính trên tiền hàng GỒM VAT, không gồm cước. Làm tròn lên nghìn.
export function tinhCoc(tienHangCoVat: number) {
  const v = Math.round(tienHangCoVat);
  const lam = (p: number) => Math.ceil((v * p) / 100 / 1000) * 1000;
  if (v > 10_000_000) return { ty_le: '10%', so_tien_coc: lam(10) };
  if (v > 5_000_000) return { ty_le: '20%', so_tien_coc: lam(20) };
  return { ty_le: '30% hoặc trả hết', so_tien_coc: lam(30), hoac_tra_het: v };
}

const NGUONG_TIEP = [20, 101, 201, 300, 500, 700, 900];
const BAC_NHAN = ['dưới 20 m²', '20 đến 100 m²', '101 đến 200 m²', '201 đến 299 m²', '300 đến 499 m²', '500 đến 699 m²', '700 đến 899 m²', 'từ 900 m²'];

/** Câu báo giá viết sẵn bằng code: đơn giá/m², số m², thành tiền, bậc giá và rẻ hơn bao nhiêu so với giá dưới 20 m². Trợ lý chỉ việc đọc lại. */
export function dienGiaiGia(items: CartItem[], prices: Prices): string[] {
  const tong: Record<string, number> = {};
  for (const i of items) tong[dongHang(i.product.id)] = (tong[dongHang(i.product.id)] || 0) + i.quantity;
  return items.map((i) => {
    const dong = dongHang(i.product.id);
    const t = prices.bac[dong];
    const m2 = Math.round(i.quantity * 100) / 100;
    const head = `${i.product.name}: giá ${fmt(i.price)}/m² x ${m2} m² = ${fmt(i.quantity * i.price)} chưa VAT.`;
    if (!t) return `${head} Mã này một giá cho mọi số lượng.`;
    const bac = bacGia(tong[dong]), base = t[0];
    const chung = tong[dong] !== i.quantity ? ` (bậc giá tính theo tổng ${Math.round(tong[dong] * 100) / 100} m² cùng dòng trong đơn)` : '';
    let out = head;
    if (bac > 0 && base > i.price) out += ` Đơn nằm trong khoảng ${BAC_NHAN[bac]}${chung} nên được giá ${fmt(i.price)}/m², rẻ hơn ${fmt(base - i.price)}/m² so với giá dưới 20 m² (${fmt(base)}/m²), tiết kiệm ${fmt((base - i.price) * i.quantity)} cho ${m2} m².`;
    else if (bac === 0 && t[1] > 0 && t[1] < base) out += ' Đây là giá cho đơn dưới 20 m².';
    const nx = t[bac + 1], need = NGUONG_TIEP[bac];
    if (nx > 0 && nx < i.price && need) out += ` Nếu lấy từ ${need} m² trở lên${tong[dong] < need ? ` (thêm ${Math.round((need - tong[dong]) * 100) / 100} m² nữa)` : ''} thì giá còn ${fmt(nx)}/m², rẻ hơn ${fmt(i.price - nx)}/m² nữa.`;
    return out;
  });
}

export async function toolTinhGiaShip(args: Args, ctx: ToolCtx) {
  const prices = parsePrices(ctx.env.PRICES_JSON);
  if (!prices) return { loi: 'Hệ thống giá chưa sẵn sàng. Nói khách em kiểm tra rồi báo lại.' };
  const r0 = tinhDon(args, prices);
  if ('loi' in r0) return r0;
  const { items } = r0;
  const giaNiemYet = items.reduce((s, i) => s + i.quantity * i.price, 0);
  const chiTiet = items.map((i) => `${i.quantity} m² ${i.product.name} = ${fmt(i.quantity * i.price)}`);
  const ghiDe = num(args.tong_bill_ghi_de);
  const coGhiDe = ghiDe > 0;
  if (!coGhiDe && args.xac_nhan_gia_niem_yet !== true) {
    return {
      can_xac_nhan_gia: true, chi_tiet: chiTiet, dien_giai: dienGiaiGia(items, prices), gia_chua_vat: Math.round(giaNiemYet),
      huong_dan: 'Đọc lại đúng dien_giai cho khách (đơn giá/m², số m², thành tiền, bậc giá và rẻ hơn bao nhiêu), nói thêm tổng gia_chua_vat nếu có nhiều mã, rồi hỏi khách có đồng ý giá này không rồi mới tính xe và ship. Khách đồng ý thì gọi lại với xac_nhan_gia_niem_yet=true.',
    };
  }
  const tongBill = coGhiDe ? ghiDe : giaNiemYet;
  const tiLe = giaNiemYet > 0 ? tongBill / giaNiemYet : 1;
  const r = tinhDonHang(items.map((i) => ({ ...i, price: i.price * tiLe, manual: true })), prices);
  if (!r) return { loi: 'Không tính được đơn.' };
  const out: Record<string, unknown> = {
    dien_giai: dienGiaiGia(items, prices),
    xe: r.actLabel, tong_bill_chua_vat: Math.round(tongBill), tong_bill_co_vat: Math.round(congVat(tongBill)),
    coc: { ...tinhCoc(congVat(tongBill)), cach_tinh: `trên tiền hàng gồm VAT ${vatPct()}%, không gồm ship` },
  };
  const diaChi = typeof args.dia_chi_giao === 'string' ? args.dia_chi_giao.trim().slice(0, 200) : '';
  if (!diaChi) { out.huong_dan = 'Chưa có địa chỉ giao nên chưa tính được ship. Hỏi địa chỉ giao đầy đủ nếu khách cần phí ship.'; return out; }
  if (!ctx.env.GAS_SHIP_URL) { out.huong_dan = 'Chưa gọi được Ahamove. Nói khách em kiểm tra rồi báo lại.'; return out; }
  const loaiXe = LOAI_XE[r.actKey];
  const badAddr = 'Địa chỉ chưa đúng chuẩn. Nhờ khách tìm địa chỉ trên Google Maps rồi chép nguyên văn dán lại. Chỉ gọi lại khi khách xác nhận.';
  try {
    const q = new URLSearchParams({ action: 'checkPhi', loaiXe, tier: loaiXe === 'Xe Máy' ? r.capXeMay || 'M' : '', diaChiGiao: diaChi, callback: 'cb' });
    const res = await fetch(`${ctx.env.GAS_SHIP_URL}?${q}`, { signal: AbortSignal.timeout(20000) });
    const txt = (await res.text()).trim();
    const m = txt.match(/^[\w$.]*\(([\s\S]*)\);?$/);
    const data = JSON.parse(m ? m[1] : txt) as { ok?: boolean; khoangCach?: number; phiGoc?: number; phiSauGiam?: number };
    if (!data.ok || !(Number(data.phiSauGiam) >= 0)) { out.huong_dan = badAddr; return out; }
    const { khachTra } = hoTroAhamove(r, r.actKey, { khoangCach: Number(data.khoangCach), phiGoc: Number(data.phiGoc), phiSauGiam: Number(data.phiSauGiam) });
    out.khoang_cach_km = data.khoangCach;
    out.khach_bu_them = Math.round(khachTra);
    out.huong_dan = 'Chỉ nói số tiền khách bù, số km và loại xe. Không nói mức hỗ trợ, tổng cước hay chính sách tính. Nếu khách_bu_them = 0 thì báo đơn được hỗ trợ ship trọn.';
  } catch { out.huong_dan = badAddr; }
  return out;
}

// ---- tồn kho: chỉ trả tình trạng, không trả số ----
const numVi = (s: unknown) => { const n = Number(String(s ?? '').replace(/\./g, '').replace(/,/g, '.').replace(/[^\d.\-]/g, '')); return isFinite(n) ? n : 0; };
export async function toolTraTon(args: Args, ctx: ToolCtx) {
  if (!ctx.env.GAS_STOCK_URL) return { loi: 'Chưa tra được tồn kho. Nói khách em kiểm tra rồi báo lại.' };
  const ma = chuanHoaMa(args.ma_hang);
  if (ma.length < 2) return { loi: 'Thiếu mã hàng.' };
  let rows: unknown;
  try { rows = await (await fetch(ctx.env.GAS_STOCK_URL, { signal: AbortSignal.timeout(20000) })).json(); } catch { return { loi: 'Chưa tra được tồn kho. Nói khách em kiểm tra rồi báo lại.' }; }
  if (!Array.isArray(rows) || rows.length < 2) return { loi: 'Chưa tra được tồn kho. Nói khách em kiểm tra rồi báo lại.' };
  const head = (rows[0] as unknown[]).map(String);
  const iMa = head.indexOf('Mã hàng tồn kho'), iTon = head.indexOf('Tồn cuối kỳ'), iQc = head.indexOf('Quy cách'), iLoai = head.indexOf('Loại hàng');
  const can = num(args.m2);
  const hit = (rows.slice(1) as unknown[][]).filter((r) => { const c = chuanHoaMa(r[iMa]); return c && (c.includes(ma) || ma.includes(c)); }).slice(0, 8);
  if (!hit.length) return { loi: `Không thấy mã "${String(args.ma_hang).slice(0, 30)}" trong kho HCM. Có thể mã chưa đúng. Nói khách em kiểm tra rồi báo lại.` };
  return {
    luu_y: 'Chỉ kho HCM, chưa gồm Hà Nội. Không nói số tồn cụ thể. Thiếu hàng thì nói em kiểm tra đầu Hà Nội rồi báo lại.',
    ket_qua: hit.map((r) => {
      const ton = numVi(r[iTon]);
      const tt = ton <= 0 ? 'het_hang' : can > 0 ? (ton >= can ? 'du_hang' : 'khong_du') : 'con_hang';
      return { ma: String(r[iMa]), loai: iLoai >= 0 ? String(r[iLoai] ?? '') : '', quy_cach: iQc >= 0 ? String(r[iQc] ?? '') : '', tinh_trang: tt };
    }),
  };
}

// ---- thông tin chuyển khoản: đọc từ Secret BANK_ACCOUNTS, AI không tự nhớ hay bịa số tài khoản ----
export function toolChuyenKhoan(ctx: ToolCtx) {
  const dong = String(ctx.env.BANK_ACCOUNTS ?? '').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 5);
  const tk = dong.map((l) => { const [nh, stk, ten] = l.split('|').map((x) => x.trim()); return { ngan_hang: nh, so_tai_khoan: stk, chu_tai_khoan: ten }; }).filter((x) => x.ngan_hang && x.so_tai_khoan);
  if (!tk.length) return { loi: 'Chưa có thông tin chuyển khoản. Nói khách tư vấn viên sẽ gửi mã QR chuyển khoản.' };
  const sdt = String(ctx.contact?.phone ?? '').replace(/\D/g, '');
  return { tai_khoan: tk, noi_dung_chuyen_khoan: sdt ? `COC ${sdt}` : 'COC và số điện thoại của khách', huong_dan: 'Chỉ đọc đúng các tài khoản này, khách chọn một ngân hàng. Dặn khách ghi đúng nội dung chuyển khoản và nhắn lại khi đã chuyển. Không đọc số tài khoản nào khác.' };
}

// ---- giờ giao: tính bằng công thức, không để AI tự nhẩm ----
const XE_TEN: Record<string, XeKey> = { 'xe may': 'MOTORBIKE', 'van nho': 'VAN_500', 'van 500': 'VAN_500', 'van lon': 'VAN_1000', 'van 1000': 'VAN_1000', 'xe tai': 'TRUCK_2T' }; // gồm cả tên xe do tinh_gia_ship trả về
export function toolUocGioGiao(args: Args) {
  const t = String(args.xe ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();
  const k = Object.keys(XE_TEN).find((x) => t.includes(x));
  if (!k) return { loi: 'Loại xe chưa đúng. Dùng đúng loại xe công cụ tinh_gia_ship trả về.' };
  // Giao ngay: coi như khách cọc xong vào đúng lúc này (giờ Việt Nam), kho cắt 30 phút rồi xuất.
  let coc: unknown = args.gio_coc_xong;
  if (args.giao_ngay === true && !coc) { const d = new Date(Date.now() + 7 * 3600e3); coc = `${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}`; }
  return uocGioGiao(XE_TEN[k], num(args.km), args.gio_xuat, args.gio_khach_can, coc);
}

// ---- ảnh: tuyệt đối không đọc cột "giá tiền", cắt mọi con số kiểu giá trong chữ ----
const boGia = (t: unknown) => String(t ?? '').replace(/\d{1,3}([.,]\d{3})+\s*(đ|vnđ|vnd)?(\/m[²2])?|\d+\s*k\/m[²2]/gi, '[liên hệ]');
export async function toolTraAnh(args: Args, ctx: ToolCtx) {
  if (!ctx.env.GAS_IMG_URL) return { loi: 'Chưa tra được ảnh.' };
  const ma = chuanHoaMa(args.ma_hang);
  if (ma.length < 2) return { loi: 'Thiếu mã hàng.' };
  let rows: unknown;
  try { rows = await (await fetch(ctx.env.GAS_IMG_URL, { signal: AbortSignal.timeout(20000) })).json(); } catch { return { loi: 'Chưa tra được ảnh.' }; }
  if (!Array.isArray(rows) || rows.length < 2) return { loi: 'Chưa tra được ảnh.' };
  const h = (rows[0] as unknown[]).map((x) => String(x ?? '').toLowerCase().trim());
  const iMa = h.indexOf('mã hàng'), iDac = h.indexOf('đặc điểm nhận dạng'), iLink = h.indexOf('link sản phẩm');
  const iAnh = h.map((x, i) => (/^ảnh \d+$/.test(x) ? i : -1)).filter((i) => i >= 0);
  const hit = (rows.slice(1) as unknown[][]).filter((r) => { const c = chuanHoaMa(r[iMa]); return c && (c.includes(ma) || ma.includes(c)); }).slice(0, 3);
  if (!hit.length) return { loi: `Không thấy ảnh cho mã "${String(args.ma_hang).slice(0, 30)}".` };
  return {
    ket_qua: hit.map((r) => {
      const anh = iAnh.map((i) => String(r[i] ?? '').trim()).filter((u) => /^https:\/\/gomacarpet\.com\//.test(u)).slice(0, 2);
      anh.forEach((u) => { if (ctx.images.length < 4 && !ctx.images.includes(u)) ctx.images.push(u); });
      return { ma: String(r[iMa]), dac_diem: boGia(iDac >= 0 ? r[iDac] : ''), so_anh_da_gui_kem: anh.length };
    }),
    huong_dan: 'Ảnh sẽ hiện kèm câu trả lời. Chỉ mô tả ngắn đặc điểm, không nhắc đường link.',
  };
}

export function toolMoTrangMa(args: Args, ctx: ToolCtx) {
  const ds = (Array.isArray(args.ma_hang) ? args.ma_hang : [args.ma_hang]).map((x) => String(x ?? '').trim().slice(0, 30)).filter((x) => chuanHoaMa(x).length >= 2);
  ctx.codes = ctx.codes ?? [];
  for (const m of ds) if (ctx.codes.length < 3 && !ctx.codes.includes(m)) ctx.codes.push(m);
  return { ok: ds.length > 0, huong_dan: 'Nút "Xem trang mã" đã hiện dưới câu trả lời. Chỉ mời khách bấm nút, không viết đường link.' };
}

export function toolThongSo(args: Args, prices: Prices | null) {
  const p = timSanPham(args.ma_hang);
  const out = thongSoMa(String(args.ma_hang ?? ''), p?.id ?? null);
  if (p && prices) {
    const t = prices.bac[dongHang(p.id)];
    out.gia_ban_chua_vat = t
      ? { don_vi: 'đ/m²', duoi_20: t[0], '20_100': t[1], '101_200': t[2], '201_299': t[3], '300_499': t[4], '500_699': t[5], '700_899': t[6], tu_900: t[7], ghi_chu: 'mốc tính theo tổng m² cùng dòng trong đơn' }
      : prices.one[p.id] ? { don_vi: 'đ/m²', mot_gia: prices.one[p.id] } : 'Liên hệ, chưa có giá';
    if (t) out.dong_hang = p.id;
    if (p.width) out.kho_m = p.width;
  }
  void bacGia;
  return out;
}

/** Giá bán thấp nhất theo mã (đ/m², chưa VAT, bậc dưới 20 m²). 0 = chưa có giá. */
export function giaTuM2(ma: string, prices: Prices | null): number {
  const p = timSanPham(ma);
  if (!p || !prices) return 0;
  return prices.bac[dongHang(p.id)]?.[0] ?? prices.one[p.id] ?? 0;
}

/** Tìm mã theo màu/loại/dòng và giá bán. Màu lấy từ dữ liệu có sẵn và từ kết quả AI đọc ảnh mẫu. Chỉ trả mã có thật trong danh mục. */
export function toolTimHang(args: Args, prices: Prices | null, vision?: Map<string, VisionRow>) {
  const vmau = new Map<string, string>();
  vision?.forEach((v, code) => vmau.set(code.toUpperCase().replace(/[\s_\-]/g, ''), [v.mau, v.mau_phu].filter(Boolean).join(' ')));
  const kieu = boDau(String(args.kieu ?? ''));
  const max = num(args.gia_toi_da);
  let ds = timHangTheoTieuChi({ loai: String(args.loai ?? ''), mau: String(args.mau ?? ''), dong: String(args.dong ?? '') }, vmau)
    .filter((x) => !kieu || ((kieu.includes('tron') && vision?.get(x.ma)?.kieu === 'tron') || (kieu.includes('hoa') && vision?.get(x.ma)?.kieu === 'hoa_van')))
    .map((x) => ({ ma: x.ma, dong: x.dong, loai: x.loai, mau: x.mau, kieu: vision?.get(x.ma)?.kieu === 'tron' ? 'trơn' : vision?.get(x.ma)?.kieu === 'hoa_van' ? 'hoa văn' : null, gia_tu_m2: giaTuM2(x.ma, prices) }));
  if (isFinite(max) && max > 0) ds = ds.filter((x) => x.gia_tu_m2 > 0 && x.gia_tu_m2 <= max);
  if (args.sap_xep === 'gia_tang') ds.sort((a, b) => (a.gia_tu_m2 || 1e12) - (b.gia_tu_m2 || 1e12));
  const tong = ds.length;
  return {
    tong_khop: tong,
    ket_qua: ds.slice(0, 8).map((x) => ({ ...x, gia_tu_m2: x.gia_tu_m2 ? `${fmt(x.gia_tu_m2)}/m² chưa VAT (đơn dưới 20 m², đơn lớn rẻ hơn theo bậc)` : 'liên hệ, chưa có giá' })),
    ghi_chu: tong === 0 ? 'Không có mã khớp trong dữ liệu. Không được tự nghĩ ra mã; nói em kiểm tra rồi báo lại hoặc mời xem mẫu thực.' : 'Chỉ được nêu các mã trong kết quả này. mau=null nghĩa là chưa có dữ liệu màu của mã đó, đừng khẳng định màu, dùng tra_anh để xem hoặc mời xem mẫu.',
  };
}

export async function toolGhiLienHe(args: Args, ctx: ToolCtx, ip: string) {
  const phone = String(args.sdt ?? '').trim().slice(0, 20);
  if (!/^(0|\+?84)\d{9,10}$/.test(phone.replace(/[\s.\-]/g, ''))) return { loi: 'Số điện thoại chưa đúng, hỏi lại khách.' };
  const chot = args.chot_don === true;
  if (chot ? ctx.orderSent : ctx.leadSent) return { loi: chot ? 'Đã ghi đơn chốt trong cuộc chat này rồi.' : 'Đã ghi liên hệ trong cuộc chat này rồi.' };
  const ten = String(args.ten ?? '').trim().slice(0, 80), ghi = String(args.ghi_chu ?? '').trim().slice(0, 800);
  // Luôn lưu vào bảng việc (D1) nếu có; Telegram chỉ là kênh báo thêm.
  const saved = !!ctx.env.DB;
  if (saved) {
    ctx.contact = { name: ten, phone };
    ctx.events.push({ kind: 'quyet', title: `${chot ? 'KHÁCH CHỐT ĐƠN, cần gọi báo cọc và xác nhận lịch giao' : 'Khách để lại SĐT'} ${phone}${ten ? ' (' + ten + ')' : ''}`, detail: ghi });
  }
  let sent = false;
  if (!ctx.thu && ctx.env.TELEGRAM_BOT_TOKEN && ctx.env.TELEGRAM_CHAT_ID) {
    const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const msg = [(chot ? '🛒 <b>KHÁCH CHỐT ĐƠN qua trợ lý AI, cần gọi xác nhận</b>' : '💬 <b>Khách để lại liên hệ qua trợ lý AI</b>'), ten ? `Khách: <b>${esc(ten)}</b>` : '', `SĐT: ${esc(phone)}`, '', esc(ghi), `<i>IP ${esc(ip)}</i>`].filter(Boolean).join('\n');
    const tg = await fetch(`https://api.telegram.org/bot${ctx.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: ctx.env.TELEGRAM_CHAT_ID, text: msg, parse_mode: 'HTML', disable_web_page_preview: true }),
    }).catch(() => null);
    sent = !!tg && tg.ok;
  }
  if (!saved && !sent) return { loi: 'Chưa ghi được. Bảo khách gọi trực tiếp 0995 858 122.' };
  if (chot) ctx.orderSent = true; else ctx.leadSent = true;
  return { ok: true };
}

export async function runTool(name: string, args: Args, ctx: ToolCtx, ip: string): Promise<unknown> {
  switch (name) {
    case 'tinh_gia_ship': {
      const r = (await toolTinhGiaShip(args, ctx)) as Record<string, unknown>;
      if (typeof r.tong_bill_chua_vat === 'number') {
        const list = Array.isArray(args.danh_sach_hang) ? (args.danh_sach_hang as Args[]).slice(0, 6).map((d) => `${String(d.m2)} m² ${String(d.ma_hang).slice(0, 20)}`).join(', ') : '';
        ctx.events.push({ kind: 'ai', title: `AI báo giá ${fmt(r.tong_bill_chua_vat)} chưa VAT`, detail: `${list}. Xe: ${String(r.xe)}.${typeof r.khach_bu_them === 'number' ? ' Khách bù ship ' + fmt(r.khach_bu_them) + ' (' + String(r.khoang_cach_km) + ' km).' : ''}` });
      }
      return r;
    }
    case 'tra_thong_so': return toolThongSo(args, parsePrices(ctx.env.PRICES_JSON));
    case 'tra_ton_kho': return toolTraTon(args, ctx);
    case 'uoc_gio_giao': return toolUocGioGiao(args);
    case 'thong_tin_chuyen_khoan': return toolChuyenKhoan(ctx);
    case 'tra_anh': return toolTraAnh(args, ctx);
    case 'mo_trang_ma': return toolMoTrangMa(args, ctx);
    case 'tim_hang': return toolTimHang(args, parsePrices(ctx.env.PRICES_JSON), await loadVision(ctx.env.DB));
    case 'tra_kien_thuc': return { ket_qua: searchKb(String(args.cau_hoi ?? '')) };
    case 'ghi_lien_he': return toolGhiLienHe(args, ctx, ip);
    case 'gui_bang_gia': return (await import('./order.ts')).toolGuiBangGia(args, ctx);
    case 'tao_don': return (await import('./order.ts')).toolTaoDon(args, ctx, ip);
    default: return { loi: 'Công cụ không tồn tại.' };
  }
}

const S = { type: 'string' }, N = { type: 'number' };
export const TOOL_DECLS = [
  { name: 'tinh_gia_ship', description: 'Tính tiền hàng theo bậc giá, chọn xe, và (khi có địa chỉ) gọi Ahamove lấy số tiền khách bù ship. Lần đầu chỉ trả giá để xác nhận với khách.',
    parameters: { type: 'object', properties: { danh_sach_hang: { type: 'array', items: { type: 'object', properties: { ma_hang: S, m2: N }, required: ['ma_hang', 'm2'] } }, dia_chi_giao: S, xac_nhan_gia_niem_yet: { type: 'boolean' }, tong_bill_ghi_de: N }, required: ['danh_sach_hang'] } },
  { name: 'tra_thong_so', description: 'Thông số, quy cách đóng gói và giá bán (đ/m², chưa VAT) của một mã hàng.', parameters: { type: 'object', properties: { ma_hang: S }, required: ['ma_hang'] } },
  { name: 'tra_ton_kho', description: 'Tình trạng còn hàng kho HCM của một mã (không có số tồn). Truyền m2 nếu khách nói cần bao nhiêu.', parameters: { type: 'object', properties: { ma_hang: S, m2: N }, required: ['ma_hang'] } },
  { name: 'uoc_gio_giao', description: 'Ước tính giờ xe đến nơi và khách có kịp giờ nhận không. xe và km lấy từ tinh_gia_ship. gio_khach_can dạng HH:MM nếu khách nói muốn nhận lúc nào. Khách yêu cầu giao ngay: giao_ngay=true. Đơn hẹn giờ (mai giao, chiều giao): sau khi khách chuyển cọc cần dư 30 phút cho kế toán kiểm tra tiền và 30 phút cắt hàng; kết quả cho biết khách phải chuyển cọc chậm nhất lúc nào (khach_coc_xong_muon_nhat).', parameters: { type: 'object', properties: { xe: S, km: N, gio_xuat: S, gio_khach_can: S, gio_coc_xong: S, giao_ngay: { type: 'boolean' } }, required: ['xe', 'km'] } },
  { name: 'thong_tin_chuyen_khoan', description: 'Số tài khoản để khách chuyển cọc. Chỉ gọi sau khi khách đã đồng ý giá, ship và muốn đặt, và đã gọi ghi_lien_he với chot_don=true.', parameters: { type: 'object', properties: {} } },
  { name: 'tra_anh', description: 'Ảnh và đặc điểm nhận dạng của một mã hàng.', parameters: { type: 'object', properties: { ma_hang: S }, required: ['ma_hang'] } },
  { name: 'mo_trang_ma', description: 'Gắn nút bấm để khách mở trang xem mã hàng (ảnh to, chi tiết) ngay dưới câu trả lời. Gọi khi bạn giới thiệu hoặc gợi ý một mã cụ thể, hoặc khi khách muốn xem mã nào. Tối đa 3 mã mỗi lượt, chỉ mã có thật từ công cụ.', parameters: { type: 'object', properties: { ma_hang: { type: 'array', items: S } }, required: ['ma_hang'] } },
  { name: 'tim_hang', description: 'Tìm mã hàng theo tiêu chí khi khách hỏi chung chung (màu, loại, dòng hàng, giá rẻ). Chỉ trả mã có thật và giá bán. Màu chỉ có dữ liệu cho một số mã. Luôn gọi công cụ này thay vì tự nghĩ ra mã.', parameters: { type: 'object', properties: { loai: { type: 'string', description: 'cuon, tam hoặc trang tri' }, mau: { type: 'string', description: 'ví dụ xám, đỏ, xanh, vàng, nâu, đen' }, dong: { type: 'string', description: 'tên dòng hàng, ví dụ Rainbow, Sapphire' }, kieu: { type: 'string', description: 'tron hoặc hoa van' }, gia_toi_da: N, sap_xep: { type: 'string', description: 'gia_tang để xếp từ rẻ đến đắt' } } } },
  { name: 'tra_kien_thuc', description: 'Tra chính sách và kiến thức bán hàng: cọc, đổi trả, thi công, bộ mẫu, tính mét dài, mốc giá, chống cháy, chọn thảm.', parameters: { type: 'object', properties: { cau_hoi: S }, required: ['cau_hoi'] } },
  { name: 'gui_bang_gia', description: 'Tạo link bảng giá theo số lượng (giá giảm dần khi mua nhiều m²) của dòng hàng chứa một mã, có nút xem và tải về. Gọi khi khách hỏi bảng giá, giá theo số lượng, mua nhiều có rẻ hơn không, hoặc xin file giá để gửi người khác. Chỉ gửi link trả về, không tự viết lại bảng.', parameters: { type: 'object', properties: { ma_hang: S }, required: ['ma_hang'] } },
  { name: 'tao_don', description: 'Tạo đơn thật (chờ cọc) cho đơn có tiền hàng gồm VAT không quá 20 triệu, khi khách đã đồng ý giá và ship và muốn đặt. Code tự tính lại mọi số tiền, không truyền số tiền vào. Trả mã đơn, tổng tiền, tiền cọc, link báo giá và tài khoản chuyển cọc. lich_giao là ngày và khoảng giờ khách muốn nhận (hoặc giao ngay), phải hỏi khách trước. Chỉ gọi một lần mỗi cuộc chat. Đơn lớn hơn 20 triệu thì dùng ghi_lien_he với chot_don=true.', parameters: { type: 'object', properties: { danh_sach_hang: { type: 'array', items: { type: 'object', properties: { ma_hang: S, m2: N }, required: ['ma_hang', 'm2'] } }, dia_chi_giao: S, ten: S, sdt: S, lich_giao: S }, required: ['danh_sach_hang', 'dia_chi_giao', 'sdt', 'lich_giao'] } },
  { name: 'ghi_lien_he', description: 'Ghi tên và số điện thoại khách để bên bán liên hệ lại (gửi mẫu, giữ hàng, đơn lớn). Chỉ gọi khi khách đã cho số. Khi khách đã đồng ý giá và ship và muốn đặt, gọi thêm một lần với chot_don=true, ghi_chu ghi đủ mã, m², tiền hàng, địa chỉ, ship khách bù.', parameters: { type: 'object', properties: { ten: S, sdt: S, ghi_chu: S, chot_don: { type: 'boolean' } }, required: ['sdt', 'ghi_chu'] } },
];

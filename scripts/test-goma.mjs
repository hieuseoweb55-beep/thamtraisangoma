// Kiểm thử phần trợ lý đại lý (port Ông Goma). Chạy: node --experimental-strip-types scripts/test-goma.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { uocGioGiao } from '../worker/goma/delivery.ts';
import { toolTaoDon, baoGiaResponse, phieuGiaoResponse, anhTheoMa, quyCach, kyBaoGia, maDon } from '../worker/goma/order.ts';
import { tinhCoc, toolChuyenKhoan, toolUocGioGiao, toolGhiLienHe, timSanPham, toolTinhGiaShip, toolTraTon, toolTraAnh, toolThongSo, parsePrices } from '../worker/goma/tools.ts';
import { tinhDonHang, hoTroAhamove, giaDaiLy } from '../worker/goma/calc.ts';
import { searchKb } from '../worker/goma/kb.ts';
import { toolTimHang } from '../worker/goma/tools.ts';
import { runAgent, cleanTurns, providerOf } from '../worker/goma/agent.ts';

// Bảng giá giả (số bịa) chỉ để thử logic; giá thật nằm trong secret PRICES_JSON, không nằm trong repo.
const PRICES = JSON.stringify({ bac: { RAINBOW_C: [100000, 90000, 80000, 70000, 60000, 50000, 40000, 30000], RAINBOW_866: [80000, 70000, 60000, 50000, 40000, 30000, 20000, 10000] }, one: { SHINING_AL: 200000, MELODY_FOREST: 150000 } });
const prices = parsePrices(PRICES);
assert.ok(prices);
const ctx = (extra = {}) => ({ env: { PRICES_JSON: PRICES, GAS_SHIP_URL: 'https://gas.test/ship', GAS_STOCK_URL: 'https://gas.test/stock', GAS_IMG_URL: 'https://gas.test/img', ...extra }, images: [], leadSent: false });

// --- giá theo bậc (số trong Sổ tay) ---
const c201 = timSanPham('c201'); assert.equal(c201.id, 'RAINBOW_C200');
assert.equal(giaDaiLy(c201, 100, prices), 90000); assert.equal(giaDaiLy(c201, 101, prices), 80000); assert.equal(giaDaiLy(c201, 19, prices), 100000); assert.equal(giaDaiLy(c201, 900, prices), 30000);
assert.equal(giaDaiLy(timSanPham('866-01'), 50, prices), 70000);
assert.equal(timSanPham('al01').id, 'SHINING_AL'); assert.equal(timSanPham('CL-P602A').id, 'SKY_CLP'); assert.equal(timSanPham('forest 02').id, 'MELODY_FOREST');
assert.equal(timSanPham('zzz999'), null);

// --- chọn xe ---
let r = tinhDonHang([{ product: timSanPham('c201'), quantity: 10, price: 100000 }], prices); assert.equal(r.actKey, 'MOTORBIKE'); assert.equal(r.freeEligible, false);
r = tinhDonHang([{ product: timSanPham('c201'), quantity: 50, price: 89000, manual: true }], prices); assert.equal(r.actKey, 'VAN_500'); assert.equal(r.freeEligible, true);
r = tinhDonHang([{ product: timSanPham('c201'), quantity: 400, price: 85000, manual: true }], prices); assert.equal(r.actKey, 'TRUCK_2T');
// --- hỗ trợ ship: đơn 300 m² giá ~ lớn, cách 26,7 km, xe tải: khách bù = cước sau giảm - hỗ trợ (min 5%, trần, cước 20 km, cước gốc) ---
const big = tinhDonHang([{ product: timSanPham('c201'), quantity: 300, price: 85000, manual: true }], prices);
const h = hoTroAhamove(big, big.actKey, { khoangCach: 26.7, phiGoc: 900000, phiSauGiam: 874000 });
assert.ok(h.khachTra > 0 && h.hoTro <= 600000);
const free = hoTroAhamove(tinhDonHang([{ product: timSanPham('c201'), quantity: 5, price: 100000, manual: true }], prices), 'MOTORBIKE', { khoangCach: 5, phiGoc: 50000, phiSauGiam: 40000 });
assert.equal(free.hoTro, 0); assert.equal(free.khachTra, 40000);

// --- tool tinh_gia_ship ---
const mock = (map) => { globalThis.fetch = async (url, init) => { const u = String(url); for (const k of Object.keys(map)) if (u.includes(k)) return new Response(typeof map[k] === 'string' ? map[k] : JSON.stringify(map[k]), { status: 200 }); return new Response('{}', { status: 200 }); }; };
let out = await toolTinhGiaShip({ danh_sach_hang: [{ ma_hang: 'C201', m2: 100 }] }, ctx());
assert.equal(out.can_xac_nhan_gia, true); assert.equal(out.gia_chua_vat, 9000000);
out = await toolTinhGiaShip({ danh_sach_hang: [{ ma_hang: 'C201', m2: 101 }], xac_nhan_gia_niem_yet: true }, ctx());
assert.equal(out.tong_bill_chua_vat, 8080000); assert.ok(!('khach_bu_them' in out));
mock({ 'gas.test/ship': 'cb({"ok":true,"khoangCach":26.7,"phiGoc":300000,"phiSauGiam":280000})' });
out = await toolTinhGiaShip({ danh_sach_hang: [{ ma_hang: 'C201', m2: 100 }], xac_nhan_gia_niem_yet: true, dia_chi_giao: '1 Nguyễn Huệ, Q1' }, ctx());
assert.equal(typeof out.khach_bu_them, 'number'); assert.equal(out.khoang_cach_km, 26.7);
for (const k of ['cong_ty_ho_tro', 'phi_ahamove_goc']) assert.ok(!(k in out), 'không lộ ' + k);
mock({ 'gas.test/ship': '{"ok":false,"error":"x"}' });
out = await toolTinhGiaShip({ danh_sach_hang: [{ ma_hang: 'C201', m2: 100 }], xac_nhan_gia_niem_yet: true, dia_chi_giao: 'abc' }, ctx());
assert.match(out.huong_dan, /Google Maps/);
out = await toolTinhGiaShip({ danh_sach_hang: [{ ma_hang: 'ART_MS_16', m2: 10 }] }, ctx()); assert.match(out.loi, /liên hệ/);
out = await toolTinhGiaShip({ danh_sach_hang: [{ ma_hang: 'C201', m2: -1 }] }, ctx()); assert.ok(out.loi);
out = await toolTinhGiaShip({ danh_sach_hang: [{ ma_hang: 'C201', m2: 5 }] }, { ...ctx(), env: {} }); assert.match(out.loi, /chưa sẵn sàng/);

// --- tồn kho: không lộ số ---
mock({ 'gas.test/stock': [['Mã hàng tồn kho', 'Đơn vị tính', 'Tồn cuối kỳ', 'Loại hàng', 'Quy cách'], ['C201', 'm²', '1.234,5', 'Cuộn', '4m'], ['C202', 'm²', '0', 'Cuộn', '4m']] });
out = await toolTraTon({ ma_hang: 'C201', m2: 100 }, ctx()); assert.equal(out.ket_qua[0].tinh_trang, 'du_hang'); assert.ok(!JSON.stringify(out).includes('1234'));
out = await toolTraTon({ ma_hang: 'C201', m2: 5000 }, ctx()); assert.equal(out.ket_qua[0].tinh_trang, 'khong_du');
out = await toolTraTon({ ma_hang: 'C202' }, ctx()); assert.equal(out.ket_qua[0].tinh_trang, 'het_hang');
// --- ảnh: cột giá không bao giờ ra ---
mock({ 'gas.test/img': [['Mã hàng', 'Thông tin hàng', 'Giá tiền', 'Đặc điểm nhận dạng', 'Link sản phẩm', 'Ảnh 1', 'Ảnh 2'], ['C201', 'x', '99.000', 'Màu đỏ, giá 99.000đ/m² nè', 'https://gomacarpet.com/p', 'https://gomacarpet.com/a.jpg', 'https://evil.test/b.jpg']] });
const cx = ctx(); out = await toolTraAnh({ ma_hang: 'C201' }, cx);
assert.ok(!JSON.stringify(out).includes('99.000') && !JSON.stringify(out).includes('99000')); assert.deepEqual(cx.images, ['https://gomacarpet.com/a.jpg']);

// --- tạo đơn tự động: số tiền do code tính, trần 20 triệu ---
{
  const rows = [];
  const db = { prepare: (sql) => ({ bind: (...v) => ({ run: async () => { if (/INSERT INTO orders/.test(sql)) rows.push(v); return {}; }, first: async () => (/FROM orders/.test(sql) ? { code: rows[0]?.[0], created_at: rows[0]?.[1], customer_name: rows[0]?.[3], phone: rows[0]?.[4], address: rows[0]?.[5], lines: rows[0]?.[6], tien_hang: rows[0]?.[7], tien_hang_vat: rows[0]?.[8], coc: rows[0]?.[9], ship_khach: rows[0]?.[10], km: rows[0]?.[11], xe: rows[0]?.[12], status: 'cho_coc' } : null), all: async () => ({ results: [] }) }) }), batch: async () => ({}) };
  const tg = [];
  globalThis.fetch = async (url, init) => { const u = String(url); if (u.includes('gas.test/ship')) return new Response('cb({"ok":true,"khoangCach":8,"phiGoc":100000,"phiSauGiam":90000})'); if (u.includes('api.telegram.org')) { tg.push(JSON.parse(init.body).text); return new Response('{"ok":true}'); } return new Response('{}'); };
  const mk = () => ({ ...ctx({ DB: db, ADMIN_TOKEN: 'tok-test', TELEGRAM_BOT_TOKEN: 'x', TELEGRAM_CHAT_ID: '1', BANK_ACCOUNTS: 'ABC|111222333|NGUYEN VAN A', ALLOWED_ORIGIN: 'https://site.test' }), events: [] });
  const base = { danh_sach_hang: [{ ma_hang: 'C201', m2: 100 }], dia_chi_giao: '1 Nguyễn Huệ, Q1', ten: 'Lan', sdt: '0912 345 678', lich_giao: 'sáng mai 9h' };
  assert.match((await toolTaoDon({ ...base, lich_giao: '' }, mk(), '1.1.1.1')).loi, /lịch giao/, 'bắt buộc hỏi lịch giao');
  assert.ok((await toolTaoDon({ ...base, sdt: '123' }, mk(), '1.1.1.1')).loi, 'sdt sai');
  assert.ok((await toolTaoDon({ ...base, dia_chi_giao: '' }, mk(), '1.1.1.1')).loi, 'thiếu địa chỉ');
  const big = await toolTaoDon({ ...base, danh_sach_hang: [{ ma_hang: 'C201', m2: 400 }] }, mk(), "1.1.1.1");
  assert.match(big.loi, /tư vấn viên/); assert.equal(rows.length, 0, 'đơn lớn không tạo tự động');
  const c1 = mk(); const r = await toolTaoDon({ ...base, tong_tien: 1 }, c1, '1.1.1.1');
  assert.equal(r.ok, true); assert.equal(r.tien_hang_chua_vat, 9000000); assert.equal(r.tien_hang_co_vat, 9720000); assert.equal(r.so_tien_coc, 1944000);
  assert.equal(r.khach_tra_tong, r.tien_hang_co_vat + r.khach_bu_ship); assert.match(r.ma_don, /^DH\d{6}-\d{4}$/); assert.equal(rows.length, 1);
  assert.match(r.link_bao_gia, /^https:\/\/site\.test\/api\/bao-gia\?ma=DH\d{6}-\d{4}&k=[0-9a-f]{16}$/);
  assert.equal(tg.length, 1); assert.match(tg[0], /Việc của anh/);
  assert.ok((await toolTaoDon(base, c1, '1.1.1.1')).loi, 'mỗi chat một đơn');
  const m = new URL(r.link_bao_gia); const page = await baoGiaResponse({ DB: db, ADMIN_TOKEN: 'tok-test', BANK_ACCOUNTS: 'ABC|111222333|NGUYEN VAN A' }, m.searchParams.get('ma'), m.searchParams.get('k'));
  assert.equal(page.status, 200); const html = await page.text(); assert.ok(html.includes('9.720.000') && html.includes('111222333'));
  const dlp = await baoGiaResponse({ DB: db, ADMIN_TOKEN: 'tok-test' }, m.searchParams.get('ma'), m.searchParams.get('k'), true); assert.match(dlp.headers.get('Content-Disposition'), /attachment; filename="bao-gia-DH\d{6}-\d{4}\.html"/);
  assert.equal((await baoGiaResponse({ DB: db, ADMIN_TOKEN: 'tok-test' }, m.searchParams.get('ma'), '0000000000000000')).status, 404, 'sai chữ ký');
  assert.equal((await baoGiaResponse({ DB: db, ADMIN_TOKEN: 'tok-test' }, 'x', 'y')).status, 404);
  assert.ok(html.includes('<img src="https://gomacarpet.com'), 'báo giá có ảnh sản phẩm'); assert.ok(html.includes('C201'), 'ghi mã khách chọn');
  const pg = await phieuGiaoResponse({ DB: db, ADMIN_TOKEN: 'tok-test' }, m.searchParams.get('ma'), m.searchParams.get('k')); assert.equal(pg.status, 200);
  const pgh = await pg.text(); assert.ok(pgh.includes('PHIẾU GIAO HÀNG') && pgh.includes('mét dài') && pgh.includes('thu khi nhận'), 'phiếu giao có quy cách và tiền thu');
  assert.equal((await phieuGiaoResponse({ DB: db, ADMIN_TOKEN: 'tok-test' }, m.searchParams.get('ma'), 'ffffffffffffffff')).status, 404);
  assert.equal(quyCach({ type: 'ROLL', width: 4 }, 13.5), '3.375 mét dài (khổ 4 m)'); assert.equal(quyCach({ type: 'TILE', boxSize: 7 }, 25), '3 thùng + 16 tấm lẻ'); assert.equal(anhTheoMa('zzz'), undefined);
  assert.equal(maDon(Date.UTC(2026, 11, 25, 5), 0), 'DH261225-1000');
}
// --- thông số + RAG ---
out = toolThongSo({ ma_hang: 'al-01' }, prices); assert.equal(out.dong, 'Shining'); assert.equal(out.gia_ban_chua_vat.mot_gia, 200000); assert.equal(out.quy_cach_dong_goi['Đóng thùng'].includes('24 tấm'), true);
out = toolThongSo({ ma_hang: 'c1' }, prices); assert.match(out.luu_y, /ngừng/);
assert.ok(searchKb('đặt cọc bao nhiêu phần trăm')[0].noi_dung.includes('10%'));
assert.ok(searchKb('thảm chống cháy')[0].tieu_de.length > 0);
const blob = JSON.stringify(searchKb('giá')) + readFileSync('worker/goma/kb.ts', 'utf8') + readFileSync('worker/goma/agent.ts', 'utf8');
assert.ok(!/tổng kho.{0,20}\d{3}\.\d{3}/i.test(blob));

// --- agent loop (Gemini giả: gọi tool rồi trả lời) ---
let step = 0; const seen = [];
globalThis.fetch = async (url, init) => {
  const u = String(url);
  if (u.includes('gas.test/proxy')) {
    const b = JSON.parse(init.body); seen.push(b); step++;
    if (step === 1) return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ functionCall: { name: 'tinh_gia_ship', args: { danh_sach_hang: [{ ma_hang: 'C201', m2: 100 }] } } }] } }] }));
    const last = b.body.contents[b.body.contents.length - 1];
    assert.ok(JSON.stringify(last).includes('9000000'), 'kết quả công cụ phải được đưa lại cho model');
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '100 m² là **9.000.000đ**, anh đồng ý giá này không ạ?' }] } }] }));
  }
  return new Response('{}');
};
const aenv = { GOMA_AI_PROXY: 'https://gas.test/proxy', PRICES_JSON: PRICES };
assert.equal(providerOf(aenv), 'gemini'); assert.equal(providerOf({}), null);
let res = await runAgent(aenv, [{ role: 'user', text: 'cần 100m2 C201' }], '1.1.1.1');
assert.match(res.reply, /9\.000\.000đ/); assert.ok(!res.reply.includes('**')); assert.equal(seen[0].kind, 'gemini'); assert.ok(seen[0].body.system_instruction.parts[0].text.includes('trợ lý AI'));
assert.equal(seen[0].body.tools[0].function_declarations[0].parameters.type, 'OBJECT');
// vòng lặp vô hạn bị chặn
globalThis.fetch = async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ functionCall: { name: 'tra_kien_thuc', args: { cau_hoi: 'cọc' } } }] } }] }));
assert.equal(await runAgent(aenv, [{ role: 'user', text: 'x' }], '1.1.1.1'), null);
// lịch sử
assert.deepEqual(cleanTurns([{ role: 'assistant', text: 'a' }, { role: 'user', text: 'b' }, { role: 'user', text: 'c' }, { role: 'x', text: 'd' }]), [{ role: 'user', text: 'b\nc' }]);
assert.equal(cleanTurns(Array(40).fill({ role: 'user', text: 'x'.repeat(5000) }))[0].text.length <= 1200 * 12 + 12, true);
// chốt đơn: ghi liên hệ rồi ghi đơn chốt là hai việc riêng, mỗi loại một lần
{
  const db = { prepare: () => ({ bind: () => ({ run: async () => ({}), first: async () => null, all: async () => ({ results: [] }) }) }) };
  const c = { ...ctx({ DB: db }), events: [] };
  assert.equal((await toolGhiLienHe({ sdt: '0912345678', ten: 'Lan', ghi_chu: 'xin mẫu' }, c, '1.1.1.1')).ok, true);
  assert.ok((await toolGhiLienHe({ sdt: '0912345678', ghi_chu: 'x' }, c, '1.1.1.1')).loi, 'liên hệ thường chỉ một lần');
  assert.equal((await toolGhiLienHe({ sdt: '0912345678', ten: 'Lan', ghi_chu: '120m2 C202', chot_don: true }, c, '1.1.1.1')).ok, true);
  assert.ok((await toolGhiLienHe({ sdt: '0912345678', ghi_chu: 'x', chot_don: true }, c, '1.1.1.1')).loi, 'chốt đơn chỉ một lần');
  assert.ok(c.events.some((e) => e.title.startsWith('KHÁCH CHỐT ĐƠN')), 'có việc chốt đơn cho anh quyết');
}
// giờ giao theo tri thức của anh Hiếu
{
  const t = uocGioGiao('TRUCK_2T', 16, '07:00', '11:30'); // tải bị cấm trước 9:00 nên xuất 9:00, đi 112 phút
  assert.equal(t.xuat_kho_luc, '09:00'); assert.equal(t.den_noi_luc, '10:52'); assert.equal(t.kip_gio_khach_can, true);
  assert.equal(uocGioGiao('TRUCK_2T', 16, null, '10:30').kip_gio_khach_can, false);
  const v = uocGioGiao('VAN_500', 16, null, '09:00'); assert.equal(v.den_noi_luc, '08:36'); assert.equal(v.kip_gio_khach_can, true); assert.equal(v.xuat_kho_muon_nhat_de_kip, '07:24');
  const m = uocGioGiao('MOTORBIKE', 16, null, '08:30'); assert.equal(m.den_noi_luc, '08:04'); assert.equal(m.kip_gio_khach_can, true);
  // tải xuất 15:00, đi 112 phút: chạy 60 phút tới 16:00, dừng chờ hết cấm 20:00, chạy nốt 52 phút
  assert.equal(uocGioGiao('TRUCK_2T', 16, '15:00').den_noi_luc, '20:52');
  assert.equal(uocGioGiao('MOTORBIKE', 0).loi !== undefined, true);
  assert.equal(toolUocGioGiao({ xe: 'Xe Tải', km: 16, gio_khach_can: '9h' }).kip_gio_khach_can, false);
  assert.ok(toolUocGioGiao({ xe: 'Phi thuyền', km: 5 }).loi);
  // chuyển cọc 07:10 + 30 phút kế toán + 30 phút cắt hàng, van xuất 08:10 đến 09:46
  const cc = uocGioGiao('VAN_500', 16, null, '10:00', '07:10'); assert.equal(cc.xuat_kho_luc, '08:10'); assert.equal(cc.den_noi_luc, '09:46'); assert.equal(cc.khach_coc_xong_muon_nhat, '07:24');
  // cọc sớm thì vẫn chờ tới giờ xe được chạy
  assert.equal(uocGioGiao('MOTORBIKE', 10, null, null, '05:00').xuat_kho_luc, '07:00');
  assert.ok(toolUocGioGiao({ xe: 'Xe Máy', km: 5, giao_ngay: true }).xuat_kho_luc);
}
// cọc theo bậc, tính trên tiền gồm VAT
assert.deepEqual(tinhCoc(11_275_200), { ty_le: '10%', so_tien_coc: 1_128_000 });
assert.deepEqual(tinhCoc(8_000_000), { ty_le: '20%', so_tien_coc: 1_600_000 });
assert.equal(tinhCoc(3_000_000).so_tien_coc, 900_000); assert.equal(tinhCoc(3_000_000).hoac_tra_het, 3_000_000);
assert.equal(tinhCoc(10_000_000).ty_le, '20%'); // đúng "trên 10 triệu" mới 10%
// thông tin chuyển khoản: chỉ đọc từ Secret, không có thì báo QR
assert.ok(toolChuyenKhoan(ctx()).loi);
{ const r = toolChuyenKhoan({ ...ctx({ BANK_ACCOUNTS: 'ABC|111222333|NGUYEN VAN A\nXYZ|444555666|NGUYEN VAN A' }), contact: { phone: '0912 345 678' } });
  assert.equal(r.tai_khoan.length, 2); assert.equal(r.tai_khoan[0].so_tai_khoan, '111222333'); assert.equal(r.noi_dung_chuyen_khoan, 'COC 0912345678'); }
// tim_hang: chỉ trả mã có thật (không bịa mã như PP01), lọc theo màu và giá, mã chưa có màu thì mau=null
{ const cat = JSON.parse(readFileSync(new URL('../src/data/catalog.json', import.meta.url), 'utf8')).map((x) => x.c);
  const r = toolTimHang({ loai: 'cuon', mau: 'xám', sap_xep: 'gia_tang' }, prices);
  assert.ok(r.tong_khop > 0, 'có mã cuộn màu xám'); for (const x of r.ket_qua) { assert.ok(cat.includes(x.ma)); assert.ok(/xám/i.test(x.mau)); }
  assert.ok(!JSON.stringify(r).includes('PP01'));
  const rr = toolTimHang({ mau: 'hồng neon tím than' }, prices); assert.equal(rr.tong_khop, 0); assert.ok(rr.ghi_chu.includes('Không được tự nghĩ ra mã'));
  const g = toolTimHang({ loai: 'cuon', gia_toi_da: 1 }, prices); assert.equal(g.tong_khop, 0);
  const t = toolTimHang({}, prices); assert.ok(t.ket_qua.length <= 8 && t.tong_khop > 8); }
console.log('goma: tất cả kiểm thử đạt');

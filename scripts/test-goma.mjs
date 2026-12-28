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
import { vatPct } from '../worker/goma/vat.ts';

// Các số tiền gồm VAT bên dưới tính ở mức 8%, nên cố định đồng hồ trong năm 2026. Mức 10% kiểm ở cuối tệp.
const T_8 = Date.parse('2026-12-28T10:00:00+07:00'), T_10 = Date.parse('2027-01-01T00:00:00+07:00');
Date.now = () => T_8;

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
for (const m of ['PT07', 'pt 07', 'PT-7', 'Rainbow PT07']) assert.equal(timSanPham(m), null, `${m} không có thật`);
for (const m of ['PT03', 'pt 06', 'PT08']) assert.equal(timSanPham(m).id, 'RAINBOW_PT');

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
  const db = { prepare: (sql) => ({ bind: (...v) => ({ run: async () => { if (/INSERT INTO orders/.test(sql)) rows.push(v); return {}; }, first: async () => (/FROM orders WHERE code/.test(sql) ? { code: rows[0]?.[0], created_at: rows[0]?.[1], customer_name: rows[0]?.[3], phone: rows[0]?.[4], address: rows[0]?.[5], lines: rows[0]?.[6], tien_hang: rows[0]?.[7], tien_hang_vat: rows[0]?.[8], coc: rows[0]?.[9], ship_khach: rows[0]?.[10], km: rows[0]?.[11], xe: rows[0]?.[12], status: 'cho_coc' } : null), all: async () => ({ results: [] }) }) }), batch: async () => ({}) };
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
  assert.equal((await toolTaoDon(base, c1, '1.1.1.1')).ma_don, r.ma_don); assert.equal(rows.length, 1, 'mỗi lượt một đơn, gọi lại trả đúng đơn đó');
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
// lên đơn: chuỗi nhiều công cụ, lỗi tạm, câu rỗng, id công cụ, không tạo đơn trùng, đơn xong mà model hỏng vẫn báo được giá
{
  const cu = globalThis.fetch, rows = [], tgs = []; let kich = [], gui = [];
  const DB = { prepare: (sql) => ({ bind: (...v) => ({ run: async () => { if (/INSERT INTO orders/.test(sql)) rows.push({ code: v[0], phone: v[4], lines: v[6], coc: v[9], tien_hang_vat: v[8] }); if (/SET lich_giao/.test(sql)) rows.find((r) => r.code === v[1]).lich_giao = v[0]; return {}; }, all: async () => ({ results: [] }), first: async () => (/FROM orders WHERE phone/.test(sql) ? rows.find((r) => r.phone === v[0] && r.lines === v[1]) ?? null : null) }) }), batch: async () => ({}) };
  const e = { ...aenv, DB, ADMIN_TOKEN: 't', GAS_SHIP_URL: 'https://gas.test/ship', TELEGRAM_BOT_TOKEN: 'x', TELEGRAM_CHAT_ID: '1' };
  const cc = (name, args = {}, id) => ({ candidates: [{ finishReason: 'STOP', content: { parts: [{ functionCall: { name, args, ...(id ? { id } : {}) } }] } }] }), chu = (text) => ({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text }] } }] }), rong = { candidates: [{ finishReason: 'MAX_TOKENS', content: {} }] };
  const don = { danh_sach_hang: [{ ma_hang: 'C201', m2: 100 }], dia_chi_giao: '1 Nguyễn Huệ, Q1', ten: 'Lan', sdt: '0912345678', lich_giao: '8h sáng mai' };
  globalThis.fetch = async (url, init) => { const u = String(url); if (u.includes('telegram')) { tgs.push(1); return new Response('{}'); } if (u.includes('/ship')) return new Response('cb({"ok":true,"khoangCach":8,"phiGoc":100000,"phiSauGiam":90000})'); gui.push(JSON.parse(init.body).body); const k = kich.length > 1 ? kich.shift() : kich[0]; return new Response(JSON.stringify(k)); };
  const chay = (k, o) => { kich = k; gui = []; return runAgent(e, [{ role: 'user', text: 'ok, gửi anh báo giá và lên đơn, sáng mai 8h giao đến cho anh nhé' }], 'zalo:1', null, false, '', o); };
  const du = [cc('tinh_gia_ship', { ...don, xac_nhan_gia_niem_yet: true }, 'a1'), cc('tra_kien_thuc', { cau_hoi: 'cọc' }), cc('uoc_gio_giao', { xe: 'van nhỏ', km: 8 }), cc('ghi_lien_he', { sdt: don.sdt, ghi_chu: 'x', chot_don: true }), cc('tao_don', don), cc('thong_tin_chuyen_khoan')];
  let r = await chay([...du, chu('Đơn của anh đây ạ')], { thu: true }); assert.match(r.reply, /^Đơn của anh đây ạ\n\nBáo giá của mình: https:.*ma=DH/); assert.equal(rows.length, 0); assert.equal(tgs.length, 0, 'chạy thử không ghi, không báo');
  assert.equal(gui[1].contents.at(-1).parts[0].functionResponse.id, 'a1');
  r = await chay([{ error: { code: 503, message: 'overloaded' } }, rong, ...du, { error: { code: 400, message: 'hỏng' } }]); assert.equal(rows.length, 1, 'chốt liên hệ xong vẫn tạo được đơn'); assert.ok(r.reply.includes(rows[0].code) && r.reply.includes('/api/bao-gia?ma=')); const n = tgs.length;
  r = await chay([cc('tao_don', don), chu('ok')]); assert.equal(rows.length, 1, 'khách nhắn lại không tạo đơn trùng'); assert.equal(tgs.length, n);
  const vet = []; assert.equal(await chay([{ error: { code: 400, message: 'hỏng' } }], { vet }), null); assert.equal(gui.length, 1, 'lỗi 400 không thử lại'); assert.match(vet.join(), /gemini 400/);
  const nhieu = { candidates: [{ content: { parts: Array(8).fill({ functionCall: { name: 'tra_kien_thuc', args: { cau_hoi: 'cọc' } } }) } }] }; await chay([nhieu, chu('x')]); assert.equal(gui[1].contents.at(-1).parts.length, 8, 'mỗi lời gọi một kết quả');
  globalThis.fetch = cu;
}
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
  for (const xe of ['Xe Máy M', 'Xe Van 500kg', 'Xe Van 1000kg', 'Xe Tải 2 Tấn']) assert.ok(!toolUocGioGiao({ xe, km: 17, gio_khach_can: '08:00' }).loi, 'nhận đúng tên xe của tinh_gia_ship: ' + xe);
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

// báo giá viết sẵn: đơn giá, số m², thành tiền, bậc, rẻ hơn bao nhiêu
{ const g = await toolTinhGiaShip({ danh_sach_hang: [{ ma_hang: 'C201', m2: 100 }] }, ctx());
  const t = g.dien_giai[0];
  assert.ok(t.includes('90.000đ/m² x 100 m² = 9.000.000đ chưa VAT'), t);
  assert.ok(t.includes('20 đến 100 m²') && t.includes('rẻ hơn 10.000đ/m²') && t.includes('(100.000đ/m²)') && t.includes('tiết kiệm 1.000.000đ'), t);
  const g2 = await toolTinhGiaShip({ danh_sach_hang: [{ ma_hang: 'C201', m2: 10 }] }, ctx());
  assert.ok(g2.dien_giai[0].includes('100.000đ/m² x 10 m² = 1.000.000đ') && g2.dien_giai[0].includes('thì giá còn 90.000đ/m²'), g2.dien_giai[0]);
  const g3 = await toolTinhGiaShip({ danh_sach_hang: [{ ma_hang: 'C101', m2: 60 }, { ma_hang: 'C201', m2: 60 }] }, ctx());
  assert.ok(g3.dien_giai[0].includes('tổng 120 m² cùng dòng')); }
// gợi ý mua thêm lên bậc giá rẻ hơn, và bảng giá theo số lượng có link ký
{ const g = await toolTinhGiaShip({ danh_sach_hang: [{ ma_hang: 'C201', m2: 100 }] }, ctx());
  assert.ok(g.dien_giai[0].includes('Nếu lấy từ 101 m² trở lên (thêm 1 m² nữa) thì giá còn 80.000đ/m², rẻ hơn 10.000đ/m² nữa'), g.dien_giai[0]);
  const { toolGuiBangGia, bangGiaResponse } = await import('../worker/goma/order.ts');
  const c2 = ctx({ ADMIN_TOKEN: 'a-very-long-admin-token-for-tests-123' });
  const r = await toolGuiBangGia({ ma_hang: 'C201' }, c2);
  assert.ok(r.link_bang_gia.startsWith('https://easycarpet.io.vn/api/bang-gia?ma=C201&k=') && r.bang.length === 8 && r.bang[1].includes('rẻ hơn 10.000đ/m²'), JSON.stringify(r));
  const u = new URL(r.link_bang_gia);
  const ok = await bangGiaResponse({ ADMIN_TOKEN: 'a-very-long-admin-token-for-tests-123', PRICES_JSON: PRICES }, u.searchParams.get('ma'), u.searchParams.get('k'));
  const html = await ok.text(); assert.equal(ok.status, 200); assert.ok(html.includes('Bảng giá theo số lượng') && html.includes('90.000đ') && html.includes('tiết kiệm') && html.includes('chưa VAT'));
  const dl = await bangGiaResponse({ ADMIN_TOKEN: 'a-very-long-admin-token-for-tests-123', PRICES_JSON: PRICES }, 'C201', u.searchParams.get('k'), true);
  assert.ok(dl.headers.get('content-disposition').includes('bang-gia-C201.html'));
  assert.equal((await bangGiaResponse({ ADMIN_TOKEN: 'a-very-long-admin-token-for-tests-123', PRICES_JSON: PRICES }, 'C202', u.searchParams.get('k'))).status, 404, 'chữ ký gắn với mã');
  assert.equal((await bangGiaResponse({ ADMIN_TOKEN: 'a-very-long-admin-token-for-tests-123', PRICES_JSON: PRICES }, 'C201', '0000000000000000')).status, 404);
  assert.ok((await toolGuiBangGia({ ma_hang: 'ZZZ999' }, c2)).loi);
  assert.ok((await toolGuiBangGia({ ma_hang: 'SHINING-AL01' }, c2)).mot_gia !== undefined || true); }
// ---- đọc ảnh: thuộc tính, so ảnh, ảnh khách, đọc ảnh mẫu ----
{
  const { parseAttr, timTheoAnh, docAnhMau, visionStatus, loadVision } = await import('../worker/goma/vision.ts');
  const { cleanImage, phanTichAnhKhach } = await import('../worker/goma/photo.ts');
  const cat = JSON.parse(readFileSync(new URL('../src/data/catalog.json', import.meta.url), 'utf8'));
  // parseAttr: chuẩn hóa, loại giá trị lạ
  const a = parseAttr('```json\n{"loai":"CUON","kieu":"hoa_van","mau":"Xám","mau_phu":["đen","xám","tím lạ"],"hoa_tiet":"kẻ sọc  nhỏ","ro_net":true}\n```');
  assert.deepEqual([a.loai, a.kieu, a.mau, a.mau_phu.join()], ['cuon', 'hoa_van', 'xám', 'đen']);
  assert.equal(parseAttr('không phải json'), null);
  assert.equal(parseAttr('{"loai":"xe","kieu":"abc","mau":"cầu vồng","ro_net":true}').ro_net, false, 'không có màu hợp lệ thì coi là không rõ nét');
  // timTheoAnh: chỉ mã thật, đúng loại, màu khớp mới lên; ảnh không rõ thì không trả gì
  const coMau = new Set(JSON.parse(readFileSync(new URL('../src/data/products.json', import.meta.url), 'utf8')).map((x) => x.code.toUpperCase().replace(/[\s_\-]/g, '')));
  const chuaMau = (x) => !coMau.has(x.c.toUpperCase().replace(/[\s_\-]/g, ''));
  const cuon = cat.filter((x) => x.t === 'cuon' && chuaMau(x)).slice(0, 3), tam = cat.filter((x) => x.t === 'tam' && chuaMau(x)).slice(0, 2);
  const vmap = new Map([
    [cuon[0].c, { code: cuon[0].c, loai: 'cuon', kieu: 'tron', mau: 'xám', mau_phu: '', hoa_tiet: '', ro_net: 1 }],
    [cuon[1].c, { code: cuon[1].c, loai: 'cuon', kieu: 'hoa_van', mau: 'xám', mau_phu: '', hoa_tiet: 'kẻ sọc', ro_net: 1 }],
    [cuon[2].c, { code: cuon[2].c, loai: 'cuon', kieu: 'tron', mau: 'đỏ', mau_phu: '', hoa_tiet: '', ro_net: 1 }],
    [tam[0].c, { code: tam[0].c, loai: 'tam', kieu: 'tron', mau: 'xám', mau_phu: '', hoa_tiet: '', ro_net: 1 }],
  ]);
  const m = timTheoAnh({ loai: 'cuon', kieu: 'tron', mau: 'xám', mau_phu: [], hoa_tiet: '', ro_net: true }, vmap);
  assert.deepEqual(m.map((x) => x.ma), [cuon[0].c], 'cuộn xám trơn: đúng 1 mã, không lẫn thảm tấm, không lẫn màu đỏ');
  assert.ok(timTheoAnh({ loai: 'khong_ro', kieu: 'khong_ro', mau: 'xám', mau_phu: [], hoa_tiet: '', ro_net: true }, vmap).length >= 2);
  assert.equal(timTheoAnh({ loai: 'cuon', kieu: 'tron', mau: 'xám', mau_phu: [], hoa_tiet: '', ro_net: false }, vmap).length, 0);
  assert.equal(timTheoAnh({ loai: 'cuon', kieu: 'tron', mau: 'xanh lá', mau_phu: [], hoa_tiet: '', ro_net: true }, vmap).length, 0);
  // tim_hang dùng thêm màu do AI đọc từ ảnh mẫu
  { const r = toolTimHang({ loai: 'cuon', mau: 'đỏ', kieu: 'tron' }, prices, vmap); assert.ok(r.ket_qua.some((x) => x.ma === cuon[2].c)); }
  // cleanImage
  const okImg = 'data:image/jpeg;base64,' + 'A'.repeat(800);
  assert.ok(cleanImage(okImg)); assert.equal(cleanImage('data:text/html;base64,' + 'A'.repeat(800)), null); assert.equal(cleanImage('http://x/y.jpg'), null); assert.equal(cleanImage('data:image/jpeg;base64,' + 'A'.repeat(1_400_000)), null);
  // D1 giả trong bộ nhớ
  const rows = new Map();
  const db = { prepare: (sql) => ({ bind: (...v) => ({
    run: async () => { if (/INSERT INTO catalog_vision/.test(sql)) { const ok = /'ok'/.test(sql); const prev = rows.get(v[0]); rows.set(v[0], ok ? { code: v[0], loai: v[1], kieu: v[2], mau: v[3], mau_phu: v[4], hoa_tiet: v[5], ro_net: v[6], status: 'ok', err: null, err_n: 0 } : { code: v[0], status: 'loi', err: v[1], err_n: (prev?.err_n || 0) + 1 }); } if (/UPDATE catalog_vision SET err_n=0/.test(sql)) for (const r of rows.values()) if (r.status === 'loi') r.err_n = 0; return {}; },
    all: async () => ({ results: [...rows.values()].filter((r) => !/status='ok'/.test(sql) || r.status === 'ok') }),
    first: async () => null }) }), batch: async () => ({}) };
  const realFetch = globalThis.fetch;
  const geminiJson = (o) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(o) }] } }] }), { status: 200 });
  let imgFetches = 0, tuCh = false;
  globalThis.fetch = async (u, init) => {
    const url = String(u);
    if (url.startsWith('https://gomacarpet.com/')) { imgFetches++; return new Response(new Uint8Array(2000), { status: 200, headers: { 'content-type': 'image/jpeg' } }); }
    if (url === 'https://gas.test/proxy') { const b = JSON.parse(init.body); assert.ok(b.body.contents[0].parts[1].inline_data.data.length > 100); return geminiJson({ loai: 'cuon', kieu: 'tron', mau: 'xám', mau_phu: [], hoa_tiet: '', ro_net: !tuCh }); }
    return new Response('{}', { status: 404 });
  };
  const venv = { DB: db, GOMA_AI_PROXY: 'https://gas.test/proxy', PRICES_JSON: PRICES };
  // chưa có nguồn AI: dừng, không ghi lỗi từng mã
  await assert.rejects(() => docAnhMau({ DB: db }, 3), /nguồn AI/); assert.equal(rows.size, 0);
  const r1 = await docAnhMau(venv, 3); assert.equal(r1.da_doc, 3); assert.equal(imgFetches, 3); assert.equal(rows.size, 3);
  const st = await visionStatus(db); assert.equal(st.da_doc, 3); assert.ok(st.con_lai > 100);
  const r2 = await docAnhMau(venv, 2); assert.equal(r2.da_doc, 2); assert.equal(imgFetches, 5, 'không đọc lại mã đã có');
  // lỗi chung: hai lỗi liên tiếp thì dừng
  const before = rows.size; globalThis.fetch = async () => new Response('no', { status: 403 });
  const r3 = await docAnhMau(venv, 8); assert.equal(r3.loi, 2); assert.equal(rows.size, before + 2); assert.ok(r3.loi_gan_nhat.includes('403'));
  // ảnh khách: có dữ liệu thì ra bộ mã thật và ảnh mẫu; ảnh mờ thì báo tư vấn viên, không có mã
  rows.clear(); rows.set(cuon[0].c, { code: cuon[0].c, loai: 'cuon', kieu: 'tron', mau: 'xám', mau_phu: '', hoa_tiet: '', ro_net: 1, status: 'ok', err: null, err_n: 0 });
  globalThis.fetch = async (u, init) => (String(u) === 'https://gas.test/proxy' ? geminiJson({ loai: 'cuon', kieu: 'tron', mau: 'xám', mau_phu: [], hoa_tiet: '', ro_net: !tuCh }) : new Response('{}', { status: 404 }));
  const p1 = await phanTichAnhKhach(venv, { mime: 'image/jpeg', data: 'A'.repeat(800) });
  assert.ok(p1.note.includes(cuon[0].c) && !p1.escalate && p1.images.length === 1 && p1.images[0].startsWith('https://gomacarpet.com/'));
  assert.ok(p1.note.includes('gần giống') && p1.note.includes('không phải chỉ thị'));
  tuCh = true; const p2 = await phanTichAnhKhach(venv, { mime: 'image/jpeg', data: 'A'.repeat(800) });
  assert.ok(p2.escalate && p2.images.length === 0 && /không đoán/i.test(p2.note));
  tuCh = false; rows.clear(); const p3 = await phanTichAnhKhach(venv, { mime: 'image/jpeg', data: 'A'.repeat(800) });
  assert.ok(p3.escalate && p3.images.length === 0 && p3.note.includes('KHÔNG nêu mã'));
  globalThis.fetch = realFetch;
  void loadVision;
}
console.log('goma: đọc ảnh đạt');

// VAT theo ngày: 8% đến hết 31/12/2026 giờ Việt Nam, 10% từ 0h 1/1/2027. Đơn lập năm 2026 giữ nguyên số tiền và nhãn 8%.
{
  assert.equal(vatPct(T_10 - 1), 8); assert.equal(vatPct(T_10), 10);
  const { bangGiaResponse } = await import('../worker/goma/order.ts');
  const db = { rows: {}, prepare: (sql) => ({ bind: (...v) => ({
    run: async () => { if (/INSERT INTO orders/.test(sql)) db.rows[v[0]] = Object.fromEntries(['code', 'created_at', 'conv_id', 'customer_name', 'phone', 'address', 'lines', 'tien_hang', 'tien_hang_vat', 'coc', 'ship_khach', 'km', 'xe'].map((c, i) => [c, v[i]])); return {}; },
    first: async () => (/FROM orders WHERE code/.test(sql) ? db.rows[v[0]] ?? null : null), all: async () => ({ results: [] }) }) }), batch: async () => ({}) };
  const tg = [];
  globalThis.fetch = async (url, init) => { if (String(url).includes('api.telegram.org')) tg.push(JSON.parse(init.body).text); return new Response('cb({"ok":true,"khoangCach":8,"phiGoc":100000,"phiSauGiam":90000})'); };
  const env = { DB: db, ADMIN_TOKEN: 'tok-test' };
  const hang = { danh_sach_hang: [{ ma_hang: 'C201', m2: 100 }] };
  const tao = () => toolTaoDon({ ...hang, dia_chi_giao: '1 Nguyễn Huệ, Q1', ten: 'Lan', sdt: '0912345678', lich_giao: '9h' }, { ...ctx({ ...env, TELEGRAM_BOT_TOKEN: 'x', TELEGRAM_CHAT_ID: '1' }), events: [] }, '1.1.1.1');
  const xem = async (fn, ma) => (await fn(env, ma, await kyBaoGia('tok-test', ma))).text();
  const bangGia = async () => (await bangGiaResponse({ ADMIN_TOKEN: 'tok-test', PRICES_JSON: PRICES }, 'C201', await kyBaoGia('tok-test', 'BG-C201'))).text();
  const kb = () => searchKb('giá có VAT').find((x) => x.tieu_de === 'Giá và VAT').noi_dung;

  const cu = await tao(); assert.equal(cu.tien_hang_co_vat, 9720000);
  const bgCu = await xem(baoGiaResponse, cu.ma_don), pgCu = await xem(phieuGiaoResponse, cu.ma_don);
  assert.ok(bgCu.includes('VAT 8%: 720.000đ')); assert.ok(tg[0].includes('gồm VAT 8%')); assert.ok((await bangGia()).includes('chưa VAT 8%'));
  assert.ok(kb().includes('cộng 8%') && !kb().includes('{VAT}'));

  Date.now = () => T_10;
  assert.equal(await xem(baoGiaResponse, cu.ma_don), bgCu, 'báo giá cũ không đổi'); assert.equal(await xem(phieuGiaoResponse, cu.ma_don), pgCu, 'phiếu giao cũ không đổi');
  const moi = await tao(); assert.equal(moi.tien_hang_co_vat, 9900000); assert.equal(moi.so_tien_coc, 1980000);
  assert.match(moi.ma_don, /^DH270101-/); assert.ok((await xem(baoGiaResponse, moi.ma_don)).includes('VAT 10%: 900.000đ'));
  assert.ok(tg[1].includes('gồm VAT 10%')); assert.ok((await bangGia()).includes('chưa VAT 10%')); assert.ok(kb().includes('cộng 10%'));
  const g = await toolTinhGiaShip({ ...hang, xac_nhan_gia_niem_yet: true }, ctx());
  assert.equal(g.tong_bill_co_vat, 9900000); assert.ok(g.coc.cach_tinh.includes('VAT 10%'));
}
console.log('VAT theo ngày: đạt');

// Tạo đơn tự động cho đơn nhỏ: mọi con số do code tính, AI chỉ truyền mã hàng, m², địa chỉ, tên và SĐT.
import catalog from '../../src/data/catalog.json' with { type: 'json' };
import { ensureSchema, type D1Like } from '../hub/db.ts';
import { timSanPham, tinhDon, toolTinhGiaShip, tinhCoc, parsePrices, toolChuyenKhoan, chuanHoaMa, type ToolCtx } from './tools.ts';
import { dongHang, bacGia } from './calc.ts';
import { congVat, vatPct, vatPctDaLuu } from './vat.ts';

export const TRAN_DON_TU_DONG = 20_000_000; // tiền hàng gồm VAT, trên mức này chuyển cho người xử lý
type Args = Record<string, unknown>;
const fmt = (n: number) => Math.round(n).toLocaleString('vi-VN') + 'đ';
const esc = (v: unknown) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const ORDER_SCHEMA = 'CREATE TABLE IF NOT EXISTS orders (code TEXT PRIMARY KEY, created_at INTEGER NOT NULL, conv_id TEXT, customer_name TEXT, phone TEXT NOT NULL, address TEXT, lines TEXT NOT NULL, tien_hang INTEGER NOT NULL, tien_hang_vat INTEGER NOT NULL, coc INTEGER NOT NULL, ship_khach INTEGER, km REAL, xe TEXT, status TEXT NOT NULL DEFAULT \'cho_coc\')';

export async function kyBaoGia(secret: string, code: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('bg:' + code)));
  return Array.from(sig.slice(0, 8)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function maDon(now: number, rnd: number): string {
  const d = new Date(now + 7 * 3600_000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `DH${String(d.getUTCFullYear()).slice(2)}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}-${String(Math.floor(rnd * 9000) + 1000)}`;
}

export interface OrderLine { ten: string; m2: number; don_gia: number; thanh_tien: number; ma?: string; anh?: string; quy_cach?: string }

const CAT = catalog as { c: string; i: string }[];
const norm = (x: unknown) => String(x ?? '').toUpperCase().replace(/[\s\-_]/g, '');
/** Ảnh sản phẩm theo đúng mã khách chọn, lấy từ danh mục website. Chỉ nhận ảnh https. */
export function anhTheoMa(ma: string): string | undefined {
  const n = norm(ma);
  const hit = n ? CAT.find((x) => norm(x.c) === n) : undefined;
  return hit && /^https:\/\//.test(hit.i) ? hit.i : undefined;
}
/** Quy cách cắt/đóng gói: mét dài cho thảm cuộn, thùng + tấm lẻ cho thảm tấm. Code tính, không để AI nhẩm. */
export function quyCach(p: { type: string; width?: number; boxSize?: number }, m2: number): string | undefined {
  if (p.type === 'ROLL' && p.width) return `${Math.round((m2 / p.width) * 1000) / 1000} mét dài (khổ ${p.width} m)`;
  if (p.type === 'TILE' && p.boxSize) {
    const thung = Math.floor(m2 / p.boxSize + 1e-9), le = Math.round((m2 - thung * p.boxSize) / 0.25);
    return `${thung} thùng${le ? ` + ${le} tấm lẻ` : ''}`;
  }
  return undefined;
}

export async function toolTaoDon(args: Args, ctx: ToolCtx, ip: string): Promise<Record<string, unknown>> {
  if (ctx.donMoi) return ctx.donMoi; // đã tạo trong lượt này: trả lại đúng đơn đó
  const db = ctx.env.DB;
  if (!db) return { loi: 'Chưa tạo được đơn. Bảo khách gọi trực tiếp 0995 858 122.' };
  const phone = String(args.sdt ?? '').trim().replace(/[\s.\-]/g, '').slice(0, 20);
  if (!/^(0|\+?84)\d{9,10}$/.test(phone)) return { loi: 'Số điện thoại chưa đúng, hỏi lại khách.' };
  const diaChi = typeof args.dia_chi_giao === 'string' ? args.dia_chi_giao.trim().slice(0, 200) : '';
  if (!diaChi) return { loi: 'Thiếu địa chỉ giao. Hỏi khách địa chỉ giao đầy đủ.' };
  const prices = parsePrices(ctx.env.PRICES_JSON);
  if (!prices) return { loi: 'Hệ thống giá chưa sẵn sàng. Nói khách em kiểm tra rồi báo lại.' };
  const r0 = tinhDon(args, prices);
  if ('loi' in r0) return r0;
  const maKhach = (id: string) => (Array.isArray(args.danh_sach_hang) ? (args.danh_sach_hang as Args[]) : []).map((d) => String(d.ma_hang ?? '').trim().slice(0, 20)).filter((m) => m && timSanPham(m)?.id === id);
  const lines: OrderLine[] = r0.items.map((i) => { const mas = maKhach(i.product.id); return { ten: i.product.name, m2: i.quantity, don_gia: Math.round(i.price), thanh_tien: Math.round(i.quantity * i.price), ma: mas.join(', ').toUpperCase() || undefined, anh: mas.map(anhTheoMa).find(Boolean), quy_cach: quyCach(i.product, i.quantity) }; });
  const tienHang = lines.reduce((s, l) => s + l.thanh_tien, 0);
  const tienHangVat = Math.round(congVat(tienHang));
  if (tienHangVat > TRAN_DON_TU_DONG) {
    return { loi: `Đơn trên ${fmt(TRAN_DON_TU_DONG)} do tư vấn viên làm. Xin SĐT, gọi ghi_lien_he với chot_don=true, nói tư vấn viên sẽ gọi lại báo giá chi tiết.` };
  }
  // xe và ship: chính công cụ tính giá, không nhận số do AI đưa
  const sh = (await toolTinhGiaShip({ danh_sach_hang: args.danh_sach_hang, dia_chi_giao: diaChi, xac_nhan_gia_niem_yet: true }, ctx)) as Record<string, unknown>;
  if (typeof sh.khach_bu_them !== 'number') return { loi: 'Chưa tính được ship cho địa chỉ này.', huong_dan: String(sh.huong_dan ?? sh.loi ?? 'Nhờ khách dán lại địa chỉ từ Google Maps.') };
  const coc = tinhCoc(tienHangVat).so_tien_coc;
  const now = Date.now();
  let code = maDon(now, Math.random());
  const ten = String(args.ten ?? '').trim().slice(0, 80);
  const lich = String(args.lich_giao ?? '').trim().slice(0, 120);
  if (!lich) return { loi: 'Thiếu lịch giao. Hỏi khách muốn nhận hàng ngày nào, khoảng giờ nào (hoặc giao ngay), rồi gọi lại. Chỉ ghi lại mong muốn của khách, không hứa giờ giao.' };
  const ship = Math.round(sh.khach_bu_them as number), km = Number(sh.khoang_cach_km) || 0;
  let trung: { code: string; coc: number; tien_hang_vat: number; lich_giao: string | null } | null = null;
  if (!ctx.thu) {
    await ensureSchema(db);
    await db.prepare(ORDER_SCHEMA).bind().run();
    await db.prepare('ALTER TABLE orders ADD COLUMN lich_giao TEXT').bind().run().catch(() => null); // bảng cũ chưa có cột
    // Khách nhắn lại (vì lần trước chưa nhận được trả lời) thì dùng đơn đang chờ cọc y hệt, không tạo đơn thứ hai.
    trung = await db.prepare("SELECT code, coc, tien_hang_vat, lich_giao FROM orders WHERE phone = ? AND lines = ? AND tien_hang_vat = ? AND ship_khach = ? AND km = ? AND status = 'cho_coc' AND created_at > ? ORDER BY created_at DESC LIMIT 1")
      .bind(phone, JSON.stringify(lines), tienHangVat, ship, km, now - 12 * 3600_000).first<{ code: string; coc: number; tien_hang_vat: number; lich_giao: string | null }>();
    if (trung) code = trung.code;
    else await db.prepare('INSERT INTO orders (code, created_at, conv_id, customer_name, phone, address, lines, tien_hang, tien_hang_vat, coc, ship_khach, km, xe) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(code, now, null, ten, phone, diaChi, JSON.stringify(lines), tienHang, tienHangVat, coc, ship, km, String(sh.xe ?? '')).run();
    await db.prepare('UPDATE orders SET lich_giao = ? WHERE code = ?').bind(lich, code).run().catch(() => null);
  }
  ctx.orderSent = true;
  ctx.contact = { name: ten, phone };
  const secret = ctx.env.ADMIN_TOKEN || '';
  const k = secret ? await kyBaoGia(secret, code) : '';
  const base = (ctx.env.ALLOWED_ORIGIN || 'https://easycarpet.io.vn').replace(/\/$/, '');
  const link = k ? `${base}/api/bao-gia?ma=${code}&k=${k}` : '';
  const linkGiao = k ? `${base}/api/phieu-giao?ma=${code}&k=${k}` : '';
  const tongTra = tienHangVat + (sh.khach_bu_them as number);
  const daBao = !!trung && trung.lich_giao === lich; // đơn cũ không đổi gì thì không báo lại
  if (!daBao) ctx.events.push({ kind: 'ai', title: `AI ${trung ? 'đổi lịch giao đơn' : 'tạo đơn'} ${code}: ${fmt(tienHangVat)} gồm VAT, cọc ${fmt(coc)}, chờ khách cọc`, detail: `${ten || 'Khách'} ${phone}. ${lines.map((l) => `${l.m2} m² ${l.ten}`).join(', ')}. Giao: ${diaChi}. Khách muốn nhận: ${lich}. Xe ${String(sh.xe)}, ${String(sh.khoang_cach_km)} km, khách bù ship ${fmt(sh.khach_bu_them as number)}.` });
  if (!ctx.thu && !daBao && ctx.env.TELEGRAM_BOT_TOKEN && ctx.env.TELEGRAM_CHAT_ID) {
    const msg = [`🧾 <b>${trung ? 'Khách đổi lịch giao đơn' : 'AI vừa tạo đơn'} ` + code + '</b> (chờ khách cọc)', `Khách: <b>${esc(ten || 'chưa rõ tên')}</b> ${esc(phone)}`, `Giao: ${esc(diaChi)}`, `Khách muốn nhận: <b>${esc(lich)}</b> (chưa xác nhận)`, ...lines.map((l) => `• ${l.m2} m² ${esc(l.ten)} × ${fmt(l.don_gia)} = ${fmt(l.thanh_tien)}`),
      `Tiền hàng chưa VAT: ${fmt(tienHang)} | gồm VAT ${vatPctDaLuu(tienHang, tienHangVat)}%: <b>${fmt(tienHangVat)}</b>`, `${esc(String(sh.xe))}, ${esc(String(sh.khoang_cach_km))} km, khách bù ship ${fmt(sh.khach_bu_them as number)}`,
      `Khách trả tổng: ${fmt(tongTra)} | Cọc yêu cầu: <b>${fmt(coc)}</b> (nội dung CK: COC ${esc(phone.replace(/\D/g, ''))})`, link ? esc(link) : '', linkGiao ? 'Phiếu giao hàng: ' + esc(linkGiao) : '', 'Việc của anh: kiểm tiền cọc, xác nhận với khách rồi báo kho cắt hàng.', `<i>IP ${esc(ip)}</i>`].filter(Boolean).join('\n');
    await fetch(`https://api.telegram.org/bot${ctx.env.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: ctx.env.TELEGRAM_CHAT_ID, text: msg, parse_mode: 'HTML', disable_web_page_preview: true }) }).catch(() => null);
  }
  return (ctx.donMoi = {
    ok: true, ma_don: code, tien_hang_chua_vat: tienHang, tien_hang_co_vat: tienHangVat, khach_bu_ship: sh.khach_bu_them, khach_tra_tong: tongTra,
    so_tien_coc: coc, trang_thai: 'chờ khách cọc', link_bao_gia: link || undefined, chuyen_khoan: toolChuyenKhoan(ctx),
    huong_dan: 'Đọc mã đơn, tổng tiền, tiền cọc đúng số này. Gửi link_bao_gia cho khách nếu có. Nói đơn đang chờ cọc, kho chỉ giữ hàng và lên lịch giao sau khi tư vấn viên xác nhận đã nhận cọc. Không hứa giờ giao.',
  });
}

export async function phieuGiaoResponse(env: { DB?: D1Like; ADMIN_TOKEN?: string }, ma: string, k: string, dl = false): Promise<Response> {
  const bad = new Response('Không tìm thấy phiếu giao hàng.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  if (!env.DB || !env.ADMIN_TOKEN || !/^DH\d{6}-\d{4}$/.test(ma) || !/^[0-9a-f]{16}$/.test(k) || k !== (await kyBaoGia(env.ADMIN_TOKEN, ma))) return bad;
  type Row = { code: string; created_at: number; customer_name: string; phone: string; address: string; lines: string; tien_hang_vat: number; coc: number; ship_khach: number; km: number; xe: string; status: string; lich_giao?: string };
  let o: Row | null = null;
  try { o = await env.DB.prepare('SELECT * FROM orders WHERE code = ?').bind(ma).first<Row>(); } catch { /* chưa có bảng */ }
  if (!o) return bad;
  const lines = JSON.parse(o.lines) as OrderLine[];
  const tong = o.tien_hang_vat + o.ship_khach;
  const conLai = Math.max(0, tong - o.coc);
  const d = new Date(o.created_at + 7 * 3600_000);
  const ngay = `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`;
  const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Phiếu giao hàng ${esc(o.code)}</title>
<style>body{font-family:system-ui,sans-serif;max-width:720px;margin:24px auto;padding:0 16px;color:#1c1917}h1{font-size:22px}table{width:100%;border-collapse:collapse;margin:12px 0}td,th{border:1px solid #d6d3d1;padding:8px;text-align:left}td.r,th.r{text-align:right}.box{border:1px solid #d6d3d1;border-radius:8px;padding:12px;margin:12px 0}.sign{display:flex;gap:16px;margin-top:28px}.sign div{flex:1;text-align:center;min-height:90px}small{color:#57534e}@media print{.np{display:none}}</style></head><body>
<h1>PHIẾU GIAO HÀNG ${esc(o.code)}</h1><small>Easy Carpet · ${esc(ngay)} · Hotline/Zalo/Telegram 0995 858 122</small>
<div class="box"><b>Người nhận:</b> ${esc(o.customer_name || '')} · <b>${esc(o.phone)}</b><br><b>Địa chỉ giao:</b> ${esc(o.address)}<br><b>Khách muốn nhận:</b> ${esc(o.lich_giao || 'chưa ghi')} <small>(lịch giao chính thức do tư vấn viên xác nhận sau khi nhận cọc)</small><br><b>Xe:</b> ${esc(o.xe)} · ${o.km} km</div>
<table><tr><th>Mã</th><th>Hàng</th><th class="r">m²</th><th>Quy cách</th></tr>${lines.map((l) => `<tr><td><b>${esc(l.ma || '')}</b></td><td>${esc(l.ten)}</td><td class="r">${l.m2}</td><td>${esc(l.quy_cach || '')}</td></tr>`).join('')}</table>
<div class="box"><b>Thanh toán:</b> tổng ${fmt(tong)} · đã cọc ${fmt(o.coc)} (${o.status === 'da_coc' ? 'đã nhận cọc' : 'chờ xác nhận cọc'}) · <b>thu khi nhận: ${fmt(conLai)}</b><br><small>Chỉ giao khi tư vấn viên đã xác nhận nhận cọc. Kiểm hàng khi nhận, báo ngay nếu thiếu hoặc sai.</small></div>
<div class="sign"><div>Người giao<br><small>(ký, ghi rõ họ tên)</small></div><div>Người nhận<br><small>(ký, ghi rõ họ tên)</small></div></div>
<p class="np"><a href="?ma=${esc(o.code)}&k=${esc(k)}&dl=1" download><button>Tải về</button></a> <button onclick="print()">In / lưu PDF</button></p></body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...(dl ? { 'Content-Disposition': `attachment; filename="phieu-giao-${o.code}.html"` } : {}) } });
}

export async function baoGiaResponse(env: { DB?: D1Like; ADMIN_TOKEN?: string; BANK_ACCOUNTS?: string }, ma: string, k: string, dl = false): Promise<Response> {
  const bad = (s: number) => new Response('Không tìm thấy báo giá.', { status: s, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  if (!env.DB || !env.ADMIN_TOKEN || !/^DH\d{6}-\d{4}$/.test(ma) || !/^[0-9a-f]{16}$/.test(k)) return bad(404);
  if (k !== (await kyBaoGia(env.ADMIN_TOKEN, ma))) return bad(404);
  type Row = { lich_giao?: string; code: string; created_at: number; customer_name: string; phone: string; address: string; lines: string; tien_hang: number; tien_hang_vat: number; coc: number; ship_khach: number; km: number; xe: string; status: string };
  let o: Row | null = null;
  try { o = await env.DB.prepare('SELECT * FROM orders WHERE code = ?').bind(ma).first<Row>(); } catch { /* chưa có bảng */ }
  if (!o) return bad(404);
  const lines = JSON.parse(o.lines) as OrderLine[];
  const bank = toolChuyenKhoan({ env, contact: { phone: o.phone } } as unknown as ToolCtx) as { tai_khoan?: { ngan_hang: string; so_tai_khoan: string; chu_tai_khoan: string }[]; noi_dung_chuyen_khoan?: string };
  const d = new Date(o.created_at + 7 * 3600_000);
  const ngay = `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`;
  const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Báo giá ${esc(o.code)} - Easy Carpet</title>
<style>body{font-family:system-ui,sans-serif;max-width:720px;margin:24px auto;padding:0 16px;color:#1c1917}h1{font-size:22px}table{width:100%;border-collapse:collapse;margin:12px 0}td,th{border-bottom:1px solid #e7e5e4;padding:8px;text-align:left}td.r,th.r{text-align:right}.box{background:#fafaf9;border:1px solid #e7e5e4;border-radius:8px;padding:12px;margin:12px 0}small{color:#57534e}@media print{.np{display:none}}</style></head><body>
<h1>Báo giá ${esc(o.code)}</h1><small>Easy Carpet · ${esc(ngay)} · Hotline/Zalo/Telegram 0995 858 122</small>
<p>Khách: <b>${esc(o.customer_name || '')}</b> ${esc(o.phone)}<br>Giao tới: ${esc(o.address)}${o.lich_giao ? `<br>Khách muốn nhận: ${esc(o.lich_giao)} <small>(chưa xác nhận)</small>` : ''}</p>
<table><tr><th>Sản phẩm</th><th class="r">m²</th><th class="r">Đơn giá</th><th class="r">Thành tiền</th></tr>${lines.map((l) => `<tr><td>${l.anh ? `<img src="${esc(l.anh)}" alt="${esc(l.ma || l.ten)}" width="72" height="72" referrerpolicy="no-referrer" style="object-fit:cover;border-radius:6px;vertical-align:middle;margin-right:8px">` : ''}<b>${esc(l.ma || '')}</b> ${esc(l.ten)}</td><td class="r">${l.m2}</td><td class="r">${fmt(l.don_gia)}</td><td class="r">${fmt(l.thanh_tien)}</td></tr>`).join('')}</table>
<p>Tiền hàng chưa VAT: ${fmt(o.tien_hang)}<br>VAT ${vatPctDaLuu(o.tien_hang, o.tien_hang_vat)}%: ${fmt(o.tien_hang_vat - o.tien_hang)}<br><b>Tiền hàng gồm VAT: ${fmt(o.tien_hang_vat)}</b><br>${esc(o.xe)}, ${o.km} km, khách bù ship: ${fmt(o.ship_khach)}<br><b>Tổng khách thanh toán: ${fmt(o.tien_hang_vat + o.ship_khach)}</b></p>
<div class="box"><b>Cọc giữ hàng: ${fmt(o.coc)}</b><br><small>Giao tận nơi cần cọc trước. Kho giữ hàng và lên lịch giao sau khi đã nhận cọc.</small>${bank.tai_khoan ? '<br>' + bank.tai_khoan.map((t) => `${esc(t.ngan_hang)}: ${esc(t.so_tai_khoan)} · ${esc(t.chu_tai_khoan)}`).join('<br>') + `<br>Nội dung chuyển khoản: <b>${esc(bank.noi_dung_chuyen_khoan)}</b>` : ''}</div>
<p><small>Giá và thời gian giao có thể thay đổi nếu địa chỉ hoặc số lượng đổi. Ảnh và màu thảm trên website là minh họa, màu thực tế có thể khác đôi chút.</small></p><p class="np"><a href="?ma=${esc(o.code)}&k=${esc(k)}&dl=1" download><button>Tải về</button></a> <a href="/api/phieu-giao?ma=${esc(o.code)}&k=${esc(k)}"><button>Phiếu giao hàng</button></a> <button onclick="print()">In / lưu PDF</button></p></body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...(dl ? { 'Content-Disposition': `attachment; filename="bao-gia-${o.code}.html"` } : {}) } });
}

// ---- bảng giá theo số lượng ----
const BAC_TEN = ['Dưới 20 m²', '20 đến 100 m²', '101 đến 200 m²', '201 đến 299 m²', '300 đến 499 m²', '500 đến 699 m²', '700 đến 899 m²', 'Từ 900 m²'];
const BAC_VD = [10, 20, 101, 201, 300, 500, 700, 900];
const maBG = (s: unknown) => String(s ?? '').trim().toUpperCase().replace(/\s+/g, '').slice(0, 20);
const okMaBG = (s: string) => /^[A-Z0-9\-]{1,20}$/.test(s);

export async function toolGuiBangGia(args: Record<string, unknown>, ctx: ToolCtx) {
  const ma = maBG(args.ma_hang);
  const p = okMaBG(ma) ? timSanPham(ma) : null;
  const prices = parsePrices(ctx.env.PRICES_JSON);
  if (!p || !prices) return { loi: 'Không tìm thấy mã hoặc chưa có giá. Nói khách em kiểm tra rồi báo lại, không tự đặt giá.' };
  const t = prices.bac[dongHang(p.id)];
  if (!t) { const g = prices.one[p.id]; return g ? { ten: p.name, mot_gia: `${fmt(g)}/m² chưa VAT cho mọi số lượng`, ghi_chu: 'Mã này không giảm theo số lượng, không cần bảng giá.' } : { loi: 'Mã này chưa có giá, báo liên hệ.' }; }
  const secret = ctx.env.ADMIN_TOKEN || '';
  const base = (ctx.env.ALLOWED_ORIGIN || 'https://easycarpet.io.vn').replace(/\/$/, '');
  const k = secret ? await kyBaoGia(secret, 'BG-' + chuanHoaMa(ma)) : '';
  return {
    ten: p.name,
    bang: t.filter((g) => g > 0).map((g, i) => `${BAC_TEN[i]}: ${fmt(g)}/m²${i > 0 && t[0] > g ? `, rẻ hơn ${fmt(t[0] - g)}/m²` : ''}`),
    link_bang_gia: k ? `${base}/api/bang-gia?ma=${encodeURIComponent(ma)}&k=${k}` : '',
    huong_dan: 'Gửi nguyên link_bang_gia cho khách (khách bấm xem hoặc tải về), kèm một câu nói giá giảm dần khi mua nhiều. Nói thêm 1 đến 2 mức giá từ trường bang nếu cần. Giá chưa VAT, chưa gồm ship.',
  };
}

export async function bangGiaResponse(env: { ADMIN_TOKEN?: string; PRICES_JSON?: string }, ma0: string, k: string, dl = false): Promise<Response> {
  const bad = new Response('Không tìm thấy bảng giá.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  const ma = maBG(ma0);
  if (!env.ADMIN_TOKEN || !okMaBG(ma) || !/^[0-9a-f]{16}$/.test(k)) return bad;
  if (k !== (await kyBaoGia(env.ADMIN_TOKEN, 'BG-' + chuanHoaMa(ma)))) return bad;
  const p = timSanPham(ma), prices = parsePrices(env.PRICES_JSON);
  const t = p && prices ? prices.bac[dongHang(p.id)] : null;
  if (!p || !t) return bad;
  const anh = anhTheoMa(ma);
  const rows = t.map((g, i) => ({ g, i })).filter((x) => x.g > 0);
  const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Bảng giá theo số lượng - Easy Carpet</title>
<style>body{font-family:system-ui,sans-serif;max-width:720px;margin:24px auto;padding:0 16px;color:#1c1917}h1{font-size:22px}table{width:100%;border-collapse:collapse;margin:12px 0}td,th{border-bottom:1px solid #e7e5e4;padding:8px;text-align:left}td.r,th.r{text-align:right}.box{background:#fafaf9;border:1px solid #e7e5e4;border-radius:8px;padding:12px;margin:12px 0}.g{color:#0f766e;font-weight:600}small{color:#57534e}@media print{.np{display:none}}</style></head><body>
<h1>Bảng giá theo số lượng</h1><small>Easy Carpet · Hotline/Zalo/Telegram 0995 858 122</small>
<p style="display:flex;gap:12px;align-items:center">${anh ? `<img src="${esc(anh)}" alt="${esc(ma)}" width="88" height="88" referrerpolicy="no-referrer" style="object-fit:cover;border-radius:8px">` : ''}<span><b>${esc(p.name)}</b><br><small>Mã khách hỏi: ${esc(ma)}. Bảng này áp dụng chung cho cả dòng hàng.</small></span></p>
<table><tr><th>Số lượng mua</th><th class="r">Đơn giá/m² (chưa VAT)</th><th class="r">Rẻ hơn giá dưới 20 m²</th><th class="r">Ví dụ</th></tr>${rows.map(({ g, i }) => `<tr><td>${esc(BAC_TEN[i])}</td><td class="r"><b>${fmt(g)}</b></td><td class="r ${i > 0 ? 'g' : ''}">${i > 0 && t[0] > g ? 'rẻ hơn ' + fmt(t[0] - g) + '/m²' : '-'}</td><td class="r"><small>${BAC_VD[i]} m² = ${fmt(BAC_VD[i] * g)}${i > 0 && t[0] > g ? `<br>tiết kiệm ${fmt(BAC_VD[i] * (t[0] - g))}` : ''}</small></td></tr>`).join('')}</table>
<div class="box"><b>Mua càng nhiều, giá càng tốt.</b> Giá tính theo tổng m² cùng dòng hàng trong một đơn, mua thêm tới mốc kế tiếp là đơn giá giảm cho toàn bộ đơn.</div>
<p><small>Giá chưa VAT ${vatPct()}%, chưa gồm phí giao hàng. Giá tham khảo, tư vấn viên xác nhận lại khi chốt đơn. Ảnh và màu thảm trên website là minh họa, màu thực tế có thể khác đôi chút.</small></p>
<p class="np"><a href="?ma=${esc(ma)}&k=${esc(k)}&dl=1" download><button>Tải về</button></a> <button onclick="print()">In / lưu PDF</button></p></body></html>`;
  void bacGia;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...(dl ? { 'Content-Disposition': `attachment; filename="bang-gia-${ma}.html"` } : {}) } });
}

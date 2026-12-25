// Cổng Zalo cho Easy Carpet (zca-js, không chính thức). Chạy trên máy công ty, 24/7.
// Biến môi trường: SITE_URL (https://...), ZALO_GATEWAY_KEY (giống Secret trên Cloudflare).
// Lần đầu: npm run login (quét mã QR bằng điện thoại có số Zalo). Sau đó: npm start.
import { Zalo, ThreadType } from 'zca-js';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const SITE = (process.env.SITE_URL || '').replace(/\/$/, '');
const KEY = process.env.ZALO_GATEWAY_KEY || '';
const SESSION = fileURLToPath(new URL('./zalo-session.json', import.meta.url));
const PAUSE_MIN = Number(process.env.HUMAN_PAUSE_MIN || 30); // anh nhắn tay vào cuộc trò chuyện thì AI nghỉ chừng này phút
const MAX_PER_MIN = 6; // chặn một khách gửi dồn dập
if (!SITE || KEY.length < 24) { console.error('Thiếu SITE_URL hoặc ZALO_GATEWAY_KEY (ít nhất 24 ký tự).'); process.exit(1); }

const zalo = new Zalo({ selfListen: true, logging: false });
let api;
if (process.argv.includes('--login') || !fs.existsSync(SESSION)) {
  console.log('Đăng nhập bằng mã QR: mở ảnh qr.png (cùng thư mục) và quét bằng ứng dụng Zalo trên điện thoại.');
  const qrPath = fileURLToPath(new URL('./qr.png', import.meta.url));
  api = await zalo.loginQR({ qrPath }, (ev) => {
    if (ev.type === 0) ev.actions.saveToFile(qrPath).then(() => console.log('Đã tạo qr.png, hãy quét bằng Zalo trên điện thoại.')).catch((e) => console.error('Không lưu được QR:', e?.message || e));
    else if (ev.type === 1) { console.log('Mã QR hết hạn, tạo mã mới...'); ev.actions.retry(); }
    else if (ev.type === 2) console.log('Đã quét, hãy bấm xác nhận trên điện thoại.');
    else if (ev.type === 3) { console.error('Đã từ chối đăng nhập.'); process.exit(1); }
  });
  const ctx = api.getContext();
  fs.writeFileSync(SESSION, JSON.stringify({ cookie: api.getCookie().toJSON().cookies, imei: ctx.imei, userAgent: ctx.userAgent }), { mode: 0o600 });
  console.log('Đã lưu phiên đăng nhập. Chạy: npm start');
  if (process.argv.includes('--login')) process.exit(0);
} else {
  api = await zalo.login(JSON.parse(fs.readFileSync(SESSION, 'utf8')));
}

const pausedUntil = new Map(); // thread -> thời điểm AI được trả lời lại
const recent = new Map(); // thread -> các mốc giờ tin gần đây
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

api.listener.on('message', async (msg) => {
  try {
    const thread = String(msg.threadId || '');
    if (msg.type !== ThreadType.User || !thread) return; // chỉ chat riêng, bỏ qua nhóm
    if (msg.isSelf) { pausedUntil.set(thread, Date.now() + PAUSE_MIN * 60_000); return; } // anh nhắn tay: AI nhường
    const text = typeof msg.data?.content === 'string' ? msg.data.content.trim() : '';
    if (!text) return; // ảnh, sticker, file: để anh xử lý
    if ((pausedUntil.get(thread) || 0) > Date.now()) return;
    const now = Date.now(); const ts = (recent.get(thread) || []).filter((t) => now - t < 60_000); ts.push(now); recent.set(thread, ts);
    if (ts.length > MAX_PER_MIN) return;
    const r = await fetch(`${SITE}/api/zalo`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + KEY }, body: JSON.stringify({ thread, text }), signal: AbortSignal.timeout(60_000) });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j?.ok || !j.reply) { console.error('AI lỗi', r.status, j?.error); return; }
    await sleep(1500 + Math.random() * 3500); // chờ một chút cho giống người gõ
    await api.sendMessage({ msg: String(j.reply).slice(0, 2000) }, thread, ThreadType.User);
  } catch (e) { console.error('Lỗi xử lý tin:', e?.message || e); }
});
api.listener.on('error', (e) => console.error('Listener lỗi:', e?.message || e));
api.listener.on('closed', (code) => { console.error('Mất kết nối Zalo, mã', code, '. Thoát để dịch vụ tự chạy lại.'); process.exit(2); });
api.listener.start();
console.log('Cổng Zalo đang chạy. Đừng mở Zalo Web trên trình duyệt cùng lúc, listener sẽ bị dừng.');

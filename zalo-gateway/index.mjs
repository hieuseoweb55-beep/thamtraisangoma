// Cổng Zalo cho Easy Carpet (zca-js, không chính thức). Chạy trên máy công ty, 24/7. Hướng dẫn: README.md.
// Cấu hình đọc từ cau-hinh.txt (tạo bằng 1-cai-dat.bat) hoặc biến môi trường: SITE_URL, ZALO_GATEWAY_KEY.
// Mã thoát: 2 = lỗi tạm, chạy lại được; 3 = cần người xử lý; 4 = Zalo Web đang mở ở nơi khác.
import { Zalo, ThreadType } from 'zca-js';
import fs from 'node:fs';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const file = (n) => fileURLToPath(new URL('./' + n, import.meta.url));
const CONFIG = file('cau-hinh.txt'), SESSION = file('zalo-session.json'), QR = file('qr.png');
if (fs.existsSync(CONFIG)) for (const line of fs.readFileSync(CONFIG, 'utf8').split(/\r?\n/)) {
  const m = /^\uFEFF?\s*([A-Z_]+)\s*=\s*(.*?)\s*$/.exec(line);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}
const SITE = (process.env.SITE_URL || '').replace(/\/$/, '');
const KEY = process.env.ZALO_GATEWAY_KEY || '';
const PAUSE_MIN = Number(process.env.HUMAN_PAUSE_MIN || 10); // anh nhắn tay thì AI nghỉ chừng này phút, tính từ tin nhắn tay cuối cùng
const MAX_PER_MIN = 6; // chặn một khách gửi dồn dập
const log = (...a) => console.log(new Date().toLocaleTimeString('vi-VN'), ...a);
const dung = (ma, ...a) => { console.error(...a); process.exit(ma); };
if (!SITE || KEY.length < 24) dung(3, 'Thiếu SITE_URL hoặc ZALO_GATEWAY_KEY (ít nhất 24 ký tự). Chạy lại 1-cai-dat.bat.');

// Kiểm tra khóa với web: gửi yêu cầu rỗng, đúng khóa thì web trả 400 (thiếu dữ liệu), không tốn lượt AI.
const goiWeb = (body, ms) => fetch(`${SITE}/api/zalo`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + KEY }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });
const st = await goiWeb({}, 20_000).then((r) => r.status).catch((e) => dung(2, 'Không vào được', SITE, '-', e?.message || e));
if (st === 503) dung(3, 'Web CHƯA có Secret ZALO_GATEWAY_KEY. Thêm trên Cloudflare rồi bấm Deploy.');
if (st === 403) dung(3, 'Khóa KHÔNG KHỚP: ZALO_GATEWAY_KEY trong cau-hinh.txt khác với trên Cloudflare.');
if (st !== 400) dung(2, 'Web trả mã lạ', st, 'khi kiểm tra khóa.');
log('Kết nối web: OK, khóa khớp.');
if (process.argv.includes('--check')) process.exit(0);

const zalo = new Zalo({ selfListen: true, logging: false });
let api;
if (process.argv.includes('--login')) {
  try {
    api = await zalo.loginQR({ qrPath: QR }, (ev) => {
      if (ev.type === 0) ev.actions.saveToFile(QR).then(() => {
        log('Đã tạo mã QR (qr.png). Mở Zalo trên điện thoại, bấm biểu tượng quét QR và quét.');
        if (process.platform === 'win32') spawn('cmd', ['/c', 'start', '', QR], { detached: true, stdio: 'ignore' }).unref();
      }).catch((e) => console.error('Không lưu được QR:', e?.message || e));
      else if (ev.type === 1) { log('Mã QR hết hạn, tạo mã mới...'); ev.actions.retry(); }
      else if (ev.type === 2) log('Đã quét, hãy bấm xác nhận trên điện thoại.');
      else if (ev.type === 3) dung(3, 'Đã từ chối đăng nhập.');
    });
  } catch (e) { dung(3, 'Đăng nhập không thành công:', e?.message || e); }
  const ctx = api.getContext();
  fs.writeFileSync(SESSION, JSON.stringify({ cookie: api.getCookie().toJSON().cookies, imei: ctx.imei, userAgent: ctx.userAgent }), { mode: 0o600 });
  fs.rmSync(QR, { force: true });
  log('Đăng nhập xong, đã lưu phiên. Giờ chạy 3-chay.bat.');
  process.exit(0);
}
// Chỉ cho một cổng Easy Carpet chạy trên máy: hai bản cùng lúc sẽ ngắt kết nối của nhau.
await new Promise((ok) => {
  const khoa = net.createServer();
  khoa.once('error', (e) => (e.code === 'EADDRINUSE' ? dung(3, 'Cổng Zalo Easy Carpet ĐANG CHẠY ở cửa sổ khác rồi. Đóng cửa sổ này lại là được.') : ok()));
  khoa.listen(47915, '127.0.0.1', () => { khoa.unref(); ok(); });
});
if (!fs.existsSync(SESSION)) dung(3, 'Chưa đăng nhập Zalo. Chạy 2-dang-nhap.bat trước.');
try { api = await zalo.login(JSON.parse(fs.readFileSync(SESSION, 'utf8'))); }
catch (e) {
  const zaloTuChoi = e?.name === 'ZcaApiError' || e instanceof SyntaxError;
  dung(zaloTuChoi ? 3 : 2, 'Không đăng nhập lại được:', e?.message || e, zaloTuChoi ? '. Chạy lại 2-dang-nhap.bat để quét QR.' : '');
}

const pausedUntil = new Map(); // thread -> thời điểm AI được trả lời lại
const recent = new Map(); // thread -> các mốc giờ tin gần đây
const daBaoCho = new Map(); // thread -> tới lúc nào thì chưa gửi lại câu báo chờ
const daGui = []; // tin do cổng vừa gửi: { thread, text, id }
const dangGuiAnh = new Map(); // thread -> tới lúc nào thì tin ảnh dội về vẫn tính là của cổng
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Zalo gửi lại cho cổng cả tin do chính cổng gửi. Phải nhận ra để không tưởng là người nhắn tay.
async function laTinCuaCong(thread, msg) {
  const text = typeof msg.data?.content === 'string' ? msg.data.content.trim() : null;
  if (text === null && (dangGuiAnh.get(thread) || 0) > Date.now()) return true;
  const khop = () => daGui.some((x) => x.thread === thread && ((text !== null && x.text === text) || (x.id && x.id === String(msg.data?.msgId))));
  if (khop()) return true;
  await sleep(3000); // tin có thể về trước khi lệnh gửi trả mã tin
  return khop();
}

// Tải ảnh mẫu, chỉ từ trang ảnh của shop, và đọc kích thước (Zalo cần để hiện đúng khung).
async function taiAnh(url) {
  const u = new URL(url);
  if (u.protocol !== 'https:' || !['gomacarpet.com', 'www.gomacarpet.com', 'easycarpet.io.vn'].includes(u.hostname)) throw new Error('nguồn ảnh lạ');
  const r = await fetch(u, { headers: { Accept: 'image/jpeg,image/png' }, signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new Error('tải ảnh lỗi ' + r.status);
  const d = Buffer.from(await r.arrayBuffer());
  if (d.length > 10_000_000) throw new Error('ảnh quá lớn');
  if (d.length > 24 && d.readUInt32BE(0) === 0x89504e47) return { data: d, ext: 'png', width: d.readUInt32BE(16), height: d.readUInt32BE(20) };
  if (d.length > 4 && d.readUInt16BE(0) === 0xffd8) for (let i = 2; i + 9 < d.length;) {
    if (d[i] !== 0xff) break;
    const m = d[i + 1];
    if (m === 0xff) { i++; continue; }
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { data: d, ext: 'jpg', width: d.readUInt16BE(i + 7), height: d.readUInt16BE(i + 5) };
    i += 2 + d.readUInt16BE(i + 2);
  }
  throw new Error('không đọc được ảnh');
}

async function guiChu(thread, text) {
  const tin = { thread, text: text.slice(0, 2000).trim(), id: '' };
  daGui.push(tin); if (daGui.length > 200) daGui.shift();
  const kq = await api.sendMessage({ msg: tin.text }, thread, ThreadType.User);
  tin.id = String(kq?.message?.msgId ?? '');
}

// Gửi từng ảnh kèm mã, cách nhau vài giây. Ảnh nào hỏng thì gửi link của mã đó thay thế.
async function guiAnhMau(thread, photos, nghi) {
  const hong = []; let n = 0;
  for (const p of photos.slice(0, 3)) {
    await sleep(1200 + Math.random() * 1800);
    if (nghi()) return;
    try {
      const a = await taiAnh(p.anh);
      dangGuiAnh.set(thread, Date.now() + 60_000);
      const kq = await api.sendMessage({ msg: String(p.chu_thich || ''), attachments: [{ data: a.data, filename: `mau-${n + 1}.${a.ext}`, metadata: { totalSize: a.data.length, width: a.width, height: a.height } }] }, thread, ThreadType.User);
      daGui.push({ thread, text: '', id: String(kq?.attachment?.[0]?.msgId ?? '') }); if (daGui.length > 200) daGui.shift();
      n++;
    } catch (e) { console.error('Không gửi được ảnh', p.chu_thich, '-', e?.message || e); if (p.link) hong.push(`${p.chu_thich}: ${p.link}`); }
    finally { dangGuiAnh.set(thread, Date.now() + 5_000); }
  }
  if (nghi()) return;
  if (hong.length) await guiChu(thread, 'Dạ ảnh đang bị lỗi, anh/chị xem tạm ở link giúp em ạ:\n' + hong.join('\n'));
  else if (!n) await guiChu(thread, `Dạ ảnh đang bị lỗi, anh/chị xem tạm các mẫu tại ${SITE}/mau-tham giúp em ạ.`);
  if (n) log(`Đã gửi ${n} ảnh mẫu.`);
}

api.listener.on('message', async (msg) => {
  try {
    const thread = String(msg.threadId || '');
    if (msg.type !== ThreadType.User || !thread) return; // chỉ chat riêng, bỏ qua nhóm
    if (msg.isSelf) { // anh nhắn tay: AI nhường
      if (!(await laTinCuaCong(thread, msg))) { pausedUntil.set(thread, Date.now() + PAUSE_MIN * 60_000); log(`Có người nhắn tay, AI nghỉ ${PAUSE_MIN} phút ở cuộc này.`); }
      return;
    }
    const text = typeof msg.data?.content === 'string' ? msg.data.content.trim() : '';
    if (!text) { log('Khách gửi ảnh, sticker hoặc file: để anh xử lý.'); return; }
    const nghi = () => (pausedUntil.get(thread) || 0) > Date.now();
    if (nghi()) return;
    const now = Date.now(); const ts = (recent.get(thread) || []).filter((t) => now - t < 60_000); ts.push(now); recent.set(thread, ts);
    if (ts.length > MAX_PER_MIN) return;
    log('Có tin khách, đang hỏi AI...');
    const hoi = () => goiWeb({ thread, text, anh: true }, 110_000).then(async (r) => { const j = await r.json().catch(() => null); return r.ok && j?.ok && j.reply ? j : { hong: `${r.status} ${j?.error ?? ''}` }; }).catch((e) => ({ hong: e?.message || String(e) }));
    let j = await hoi();
    if (j.hong) { log('Web lỗi, thử lại một lần:', j.hong); await sleep(3000); j = await hoi(); }
    if (j.hong) { // web hỏng hẳn: vẫn báo khách một câu, tối đa 10 phút một lần
      log('AI KHÔNG TRẢ LỜI ĐƯỢC, anh nhắn khách giúp:', j.hong);
      if (!nghi() && (daBaoCho.get(thread) || 0) < Date.now()) { daBaoCho.set(thread, Date.now() + 600_000); await guiChu(thread, 'Dạ em nhận được tin rồi ạ. Hệ thống đang chậm, em kiểm tra và nhắn lại mình sớm nhé. Cần gấp mình gọi giúp em 0995 858 122 ạ.'); }
      return;
    }
    await sleep(1500 + Math.random() * 3500); // chờ một chút cho giống người gõ
    if (nghi()) return; // anh vừa nhắn tay trong lúc AI soạn
    await guiChu(thread, String(j.reply));
    log(j.loi ? 'AI KHÔNG TRẢ LỜI ĐƯỢC, đã báo khách chờ và báo Telegram. Anh nhắn khách giúp.' : 'AI đã trả lời.');
    if (Array.isArray(j.photos) && j.photos.length) await guiAnhMau(thread, j.photos, nghi);
  } catch (e) { console.error('Lỗi xử lý tin:', e?.message || e); }
});
api.listener.on('connected', () => log('Đã nối Zalo, đang chờ tin khách. Để cửa sổ này mở.'));
api.listener.on('error', (e) => console.error('Listener lỗi:', e?.message || e));
api.listener.on('closed', (code) => {
  if (code === 3000 || code === 3003) dung(4, 'Zalo Web đang mở ở nơi khác nên cổng bị ngắt. Đóng tab chat.zalo.me của số này.');
  dung(2, 'Mất kết nối Zalo, mã', code);
});
api.listener.start({ retryOnClose: true });
// Khi file này được cập nhật thì thoát để 3-chay.bat tự mở lại bản mới sau 60 giây.
fs.watchFile(fileURLToPath(import.meta.url), { interval: 15_000 }, (moi, cu) => { if (moi.mtimeMs !== cu.mtimeMs && moi.size > 0) dung(2, 'Có bản cổng mới, đang khởi động lại...'); });

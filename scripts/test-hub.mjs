// Kiểm thử hộp thư chung: ghi lịch sử chat, việc phát sinh, API admin có mã. D1 giả bằng bộ nhớ.
import assert from 'node:assert/strict';
import worker from '../worker/index.ts';

const tables = { conversations: [], messages: [], tasks: [] };
const log = [];
const mk = (sql, args) => ({
  run: async () => { log.push([sql, args]); return {}; },
  all: async () => ({ results: sql.includes('FROM tasks') ? tables.tasks : sql.includes('FROM conversations') ? tables.conversations : sql.includes('FROM messages') ? tables.messages : [] }),
  first: async () => ({ convs: 1, questions: 2, ai_done: 1, need_you: 1, n: 1 }),
});
const DB = { prepare: (sql) => ({ bind: (...a) => { const o = mk(sql, a); o.sql = sql; o.args = a; return o; } }), batch: async (st) => { for (const s of st) { log.push([s.sql, s.args]); if (/INSERT INTO tasks/.test(s.sql)) tables.tasks.push({ kind: s.args[0], title: s.args[1] }); if (/INSERT INTO messages/.test(s.sql)) tables.messages.push({ role: s.args[1], text: s.args[2] }); } return []; } };

const SID = 'abcdef123456';
let n = 0;
globalThis.fetch = async (url) => {
  const u = String(url);
  if (u.includes('gas.test/proxy')) {
    n++;
    if (n === 1) return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ functionCall: { name: 'ghi_lien_he', args: { ten: 'Lan', sdt: '0912345678', ghi_chu: 'xin mẫu' } } }] } }] }));
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Em đã ghi lại số của chị ạ.' }] } }] }));
  }
  return new Response('{"ok":true}');
};
const env = { DB, GOMA_AI_PROXY: 'https://gas.test/proxy', ADMIN_TOKEN: 'tok-test', TELEGRAM_BOT_TOKEN: 't', TELEGRAM_CHAT_ID: '1', PRICES_JSON: '{"bac":{},"one":{}}' };
const waits = []; const ctx = { waitUntil: (p) => waits.push(p) };
const call = (path, body, e = env, headers = {}, method = 'POST') => worker.fetch(new Request('https://x.test' + path, { method, headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '5.5.5.' + Math.floor(Math.random() * 250), ...headers }, body: method === 'GET' ? undefined : JSON.stringify(body) }), e, ctx);

let r = await call('/api/agent', { sid: SID, messages: [{ role: 'user', text: 'cho mình xin mẫu, SĐT 0912345678' }] });
let j = await r.json(); assert.equal(r.status, 200); assert.ok(!('events' in j) && !('contact' in j), 'không trả sự kiện nội bộ cho khách');
await Promise.all(waits);
assert.ok(tables.messages.some((m) => m.role === 'user' && m.text.includes('xin mẫu')) && tables.messages.some((m) => m.role === 'assistant'));
assert.ok(tables.tasks.some((t) => t.kind === 'quyet' && /0912345678/.test(t.title)), 'khách để lại SĐT thành việc chờ quyết');
assert.ok(log.some(([sql, a]) => /UPDATE conversations SET phone/.test(sql) && a[0] === '0912345678'));
// sid xấu hoặc không có DB thì không ghi nhưng vẫn trả lời
const before = tables.messages.length; n = 0;
r = await call('/api/agent', { sid: '../x', messages: [{ role: 'user', text: 'hi' }] }); assert.equal(r.status, 200); await Promise.all(waits); assert.equal(tables.messages.length, before);
n = 0; r = await call('/api/agent', { sid: SID, messages: [{ role: 'user', text: 'hi' }] }, { ...env, DB: undefined }); assert.equal(r.status, 200);

// --- admin ---
r = await call('/api/admin/overview', null, env, {}, 'GET'); assert.equal(r.status, 401);
r = await call('/api/admin/overview', null, env, { Authorization: 'Bearer sai' }, 'GET'); assert.equal(r.status, 401);
r = await call('/api/admin/overview', null, { ...env, ADMIN_TOKEN: '' }, { Authorization: 'Bearer ' }, 'GET'); assert.equal(r.status, 503);
r = await call('/api/admin/overview', null, { ...env, DB: undefined }, { Authorization: 'Bearer tok-test' }, 'GET'); assert.equal(r.status, 503);
r = await call('/api/admin/overview', null, env, { Authorization: 'Bearer tok-test' }, 'GET'); j = await r.json(); assert.equal(r.status, 200); assert.equal(j.today.convs, 1); assert.ok(Array.isArray(j.tasks));
r = await call('/api/admin/messages?id=' + SID, null, env, { Authorization: 'Bearer tok-test' }, 'GET'); assert.equal(r.status, 200);
r = await call('/api/admin/messages?id=bad', null, env, { Authorization: 'Bearer tok-test' }, 'GET'); assert.equal(r.status, 400);
r = await call('/api/admin/task-done', { id: 3 }, env, { Authorization: 'Bearer tok-test' }); assert.equal(r.status, 200);
r = await call('/api/admin/task-done', { id: 'x' }, env, { Authorization: 'Bearer tok-test' }); assert.equal(r.status, 400);
console.log('hub: tất cả kiểm thử đạt');
// Không có Telegram vẫn phải lưu SĐT thành việc chờ quyết
{
  n = 0; const t0 = tables.tasks.length;
  const e2 = { DB, GOMA_AI_PROXY: env.GOMA_AI_PROXY, ADMIN_TOKEN: 'tok-test', PRICES_JSON: env.PRICES_JSON };
  const rr = await call('/api/agent', { sid: 'zzzzzzzz9999', messages: [{ role: 'user', text: 'SĐT 0912345678' }] }, e2);
  assert.equal(rr.status, 200); await Promise.all(waits);
  assert.ok(tables.tasks.length > t0, 'không có Telegram vẫn tạo việc');
  console.log('hub: lưu SĐT không cần Telegram đạt');
}

// --- Telegram ---
{
  const sent = [];
  const prev = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u.includes('api.telegram.org') && u.endsWith('/sendMessage')) { sent.push(JSON.parse(init.body)); return new Response('{"ok":true}'); }
    return prev(url, init);
  };
  const e3 = { ...env, TELEGRAM_WEBHOOK_SECRET: 'hook-secret', TELEGRAM_CHAT_ID: '111' };
  const upd = (chat, text, type = 'private') => ({ message: { text, chat: { id: chat, type }, from: { is_bot: false } } });
  const tg = (body, hdr, e = e3) => call('/api/tg', body, e, hdr);
  let r2 = await tg(upd(222, 'xin chào'), {}); assert.equal(r2.status, 403);
  r2 = await tg(upd(222, 'xin chào'), { 'X-Telegram-Bot-Api-Secret-Token': 'sai' }); assert.equal(r2.status, 403);
  r2 = await tg(upd(222, 'xin chào'), { 'X-Telegram-Bot-Api-Secret-Token': 'x' }, { ...env, TELEGRAM_WEBHOOK_SECRET: '' }); assert.equal(r2.status, 503);
  const H = { 'X-Telegram-Bot-Api-Secret-Token': 'hook-secret' };
  r2 = await tg(upd(111, 'tin của chủ shop'), H); await Promise.all(waits); assert.equal(sent.length, 0, 'bỏ qua chat của chủ shop');
  r2 = await tg(upd(-5, 'nhóm', 'group'), H); await Promise.all(waits); assert.equal(sent.length, 0, 'bỏ qua nhóm');
  r2 = await tg(upd(222, '/start'), H); await Promise.all(waits); assert.equal(sent.length, 1); assert.equal(sent[0].chat_id, 222);
  n = 0; const m0 = tables.messages.length;
  r2 = await tg(upd(222, 'cho mình xin mẫu, SĐT 0912345678'), H); assert.equal(r2.status, 200); await Promise.all(waits);
  assert.ok(sent.some((x) => String(x.chat_id) === '111' && /0912345678/.test(x.text)), 'báo cho chủ shop khi khách để SĐT');
  const rep = sent.filter((x) => x.chat_id === 222); assert.equal(rep.length, 2); assert.ok(rep[1].text.length > 5);
  assert.ok(tables.messages.length >= m0 + 2, 'lưu lịch sử telegram');
  assert.ok(log.some(([sql, a]) => /INSERT INTO conversations/.test(sql) && a[0] === 'telegram_222' && a[1] === 'telegram'));
  globalThis.fetch = prev;
  console.log('hub: telegram đạt');
}

// --- Messenger ---
{
  const { createHmac } = await import('node:crypto');
  const sent = [];
  const prev = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith('https://graph.facebook.com/')) { sent.push({ auth: init.headers.Authorization, body: JSON.parse(init.body) }); return new Response('{}'); }
    return prev(url, init);
  };
  const e4 = { ...env, FB_VERIFY_TOKEN: 'ver', FB_APP_SECRET: 'appsec', FB_PAGE_TOKEN: 'ptok' };
  const ev = (text, extra = {}) => ({ object: 'page', entry: [{ messaging: [{ sender: { id: '1234567890' }, message: { text, ...extra } }] }] });
  const post = (obj, sigSecret = 'appsec', e = e4) => {
    const raw = JSON.stringify(obj);
    return worker.fetch(new Request('https://x.test/api/fb', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Hub-Signature-256': 'sha256=' + createHmac('sha256', sigSecret).update(raw).digest('hex'), 'CF-Connecting-IP': '7.7.7.7' }, body: raw }), e, ctx);
  };
  const get = (qs, e = e4) => worker.fetch(new Request('https://x.test/api/fb?' + qs), e, ctx);
  let g = await get('hub.mode=subscribe&hub.verify_token=ver&hub.challenge=abc123'); assert.equal(g.status, 200); assert.equal(await g.text(), 'abc123');
  g = await get('hub.mode=subscribe&hub.verify_token=sai&hub.challenge=abc123'); assert.equal(g.status, 403);
  g = await get('hub.mode=subscribe&hub.verify_token=&hub.challenge=x', { ...e4, FB_VERIFY_TOKEN: '' }); assert.equal(g.status, 403);
  let p2 = await post(ev('hi'), 'sai-chu-ky'); assert.equal(p2.status, 403);
  p2 = await post(ev('hi'), 'appsec', { ...e4, FB_APP_SECRET: '' }); assert.equal(p2.status, 503);
  p2 = await post(ev('echo', { is_echo: true })); await Promise.all(waits); assert.equal(sent.length, 0, 'bỏ qua tin echo');
  n = 0;
  p2 = await post(ev('cho mình xin mẫu, SĐT 0912345678')); assert.equal(p2.status, 200); await Promise.all(waits);
  const rep = sent.filter((x) => x.body.recipient?.id === '1234567890');
  assert.ok(rep.length >= 1 && rep[0].auth === 'Bearer ptok' && rep[0].body.messaging_type === 'RESPONSE' && rep[0].body.message.text.length > 5);
  assert.ok(log.some(([sql, a]) => /INSERT INTO conversations/.test(sql) && a[0] === 'messenger_1234567890' && a[1] === 'messenger'));
  globalThis.fetch = prev;
  console.log('hub: messenger đạt');
}

// --- đăng Facebook ---
{
  const { publishFacebook, cleanMediaUrl, runDuePosts } = await import('../worker/hub/posts.ts');
  const calls = [];
  globalThis.fetch = async (url, init) => { calls.push([String(url), String(init?.body ?? '')]); return new Response(JSON.stringify({ id: '123_456' }), { status: 200 }); };
  assert.equal((await publishFacebook({}, { text: 'a', media_url: null, media_type: 'none' })).ok, false, 'thiếu token thì không gọi');
  const env = { FB_PAGE_ID: '99', FB_PAGE_TOKEN: 'tk' };
  assert.deepEqual(await publishFacebook(env, { text: 'xin chào', media_url: null, media_type: 'none' }), { ok: true, id: '123_456' });
  assert.ok(calls[0][0].endsWith('/99/feed') && calls[0][1].includes('message='));
  await publishFacebook(env, { text: 'c', media_url: 'https://a.vn/x.jpg', media_type: 'image' }); assert.ok(calls[1][0].endsWith('/99/photos') && calls[1][1].includes('url='));
  await publishFacebook(env, { text: 'c', media_url: 'https://a.vn/x.mp4', media_type: 'video' }); assert.ok(calls[2][0].endsWith('/99/videos') && calls[2][1].includes('file_url='));
  globalThis.fetch = async () => new Response(JSON.stringify({ error: { code: 200, message: 'Permissions error' } }), { status: 403 });
  const bad = await publishFacebook(env, { text: 'x', media_url: null, media_type: 'none' }); assert.equal(bad.ok, false); assert.match(bad.error, /Permissions error/);
  assert.equal(cleanMediaUrl('http://a.vn/x.jpg'), null); assert.equal(cleanMediaUrl('https://localhost/x'), null); assert.ok(cleanMediaUrl('https://a.vn/x.jpg'));
  assert.equal(await runDuePosts({}), 0);
}

// --- cổng Zalo ---
{
  const { handleZalo, linkMa, anhMa, maTrongChu, maCanGui, sdtTrongChu, danLienHe } = await import('../worker/hub/zalo.ts');
  const K = 'k'.repeat(30); const lim = () => false;
  const rq = (auth, body) => new Request('https://x.test/api/zalo', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: 'Bearer ' + auth } : {}) }, body: JSON.stringify(body) });
  assert.equal((await handleZalo(rq(K, { thread: '123456789', text: 'a' }), {}, lim)).status, 503, 'chưa có key thì tắt');
  assert.equal((await handleZalo(rq('sai', { thread: '123456789', text: 'a' }), { ZALO_GATEWAY_KEY: K }, lim)).status, 403);
  assert.equal((await handleZalo(rq(K, { thread: '1', text: 'a' }), { ZALO_GATEWAY_KEY: K }, lim)).status, 400);
  const r = await handleZalo(rq(K, { thread: '123456789', text: 'a' }), { ZALO_GATEWAY_KEY: K }, () => true); assert.equal((await r.json()).limited, true);
  assert.equal(linkMa(['sunset 1873', 'KHONG-CO'], 'https://x.test'), 'Xem mã Sunset1873: https://x.test/mau-tham/sunset1873'); assert.equal(linkMa([], 'https://x.test'), '');
  const a = anhMa(['C101', 'c102', 'C103', 'C104'], ['https://gomacarpet.com/z.jpg'], 'https://x.test'); assert.equal(a.length, 3); assert.equal(a[0].chu_thich, 'Mã C101'); assert.match(a[0].anh, /^https:\/\/gomacarpet\.com\//); assert.equal(a[0].link, 'https://x.test/mau-tham/c101');
  assert.deepEqual(anhMa(['KHONG-CO'], ['https://gomacarpet.com/z.jpg'], 'https://x.test'), [{ chu_thich: '', anh: 'https://gomacarpet.com/z.jpg', link: '' }]);
  // khách hỏi ảnh mà trợ lý quên gọi công cụ: lấy mã từ câu trả lời, rồi từ lượt trước
  assert.deepEqual(maTrongChu('mã c204 và C104, Forest 04, giá 100.000đ/m²'), ['C204', 'C104', 'FOREST-04']); assert.deepEqual(maTrongChu('C1045 hoặc 1C104'), []);
  assert.deepEqual(maCanGui([], [], 'Có ảnh không ?', 'Dạ em gửi ảnh và đặc điểm của mã C104 và C204 đây ạ', []), ['C104', 'C204']);
  assert.deepEqual(maCanGui([], [], 'Có thấy tấm ảnh nào đâu ?', 'Anh/chị bấm vào đường link bên dưới nhé', [{ text: 'mã C101' }, { text: 'mã C104 và C204' }]), ['C104', 'C204']);
  assert.deepEqual(maCanGui([], [], 'giá C104 sao', 'C104 giá 100.000đ/m²', []), []);
  // xin tên và SĐT: mời một lần ở đầu, không lặp lại, có số rồi thì thôi
  assert.equal(sdtTrongChu('Lan, 0912 345.678 nha'), '0912345678'); assert.equal(sdtTrongChu('+84 912345678'), '+84912345678'); assert.equal(sdtTrongChu('đơn 100.000đ, 09123'), '');
  assert.match(danLienHe(false, '', []), /mời khéo/); assert.match(danLienHe(false, '', [{ role: 'assistant', text: 'cho em xin tên và số điện thoại ạ' }]), /KHÔNG hỏi lại/);
  assert.equal(danLienHe(true, '', []), ''); assert.match(danLienHe(false, '0912345678', []), /ghi_lien_he ngay/);
  {
    const cu = globalThis.fetch; let gui = '', conv = null; const ghi = [];
    globalThis.fetch = async (_u, init) => { gui = JSON.stringify(JSON.parse(init.body).system_instruction); return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Dạ vâng ạ' }] } }] })); };
    const DB = { prepare: (sql) => ({ bind: (...v) => ({ sql, v, run: async () => ({}), all: async () => ({ results: [] }), first: async () => (/FROM conversations/.test(sql) ? conv : null) }) }), batch: async (s) => { ghi.push(...s); } };
    const hoi = (t) => handleZalo(rq(K, { thread: '123456789', text: t, anh: true }), { ZALO_GATEWAY_KEY: K, GEMINI_API_KEY: 'k', DB }, lim);
    await hoi('giá C104'); assert.ok(gui.includes('mời khéo khách'));
    await hoi('Lan 0912 345 678'); assert.ok(gui.includes('VỪA CHO SỐ ĐIỆN THOẠI')); assert.ok(ghi.some((x) => /SET phone/.test(x.sql) && x.v[0] === '0912345678'), 'số được lưu dù AI quên ghi');
    conv = { customer_name: 'Lan', phone: '0912345678' }; await hoi('còn hàng không'); assert.ok(gui.includes('KHÔNG xin lại tên') && !gui.includes('mời khéo khách'));
    globalThis.fetch = cu;
  }
  { // AI hỏng: khách vẫn nhận câu báo chờ, chủ shop nhận Telegram kèm câu khách
    const cu = globalThis.fetch, tg = [];
    globalThis.fetch = async (u, init) => { if (String(u).includes('telegram')) { tg.push(JSON.parse(init.body).text); return new Response('{}'); } return new Response(JSON.stringify({ error: { code: 400, message: 'x' } }), { status: 400 }); };
    const r = await handleZalo(rq(K, { thread: '123456789', text: 'lên đơn cho anh', anh: true }), { ZALO_GATEWAY_KEY: K, GEMINI_API_KEY: 'k', TELEGRAM_BOT_TOKEN: 'x', TELEGRAM_CHAT_ID: '1' }, lim), j = await r.json();
    assert.equal(r.status, 200); assert.equal(j.loi, true); assert.match(j.reply, /tư vấn viên/); assert.equal(tg.length, 1); assert.ok(tg[0].includes('lên đơn cho anh') && tg[0].includes('gemini 400'));
    globalThis.fetch = cu;
  }
  { // cả luồng, AI giả nói suông
    const cu = globalThis.fetch; let noi = 'Dạ em gửi ảnh mã C104 đây ạ';
    globalThis.fetch = async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: noi }] } }] }));
    const hoi = async (body) => (await handleZalo(rq(K, { thread: '123456789', text: 'Có ảnh không', ...body }), { ZALO_GATEWAY_KEY: K, GEMINI_API_KEY: 'k' }, lim)).json();
    let j = await hoi({ anh: true }); assert.equal(j.photos.length, 1); assert.equal(j.photos[0].chu_thich, 'Mã C104'); assert.ok(!j.reply.includes('http'));
    j = await hoi({}); assert.ok(j.reply.includes('/mau-tham/c104') && !j.photos);
    noi = 'Dạ em gửi ảnh đây ạ'; j = await hoi({ anh: true }); assert.equal(j.photos.length, 0); assert.match(j.reply, /nhắn giúp em mã hàng/);
    globalThis.fetch = cu;
  }
}

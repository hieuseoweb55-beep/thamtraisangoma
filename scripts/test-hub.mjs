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

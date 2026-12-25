// Kiểm thử cổng cài đặt AI ở /admin: lưu khóa (mã hóa), tải model, tính cách, không bao giờ lộ khóa.
import assert from 'node:assert/strict';
import worker from '../worker/index.ts';
import { readAi, withAi, personaBlock } from '../worker/hub/aisettings.ts';

const store = new Map(); // settings giả
const mkStmt = (sql, args) => ({
  sql, args,
  run: async () => ({}),
  first: async () => ({}),
  all: async () => ({ results: /FROM settings/.test(sql) ? [...store].map(([k, v]) => ({ k, v })) : [] }),
});
const apply = (s) => {
  if (/INSERT INTO settings/.test(s.sql)) store.set(s.args[0], s.args[1]);
  else if (/DELETE FROM settings WHERE k = 'gemini_key'/.test(s.sql)) store.delete('gemini_key');
  else if (/DELETE FROM settings WHERE k = 'persona_note'/.test(s.sql)) store.delete('persona_note');
};
const DB = { prepare: (sql) => ({ bind: (...a) => mkStmt(sql, a) }), batch: async (st) => { st.forEach(apply); return []; } };
const env = { DB, ADMIN_TOKEN: 'tok-ai', GOMA_AI_PROXY: 'https://gas.test/proxy' };
const KEY = 'AIzaSyTESTKEY1234567890abcdefghijk';

const modelsPayload = { models: [
  { name: 'models/gemini-3.6-flash', displayName: 'Gemini 3.6 Flash', supportedGenerationMethods: ['generateContent'] },
  { name: 'models/gemini-3.6-pro', displayName: 'Gemini 3.6 Pro', supportedGenerationMethods: ['generateContent'] },
  { name: 'models/gemini-embedding-001', supportedGenerationMethods: ['embedContent'] },
  { name: 'models/text-bison', supportedGenerationMethods: ['generateContent'] },
] };
const seen = [];
globalThis.fetch = async (url, init) => {
  const u = String(url);
  seen.push({ u, key: init?.headers?.['x-goog-api-key'] });
  if (u.includes('/v1beta/models?')) { const k = init?.headers?.['x-goog-api-key'] || new URL(u).searchParams.get('key'); return k === KEY ? new Response(JSON.stringify(modelsPayload)) : new Response('{"error":{"message":"API key not valid","status":"INVALID_ARGUMENT"}}', { status: 400 }); }
  if (u.includes(':generateContent')) return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'OK' }] } }] }));
  return new Response('{}');
};
const call = (path, body, auth = 'tok-ai', e = env, method = 'POST') => worker.fetch(new Request('https://x.test' + path, { method, headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '9.9.9.' + Math.floor(Math.random() * 250), ...(auth ? { Authorization: 'Bearer ' + auth } : {}) }, body: method === 'GET' ? undefined : JSON.stringify(body) }), e, undefined);

// Chưa đăng nhập
assert.equal((await call('/api/admin/ai', null, '', env, 'GET')).status, 401);
assert.equal((await call('/api/admin/ai-save', { key: KEY }, 'sai')).status, 401);

// Trạng thái ban đầu: dùng proxy, tính cách mặc định
let r = await call('/api/admin/ai', null, 'tok-ai', env, 'GET'); let j = await r.json();
assert.equal(j.source, 'proxy'); assert.equal(j.hasKey, false); assert.equal(j.persona, 'tu-nhien'); assert.ok(j.personas.length >= 4);

// Khóa sai dạng, model sai dạng, tính cách sai
assert.equal((await call('/api/admin/ai-save', { key: 'ngắn' })).status, 400);
assert.equal((await call('/api/admin/ai-save', { key: 'có khoảng trắng và tiếng việt rất dài dòng' })).status, 400);
{ const k2 = 'AQ.FakeTestKey0123456789abcdefghijklmnop'; const rr = await call('/api/admin/ai-save', { key: k2 }); assert.equal(rr.status, 200, 'khóa dạng mới AQ. có dấu chấm phải được nhận'); store.delete('gemini_key'); }
assert.equal((await call('/api/admin/ai-save', { model: 'Bad Model!' })).status, 400);
assert.equal((await call('/api/admin/ai-save', { persona: 'khong-co' })).status, 400);
assert.equal((await call('/api/admin/ai-save', {})).status, 400);

// Tải model bằng khóa gõ vào: lọc đúng, không lộ khóa trong phản hồi
r = await call('/api/admin/ai-models', { key: KEY }); j = await r.json(); const txt = JSON.stringify(j);
assert.equal(r.status, 200); assert.deepEqual(j.models.map((m) => m.id), ['gemini-3.6-pro', 'gemini-3.6-flash']); assert.ok(!txt.includes(KEY));
r = await call('/api/admin/ai-models', { key: 'AIzaSyWRONGKEY1234567890abcdefghijk' }); assert.equal(r.status, 400); assert.ok((await r.json()).error.includes('INVALID_ARGUMENT'), 'hiện lý do Google trả về');
// Khóa chỉ nhận qua ?key= vẫn tải được model
{ const prevF = globalThis.fetch; globalThis.fetch = async (u, i) => (String(u).includes('/v1beta/models?') && i?.headers?.['x-goog-api-key'] ? new Response('{"error":{"message":"no header"}}', { status: 403 }) : prevF(u, i)); const rq = await call('/api/admin/ai-models', { key: KEY }); assert.equal(rq.status, 200, 'thử lại bằng ?key='); globalThis.fetch = prevF; }
r = await call('/api/admin/ai-models', {}); assert.equal(r.status, 400, 'chưa có khóa trực tiếp');

// Lưu khóa + model + tính cách; trong store phải là bản mã hóa
r = await call('/api/admin/ai-save', { key: KEY, model: 'gemini-3.6-pro', persona: 'vui-ve', note: 'Hay nhắc nhà có trẻ nhỏ.\u0007 ' }); assert.equal(r.status, 200);
assert.ok(store.get('gemini_key') && !store.get('gemini_key').includes(KEY), 'khóa phải được mã hóa');
assert.equal(store.get('persona'), 'vui-ve'); assert.equal(store.get('persona_note'), 'Hay nhắc nhà có trẻ nhỏ.');
r = await call('/api/admin/ai', null, 'tok-ai', env, 'GET'); j = await r.json();
assert.equal(j.source, 'admin'); assert.equal(j.hasKey, true); assert.equal(j.hint, '…hijk'); assert.equal(j.model, 'gemini-3.6-pro'); assert.equal(j.persona, 'vui-ve'); assert.ok(!JSON.stringify(j).includes(KEY));

// withAi: ghi đè khóa, bỏ proxy, đổi model, thêm khối tính cách
const e2 = await withAi(env);
assert.equal(e2.GEMINI_API_KEY, KEY); assert.equal(e2.GOMA_AI_PROXY, undefined); assert.equal(e2.GEMINI_MODEL, 'gemini-3.6-pro');
assert.ok(e2.PERSONA_BLOCK.includes('vui vẻ') && e2.PERSONA_BLOCK.includes('nhà có trẻ nhỏ') && e2.PERSONA_BLOCK.includes('quy tắc ở trên'));
// Đổi ADMIN_TOKEN thì không giải mã được khóa cũ (không dùng nhầm)
assert.equal((await readAi({ DB, ADMIN_TOKEN: 'token-khac' })).key, undefined);

// Thử gọi AI dùng khóa đã lưu
seen.length = 0; r = await call('/api/admin/ai-test', {}); j = await r.json(); assert.equal(j.ok, true);
assert.ok(seen.some((s) => s.u.includes('gemini-3.6-pro:generateContent') && s.key === KEY));

// Trợ lý thật sự gọi thẳng Gemini bằng khóa đã lưu, kèm khối tính cách
seen.length = 0; let sysText = '';
const prev = globalThis.fetch;
globalThis.fetch = async (url, init) => { if (String(url).includes(':generateContent')) { sysText = JSON.parse(init.body).system_instruction.parts[0].text; seen.push({ u: String(url), key: init.headers['x-goog-api-key'] }); return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Dạ chào anh ạ' }] } }] })); } return prev(url, init); };
r = await call('/api/agent', { messages: [{ role: 'user', text: 'xin chào' }] }, '', env); j = await r.json();
assert.equal(r.status, 200); assert.equal(j.reply, 'Dạ chào anh ạ');
assert.ok(seen[0].u.includes('gemini-3.6-pro') && seen[0].key === KEY);
assert.ok(sysText.includes('PHONG CÁCH NÓI CHUYỆN') && sysText.includes('MỌI con số'), 'prompt gốc vẫn còn đủ quy tắc');
globalThis.fetch = prev;

// Xóa khóa: quay lại proxy; xóa ghi chú
r = await call('/api/admin/ai-save', { clearKey: true, note: '' }); assert.equal(r.status, 200);
assert.ok(!store.has('gemini_key') && !store.has('persona_note'));
r = await call('/api/admin/ai', null, 'tok-ai', env, 'GET'); j = await r.json(); assert.equal(j.source, 'proxy');
assert.ok(personaBlock('khong-co').includes('Tự nhiên') === false && personaBlock('khong-co').includes('tự nhiên'));

// Khách nhập tên + SĐT ở cổng đầu chat: AI biết tên, không hỏi lại, hội thoại ghi SĐT
{
  const prev2 = globalThis.fetch; let sys = ''; const sql = [];
  globalThis.fetch = async (url, init) => { if (String(url).includes('gas.test/proxy')) { sys = JSON.parse(init.body).body.system_instruction.parts[0].text; return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Dạ chào chị Lan' }] } }] })); } return prev2(url, init); };
  const DB2 = { prepare: (q) => ({ bind: (...a) => ({ sql: q, args: a, run: async () => ({}), first: async () => ({}), all: async () => ({ results: [] }) }) }), batch: async (st) => { st.forEach((x) => sql.push([x.sql, x.args])); return []; } };
  const e5 = { DB: DB2, ADMIN_TOKEN: 'tok-ai', GOMA_AI_PROXY: 'https://gas.test/proxy' };
  const ag = (contact) => worker.fetch(new Request('https://x.test/api/agent', { method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '8.8.8.' + Math.floor(Math.random() * 250) }, body: JSON.stringify({ sid: 'abcdefgh1234', messages: [{ role: 'user', text: 'xin chào' }], contact }) }), e5, { waitUntil: (p) => p });
  let rr = await ag({ name: 'Lan <script>', phone: '0912 345 678' }); assert.equal(rr.status, 200);
  assert.ok(sys.includes('tên "Lan script"') && sys.includes('0912345678') && sys.includes('KHÔNG xin lại'), 'AI biết tên, SĐT và không hỏi lại');
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(sql.some(([q, a]) => /UPDATE conversations SET phone/.test(q) && a[0] === '0912345678'), 'ghi SĐT vào hội thoại');
  assert.ok(sql.some(([q, a]) => /INSERT INTO tasks/.test(q) && a[0] === 'quyet' && /Khách mới vào chat: Lan script 0912345678/.test(a[1])), 'tạo việc khách mới');
  sys = ''; await ag({ name: 'X', phone: '123' });
  assert.ok(!sys.includes('THÔNG TIN KHÁCH ĐÃ CUNG CẤP'), 'SĐT sai thì bỏ qua');
  globalThis.fetch = prev2;
}
console.log('ai: tất cả kiểm thử đạt');

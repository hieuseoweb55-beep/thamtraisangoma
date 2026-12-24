// Kiểm thử Worker bằng fetch giả (không gọi Telegram thật). Chạy: npm run test:worker
import worker, { validate, parseChatReply, sanitizeExtract, validateLead } from '../worker/index.ts';
import assert from 'node:assert/strict';

const sent = [];
let aiText = '{"reply":"Quán 60 m² nhé, mình hỏi thêm một câu.","extracted":{"space":"ks","area":"m","bad":"x","look":"zzz"}}';
globalThis.fetch = async (url, init) => { sent.push({ url, body: JSON.parse(init.body) }); if (String(url).includes('anthropic')) return new Response(JSON.stringify({ content: [{ type: 'text', text: aiText }] }), { status: 200 }); return new Response('{"ok":true}', { status: 200 }); };
const env = { TELEGRAM_BOT_TOKEN: 'TEST_TOKEN', TELEGRAM_CHAT_ID: '123', ALLOWED_ORIGIN: 'https://shop.test', BIG_ORDER_M2: '100' };
const good = { name: 'An <b>', phone: '0912 345 678', area: 'Bình Tân, TPHCM', projectType: 'Văn phòng', note: 'cần gấp', website: '', items: [{ code: 'C102', group: 'Rainbow C', type: 'cuon', width: '3,66 m', qtyM2: 60 }] };
const call = (body, o = {}) => worker.fetch(new Request('https://shop.test/api/quote', { method: o.method || 'POST', headers: { 'Content-Type': 'application/json', Origin: o.origin ?? 'https://shop.test' }, body: o.method === 'GET' ? undefined : JSON.stringify(body) }), o.env || env);

let r = await call(good); assert.equal(r.status, 200); assert.equal((await r.json()).ok, true);
assert.match(sent[0].url, /bot TEST_TOKEN|botTEST_TOKEN/); assert.ok(sent[0].body.text.includes('An &lt;b&gt;'), 'phải escape HTML'); assert.ok(sent[0].body.text.includes('🟢'));
const big = structuredClone(good); big.items[0].qtyM2 = 600; sent.length = 0;
r = await call(big); assert.equal(r.status, 200); assert.ok(sent[0].body.text.includes('ĐƠN LỚN'));
r = await call({ ...good, website: 'spam' }); assert.equal(r.status, 400);
r = await call({ ...good, phone: '123' }); assert.equal(r.status, 400);
r = await call({ ...good, items: [] }); assert.equal(r.status, 400);
r = await call({ ...good, items: [{ ...good.items[0], qtyM2: -5 }] }); assert.equal(r.status, 400);
r = await call(good, { origin: 'https://evil.test' }); assert.equal(r.status, 403);
r = await call(good, { method: 'GET' }); assert.equal(r.status, 405);
r = await call(good, { env: { ...env, TELEGRAM_BOT_TOKEN: '' } }); assert.equal(r.status, 503);
assert.equal(validate({ ...good, items: Array(31).fill(good.items[0]) }).ok, false);
// --- chat và lead ---
const post = (path, body, e = env) => worker.fetch(new Request('https://shop.test' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://shop.test', 'CF-Connecting-IP': '9.9.9.' + Math.floor(Math.random() * 250) }, body: JSON.stringify(body) }), e);
r = await post('/api/chat', { text: 'mở quán 60m2' }); assert.equal(r.status, 503); assert.equal((await r.json()).error, 'ai_off');
const envAi = { ...env, ANTHROPIC_API_KEY: 'KEY' }; sent.length = 0;
r = await post('/api/chat', { text: 'mở quán 60m2', answers: { space: 'nha', x: 'y' } }, envAi); let j = await r.json();
assert.equal(r.status, 200); assert.deepEqual(j.extracted, { space: 'ks', area: 'm' }); assert.ok(j.reply.length > 0);
assert.ok(sent[0].body.system.includes('KHÔNG báo giá')); assert.ok(!JSON.stringify(sent[0].body.messages).includes('"x"'));
r = await post('/api/chat', { text: '' }, envAi); assert.equal(r.status, 400);
aiText = 'không phải json'; r = await post('/api/chat', { text: 'abc' }, envAi); assert.equal(r.status, 502);
assert.equal(parseChatReply('xin chào'), null); assert.deepEqual(sanitizeExtract({ space: 'nha', area: 'zz' }), { space: 'nha' });
const ip = '7.7.7.7'; let last;
for (let i = 0; i < 9; i++) last = await worker.fetch(new Request('https://shop.test/api/chat', { method: 'POST', headers: { Origin: 'https://shop.test', 'CF-Connecting-IP': ip }, body: JSON.stringify({ text: 'a' }) }), envAi);
assert.equal(last.status, 429);
sent.length = 0; r = await post('/api/lead', { name: 'Lan <i>', phone: '0912345678', summary: 'Quán 60 m2', website: '' }); assert.equal(r.status, 200);
assert.ok(sent[0].body.text.includes('Lan &lt;i&gt;'));
r = await post('/api/lead', { phone: '123', summary: 'x' }); assert.equal(r.status, 400);
r = await post('/api/lead', { phone: '0912345678', summary: 'x', website: 'bot' }); assert.equal(r.status, 400);
r = await post('/api/lead', { phone: '0912345678', summary: 'x' }, { ...env, TELEGRAM_BOT_TOKEN: '' }); assert.equal(r.status, 503);
assert.equal(validateLead({ phone: '0912345678', summary: '' }).ok, false);
// --- /api/agent ---
r = await post('/api/agent', { messages: [{ role: 'user', text: 'chào' }] }); assert.equal(r.status, 503); assert.equal((await r.json()).error, 'ai_off');
const envAg = { ...env, GOMA_AI_PROXY: 'https://gas.test/proxy' };
r = await post('/api/agent', { messages: [] }, envAg); assert.equal(r.status, 400);
r = await post('/api/agent', { messages: [{ role: 'assistant', text: 'x' }] }, envAg); assert.equal(r.status, 400);
const fetch0 = globalThis.fetch; globalThis.fetch = async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Chào bạn, em là trợ lý AI.' }] } }] }));
r = await post('/api/agent', { messages: [{ role: 'user', text: 'chào' }] }, envAg); j = await r.json(); assert.equal(r.status, 200); assert.match(j.reply, /trợ lý AI/); assert.deepEqual(j.images, []);
let lastA; for (let i = 0; i < 31; i++) lastA = await worker.fetch(new Request('https://shop.test/api/agent', { method: 'POST', headers: { Origin: 'https://shop.test', 'CF-Connecting-IP': '8.8.8.8' }, body: JSON.stringify({ messages: [{ role: 'user', text: 'a' }] }) }), envAg);
assert.equal(lastA.status, 429); globalThis.fetch = fetch0;
console.log('worker: tất cả kiểm thử đạt');

// Kiểm thử Worker bằng fetch giả (không gọi Telegram thật). Chạy: npm run test:worker
import worker, { validate } from '../worker/index.ts';
import assert from 'node:assert/strict';

const sent = [];
globalThis.fetch = async (url, init) => { sent.push({ url, body: JSON.parse(init.body) }); return new Response('{"ok":true}', { status: 200 }); };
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
console.log('worker: tất cả kiểm thử đạt');

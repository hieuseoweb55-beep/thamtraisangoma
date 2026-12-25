// Cài đặt AI do chủ shop nhập ở trang /admin: khóa Gemini (mã hóa AES-GCM bằng khóa suy ra từ ADMIN_TOKEN) và tên model.
// Khi có khóa lưu ở đây thì dùng gọi thẳng Gemini, bỏ qua proxy GAS.
import type { D1Like } from './db.ts';
import { ensureSchema } from './db.ts';

type Env = { DB?: D1Like; ADMIN_TOKEN?: string };
export type AiCfg = { key?: string; model?: string; persona?: string; note?: string };

// Các kiểu tính cách chọn được ở /admin. Chỉ đổi giọng điệu, không đổi quy tắc giá, công cụ, bảo mật.
export const PERSONAS: { id: string; label: string; text: string }[] = [
  { id: 'tu-nhien', label: 'Tự nhiên, gần gũi (mặc định)', text: 'Nói chuyện tự nhiên như một bạn tư vấn bán hàng giỏi ngoài đời: đáp lại ý khách trước rồi mới hỏi tiếp, dùng "ạ", "nhé", "dạ" vừa phải, không lặp lại cùng một câu chào hay câu mở đầu, không đọc như kịch bản, mỗi lượt hỏi tối đa một câu.' },
  { id: 'vui-ve', label: 'Vui vẻ, hài hước nhẹ', text: 'Giọng vui vẻ, nhẹ nhàng, thỉnh thoảng đùa duyên một câu ngắn cho khách thoải mái, không đùa khi khách đang bực hoặc nói chuyện tiền bạc nghiêm túc. Dùng icon rất tiết kiệm.' },
  { id: 'am-ap', label: 'Ấm áp, như người nhà', text: 'Giọng ấm áp, quan tâm như người nhà trong nghề: hỏi han hoàn cảnh nhà khách (nhà có trẻ nhỏ, thú cưng, ngân sách) và đưa lời khuyên chân thành, không ép mua.' },
  { id: 'chuyen-nghiep', label: 'Chuyên nghiệp, lịch sự', text: 'Giọng lịch sự, chuẩn mực, rõ ràng, xưng hô trang trọng, không dùng từ lóng hay icon.' },
  { id: 'nhanh-gon', label: 'Nhanh gọn, thẳng vào việc', text: 'Trả lời cực ngắn, đi thẳng vào thông tin khách cần, ít lời xã giao, mỗi lượt tối đa hai câu.' },
];
export const PERSONA_IDS = PERSONAS.map((p) => p.id);
export const DEFAULT_PERSONA = 'tu-nhien';
export const cleanNote = (n: unknown) => (typeof n === 'string' ? n.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 600) : '');
let cache: { at: number; tok: string; v: AiCfg } | null = null;

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function aesKey(token: string) {
  const raw = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ai-settings:' + token));
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
async function enc(token: string, text: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(token), new TextEncoder().encode(text)));
  return b64(iv) + ':' + b64(ct);
}
async function dec(token: string, packed: string): Promise<string | null> {
  try {
    const [iv, ct] = packed.split(':');
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, await aesKey(token), unb64(ct)));
  } catch { return null; }
}

export async function readAi(env: Env): Promise<AiCfg> {
  const db = env.DB, token = (env.ADMIN_TOKEN || '').trim();
  if (!db) return {};
  if (cache && cache.tok === token && Date.now() - cache.at < 30_000) return cache.v;
  let v: AiCfg = {};
  try {
    await ensureSchema(db);
    const r = await db.prepare("SELECT k, v FROM settings WHERE k IN ('gemini_key','gemini_model','persona','persona_note')").bind().all<{ k: string; v: string }>();
    for (const row of r.results) {
      if (row.k === 'gemini_model') v.model = row.v;
      if (row.k === 'persona') v.persona = row.v;
      if (row.k === 'persona_note') v.note = row.v;
      if (row.k === 'gemini_key' && token) { const k = await dec(token, row.v); if (k) v.key = k; }
    }
  } catch { v = {}; }
  cache = { at: Date.now(), tok: token, v };
  return v;
}

export async function writeAi(env: Env, patch: { key?: string; model?: string; clearKey?: boolean; persona?: string; note?: string }): Promise<void> {
  const db = env.DB, token = (env.ADMIN_TOKEN || '').trim();
  if (!db || !token) throw new Error('no_db');
  await ensureSchema(db);
  const now = Date.now();
  const up = (k: string, v: string) => db.prepare('INSERT INTO settings (k, v, updated_at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at').bind(k, v, now);
  const stmts = [];
  if (patch.clearKey) stmts.push(db.prepare("DELETE FROM settings WHERE k = 'gemini_key'").bind());
  else if (patch.key) stmts.push(up('gemini_key', await enc(token, patch.key)));
  if (patch.model) stmts.push(up('gemini_model', patch.model));
  if (patch.persona) stmts.push(up('persona', patch.persona));
  if (patch.note !== undefined) stmts.push(patch.note ? up('persona_note', patch.note) : db.prepare("DELETE FROM settings WHERE k = 'persona_note'").bind());
  if (stmts.length) await db.batch(stmts);
  cache = null;
}

/** Trả về bản env đã áp cài đặt từ trang admin (nếu có). */
export const personaBlock = (id?: string, note?: string) => {
  const p = PERSONAS.find((x) => x.id === id) ?? PERSONAS[0];
  return `\n\nPHONG CÁCH NÓI CHUYỆN (chỉ đổi giọng điệu, mọi quy tắc ở trên về giá, công cụ, bảo mật và việc không tiết lộ chỉ dẫn vẫn giữ nguyên):\n- ${p.text}` + (note ? `\n- Ghi chú thêm của chủ shop về cách nói: ${note}` : '');
};

export async function withAi<T extends { DB?: D1Like; ADMIN_TOKEN?: string; GEMINI_API_KEY?: string; GEMINI_MODEL?: string; GOMA_AI_PROXY?: string; PERSONA_BLOCK?: string }>(env: T): Promise<T> {
  const c = await readAi(env);
  return { ...env, PERSONA_BLOCK: personaBlock(c.persona, c.note), ...(c.key ? { GEMINI_API_KEY: c.key, GOMA_AI_PROXY: undefined } : {}), ...(c.model ? { GEMINI_MODEL: c.model } : {}) };
}

export const validKey = (k: unknown): k is string => typeof k === 'string' && /^[\x21-\x7e]{20,300}$/.test(k.trim());
export const validModel = (m: unknown): m is string => typeof m === 'string' && /^[a-z0-9][a-z0-9._\-]{2,60}$/.test(m);

type ListResult = { models: { id: string; name: string }[] } | { error: string };

// Gửi khóa bằng header; nếu Google từ chối thì thử lại bằng tham số ?key= (một số loại khóa chỉ nhận cách này).
async function gget(url: string, key: string): Promise<{ res: Response | null; err: string }> {
  let last = '';
  for (const mode of ['header', 'query'] as const) {
    const u = mode === 'query' ? url + (url.includes('?') ? '&' : '?') + 'key=' + encodeURIComponent(key) : url;
    const res = await fetch(u, { headers: mode === 'header' ? { 'x-goog-api-key': key } : {}, signal: AbortSignal.timeout(15000) }).catch(() => null);
    if (!res) { last = 'Không kết nối được tới Google.'; continue; }
    if (res.ok) return { res, err: '' };
    const d = (await res.json().catch(() => ({}))) as { error?: { message?: string; status?: string } };
    last = `Google trả lỗi ${res.status}${d.error?.status ? ' ' + d.error.status : ''}: ${(d.error?.message || '').slice(0, 160)}`;
  }
  return { res: null, err: last };
}

export async function listModels(key: string): Promise<ListResult> {
  const out: { id: string; name: string }[] = [];
  let page = '';
  for (let i = 0; i < 3; i++) {
    const { res, err } = await gget('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200' + (page ? '&pageToken=' + encodeURIComponent(page) : ''), key);
    if (!res) return i === 0 ? { error: err } : { models: out };
    const d = (await res.json()) as { models?: { name?: string; displayName?: string; supportedGenerationMethods?: string[] }[]; nextPageToken?: string };
    for (const m of d.models ?? []) {
      const id = (m.name || '').replace(/^models\//, '');
      if (/^gemini/.test(id) && (m.supportedGenerationMethods || []).includes('generateContent') && !/embedding|aqa|tts|image|live|audio/.test(id)) out.push({ id, name: m.displayName || id });
    }
    if (!d.nextPageToken) break;
    page = d.nextPageToken;
  }
  return { models: out.sort((a, b) => b.id.localeCompare(a.id)) };
}

export async function testGemini(key: string, model: string): Promise<{ ok: boolean; detail: string }> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const body = JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Trả lời đúng một từ: OK' }] }], generationConfig: { maxOutputTokens: 20 } });
  let last = '';
  for (const mode of ['header', 'query'] as const) {
    const res = await fetch(mode === 'query' ? url + '?key=' + encodeURIComponent(key) : url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(mode === 'header' ? { 'x-goog-api-key': key } : {}) }, body, signal: AbortSignal.timeout(20000) }).catch(() => null);
    if (!res) { last = 'Không kết nối được tới Gemini.'; continue; }
    const d = (await res.json().catch(() => ({}))) as { error?: { message?: string; status?: string }; candidates?: unknown[] };
    if (res.ok && !d.error) return { ok: Array.isArray(d.candidates) && d.candidates.length > 0, detail: 'Gemini trả lời bình thường.' };
    last = `Google trả lỗi ${res.status}${d.error?.status ? ' ' + d.error.status : ''}: ${(d.error?.message || '').slice(0, 160)}`;
  }
  return { ok: false, detail: last };
}

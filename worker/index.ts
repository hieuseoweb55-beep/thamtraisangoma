/**
 * Worker nhận yêu cầu báo giá từ form và chuyển sang Telegram.
 * Token Telegram nằm trong secret của Worker, KHÔNG nằm trong code phía trình duyệt.
 * Chỉ xử lý POST /api/quote. Mọi đường dẫn khác do file tĩnh (assets) phục vụ.
 */
export interface Env {
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
  ALLOWED_ORIGIN?: string;
  BIG_ORDER_M2?: string;
}

interface Item { code: string; group: string; type: string; width: string; qtyM2: number }

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const clip = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const phoneOk = (s: string) => /^(0|\+?84)\d{9,10}$/.test(s.replace(/[\s.\-]/g, ''));

export function validate(raw: unknown):
  | { ok: true; name: string; phone: string; area: string; projectType: string; note: string; items: Item[] }
  | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') return { ok: false, error: 'Dữ liệu không hợp lệ.' };
  const r = raw as Record<string, unknown>;
  if (clip(r.website, 50)) return { ok: false, error: 'Dữ liệu không hợp lệ.' }; // ô bẫy bot
  const name = clip(r.name, 80);
  const phone = clip(r.phone, 20);
  const area = clip(r.area, 120);
  if (!name) return { ok: false, error: 'Thiếu tên.' };
  if (!phoneOk(phone)) return { ok: false, error: 'Số điện thoại chưa đúng.' };
  if (!area) return { ok: false, error: 'Thiếu khu vực giao hàng.' };
  if (!Array.isArray(r.items) || r.items.length < 1 || r.items.length > 30) return { ok: false, error: 'Danh sách mã thảm không hợp lệ.' };
  const items: Item[] = [];
  for (const it of r.items) {
    const o = it as Record<string, unknown>;
    const qty = Number(o?.qtyM2);
    if (!Number.isFinite(qty) || qty <= 0 || qty > 100000) return { ok: false, error: 'Số m² không hợp lệ.' };
    const code = clip(o.code, 30);
    if (!code) return { ok: false, error: 'Thiếu mã thảm.' };
    items.push({ code, group: clip(o.group, 40), type: clip(o.type, 10), width: clip(o.width, 20), qtyM2: Math.round(qty * 100) / 100 });
  }
  return { ok: true, name, phone, area, projectType: clip(r.projectType, 60), note: clip(r.note, 1000), items };
}

export function buildMessage(v: Extract<ReturnType<typeof validate>, { ok: true }>, ref: string, bigAt: number): string {
  const total = v.items.reduce((s, i) => s + i.qtyM2, 0);
  const big = total >= bigAt;
  const lines = v.items.map((i) => `• <b>${esc(i.code)}</b> (${esc(i.group)}${i.type === 'cuon' ? `, khổ ${esc(i.width)}` : ', tấm'}): ${i.qtyM2} m²`);
  return [
    big ? `🔴 <b>ĐƠN LỚN</b> (từ ${bigAt} m²) - Hiếu xử lý trực tiếp` : '🟢 <b>Yêu cầu báo giá mới</b>',
    `Mã: <code>${ref}</code>`,
    `Khách: <b>${esc(v.name)}</b>`,
    `SĐT: ${esc(v.phone)}`,
    `Khu vực giao: ${esc(v.area)}`,
    v.projectType ? `Công trình: ${esc(v.projectType)}` : '',
    '',
    ...lines,
    `Tổng: <b>${Math.round(total * 100) / 100} m²</b>`,
    v.note ? `\nGhi chú: ${esc(v.note)}` : '',
  ].filter((l) => l !== '').join('\n');
}

const refCode = () => 'BG' + Date.now().toString(36).toUpperCase().slice(-6) + Math.floor(Math.random() * 36).toString(36).toUpperCase();

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname !== '/api/quote') return json({ ok: false, error: 'Not found' }, 404);
    if (req.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

    const allowed = (env.ALLOWED_ORIGIN || '').trim();
    if (allowed && req.headers.get('Origin') !== allowed) return json({ ok: false, error: 'Không được phép.' }, 403);

    const len = Number(req.headers.get('Content-Length') || '0');
    if (len > 20000) return json({ ok: false, error: 'Dữ liệu quá lớn.' }, 413);

    let body: unknown;
    try {
      const text = await req.text();
      if (text.length > 20000) return json({ ok: false, error: 'Dữ liệu quá lớn.' }, 413);
      body = JSON.parse(text);
    } catch {
      return json({ ok: false, error: 'Dữ liệu không hợp lệ.' }, 400);
    }

    const v = validate(body);
    if (!v.ok) return json(v, 400);

    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return json({ ok: false, error: 'Hệ thống nhận yêu cầu chưa được cấu hình. Vui lòng liên hệ trực tiếp.' }, 503);

    const ref = refCode();
    const bigAt = Number(env.BIG_ORDER_M2) > 0 ? Number(env.BIG_ORDER_M2) : 100;
    const tg = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: buildMessage(v, ref, bigAt), parse_mode: 'HTML', disable_web_page_preview: true }),
    }).catch(() => null);

    if (!tg || !tg.ok) return json({ ok: false, error: 'Chưa gửi được yêu cầu. Vui lòng thử lại hoặc liên hệ trực tiếp.' }, 502);
    return json({ ok: true, ref });
  },
};

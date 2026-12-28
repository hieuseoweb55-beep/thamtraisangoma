// Kênh Zalo: cổng zca-js chạy trên máy công ty gọi vào đây, AI trả lời, lịch sử lưu vào D1 (channel = 'zalo').
import catalog from '../../src/data/catalog.json' with { type: 'json' };
import { runAgent, type AgentEnv } from '../goma/agent.ts';
import { loadContact, loadHistory, logTurn, type HubEnv } from './db.ts';

export interface ZaloEnv extends AgentEnv, HubEnv { ZALO_GATEWAY_KEY?: string; TELEGRAM_BOT_TOKEN?: string; TELEGRAM_CHAT_ID?: string }
const eq = (a: string, b: string) => { let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; };
const J = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

const nrm = (x: string) => x.toUpperCase().replace(/[\s\-_]/g, '');
type Mau = { c: string; s: string; i: string; l: string };
const mauTheoMa = (codes: string[]): Mau[] => codes.map((m) => (catalog as Mau[]).find((x) => nrm(x.c) === nrm(m))).filter((x): x is Mau => !!x).slice(0, 3);
/** Zalo không có nút bấm như khung chat web: mã trợ lý đã gắn nút thì viết thành đường link dưới câu trả lời. */
export const linkMa = (codes: string[], base: string): string => mauTheoMa(codes).map((x) => `Xem mã ${x.c}: ${base}/mau-tham/${x.s}`).join('\n');
export interface AnhGui { chu_thich: string; anh: string; link: string }
/** Ảnh mẫu để cổng gửi vào Zalo, mỗi mã một ảnh, tối đa 3. Không có mã thì lấy ảnh từ công cụ tra_anh. link để dự phòng khi gửi ảnh hỏng. */
export function anhMa(codes: string[], images: string[], base: string): AnhGui[] {
  const ds = mauTheoMa(codes).filter((x) => /^https:\/\//.test(x.i));
  if (ds.length) return ds.map((x) => ({ chu_thich: `Mã ${x.c}`, anh: x.i, link: `${base}/mau-tham/${x.s}` }));
  return images.slice(0, 3).map((u) => ({ chu_thich: '', anh: u, link: '' }));
}
// Mã có thật trong danh mục được nhắc trong câu, theo thứ tự xuất hiện. Bỏ mã dưới 3 ký tự (C1, D9) vì dễ nhầm.
const MAU_RE = (catalog as Mau[]).filter((x) => nrm(x.c).length >= 3).map((x) => ({ c: x.c, re: new RegExp('(?<![A-Z0-9])' + nrm(x.c).split('').map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s\\-_]*') + '(?![A-Z0-9])', 'i') }));
export const maTrongChu = (t: string): string[] => MAU_RE.map((x) => ({ c: x.c, i: t.search(x.re) })).filter((x) => x.i >= 0).sort((a, b) => a.i - b.i).slice(0, 3).map((x) => x.c);
/** Trợ lý hay nói "em gửi ảnh" hoặc "bấm link bên dưới" mà quên gọi công cụ. Khi khách hỏi ảnh/link hoặc câu trả lời có nhắc, tự lấy mã từ câu trả lời, câu khách, rồi các lượt trước. */
export function maCanGui(codes: string[], images: string[], khach: string, reply: string, hist: { text: string }[]): string[] {
  if (mauTheoMa(codes).length || images.length || !/ảnh|hình|link|đường dẫn|bên dưới/i.test((khach + ' ' + reply).normalize('NFC'))) return codes;
  for (const t of [reply, khach, ...hist.slice(-6).reverse().map((h) => h.text)]) { const m = maTrongChu(t); if (m.length) return m; }
  return [];
}
const HUA_SUONG = /em (xin )?gửi[^.!?]*(ảnh|hình|link)|bấm[^.!?]*link|bên dưới/i;
const KENH_CHUNG = '\n\nKÊNH ZALO: khách đang nhắn qua Zalo, không có nút bấm. Không nói "bấm nút", không nhắc khung chat hay nút phóng to. ';
const KENH_LINK = KENH_CHUNG + 'Vẫn gọi mo_trang_ma như bình thường, hệ thống tự thêm đường link xem mã dưới câu trả lời. Mời khách "bấm link bên dưới".';
const KENH_ANH = KENH_CHUNG + 'Khi giới thiệu mã nào, gọi mo_trang_ma với mã đó: hệ thống tự gửi ẢNH MẪU của mã (có ghi mã) ngay sau câu trả lời, tối đa 3 mã. Em GỬI ĐƯỢC ảnh qua Zalo, không nói là chưa gửi được. Khách hỏi ảnh thì PHẢI gọi mo_trang_ma với các mã đang nói tới. Nói "em gửi ảnh mẫu bên dưới", không nói có link trừ khi khách xin link hoặc hỏi website. Mã đã gửi ảnh ở lượt trước thì không gọi lại, trừ khi khách muốn xem lại.';

/** SĐT Việt Nam khách gõ trong tin, bỏ dấu cách, chấm, gạch. */
export const sdtTrongChu = (t: string): string => (/(?<!\d)(?:0|\+?84)(?:[\s.\-]?\d){9}(?!\d)/.exec(t)?.[0] ?? '').replace(/[\s.\-]/g, '');
const XIN_LIEN_HE = '\nCHƯA CÓ TÊN VÀ SỐ ĐIỆN THOẠI KHÁCH. Trả lời câu khách hỏi trước, rồi câu cuối cùng mời khéo khách cho xin tên và số điện thoại để tiện xưng hô và tư vấn viên hỗ trợ nhanh hơn. Chỉ là gợi ý: khách chưa cho thì vẫn tư vấn bình thường, không đặt làm điều kiện.';
const DA_XIN = '\nĐã mời khách cho tên và số điện thoại rồi. KHÔNG hỏi lại, trừ khi khách muốn đặt hàng, gửi mẫu hoặc cần tư vấn viên gọi lại.';
const VUA_CHO = '\nKhách VỪA CHO SỐ ĐIỆN THOẠI trong tin này: gọi ghi_lien_he ngay (ghi_chu là nhu cầu của khách), cảm ơn ngắn gọn rồi tư vấn tiếp. Nếu khách chưa nói tên thì hỏi tên một lần để tiện xưng hô.';
/** Lời dặn về việc xin liên hệ: mời một lần ở đầu cuộc trò chuyện, không lặp lại. */
export function danLienHe(daCo: boolean, sdtMoi: string, hist: { role: string; text: string }[]): string {
  if (sdtMoi) return VUA_CHO;
  if (daCo) return '';
  const daXin = hist.length >= 10 || hist.some((h) => h.role === 'assistant' && /(số điện thoại|sđt|số đt)/i.test(h.text.normalize('NFC')));
  return daXin ? DA_XIN : XIN_LIEN_HE;
}

export const CAU_CHO = 'Dạ em nhận được tin rồi ạ. Phần này em nhờ tư vấn viên kiểm tra và nhắn lại mình sớm nhé. Cần gấp mình gọi giúp em 0995 858 122 ạ.';
/** AI không trả lời được: báo chủ shop kèm nguyên câu khách để không mất đơn. */
async function baoLoi(env: ZaloEnv, text: string, khach: { name?: string; phone?: string } | null, vet: string[]): Promise<void> {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return;
  const msg = ['⚠️ AI Zalo không trả lời được, anh nhắn khách giúp.', `Khách: ${[khach?.name, khach?.phone].filter(Boolean).join(' ') || 'chưa rõ, xem trong Zalo'}`, `Khách nhắn: "${text.slice(0, 600)}"`, `Lý do: ${vet.slice(-3).join(' | ').slice(0, 400) || 'chưa cài khóa AI'}`].join('\n');
  await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: msg, disable_web_page_preview: true }), signal: AbortSignal.timeout(8000) }).catch(() => null);
}

export async function handleZalo(req: Request, env: ZaloEnv, limited: (key: string, max: number) => boolean): Promise<Response> {
  const key = (env.ZALO_GATEWAY_KEY || '').trim();
  if (!key || key.length < 24) return J({ ok: false, error: 'off' }, 503);
  if (req.method !== 'POST') return J({ ok: false, error: 'Method not allowed' }, 405);
  if (!eq((req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''), key)) return J({ ok: false, error: 'forbidden' }, 403);
  const b = (await req.json().catch(() => null)) as { thread?: unknown; text?: unknown; name?: unknown; anh?: unknown } | null;
  const thread = typeof b?.thread === 'string' ? b.thread.replace(/[^0-9A-Za-z]/g, '').slice(0, 40) : '';
  const text = typeof b?.text === 'string' ? b.text.trim().slice(0, 1200) : '';
  if (thread.length < 6 || !text) return J({ ok: false, error: 'Thiếu dữ liệu.' }, 400);
  if (limited('zalo:' + thread, 40)) return J({ ok: true, reply: 'Bạn hỏi hơi nhiều rồi, vui lòng gọi 0995 858 122 để được hỗ trợ trực tiếp nhé.', limited: true });
  const guiAnh = b?.anh === true; // cổng bản mới tự gửi được ảnh; bản cũ chỉ gửi chữ nên nhận link
  const sid = 'zalo_' + thread;
  const hist = await loadHistory(env, sid, 10);
  const daCo = await loadContact(env, sid);
  const sdt = sdtTrongChu(text), sdtMoi = sdt && sdt !== daCo?.phone ? sdt : '';
  const turns = [...hist, { role: 'user' as const, text }];
  while (turns.length && turns[0].role !== 'user') turns.shift();
  const vet: string[] = [];
  const out = await runAgent(env, turns, 'zalo:' + thread, sdtMoi ? null : daCo, false, (guiAnh ? KENH_ANH : KENH_LINK) + danLienHe(!!daCo, sdtMoi, hist), { vet });
  if (!out) {
    const khach = sdtMoi ? { name: daCo?.name, phone: sdtMoi } : daCo;
    if (!limited('zaloloi:' + thread, 5)) await baoLoi(env, text, khach, vet);
    await logTurn(env, sid, 'zalo', text, CAU_CHO, [{ kind: 'quyet', title: 'AI Zalo không trả lời được, cần nhắn khách', detail: `Khách nhắn: ${text.slice(0, 300)}. Lý do: ${vet.slice(-3).join(' | ').slice(0, 200)}` }], sdtMoi ? { phone: sdtMoi } : undefined);
    return J({ ok: true, reply: CAU_CHO, loi: true });
  }
  const base = (env.ALLOWED_ORIGIN || 'https://easycarpet.io.vn').replace(/\/$/, '');
  const codes = maCanGui(out.codes, guiAnh ? out.images : [], text, out.reply, hist);
  const photos = guiAnh ? anhMa(codes, out.images, base) : [];
  const links = !guiAnh || /(^|[^\p{L}])(link|web|website)(?!\p{L})/iu.test(text) ? linkMa(codes, base) : '';
  const them = links || (!photos.length && HUA_SUONG.test(out.reply.normalize('NFC')) ? 'Anh/chị nhắn giúp em mã hàng muốn xem, em gửi mẫu ngay ạ.' : '');
  const reply = them ? `${out.reply}\n\n${them}` : out.reply;
  await logTurn(env, sid, 'zalo', text, reply, out.events, out.contact ?? (sdtMoi ? { phone: sdtMoi } : undefined)); // AI quên ghi thì số vẫn được lưu
  return J({ ok: true, reply, ...(guiAnh ? { photos } : {}) });
}

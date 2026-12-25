// Đăng bài Facebook Page: soạn nháp (tay hoặc AI), anh duyệt, đăng ngay hoặc hẹn giờ. Mọi bài chỉ đăng sau khi anh bấm duyệt.
import { ensureSchema, type D1Like } from './db.ts';
import { readAi } from './aisettings.ts';

export interface PostEnv { DB?: D1Like; ADMIN_TOKEN?: string; FB_PAGE_ID?: string; FB_PAGE_TOKEN?: string; TELEGRAM_BOT_TOKEN?: string; TELEGRAM_CHAT_ID?: string; GEMINI_API_KEY?: string; GEMINI_MODEL?: string; GOMA_AI_PROXY?: string }
export const POSTS_SCHEMA = "CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, media_url TEXT, media_type TEXT NOT NULL DEFAULT 'none', status TEXT NOT NULL DEFAULT 'nhap', publish_at INTEGER, posted_at INTEGER, fb_id TEXT, error TEXT, created_at INTEGER NOT NULL)";
const GRAPH = 'https://graph.facebook.com/v21.0';
export const MEDIA_TYPES = ['none', 'image', 'video'];

export const cleanMediaUrl = (u: unknown): string | null => {
  if (typeof u !== 'string' || !u.trim()) return null;
  try { const x = new URL(u.trim()); return x.protocol === 'https:' && x.hostname.includes('.') ? x.toString().slice(0, 500) : null; } catch { return null; }
};

type Post = { id: number; text: string; media_url: string | null; media_type: string; status: string; publish_at: number | null };

export async function publishFacebook(env: PostEnv, p: Pick<Post, 'text' | 'media_url' | 'media_type'>): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  if (!env.FB_PAGE_ID || !env.FB_PAGE_TOKEN) return { ok: false, error: 'Chưa có FB_PAGE_ID hoặc FB_PAGE_TOKEN (Secret trên Cloudflare).' };
  const form = new URLSearchParams();
  let edge = 'feed';
  if (p.media_type === 'image' && p.media_url) { edge = 'photos'; form.set('url', p.media_url); form.set('caption', p.text); }
  else if (p.media_type === 'video' && p.media_url) { edge = 'videos'; form.set('file_url', p.media_url); form.set('description', p.text); }
  else form.set('message', p.text);
  try {
    const r = await fetch(`${GRAPH}/${encodeURIComponent(env.FB_PAGE_ID)}/${edge}`, { method: 'POST', headers: { Authorization: 'Bearer ' + env.FB_PAGE_TOKEN, 'Content-Type': 'application/x-www-form-urlencoded' }, body: form, signal: AbortSignal.timeout(45000) });
    const j = (await r.json().catch(() => ({}))) as { id?: string; post_id?: string; error?: { message?: string; code?: number } };
    if (!r.ok || (!j.id && !j.post_id)) return { ok: false, error: `Facebook trả lỗi ${j.error?.code ?? r.status}: ${String(j.error?.message ?? 'không rõ').slice(0, 200)}` };
    return { ok: true, id: String(j.post_id || j.id) };
  } catch (e) { return { ok: false, error: 'Không gọi được Facebook: ' + String((e as Error).message).slice(0, 120) }; }
}

async function tg(env: PostEnv, text: string) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return;
  await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true }) }).catch(() => null);
}

/** Đăng một bài đã duyệt. Cập nhật trạng thái và báo Telegram. */
export async function publishPost(env: PostEnv, id: number): Promise<{ ok: boolean; error?: string; fb_id?: string }> {
  const db = env.DB!;
  const p = await db.prepare('SELECT id, text, media_url, media_type, status, publish_at FROM posts WHERE id = ?').bind(id).first<Post>();
  if (!p) return { ok: false, error: 'Không có bài này.' };
  if (p.status === 'da_dang') return { ok: false, error: 'Bài đã đăng rồi.' };
  // chiếm bài trước để hai lần chạy không đăng đôi
  await db.prepare("UPDATE posts SET status = 'dang_dang' WHERE id = ?").bind(id).run();
  const r = await publishFacebook(env, p);
  if (r.ok) {
    await db.prepare("UPDATE posts SET status = 'da_dang', posted_at = ?, fb_id = ?, error = NULL WHERE id = ?").bind(Date.now(), r.id, id).run();
    await tg(env, `📣 Đã đăng bài Facebook #${id}\n${p.text.slice(0, 140)}${p.text.length > 140 ? '…' : ''}\nhttps://facebook.com/${r.id}`);
    return { ok: true, fb_id: r.id };
  }
  await db.prepare("UPDATE posts SET status = 'loi', error = ? WHERE id = ?").bind(r.error, id).run();
  await tg(env, `⚠️ Đăng bài Facebook #${id} lỗi: ${r.error}`);
  return { ok: false, error: r.error };
}

/** Chạy theo lịch (Cron): đăng các bài đã duyệt tới giờ. */
export async function runDuePosts(env: PostEnv): Promise<number> {
  if (!env.DB) return 0;
  await ensureSchema(env.DB); await env.DB.prepare(POSTS_SCHEMA).bind().run();
  const due = await env.DB.prepare("SELECT id FROM posts WHERE status = 'hen_gio' AND publish_at IS NOT NULL AND publish_at <= ? ORDER BY publish_at LIMIT 5").bind(Date.now()).all<{ id: number }>();
  for (const d of due.results) await publishPost(env, d.id);
  return due.results.length;
}

/** AI soạn nháp. Không tự đăng. Chỉ dùng khóa Gemini trực tiếp. */
export async function draftPost(env: PostEnv, topic: string): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  const c = await readAi(env as never);
  const key = c.key || env.GEMINI_API_KEY || '';
  if (!key) return { ok: false, error: 'Cần khóa Gemini trực tiếp (nhập ở tab Cài đặt AI) để AI soạn bài.' };
  const model = c.model || env.GEMINI_MODEL || 'gemini-3.6-flash';
  const prompt = `Viết 1 bài đăng Facebook tiếng Việt cho Easy Carpet, đại lý thảm trải sàn tại TP.HCM (slogan: Bạn chọn, bạn quyết, bạn làm chủ). Chủ đề: ${topic.slice(0, 300)}.\nYêu cầu: 80 đến 140 từ, giọng gần gũi, thật thà; KHÔNG ghi giá, KHÔNG ghi số lượng tồn kho, KHÔNG khuyến mãi bịa, KHÔNG nhắc giá tổng kho; nhắc rằng hình phối cảnh chỉ minh họa nếu có dùng ảnh; kết bằng lời mời liên hệ hotline, Zalo, Telegram 0995 858 122. Chỉ trả về nội dung bài, tối đa 3 emoji, không dùng markdown.`;
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }] }), signal: AbortSignal.timeout(30000) });
    const j = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[]; error?: { message?: string } };
    const t = j.candidates?.[0]?.content?.parts?.map((x) => x.text || '').join('').replace(/\*\*/g, '').trim();
    return t ? { ok: true, text: t.slice(0, 2000) } : { ok: false, error: j.error?.message?.slice(0, 160) || 'AI không trả nội dung.' };
  } catch (e) { return { ok: false, error: 'Không gọi được AI: ' + String((e as Error).message).slice(0, 100) }; }
}

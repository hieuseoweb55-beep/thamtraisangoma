// API cho trang /admin. Chỉ nhận khi có đúng ADMIN_TOKEN (header Authorization: Bearer ...).
import { ensureSchema, validSid, type HubEnv } from './db.ts';
import { DEFAULT_PERSONA, PERSONAS, PERSONA_IDS, cleanNote, listModels, readAi, testGemini, validKey, validModel, writeAi } from './aisettings.ts';

import { POSTS_SCHEMA, MEDIA_TYPES, cleanMediaUrl, publishPost, draftPost, type PostEnv } from './posts.ts';
type AdminEnv = HubEnv & Partial<PostEnv> & { GEMINI_API_KEY?: string; GEMINI_MODEL?: string; GOMA_AI_PROXY?: string };
const DEFAULT_MODEL = 'gemini-3.6-flash';

const J = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const eq = (a: string, b: string) => { let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; };
const VN_OFFSET = 7 * 3600_000;
export const startOfDayVN = (now: number) => Math.floor((now + VN_OFFSET) / 86400_000) * 86400_000 - VN_OFFSET;

export async function handleAdmin(req: Request, env: AdminEnv, path: string, fails: (ip: string) => boolean, ip: string): Promise<Response> {
  const tok = (env.ADMIN_TOKEN || '').trim();
  if (!tok || !env.DB) return J({ ok: false, error: 'admin_off' }, 503);
  if (fails(ip)) return J({ ok: false, error: 'Thử quá nhiều lần.' }, 429);
  const given = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!given || !eq(given, tok)) return J({ ok: false, error: 'Sai mã.' }, 401);
  const db = env.DB;
  await ensureSchema(db);
  const url = new URL(req.url);


  if (path === '/api/admin/vision' && req.method === 'GET') {
    const { visionStatus } = await import('../goma/vision.ts');
    return J({ ok: true, ...(await visionStatus(db)) });
  }
  if (path === '/api/admin/vision-run' && req.method === 'POST') {
    const b = (await req.json().catch(() => null)) as { retry?: unknown } | null;
    const { docAnhMau } = await import('../goma/vision.ts');
    try { return J({ ok: true, ...(await docAnhMau(env as never, 8, b?.retry === true)) }); } catch (e) { return J({ ok: false, error: String((e as Error)?.message || e).slice(0, 200) }, 400); }
  }
  if (path === '/api/admin/ai' && req.method === 'GET') {
    const c = await readAi(env);
    const source = c.key ? 'admin' : env.GEMINI_API_KEY ? 'env' : env.GOMA_AI_PROXY ? 'proxy' : 'none';
    return J({ ok: true, source, hasKey: !!c.key, hint: c.key ? '…' + c.key.slice(-4) : '', model: c.model || env.GEMINI_MODEL || DEFAULT_MODEL, modelSaved: !!c.model, persona: c.persona || DEFAULT_PERSONA, note: c.note || '', personas: PERSONAS.map((p) => ({ id: p.id, label: p.label })) });
  }
  if (path === '/api/admin/ai-models' && req.method === 'POST') {
    const b = (await req.json().catch(() => null)) as { key?: unknown } | null;
    const typed = typeof b?.key === 'string' ? b.key.trim() : '';
    if (typed && !validKey(typed)) return J({ ok: false, error: 'Khóa không đúng dạng (khóa Gemini thường bắt đầu bằng AIza hoặc AQ.).' }, 400);
    const key = typed || (await readAi(env)).key || env.GEMINI_API_KEY || '';
    if (!key) return J({ ok: false, error: 'Chưa có khóa trực tiếp. Hãy nhập khóa Gemini rồi bấm tải lại.' }, 400);
    const r = await listModels(key);
    if ('error' in r) return J({ ok: false, error: r.error }, 400);
    return J({ ok: true, models: r.models });
  }
  if (path === '/api/admin/ai-save' && req.method === 'POST') {
    const b = (await req.json().catch(() => null)) as { key?: unknown; model?: unknown; clearKey?: unknown; persona?: unknown; note?: unknown } | null;
    const key = typeof b?.key === 'string' ? b.key.trim() : '';
    if (key && !validKey(key)) return J({ ok: false, error: 'Khóa không đúng dạng.' }, 400);
    if (b?.model != null && b.model !== '' && !validModel(b.model)) return J({ ok: false, error: 'Tên model không hợp lệ.' }, 400);
    if (b?.persona != null && b.persona !== '' && !(typeof b.persona === 'string' && PERSONA_IDS.includes(b.persona))) return J({ ok: false, error: 'Kiểu tính cách không hợp lệ.' }, 400);
    const hasNote = b != null && 'note' in b;
    if (!key && !b?.model && !b?.clearKey && !b?.persona && !hasNote) return J({ ok: false, error: 'Không có gì để lưu.' }, 400);
    await writeAi(env, { key: key || undefined, model: typeof b?.model === 'string' && b.model ? b.model : undefined, clearKey: b?.clearKey === true, persona: typeof b?.persona === 'string' && b.persona ? b.persona : undefined, note: hasNote ? cleanNote(b!.note) : undefined });
    return J({ ok: true });
  }
  if (path === '/api/admin/ai-test' && req.method === 'POST') {
    const c = await readAi(env);
    const key = c.key || env.GEMINI_API_KEY || '';
    if (!key) return J({ ok: false, detail: 'Đang dùng proxy GAS hoặc chưa có khóa, không thử trực tiếp được. Hãy lưu khóa ở đây.' });
    return J(await testGemini(key, c.model || env.GEMINI_MODEL || DEFAULT_MODEL));
  }

  if (path.startsWith('/api/admin/post')) {
    await db.prepare(POSTS_SCHEMA).bind().run();
    const penv = env as unknown as PostEnv;
    if (path === '/api/admin/posts' && req.method === 'GET') {
      const r = await db.prepare('SELECT id, text, media_url, media_type, status, publish_at, posted_at, fb_id, error, created_at FROM posts ORDER BY id DESC LIMIT 50').bind().all();
      return J({ ok: true, posts: r.results, fb_ready: !!(penv.FB_PAGE_ID && penv.FB_PAGE_TOKEN) });
    }
    const b = (await req.json().catch(() => null)) as { id?: unknown; text?: unknown; media_url?: unknown; media_type?: unknown; publish_at?: unknown; topic?: unknown; now?: unknown } | null;
    if (path === '/api/admin/post-draft' && req.method === 'POST') {
      const topic = typeof b?.topic === 'string' ? b.topic.trim() : '';
      if (!topic) return J({ ok: false, error: 'Nhập chủ đề.' }, 400);
      const d = await draftPost(penv, topic);
      return d.ok ? J({ ok: true, text: d.text }) : J({ ok: false, error: d.error }, 400);
    }
    if (path === '/api/admin/post-save' && req.method === 'POST') {
      const text = typeof b?.text === 'string' ? b.text.trim().slice(0, 2000) : '';
      if (!text) return J({ ok: false, error: 'Bài đang trống.' }, 400);
      const mt = typeof b?.media_type === 'string' && MEDIA_TYPES.includes(b.media_type) ? b.media_type : 'none';
      const mu = cleanMediaUrl(b?.media_url);
      if (mt !== 'none' && !mu) return J({ ok: false, error: 'Link ảnh/video phải là https công khai.' }, 400);
      const at = Number(b?.publish_at);
      const sched = Number.isFinite(at) && at > Date.now() ? Math.round(at) : null;
      if (b?.now !== true && !sched && b?.publish_at != null && b.publish_at !== '') return J({ ok: false, error: 'Giờ hẹn phải ở tương lai.' }, 400);
      const res = await db.prepare('INSERT INTO posts (text, media_url, media_type, status, publish_at, created_at) VALUES (?, ?, ?, ?, ?, ?)').bind(text, mt === 'none' ? null : mu, mt, b?.now === true ? 'nhap' : sched ? 'hen_gio' : 'nhap', sched, Date.now()).run() as { meta?: { last_row_id?: number } };
      const id = res?.meta?.last_row_id;
      if (b?.now === true && id) { const r = await publishPost(penv, id); return J({ ok: r.ok, error: r.error, id, fb_id: r.fb_id }, r.ok ? 200 : 400); }
      return J({ ok: true, id });
    }
    if (path === '/api/admin/post-publish' && req.method === 'POST') {
      const id = Number(b?.id);
      if (!Number.isInteger(id) || id <= 0) return J({ ok: false, error: 'Thiếu mã bài.' }, 400);
      const r = await publishPost(penv, id);
      return J({ ok: r.ok, error: r.error }, r.ok ? 200 : 400);
    }
    if (path === '/api/admin/post-delete' && req.method === 'POST') {
      const id = Number(b?.id);
      if (!Number.isInteger(id) || id <= 0) return J({ ok: false, error: 'Thiếu mã bài.' }, 400);
      await db.prepare("DELETE FROM posts WHERE id = ? AND status != 'da_dang'").bind(id).run();
      return J({ ok: true });
    }
  }
  if (path === '/api/admin/overview') {
    const sod = startOfDayVN(Date.now());
    const [tasks, convs, today, leads] = await Promise.all([
      db.prepare("SELECT id, kind, title, detail, conv_id, status, created_at, done_at FROM tasks WHERE status = 'open' OR (done_at IS NOT NULL AND done_at >= ?) ORDER BY id DESC LIMIT 100").bind(sod - 6 * 86400_000).all(),
      db.prepare('SELECT id, channel, started_at, last_at, customer_name, phone, msg_count FROM conversations ORDER BY last_at DESC LIMIT 60').bind().all(),
      db.prepare('SELECT (SELECT COUNT(*) FROM conversations WHERE started_at >= ?) AS convs, (SELECT COUNT(*) FROM messages WHERE at >= ? AND role = \'user\') AS questions, (SELECT COUNT(*) FROM tasks WHERE created_at >= ? AND kind = \'ai\') AS ai_done, (SELECT COUNT(*) FROM tasks WHERE created_at >= ? AND kind = \'quyet\') AS need_you').bind(sod, sod, sod, sod).first(),
      db.prepare("SELECT COUNT(*) AS n FROM conversations WHERE phone IS NOT NULL AND started_at >= ?").bind(sod).first<{ n: number }>(),
    ]);
    return J({ ok: true, tasks: tasks.results, conversations: convs.results, today: { ...(today || {}), leads: leads?.n ?? 0 } });
  }
  if (path === '/api/admin/messages') {
    const id = url.searchParams.get('id');
    if (!validSid(id)) return J({ ok: false, error: 'Thiếu mã.' }, 400);
    const m = await db.prepare('SELECT role, text, at FROM messages WHERE conv_id = ? ORDER BY id LIMIT 300').bind(id).all();
    return J({ ok: true, messages: m.results });
  }
  if (path === '/api/admin/task-done' && req.method === 'POST') {
    const b = (await req.json().catch(() => null)) as { id?: unknown } | null;
    const id = Number(b?.id);
    if (!Number.isInteger(id) || id <= 0) return J({ ok: false, error: 'Thiếu mã việc.' }, 400);
    await db.prepare("UPDATE tasks SET status = 'done', done_at = ? WHERE id = ?").bind(Date.now(), id).run();
    return J({ ok: true });
  }
  return J({ ok: false, error: 'Not found' }, 404);
}

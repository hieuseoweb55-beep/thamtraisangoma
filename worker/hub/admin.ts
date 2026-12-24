// API cho trang /admin. Chỉ nhận khi có đúng ADMIN_TOKEN (header Authorization: Bearer ...).
import { ensureSchema, validSid, type HubEnv } from './db.ts';

const J = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const eq = (a: string, b: string) => { let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; };
const VN_OFFSET = 7 * 3600_000;
export const startOfDayVN = (now: number) => Math.floor((now + VN_OFFSET) / 86400_000) * 86400_000 - VN_OFFSET;

export async function handleAdmin(req: Request, env: HubEnv, path: string, fails: (ip: string) => boolean, ip: string): Promise<Response> {
  const tok = (env.ADMIN_TOKEN || '').trim();
  if (!tok || !env.DB) return J({ ok: false, error: 'admin_off' }, 503);
  if (fails(ip)) return J({ ok: false, error: 'Thử quá nhiều lần.' }, 429);
  const given = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!given || !eq(given, tok)) return J({ ok: false, error: 'Sai mã.' }, 401);
  const db = env.DB;
  await ensureSchema(db);
  const url = new URL(req.url);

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

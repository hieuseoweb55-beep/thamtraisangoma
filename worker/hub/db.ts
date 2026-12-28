// Kho dữ liệu của hộp thư chung (Cloudflare D1). Không có binding DB thì mọi hàm im lặng bỏ qua, trợ lý vẫn chạy.
export interface D1Like {
  prepare(sql: string): { bind(...v: unknown[]): { run(): Promise<unknown>; all<T = Record<string, unknown>>(): Promise<{ results: T[] }>; first<T = Record<string, unknown>>(): Promise<T | null> } };
  batch(stmts: unknown[]): Promise<unknown>;
}
export interface HubEnv { DB?: D1Like; ADMIN_TOKEN?: string }
export type HubEvent = { kind: 'quyet' | 'ai'; title: string; detail?: string };

const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS conversations (id TEXT PRIMARY KEY, channel TEXT NOT NULL, started_at INTEGER NOT NULL, last_at INTEGER NOT NULL, customer_name TEXT, phone TEXT, msg_count INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, conv_id TEXT NOT NULL, role TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS idx_msg_conv ON messages (conv_id, id)',
  "CREATE TABLE IF NOT EXISTS tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, title TEXT NOT NULL, detail TEXT, conv_id TEXT, status TEXT NOT NULL DEFAULT 'open', created_at INTEGER NOT NULL, done_at INTEGER)",
  'CREATE INDEX IF NOT EXISTS idx_task_kind ON tasks (kind, status, id)',
  'CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL, updated_at INTEGER NOT NULL)',
];
let ready: Promise<void> | null = null;
export function ensureSchema(db: D1Like): Promise<void> {
  ready ||= db.batch(SCHEMA.map((s) => db.prepare(s).bind())).then(() => undefined).catch((e) => { ready = null; throw e; });
  return ready;
}

export type Contact = { name: string; phone: string };
/** Làm sạch thông tin khách nhập ở cổng đầu chat. Trả null nếu SĐT sai. */
export function cleanContact(raw: unknown): Contact | null {
  const o = raw as { name?: unknown; phone?: unknown } | null;
  const phone = typeof o?.phone === 'string' ? o.phone.replace(/[\s.\-]/g, '') : '';
  if (!/^(0|\+?84)\d{9,10}$/.test(phone)) return null;
  const name = typeof o?.name === 'string' ? o.name.replace(/[^\p{L}\p{M}\s.'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40) : '';
  return { name, phone };
}

export const validSid = (s: unknown): s is string => typeof s === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(s);

/** Ghi một lượt hỏi đáp và các việc phát sinh. Không bao giờ ném lỗi ra ngoài. */
export async function logTurn(env: HubEnv, sid: string, channel: string, userText: string, reply: string, events: HubEvent[], contact?: { name?: string; phone?: string }): Promise<void> {
  const db = env.DB;
  if (!db || !validSid(sid)) return;
  try {
    await ensureSchema(db);
    const now = Date.now();
    // Lần đầu một hội thoại có SĐT: tạo việc "khách mới" để chủ shop thấy ngay
    if (contact?.phone && !events.some((e) => e.title.includes(contact.phone!))) {
      const row = await db.prepare('SELECT phone FROM conversations WHERE id = ?').bind(sid).first<{ phone: string | null }>();
      if (!row?.phone) events = [{ kind: 'quyet', title: `Khách mới vào chat: ${contact.name || 'chưa rõ tên'} ${contact.phone}`, detail: 'Khách nhập tên và SĐT trước khi chat.' }, ...events];
    }
    await db.batch([
      db.prepare('INSERT INTO conversations (id, channel, started_at, last_at, msg_count) VALUES (?, ?, ?, ?, 0) ON CONFLICT(id) DO NOTHING').bind(sid, channel, now, now),
      db.prepare('INSERT INTO messages (conv_id, role, text, at) VALUES (?, ?, ?, ?)').bind(sid, 'user', userText.slice(0, 1500), now),
      db.prepare('INSERT INTO messages (conv_id, role, text, at) VALUES (?, ?, ?, ?)').bind(sid, 'assistant', reply.slice(0, 1500), now + 1),
      db.prepare('UPDATE conversations SET last_at = ?, msg_count = msg_count + 2 WHERE id = ?').bind(now, sid),
      ...(contact?.phone ? [db.prepare('UPDATE conversations SET phone = ?, customer_name = COALESCE(NULLIF(?, \'\'), customer_name) WHERE id = ?').bind(contact.phone.slice(0, 20), (contact.name || '').slice(0, 80), sid)] : []),
      ...events.slice(0, 5).map((e) => db.prepare('INSERT INTO tasks (kind, title, detail, conv_id, created_at) VALUES (?, ?, ?, ?, ?)').bind(e.kind, e.title.slice(0, 160), (e.detail || '').slice(0, 600), sid, now)),
    ]);
  } catch { /* lưu lịch sử là phụ, không làm hỏng câu trả lời */ }
}

/** Tên và SĐT khách đã cho ở hội thoại này, null nếu chưa có số. */
export async function loadContact(env: HubEnv, sid: string): Promise<Contact | null> {
  const db = env.DB;
  if (!db || !validSid(sid)) return null;
  try {
    await ensureSchema(db);
    const r = await db.prepare('SELECT customer_name, phone FROM conversations WHERE id = ?').bind(sid).first<{ customer_name: string | null; phone: string | null }>();
    return r?.phone ? cleanContact({ name: r.customer_name ?? '', phone: r.phone }) : null;
  } catch { return null; }
}

/** Lấy tối đa n tin gần nhất của một hội thoại, theo thứ tự cũ → mới. */
export async function loadHistory(env: HubEnv, sid: string, n = 10): Promise<{ role: 'user' | 'assistant'; text: string }[]> {
  const db = env.DB;
  if (!db || !validSid(sid)) return [];
  try {
    await ensureSchema(db);
    const r = await db.prepare('SELECT role, text FROM messages WHERE conv_id = ? ORDER BY id DESC LIMIT ?').bind(sid, n).all<{ role: string; text: string }>();
    return r.results.reverse().filter((m) => m.role === 'user' || m.role === 'assistant') as { role: 'user' | 'assistant'; text: string }[];
  } catch { return []; }
}

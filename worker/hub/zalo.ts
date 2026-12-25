// Kênh Zalo: cổng zca-js chạy trên máy công ty gọi vào đây, AI trả lời, lịch sử lưu vào D1 (channel = 'zalo').
import { runAgent, type AgentEnv } from '../goma/agent.ts';
import { loadHistory, logTurn, type HubEnv } from './db.ts';

export interface ZaloEnv extends AgentEnv, HubEnv { ZALO_GATEWAY_KEY?: string }
const eq = (a: string, b: string) => { let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; };
const J = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

export async function handleZalo(req: Request, env: ZaloEnv, limited: (key: string, max: number) => boolean): Promise<Response> {
  const key = (env.ZALO_GATEWAY_KEY || '').trim();
  if (!key || key.length < 24) return J({ ok: false, error: 'off' }, 503);
  if (req.method !== 'POST') return J({ ok: false, error: 'Method not allowed' }, 405);
  if (!eq((req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''), key)) return J({ ok: false, error: 'forbidden' }, 403);
  const b = (await req.json().catch(() => null)) as { thread?: unknown; text?: unknown; name?: unknown } | null;
  const thread = typeof b?.thread === 'string' ? b.thread.replace(/[^0-9A-Za-z]/g, '').slice(0, 40) : '';
  const text = typeof b?.text === 'string' ? b.text.trim().slice(0, 1200) : '';
  if (thread.length < 6 || !text) return J({ ok: false, error: 'Thiếu dữ liệu.' }, 400);
  if (limited('zalo:' + thread, 40)) return J({ ok: true, reply: 'Bạn hỏi hơi nhiều rồi, vui lòng gọi 0995 858 122 để được hỗ trợ trực tiếp nhé.', limited: true });
  const sid = 'zalo_' + thread;
  const hist = await loadHistory(env, sid, 10);
  const turns = [...hist, { role: 'user' as const, text }];
  while (turns.length && turns[0].role !== 'user') turns.shift();
  const out = await runAgent(env, turns, 'zalo:' + thread);
  if (!out) return J({ ok: false, error: 'ai_off' }, 503);
  await logTurn(env, sid, 'zalo', text, out.reply, out.events, out.contact);
  return J({ ok: true, reply: out.reply, images: out.images.slice(0, 3) });
}

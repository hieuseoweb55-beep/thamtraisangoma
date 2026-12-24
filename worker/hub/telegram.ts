// Kênh Telegram: khách nhắn bot, AI trả lời, lịch sử lưu vào D1 (channel = 'telegram').
import { runAgent, type AgentEnv } from '../goma/agent.ts';
import { loadHistory, logTurn, type HubEnv } from './db.ts';

export interface TgEnv extends AgentEnv, HubEnv { TELEGRAM_BOT_TOKEN?: string; TELEGRAM_CHAT_ID?: string; TELEGRAM_WEBHOOK_SECRET?: string }
type Update = { message?: { text?: string; chat?: { id?: number; type?: string }; from?: { is_bot?: boolean } } };

const GREETING = 'Xin chào, mình là trợ lý AI của Easy Carpet. Bạn cần hỏi mã thảm, giá, ship hay tồn kho? Cứ nhắn mình nhé. Cần gặp người thật thì gọi 0995 858 122.';
const eq = (a: string, b: string) => { let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; };

async function send(env: TgEnv, chatId: number, text: string) {
  await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: text.slice(0, 3500), disable_web_page_preview: true }),
  }).catch(() => null);
}

export async function handleTelegram(req: Request, env: TgEnv, ctx: { waitUntil(p: Promise<unknown>): void } | undefined, limited: (key: string, max: number) => boolean): Promise<Response> {
  const ok = () => new Response('ok');
  const secret = (env.TELEGRAM_WEBHOOK_SECRET || '').trim();
  if (!secret || !env.TELEGRAM_BOT_TOKEN) return new Response('off', { status: 503 });
  if (!eq(req.headers.get('X-Telegram-Bot-Api-Secret-Token') || '', secret)) return new Response('forbidden', { status: 403 });
  const u = (await req.json().catch(() => null)) as Update | null;
  const m = u?.message, chatId = m?.chat?.id, text = (m?.text || '').trim();
  // chỉ nhận chat riêng, bỏ qua bot khác và chat của chính chủ shop (kênh báo tin)
  if (!m || typeof chatId !== 'number' || m.chat?.type !== 'private' || m.from?.is_bot || !text) return ok();
  if (String(chatId) === String(env.TELEGRAM_CHAT_ID || '').trim()) return ok();

  const job = (async () => {
    if (text.startsWith('/start')) { await send(env, chatId, GREETING); return; }
    if (limited('tg:' + chatId, 40)) { await send(env, chatId, 'Bạn hỏi hơi nhiều rồi, vui lòng gọi 0995 858 122 để được hỗ trợ trực tiếp nhé.'); return; }
    const sid = 'telegram_' + chatId;
    const hist = await loadHistory(env, sid, 10);
    const turns = [...hist, { role: 'user' as const, text: text.slice(0, 1200) }];
    while (turns.length && turns[0].role !== 'user') turns.shift();
    const out = await runAgent(env, turns, 'tg:' + chatId);
    const reply = out?.reply || 'Xin lỗi, mình đang bận một chút. Bạn gọi giúp mình 0995 858 122 nhé.';
    await send(env, chatId, reply);
    if (out) await logTurn(env, sid, 'telegram', text, out.reply, out.events, out.contact);
  })();
  if (ctx) ctx.waitUntil(job); else await job;
  return ok();
}

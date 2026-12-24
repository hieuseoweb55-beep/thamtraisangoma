// Kênh Messenger (Facebook Page): Meta gọi webhook, AI trả lời qua Send API, lịch sử lưu vào D1 (channel = 'messenger').
import { runAgent, type AgentEnv } from '../goma/agent.ts';
import { loadHistory, logTurn, type HubEnv } from './db.ts';

export interface FbEnv extends AgentEnv, HubEnv { FB_VERIFY_TOKEN?: string; FB_APP_SECRET?: string; FB_PAGE_TOKEN?: string }
type Ev = { sender?: { id?: string }; message?: { text?: string; is_echo?: boolean } };
type Body = { object?: string; entry?: { messaging?: Ev[] }[] };

const eq = (a: string, b: string) => { let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; };

async function hmacHex(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data)));
  return [...sig].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function send(env: FbEnv, psid: string, text: string) {
  await fetch('https://graph.facebook.com/v21.0/me/messages', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.FB_PAGE_TOKEN },
    body: JSON.stringify({ recipient: { id: psid }, messaging_type: 'RESPONSE', message: { text: text.slice(0, 1900) } }),
  }).catch(() => null);
}

export async function handleMessenger(req: Request, env: FbEnv, ctx: { waitUntil(p: Promise<unknown>): void } | undefined, limited: (key: string, max: number) => boolean): Promise<Response> {
  const verify = (env.FB_VERIFY_TOKEN || '').trim();
  if (req.method === 'GET') {
    const q = new URL(req.url).searchParams;
    if (verify && q.get('hub.mode') === 'subscribe' && eq(q.get('hub.verify_token') || '', verify)) return new Response(q.get('hub.challenge') || '', { status: 200 });
    return new Response('forbidden', { status: 403 });
  }
  const appSecret = (env.FB_APP_SECRET || '').trim();
  if (!appSecret || !env.FB_PAGE_TOKEN) return new Response('off', { status: 503 });
  const raw = await req.text();
  if (raw.length > 100000) return new Response('too large', { status: 413 });
  const sig = (req.headers.get('X-Hub-Signature-256') || '').replace(/^sha256=/, '');
  if (!sig || !eq(sig, await hmacHex(appSecret, raw))) return new Response('forbidden', { status: 403 });
  let body: Body | null = null;
  try { body = JSON.parse(raw) as Body; } catch { /* bỏ qua */ }
  if (body?.object !== 'page') return new Response('ok');

  const jobs: Promise<void>[] = [];
  for (const en of body.entry ?? []) for (const ev of en.messaging ?? []) {
    const psid = ev.sender?.id, text = (ev.message?.text || '').trim();
    if (!psid || !/^\d{5,30}$/.test(psid) || !text || ev.message?.is_echo) continue;
    jobs.push((async () => {
      if (limited('fb:' + psid, 40)) { await send(env, psid, 'Bạn hỏi hơi nhiều rồi, vui lòng gọi 0995 858 122 để được hỗ trợ trực tiếp nhé.'); return; }
      const sid = 'messenger_' + psid;
      const turns = [...(await loadHistory(env, sid, 10)), { role: 'user' as const, text: text.slice(0, 1200) }];
      while (turns.length && turns[0].role !== 'user') turns.shift();
      const out = await runAgent(env, turns, 'fb:' + psid);
      await send(env, psid, out?.reply || 'Xin lỗi, mình đang bận một chút. Bạn gọi giúp mình 0995 858 122 nhé.');
      if (out) await logTurn(env, sid, 'messenger', text, out.reply, out.events, out.contact);
    })());
  }
  const all = Promise.all(jobs);
  if (ctx) ctx.waitUntil(all); else await all;
  return new Response('ok'); // Meta cần 200 nhanh
}

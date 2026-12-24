import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MessageCircle, Minus, Send, X } from 'lucide-react';
import { L, Q, recommend } from '../lib/advise';
import { site } from '../config/site';

// Khung chat tư vấn: câu hỏi bấm nút theo kịch bản. Khi khách gõ chữ, trợ lý AI (Worker /api/agent) trả lời, có tra giá, ship, tồn kho bằng công cụ phía máy chủ.
const KEYS = ['space', 'area', 'shape', 'look', 'want'] as const;
const GREETED = 'ec_greeted';

type Answers = Record<string, string>;
type Msg =
  | { k: 'bot'; text: string; chips?: { v: string; label: string }[]; qk?: string; imgs?: string[] }
  | { k: 'me'; text: string }
  | { k: 'result'; a: Answers }
  | { k: 'lead' };

const qOf = (k: string) => Q.find((x) => x.k === k)!;
const labelOf = (k: string, v: string) => qOf(k).opts.find((o) => o.v === v)?.label ?? v;
const phoneOk = (s: string) => /^(0|\+?84)\d{9,10}$/.test(s.replace(/[\s.\-]/g, ''));
const store = {
  get: (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* bỏ qua */ } },
};

const intro: Msg[] = [
  { k: 'bot', text: 'Xin chào, mình là trợ lý AI của Easy Carpet. Mình hỏi vài câu ngắn để biết bạn cần loại thảm nào, mất khoảng 30 giây.' },
];
const askMsg = (k: string): Msg => ({ k: 'bot', text: qOf(k).title, chips: qOf(k).opts.map((o) => ({ v: o.v, label: o.label })), qk: k });

export default function ChatWidget() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [greet, setGreet] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([...intro, askMsg(KEYS[0])]);
  const [answers, setAnswers] = useState<Answers>({});
  const [notes, setNotes] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [aiOn, setAiOn] = useState(true);
  const [lead, setLead] = useState({ name: '', phone: '', website: '' });
  const [leadErr, setLeadErr] = useState('');
  const [leadDone, setLeadDone] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (store.get(GREETED)) return;
    const t = window.setTimeout(() => { if (!store.get(GREETED)) setGreet(true); }, 4000);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [msgs, busy, open]);

  if (pathname === '/bao-gia') return null;

  const dismissGreet = () => { setGreet(false); store.set(GREETED, '1'); };
  const openChat = () => { setOpen(true); dismissGreet(); };

  const next = (a: Answers, base: Msg[]) => {
    const k = KEYS.find((x) => !a[x]);
    setMsgs(k ? [...base, askMsg(k)] : [...base, { k: 'bot', text: 'Cảm ơn bạn, mình đã đủ thông tin. Đây là gợi ý ban đầu cho bạn:' }, { k: 'result', a }, { k: 'lead' }]);
  };

  const choose = (qk: string, v: string) => {
    if (busy) return;
    const a = { ...answers, [qk]: v };
    setAnswers(a);
    next(a, [...msgs.map((m) => (m.k === 'bot' && m.chips ? { ...m, chips: undefined } : m)), { k: 'me', text: labelOf(qk, v) }]);
  };

  const sendText = async (e: FormEvent) => {
    e.preventDefault();
    const t = text.trim().slice(0, 500);
    if (!t || busy) return;
    setText('');
    const base: Msg[] = [...msgs.map((m) => (m.k === 'bot' && m.chips ? { ...m, chips: undefined } : m)), { k: 'me', text: t }];
    setMsgs(base);
    setNotes((n) => [...n, t]);
    if (aiOn) {
      setBusy(true);
      try {
        const turns = base.flatMap((m) => (m.k === 'me' ? [{ role: 'user', text: m.text }] : m.k === 'bot' && !m.chips ? [{ role: 'assistant', text: m.text }] : [])).slice(-12);
        const res = await fetch('/api/agent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: turns }) });
        const d = await res.json().catch(() => null);
        if (res.ok && d?.ok) {
          setBusy(false);
          const imgs: string[] = site.showProductImages && Array.isArray(d.images) ? d.images.filter((u: unknown) => typeof u === 'string' && u.startsWith('https://gomacarpet.com/')).slice(0, 3) : [];
          setMsgs([...base, { k: 'bot', text: String(d.reply), imgs }]);
          return;
        }
        if (d?.error === 'ai_off') setAiOn(false);
        else if (res.status === 429) { setBusy(false); setMsgs([...base, { k: 'bot', text: String(d?.error || 'Bạn đã hỏi nhiều lần, hãy để lại liên hệ để được tư vấn.') }, { k: 'lead' }]); return; }
      } catch { /* chuyển sang kịch bản */ }
      setBusy(false);
    }
    next(answers, [...base, { k: 'bot', text: 'Mình đã ghi lại ý này để tư vấn viên xem. Mình hỏi tiếp nhé.' }]);
  };

  const summary = () => `Nhu cầu: ${KEYS.filter((k) => answers[k]).map((k) => `${L[k]}: ${labelOf(k, answers[k])}`).join('; ') || 'chưa trả lời câu nào'}.` + (notes.length ? ` Khách viết: ${notes.join(' | ')}` : '');

  const sendLead = async (e: FormEvent) => {
    e.preventDefault();
    if (!phoneOk(lead.phone)) return setLeadErr('Số điện thoại chưa đúng.');
    setLeadErr(''); setBusy(true);
    try {
      const res = await fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...lead, summary: summary() }) });
      const d = await res.json().catch(() => null);
      if (res.ok && d?.ok) setLeadDone(true); else setLeadErr(d?.error || 'Chưa gửi được, vui lòng thử lại.');
    } catch { setLeadErr('Mất kết nối, vui lòng thử lại.'); }
    setBusy(false);
  };

  const restart = () => { setMsgs([...intro, askMsg(KEYS[0])]); setAnswers({}); setNotes([]); setLeadDone(false); setLead({ name: '', phone: '', website: '' }); };

  const lastIdx = msgs.length - 1;
  return (
    <div className="fixed bottom-4 right-4 z-50 print:hidden">
      {!open && greet && (
        <div role="dialog" aria-label="Lời chào" className="mb-3 w-72 rounded-2xl border border-stone-300 bg-white p-4 shadow-2xl">
          <button onClick={dismissGreet} aria-label="Tắt lời chào" className="absolute right-2 top-2 rounded-full p-1 text-stone-400 hover:bg-stone-100"><X className="h-4 w-4" /></button>
          <p className="pr-5 font-semibold">Xin chào bạn</p>
          <p className="mt-1 text-sm text-stone-600">Mình là trợ lý AI của Easy Carpet. Bạn đang tìm thảm cho nơi nào? Trả lời vài câu ngắn, mình gợi ý loại thảm phù hợp.</p>
          <div className="mt-3 flex gap-2">
            <button onClick={openChat} className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">Chat với mình</button>
            <button onClick={dismissGreet} className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold hover:bg-stone-50">Để sau</button>
          </div>
        </div>
      )}

      {open && (
        <section aria-label="Trợ lý tư vấn" className="flex h-[min(34rem,calc(100vh-6rem))] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-stone-300 bg-white shadow-2xl">
          <header className="flex items-center justify-between bg-brand px-4 py-3 text-white">
            <div><p className="font-semibold leading-tight">Trợ lý Easy Carpet</p><p className="text-xs text-white/80">Trợ lý AI, trả lời trong vài câu</p></div>
            <div className="flex gap-1">
              <button onClick={() => setOpen(false)} aria-label="Thu gọn" className="rounded-full p-1.5 hover:bg-white/15"><Minus className="h-4 w-4" /></button>
              <button onClick={() => { setOpen(false); restart(); }} aria-label="Đóng và làm lại" className="rounded-full p-1.5 hover:bg-white/15"><X className="h-4 w-4" /></button>
            </div>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-stone-50 p-3 text-sm">
            {msgs.map((m, i) => {
              if (m.k === 'me') return <div key={i} className="flex justify-end"><p className="max-w-[80%] rounded-2xl rounded-br-sm bg-brand px-3 py-2 text-white">{m.text}</p></div>;
              if (m.k === 'bot') return (
                <div key={i}>
                  <p className="max-w-[85%] whitespace-pre-line rounded-2xl rounded-bl-sm border border-stone-200 bg-white px-3 py-2">{m.text}</p>
                  {m.imgs && m.imgs.length > 0 && <div className="mt-2 flex gap-2">{m.imgs.map((u) => <img key={u} src={u} alt="Mẫu thảm" loading="lazy" referrerPolicy="no-referrer" className="h-24 w-24 rounded-lg border border-stone-200 object-cover" />)}</div>}
                  {m.chips && i === lastIdx && (
                    <div className="mt-2 flex flex-wrap gap-2">{m.chips.map((c) => <button key={c.v} onClick={() => choose(m.qk!, c.v)} className="rounded-full border border-brand bg-white px-3 py-1.5 font-medium text-brand hover:bg-teal-50">{c.label}</button>)}</div>
                  )}
                </div>
              );
              if (m.k === 'result') {
                const r = recommend(m.a);
                return (
                  <div key={i} className="rounded-xl border border-teal-300 bg-teal-50 p-3">
                    <p className="text-xs font-semibold text-teal-800">Hướng phù hợp</p>
                    <p className="text-lg font-bold text-teal-950">{r.kindLabel}</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-teal-950/90">{r.reasons.slice(0, 2).map((x) => <li key={x}>{x}</li>)}</ul>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                      {r.picks.slice(0, 1).map((p) => <Link key={p.name} to={p.to} onClick={() => setOpen(false)} className="font-semibold text-brand underline">{p.name}</Link>)}
                      <Link to="/tu-van" onClick={() => setOpen(false)} className="font-semibold text-brand underline">Xem đầy đủ</Link>
                    </div>
                  </div>
                );
              }
              return (
                <div key={i} className="rounded-xl border border-stone-200 bg-white p-3">
                  {leadDone ? (
                    <p>Đã gửi. Tư vấn viên sẽ liên hệ lại với bạn. Cảm ơn bạn!</p>
                  ) : (
                    <form onSubmit={sendLead} className="space-y-2">
                      <p className="font-semibold">Muốn tư vấn viên gọi lại?</p>
                      <p className="text-xs text-stone-500">Để lại số điện thoại, chỉ dùng để liên hệ về nhu cầu này. Không bắt buộc.</p>
                      <input value={lead.name} onChange={(e) => setLead({ ...lead, name: e.target.value })} placeholder="Tên (không bắt buộc)" maxLength={80} className="w-full rounded-lg border border-stone-300 px-3 py-2" />
                      <input value={lead.phone} onChange={(e) => setLead({ ...lead, phone: e.target.value })} placeholder="Số điện thoại" inputMode="tel" maxLength={20} className="w-full rounded-lg border border-stone-300 px-3 py-2" />
                      <input value={lead.website} onChange={(e) => setLead({ ...lead, website: e.target.value })} tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
                      {leadErr && <p className="text-xs text-red-700">{leadErr}</p>}
                      <div className="flex gap-2">
                        <button disabled={busy} className="rounded-lg bg-brand px-4 py-2 font-semibold text-white disabled:opacity-60">Gửi cho tư vấn viên</button>
                        <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-stone-300 px-3 py-2 font-semibold">Không cần</button>
                      </div>
                    </form>
                  )}
                  <button onClick={restart} className="mt-2 text-xs font-semibold text-stone-500 underline">Làm lại từ đầu</button>
                </div>
              );
            })}
            {busy && <p className="text-stone-500">Đang trả lời...</p>}
            <div ref={endRef} />
          </div>

          <form onSubmit={sendText} className="flex items-center gap-2 border-t border-stone-200 bg-white p-2">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Hỏi mã thảm, giá, ship, tồn kho..." className="min-w-0 flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm" />
            <button aria-label="Gửi" disabled={busy || !text.trim()} className="rounded-lg bg-brand p-2.5 text-white disabled:opacity-50"><Send className="h-4 w-4" /></button>
          </form>
        </section>
      )}

      {!open && (
        <button onClick={openChat} aria-label="Mở khung chat tư vấn" className="ml-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-xl hover:bg-brand-dark">
          <MessageCircle className="h-7 w-7" />
        </button>
      )}
    </div>
  );
}

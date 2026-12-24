import { useCallback, useEffect, useState } from 'react';

// Trang nội bộ cho chủ shop: việc cần quyết, việc AI đã xử lý, hội thoại, tổng kết hôm nay. Cần mã ADMIN_TOKEN.
type Task = { id: number; kind: 'quyet' | 'ai'; title: string; detail: string | null; conv_id: string | null; status: string; created_at: number; done_at: number | null };
type Conv = { id: string; channel: string; started_at: number; last_at: number; customer_name: string | null; phone: string | null; msg_count: number };
type Overview = { tasks: Task[]; conversations: Conv[]; today: { convs: number; questions: number; ai_done: number; need_you: number; leads: number } };
type Msg = { role: string; text: string; at: number };

const KEY = 'ec_admin_token';
const get = () => { try { return sessionStorage.getItem(KEY) || ''; } catch { return ''; } };
const fmt = (t: number) => new Date(t).toLocaleString('vi-VN', { hour12: false, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export default function Admin() {
  const [token, setToken] = useState(get());
  const [input, setInput] = useState('');
  const [data, setData] = useState<Overview | null>(null);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState<'quyet' | 'ai' | 'chat' | 'bao-cao'>('quyet');
  const [open, setOpen] = useState<{ id: string; msgs: Msg[] } | null>(null);

  const api = useCallback(async (path: string, init?: RequestInit) => {
    const r = await fetch(path, { ...init, headers: { ...(init?.headers || {}), Authorization: 'Bearer ' + token } });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j?.ok) throw new Error(j?.error === 'admin_off' ? 'Chưa bật trang quản trị (thiếu ADMIN_TOKEN hoặc D1).' : j?.error || 'Lỗi');
    return j;
  }, [token]);

  const load = useCallback(async () => {
    if (!token) return;
    try { setErr(''); setData(await api('/api/admin/overview')); } catch (e) { setErr((e as Error).message); if ((e as Error).message === 'Sai mã.') { setToken(''); try { sessionStorage.removeItem(KEY); } catch { /* bỏ qua */ } } }
  }, [api, token]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { document.title = 'Quản trị'; const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.appendChild(m); return () => { m.remove(); }; }, []);

  if (!token) return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-xl font-bold">Quản trị</h1>
      <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); try { sessionStorage.setItem(KEY, input.trim()); } catch { /* bỏ qua */ } setToken(input.trim()); }}>
        <input type="password" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Mã quản trị" className="w-full rounded-lg border border-stone-300 px-3 py-2" autoComplete="off" />
        <button className="rounded-lg bg-brand px-4 py-2 font-semibold text-white">Vào</button>
        {err && <p className="text-sm text-red-700">{err}</p>}
      </form>
    </div>
  );

  const done = async (id: number) => { try { await api('/api/admin/task-done', { method: 'POST', body: JSON.stringify({ id }) }); await load(); } catch (e) { setErr((e as Error).message); } };
  const show = async (id: string) => { try { const j = await api('/api/admin/messages?id=' + id); setOpen({ id, msgs: j.messages }); } catch (e) { setErr((e as Error).message); } };
  const tasks = data?.tasks ?? [];
  const quyet = tasks.filter((t) => t.kind === 'quyet' && t.status === 'open');
  const ai = tasks.filter((t) => t.kind === 'ai');
  const tabs: [typeof tab, string][] = [['quyet', `Việc anh quyết (${quyet.length})`], ['ai', `AI đã xử lý (${ai.length})`], ['chat', 'Hội thoại'], ['bao-cao', 'Báo cáo hôm nay']];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="flex items-center justify-between"><h1 className="text-xl font-bold">Quản trị Easy Carpet</h1><button onClick={() => void load()} className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-semibold">Làm mới</button></div>
      {err && <p className="mt-2 text-sm text-red-700">{err}</p>}
      <div className="mt-4 flex flex-wrap gap-2">{tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${tab === k ? 'border-brand bg-brand text-white' : 'border-stone-300 bg-white'}`}>{l}</button>)}</div>

      {tab === 'quyet' && <ul className="mt-4 space-y-2">{quyet.length === 0 && <li className="text-stone-500">Không có việc nào chờ anh quyết.</li>}{quyet.map((t) => (
        <li key={t.id} className="rounded-xl border border-amber-300 bg-amber-50 p-3"><p className="font-semibold">{t.title}</p>{t.detail && <p className="mt-1 whitespace-pre-line text-sm text-stone-700">{t.detail}</p>}
          <div className="mt-2 flex gap-3 text-sm"><span className="text-stone-500">{fmt(t.created_at)}</span>{t.conv_id && <button onClick={() => { setTab('chat'); void show(t.conv_id!); }} className="font-semibold text-brand underline">Xem hội thoại</button>}<button onClick={() => void done(t.id)} className="font-semibold text-emerald-700 underline">Đã xử lý</button></div></li>))}</ul>}

      {tab === 'ai' && <ul className="mt-4 space-y-2">{ai.length === 0 && <li className="text-stone-500">Chưa có.</li>}{ai.map((t) => (
        <li key={t.id} className="rounded-xl border border-stone-200 bg-white p-3"><p className="font-semibold">{t.title}</p>{t.detail && <p className="mt-1 text-sm text-stone-700">{t.detail}</p>}<p className="mt-1 text-xs text-stone-500">{fmt(t.created_at)}{t.conv_id && <> · <button onClick={() => { setTab('chat'); void show(t.conv_id!); }} className="text-brand underline">hội thoại</button></>}</p></li>))}</ul>}

      {tab === 'chat' && <div className="mt-4 grid gap-4 md:grid-cols-2">
        <ul className="space-y-2">{(data?.conversations ?? []).map((c) => <li key={c.id}><button onClick={() => void show(c.id)} className={`w-full rounded-xl border p-3 text-left ${open?.id === c.id ? 'border-brand bg-teal-50' : 'border-stone-200 bg-white'}`}><p className="font-semibold">{c.customer_name || c.phone || 'Khách ẩn danh'} <span className="text-xs font-normal text-stone-500">· {c.channel}</span></p><p className="text-xs text-stone-500">{fmt(c.last_at)} · {c.msg_count} tin{c.phone ? ' · ' + c.phone : ''}</p></button></li>)}</ul>
        <div className="space-y-2">{open ? open.msgs.map((m, i) => <p key={i} className={`whitespace-pre-line rounded-xl px-3 py-2 text-sm ${m.role === 'user' ? 'bg-stone-100' : 'border border-stone-200 bg-white'}`}><b>{m.role === 'user' ? 'Khách' : 'AI'}:</b> {m.text}</p>) : <p className="text-stone-500">Chọn một hội thoại.</p>}</div></div>}

      {tab === 'bao-cao' && data && <div className="mt-4 space-y-3"><dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">{([['Hội thoại mới', data.today.convs], ['Câu khách hỏi', data.today.questions], ['AI đã xử lý', data.today.ai_done], ['Chờ anh quyết', data.today.need_you], ['Khách để lại SĐT', data.today.leads]] as [string, number][]).map(([l, v]) => <div key={l} className="rounded-xl border border-stone-200 bg-white p-3"><dt className="text-xs text-stone-500">{l}</dt><dd className="text-2xl font-bold">{v ?? 0}</dd></div>)}</dl><p className="text-sm text-stone-500">Số liệu tính từ 0h hôm nay (giờ Việt Nam). Báo cáo tự gửi cuối ngày sẽ làm ở bước sau.</p></div>}
    </div>
  );
}

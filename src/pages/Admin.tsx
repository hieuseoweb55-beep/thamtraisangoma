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
  const [tab, setTab] = useState<'quyet' | 'ai' | 'chat' | 'bao-cao' | 'bai-dang' | 'cai-dat'>('quyet');
  const [open, setOpen] = useState<{ id: string; msgs: Msg[] } | null>(null);

  const api = useCallback(async (path: string, init?: RequestInit) => {
    const r = await fetch(path, { ...init, headers: { ...(init?.headers || {}), Authorization: 'Bearer ' + token } });
    const raw = await r.text();
    let j: any = null; // eslint-disable-line @typescript-eslint/no-explicit-any
    try { j = JSON.parse(raw); } catch { j = null; }
    if (!r.ok || !j?.ok) throw new Error(j?.error === 'admin_off' ? 'Chưa bật trang quản trị (thiếu ADMIN_TOKEN hoặc D1).' : j?.error || `Lỗi HTTP ${r.status}: ${raw.replace(/<[^>]+>/g, ' ').trim().slice(0, 160) || '(không có nội dung)'}`);
    return j;
  }, [token]);

  const load = useCallback(async () => {
    if (!token) return;
    try { setErr(''); setData(await api('/api/admin/overview')); } catch (e) { setErr((e as Error).message); if ((e as Error).message === 'Sai mã.') { setToken(''); try { sessionStorage.removeItem(KEY); } catch { /* bỏ qua */ } } }
  }, [api, token]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { document.title = 'Quản trị'; const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.appendChild(m); return () => { m.remove(); }; }, []);

  const [aiInfo, setAiInfo] = useState<{ source: string; hasKey: boolean; hint: string; model: string; persona: string; note: string; personas: { id: string; label: string }[] } | null>(null);
  const [persona, setPersona] = useState('');
  const [note, setNote] = useState('');
  const [keyInput, setKeyInput] = useState('');
  const [models, setModels] = useState<{ id: string; name: string }[]>([]);
  const [pick, setPick] = useState('');
  const [aiMsg, setAiMsg] = useState('');
  const [vis, setVis] = useState<{ tong: number; da_doc: number; loi: number; con_lai: number; loi_gan_nhat: string } | null>(null);
  const [visMsg, setVisMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const post = useCallback((path: string, body: unknown) => api(path, { method: 'POST', body: JSON.stringify(body) }), [api]);
  const loadAi = useCallback(async () => { try { const j = await api('/api/admin/ai'); setAiInfo(j); setPick((p) => p || j.model); setPersona((p) => p || j.persona); setNote((n) => n || j.note); } catch (e) { setAiMsg((e as Error).message); } }, [api]);
  const loadVis = useCallback(async () => { try { setVis(await api('/api/admin/vision')); } catch (e) { setVisMsg((e as Error).message); } }, [api]);
  useEffect(() => { if (token && tab === 'cai-dat') { void loadAi(); void loadVis(); } }, [token, tab, loadAi, loadVis]);
  type PostRow = { id: number; text: string; media_url: string | null; media_type: string; status: string; publish_at: number | null; posted_at: number | null; fb_id: string | null; error: string | null };
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [fbReady, setFbReady] = useState(true);
  const [pText, setPText] = useState('');
  const [pTopic, setPTopic] = useState('');
  const [pMedia, setPMedia] = useState('');
  const [pType, setPType] = useState('none');
  const [pWhen, setPWhen] = useState('');
  const loadPosts = useCallback(async () => { try { const j = await api('/api/admin/posts'); setPosts(j.posts); setFbReady(j.fb_ready); } catch (e) { setAiMsg((e as Error).message); } }, [api]);
  useEffect(() => { if (token && tab === 'bai-dang') void loadPosts(); }, [token, tab, loadPosts]);
  const run = async (fn: () => Promise<void>) => { setBusy(true); setAiMsg(''); try { await fn(); } catch (e) { setAiMsg((e as Error).message); } setBusy(false); };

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
  const tabs: [typeof tab, string][] = [['quyet', `Việc anh quyết (${quyet.length})`], ['ai', `AI đã xử lý (${ai.length})`], ['chat', 'Hội thoại'], ['bao-cao', 'Báo cáo hôm nay'], ['bai-dang', 'Bài đăng Facebook'], ['cai-dat', 'Cài đặt AI']];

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


      {tab === 'bai-dang' && (
        <div className="mt-4 space-y-4">
          {!fbReady && <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">Chưa đăng được: thiếu FB_PAGE_ID hoặc FB_PAGE_TOKEN (Secret trên Cloudflare, token cần quyền đăng bài của Page). Vẫn soạn và lưu nháp được.</p>}
          <div className="space-y-2 rounded-xl border border-stone-200 bg-white p-4">
            <div className="flex gap-2"><input value={pTopic} onChange={(e) => setPTopic(e.target.value)} placeholder="Chủ đề để AI soạn, ví dụ: chọn thảm cho phòng khách" className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm" />
              <button disabled={busy || !pTopic} onClick={() => void run(async () => { const j = await post('/api/admin/post-draft', { topic: pTopic }); setPText(j.text); })} className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold">AI soạn nháp</button></div>
            <textarea value={pText} onChange={(e) => setPText(e.target.value)} rows={6} maxLength={2000} placeholder="Nội dung bài" className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
            <div className="flex flex-wrap gap-2">
              <select value={pType} onChange={(e) => setPType(e.target.value)} className="rounded-lg border border-stone-300 px-2 py-2 text-sm"><option value="none">Chỉ chữ</option><option value="image">Kèm ảnh</option><option value="video">Kèm video</option></select>
              {pType !== 'none' && <input value={pMedia} onChange={(e) => setPMedia(e.target.value)} placeholder="Link https công khai của ảnh/video" className="min-w-[14rem] flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm" />}
              <input type="datetime-local" value={pWhen} onChange={(e) => setPWhen(e.target.value)} className="rounded-lg border border-stone-300 px-2 py-2 text-sm" />
            </div>
            <div className="flex flex-wrap gap-2">
              <button disabled={busy || !pText} onClick={() => void run(async () => { await post('/api/admin/post-save', { text: pText, media_type: pType, media_url: pMedia, publish_at: pWhen ? new Date(pWhen).getTime() : undefined }); setPText(''); setPWhen(''); await loadPosts(); setAiMsg(pWhen ? 'Đã hẹn giờ đăng.' : 'Đã lưu nháp.'); })} className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white">{pWhen ? 'Duyệt và hẹn giờ' : 'Lưu nháp'}</button>
              <button disabled={busy || !pText || !fbReady} onClick={() => void run(async () => { await post('/api/admin/post-save', { text: pText, media_type: pType, media_url: pMedia, now: true }); setPText(''); await loadPosts(); setAiMsg('Đã đăng.'); })} className="rounded-lg border border-brand px-4 py-2 text-sm font-semibold text-brand">Duyệt và đăng ngay</button>
            </div>
            {aiMsg && <p className="text-sm text-stone-700">{aiMsg}</p>}
          </div>
          <ul className="space-y-2">{posts.map((p) => (
            <li key={p.id} className="rounded-xl border border-stone-200 bg-white p-3 text-sm"><p className="whitespace-pre-line">{p.text}</p>
              <p className="mt-1 text-xs text-stone-500">#{p.id} · {({ nhap: 'nháp', hen_gio: 'hẹn ' + (p.publish_at ? fmt(p.publish_at) : ''), da_dang: 'đã đăng ' + (p.posted_at ? fmt(p.posted_at) : ''), dang_dang: 'đang đăng', loi: 'lỗi' } as Record<string, string>)[p.status] || p.status}{p.media_type !== 'none' && ' · kèm ' + (p.media_type === 'image' ? 'ảnh' : 'video')}</p>
              {p.error && <p className="text-xs text-red-700">{p.error}</p>}
              {p.status !== 'da_dang' && <div className="mt-2 flex gap-3"><button disabled={busy || !fbReady} onClick={() => void run(async () => { await post('/api/admin/post-publish', { id: p.id }); await loadPosts(); })} className="font-semibold text-brand underline">Đăng ngay</button><button disabled={busy} onClick={() => void run(async () => { await post('/api/admin/post-delete', { id: p.id }); await loadPosts(); })} className="text-stone-500 underline">Xóa</button></div>}
            </li>))}</ul>
        </div>
      )}

      {tab === 'cai-dat' && (
        <div className="mt-4 space-y-4 rounded-xl border border-stone-200 bg-white p-4">
          <p className="text-sm text-stone-600">
            Nguồn AI hiện tại: <b>{aiInfo ? ({ admin: 'khóa nhập ở trang này', env: 'khóa trong cấu hình Cloudflare', proxy: 'proxy GAS', none: 'chưa có' } as Record<string, string>)[aiInfo.source] : '...'}</b>
            {aiInfo?.hasKey && <> · khóa đã lưu {aiInfo.hint}</>} · model đang dùng: <b>{aiInfo?.model ?? '...'}</b>
          </p>
          <label className="block text-sm font-semibold">Khóa Gemini API
            <input type="password" value={keyInput} onChange={(e) => setKeyInput(e.target.value)} placeholder={aiInfo?.hasKey ? 'Đã có khóa. Nhập khóa mới để thay' : 'AIza...'} autoComplete="off" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 font-normal" />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button disabled={busy} onClick={() => void run(async () => { const j = await post('/api/admin/ai-models', { key: keyInput }); setModels(j.models); if (j.models.length && !j.models.some((m: { id: string }) => m.id === pick)) setPick(j.models[0].id); setAiMsg(`Tải được ${j.models.length} model.`); })} className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold disabled:opacity-50">Tải danh sách model</button>
            <select value={pick} onChange={(e) => setPick(e.target.value)} className="min-w-[14rem] rounded-lg border border-stone-300 px-3 py-2 text-sm">
              {!models.some((m) => m.id === pick) && pick && <option value={pick}>{pick}</option>}
              {models.map((m) => <option key={m.id} value={m.id}>{m.id}</option>)}
            </select>
          </div>
          <div className="flex flex-wrap gap-2">
            <button disabled={busy || (!keyInput && !pick)} onClick={() => void run(async () => { await post('/api/admin/ai-save', { key: keyInput || undefined, model: pick || undefined }); setKeyInput(''); await loadAi(); setAiMsg('Đã lưu.'); })} className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Lưu</button>
            <button disabled={busy} onClick={() => void run(async () => { const j = await post('/api/admin/ai-test', {}); setAiMsg((j.ok ? 'Đạt: ' : 'Lỗi: ') + j.detail); })} className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold disabled:opacity-50">Thử gọi AI</button>
            {aiInfo?.hasKey && <button disabled={busy} onClick={() => void run(async () => { await post('/api/admin/ai-save', { clearKey: true }); await loadAi(); setAiMsg('Đã xóa khóa đã lưu.'); })} className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-50">Xóa khóa đã lưu</button>}
          </div>

          <div className="space-y-2 border-t border-stone-200 pt-4">
            <label className="block text-sm font-semibold">Tính cách và cách nói chuyện của tư vấn viên
              <select value={persona} onChange={(e) => setPersona(e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 font-normal">
                {(aiInfo?.personas ?? []).map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </label>
            <label className="block text-sm font-semibold">Ghi chú thêm về cách nói (không bắt buộc)
              <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={600} rows={3} placeholder="Ví dụ: hay gọi khách là anh/chị, thỉnh thoảng nhắc nhà có trẻ nhỏ nên chọn thảm dễ lau, đừng nói quá dài." className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 font-normal" />
            </label>
            <button disabled={busy || !persona} onClick={() => void run(async () => { await post('/api/admin/ai-save', { persona, note }); await loadAi(); setAiMsg('Đã lưu tính cách. Tin nhắn mới sẽ nói theo kiểu này sau tối đa 30 giây.'); })} className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Lưu tính cách</button>
            <p className="text-xs text-stone-500">Chỉ đổi giọng điệu. Các quy tắc về giá, ship, tồn kho và bảo mật vẫn giữ nguyên.</p>
          </div>
          {aiMsg && <p className="text-sm text-stone-700">{aiMsg}</p>}
          <p className="text-xs text-stone-500">Khóa được mã hóa trước khi lưu và không bao giờ hiện lại. Có khóa ở đây thì hệ thống gọi thẳng Gemini, bỏ qua proxy GAS. Đổi ADMIN_TOKEN thì phải nhập lại khóa.</p>
        </div>
      )}

      {tab === 'cai-dat' && (
        <div className="mt-4 space-y-3 rounded-xl border border-stone-200 bg-white p-4">
          <p className="font-semibold">Dữ liệu ảnh mẫu (để AI so ảnh khách gửi)</p>
          <p className="text-sm text-stone-600">AI xem từng ảnh mẫu trong danh mục một lần để ghi loại, kiểu (trơn hay hoa văn) và màu. Máy chủ tự đọc 8 ảnh mỗi 15 phút, bấm nút dưới đây để đọc ngay.</p>
          <p className="text-sm">{vis ? <>Đã đọc <b>{vis.da_doc}/{vis.tong}</b> mã · còn lại {vis.con_lai} · lỗi {vis.loi}{vis.loi_gan_nhat ? <> · lỗi gần nhất: <span className="text-red-700">{vis.loi_gan_nhat}</span></> : null}</> : '...'}</p>
          <div className="flex flex-wrap gap-2">
            <button disabled={busy} onClick={() => { setBusy(true); setVisMsg('Đang đọc ảnh, chờ khoảng nửa phút...'); post('/api/admin/vision-run', {}).then((j) => setVisMsg(`Vừa đọc ${j.da_doc} ảnh, lỗi ${j.loi}.`)).catch((e) => setVisMsg((e as Error).message)).finally(() => { setBusy(false); void loadVis(); }); }} className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">Đọc thêm 8 ảnh ngay</button>
            <button disabled={busy} onClick={() => { setBusy(true); setVisMsg('Đang thử lại các mã lỗi...'); post('/api/admin/vision-run', { retry: true }).then((j) => setVisMsg(`Vừa đọc ${j.da_doc} ảnh, lỗi ${j.loi}.`)).catch((e) => setVisMsg((e as Error).message)).finally(() => { setBusy(false); void loadVis(); }); }} className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold disabled:opacity-60">Thử lại mã lỗi</button>
          </div>
          {visMsg && <p className="text-sm text-stone-700">{visMsg}</p>}
        </div>
      )}

      {tab === 'bao-cao' && data && <div className="mt-4 space-y-3"><dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">{([['Hội thoại mới', data.today.convs], ['Câu khách hỏi', data.today.questions], ['AI đã xử lý', data.today.ai_done], ['Chờ anh quyết', data.today.need_you], ['Khách để lại SĐT', data.today.leads]] as [string, number][]).map(([l, v]) => <div key={l} className="rounded-xl border border-stone-200 bg-white p-3"><dt className="text-xs text-stone-500">{l}</dt><dd className="text-2xl font-bold">{v ?? 0}</dd></div>)}</dl><p className="text-sm text-stone-500">Số liệu tính từ 0h hôm nay (giờ Việt Nam). Báo cáo tự gửi cuối ngày sẽ làm ở bước sau.</p></div>}
    </div>
  );
}

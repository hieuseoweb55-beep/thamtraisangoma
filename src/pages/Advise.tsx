import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { useSeo } from '../lib/seo';
import { L, Q, recommend } from '../lib/advise';
import { EmbeddedChat } from '../components/ChatWidget';

export default function Advise() {
  useSeo('Tư vấn chọn thảm theo nhu cầu', 'Trả lời vài câu hỏi ngắn về nơi trải, diện tích, mức đi lại và sở thích để biết nên chọn thảm cuộn, thảm tấm hay thảm trang trí.', '/tu-van');
  const nav = useNavigate();
  const [a, setA] = useState<Record<string, string>>({});
  const [step, setStep] = useState(0);
  const done = step >= Q.length;
  const q = Q[step];
  const pick = (v: string) => { setA((s) => ({ ...s, [q.k]: v })); setStep((n) => n + 1); };
  const r = done ? recommend(a) : null;
  const label = (k: string) => { const qq = Q.find((x) => x.k === k)!; return qq.opts.find((o) => o.v === a[k])?.label ?? ''; };
  const summary = done ? `Nhu cầu: ${Q.map((x) => `${L[x.k]}: ${label(x.k)}`).join('; ')}. Gợi ý ban đầu: ${r!.kindLabel}.` : '';

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">Tư vấn chọn thảm</h1>
      <p className="mt-2 text-stone-600">Bảy câu hỏi ngắn để hiểu bạn đang cần gì. Không cần đăng ký, không cần để lại số điện thoại.</p>

      <section className="mt-6" aria-label="Hỏi trợ lý AI">
        <h2 className="mb-2 text-lg font-bold">Hoặc hỏi thẳng trợ lý AI</h2>
        <EmbeddedChat />
      </section>

      <p className="mt-8 text-sm font-semibold text-stone-500">Hoặc trả lời các câu hỏi nhanh bên dưới</p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-300" aria-hidden>
        <div className="h-full bg-brand transition-all" style={{ width: `${(Math.min(step, Q.length) / Q.length) * 100}%` }} />
      </div>

      {!done && q && (
        <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
          <p className="text-sm font-semibold text-brand">Câu {step + 1}/{Q.length}</p>
          <h2 className="mt-1 text-2xl font-bold">{q.title}</h2>
          <p className="mt-1 text-stone-600">{q.hint}</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {q.opts.map((o) => (
              <button key={o.v} onClick={() => pick(o.v)} className={`rounded-xl border p-4 text-left hover:border-brand hover:bg-teal-50 ${a[q.k] === o.v ? 'border-brand bg-teal-50' : 'border-stone-300 bg-white'}`}>
                <span className="block font-semibold">{o.label}</span>
                {o.sub && <span className="mt-0.5 block text-sm text-stone-500">{o.sub}</span>}
              </button>
            ))}
          </div>
          {step > 0 && <button onClick={() => setStep((n) => n - 1)} className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-stone-600 hover:text-brand"><ArrowLeft className="h-4 w-4" /> Câu trước</button>}
        </section>
      )}

      {done && r && (
        <div className="mt-6 space-y-5">
          <section className="rounded-2xl border border-stone-200 bg-white p-6">
            <h2 className="text-lg font-bold">Mình hiểu bạn đang cần</h2>
            <ul className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
              {Q.map((x) => <li key={x.k}><span className="text-stone-500">{L[x.k]}:</span> <span className="font-semibold">{label(x.k)}</span></li>)}
            </ul>
          </section>
          <section className="rounded-2xl border border-teal-300 bg-teal-50 p-6">
            <p className="text-sm font-semibold text-teal-800">Hướng phù hợp</p>
            <h2 className="text-2xl font-bold text-teal-950">{r.kindLabel}</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-teal-950/90">{r.reasons.map((x) => <li key={x}>{x}</li>)}</ul>
            <div className="mt-5 space-y-2">
              {r.picks.map((p) => (
                <Link key={p.name} to={p.to} className="block rounded-xl border border-teal-300 bg-white p-4 hover:border-brand">
                  <span className="block font-semibold">{p.name}</span>
                  <span className="text-sm text-stone-600">{p.why}</span>
                </Link>
              ))}
            </div>
          </section>
          <div className="flex flex-wrap gap-3">
            <button onClick={() => nav('/bao-gia', { state: { note: summary } })} className="inline-flex items-center gap-2 rounded-lg bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-dark">Gửi nhu cầu này để được báo giá <ArrowRight className="h-4 w-4" /></button>
            <Link to="/cong-cu/tinh-m2" className="rounded-lg border border-stone-300 bg-white px-6 py-3 font-semibold hover:border-brand">Tính số m² cần mua</Link>
            <button onClick={() => { setA({}); setStep(0); }} className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-3 font-semibold hover:border-brand"><RotateCcw className="h-4 w-4" /> Làm lại</button>
          </div>
          <p className="text-sm text-stone-500">Đây là gợi ý ban đầu theo quy tắc chung, chưa thay thế việc xem mẫu thực và trao đổi về công trình cụ thể.</p>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { useSeo } from '../lib/seo';

interface Q { k: string; title: string; hint: string; opts: { v: string; label: string; sub?: string }[] }

// BẢN NHÁP câu hỏi và luật gợi ý, chờ chủ shop duyệt.
const Q: Q[] = [
  { k: 'space', title: 'Bạn trải thảm ở đâu?', hint: 'Mỗi nơi có mức đi lại và yêu cầu khác nhau.', opts: [
    { v: 'nha', label: 'Nhà ở', sub: 'Phòng khách, phòng ngủ' }, { v: 'vp', label: 'Văn phòng' }, { v: 'ks', label: 'Khách sạn, nhà hàng, quán' },
    { v: 'sr', label: 'Showroom, cửa hàng' }, { v: 'sk', label: 'Hội trường, sự kiện, triển lãm' } ] },
  { k: 'traffic', title: 'Chỗ đó có nhiều người đi lại không?', hint: 'Đi nhiều thì thảm cần chịu mòn tốt hơn.', opts: [
    { v: 'it', label: 'Ít', sub: 'Vài người mỗi ngày' }, { v: 'vua', label: 'Vừa' }, { v: 'nhieu', label: 'Rất nhiều', sub: 'Khách ra vào liên tục' } ] },
  { k: 'area', title: 'Diện tích khoảng bao nhiêu?', hint: 'Ước chừng cũng được, mình sẽ tính chính xác sau.', opts: [
    { v: 's', label: 'Dưới 20 m²' }, { v: 'm', label: '20 đến 100 m²' }, { v: 'l', label: '100 đến 500 m²' }, { v: 'xl', label: 'Trên 500 m²' } ] },
  { k: 'shape', title: 'Mặt bằng có nhiều góc cạnh, cột, ngóc ngách không?', hint: 'Mặt bằng nhiều góc thì thảm tấm ít hao hụt hơn.', opts: [
    { v: 'don', label: 'Đơn giản', sub: 'Gần hình chữ nhật' }, { v: 'phuc', label: 'Nhiều góc cạnh' } ] },
  { k: 'look', title: 'Bạn thích kiểu bề mặt nào?', hint: 'Trơn thì gọn và dễ phối, hoa văn thì có điểm nhấn.', opts: [
    { v: 'tron', label: 'Trơn một màu' }, { v: 'hoa', label: 'Có hoa văn, họa tiết' }, { v: 'deco', label: 'Thảm trang trí, điểm nhấn', sub: 'Thảm mỹ thuật, trải một khu' }, { v: 'chua', label: 'Chưa rõ, cần tư vấn' } ] },
  { k: 'want', title: 'Bạn ưu tiên điều gì nhất?', hint: 'Chọn một điều quan trọng nhất.', opts: [
    { v: 'gia', label: 'Giá hợp lý' }, { v: 'ben', label: 'Chắc, bền' }, { v: 'em', label: 'Cảm giác êm' }, { v: 'dep', label: 'Đẹp, sang' }, { v: 'thay', label: 'Dễ thay từng phần' } ] },
  { k: 'when', title: 'Khi nào bạn cần dùng?', hint: 'Giúp mình biết hàng có sẵn hay phải đặt.', opts: [
    { v: 'gap', label: 'Gấp, trong tuần này' }, { v: 'tuan', label: 'Trong 2 đến 4 tuần' }, { v: 'chua', label: 'Chưa gấp, đang tìm hiểu' } ] },
];

const L: Record<string, string> = {
  space: 'Nơi trải', traffic: 'Mức đi lại', area: 'Diện tích', shape: 'Mặt bằng', look: 'Kiểu bề mặt', want: 'Ưu tiên', when: 'Thời gian cần',
};

interface Pick { name: string; why: string; to: string }

function recommend(a: Record<string, string>) {
  const wantTile = a.shape === 'phuc' || a.want === 'thay';
  let kind: 'tam' | 'cuon' | 'deco' = wantTile && a.area !== 'xl' ? 'tam' : 'cuon';
  if (a.look === 'deco') kind = 'deco';
  const reasons: string[] = [];
  if (kind === 'tam') reasons.push(a.shape === 'phuc' ? 'Mặt bằng nhiều góc: thảm tấm 50 x 50 cm ít hao hụt hơn cắt thảm cuộn.' : 'Bạn muốn thay từng phần: thảm tấm hỏng ô nào thay ô đó.');
  if (kind === 'cuon') reasons.push(a.area === 'xl' || a.area === 'l' ? 'Diện tích lớn: thảm cuộn trải nhanh, ít mối nối nhỏ.' : 'Mặt bằng đơn giản: thảm cuộn trải liền, gọn.');
  if (kind === 'deco') reasons.push('Thảm trang trí dùng làm điểm nhấn cho một khu, không trải kín sàn.');
  if (a.traffic === 'nhieu') reasons.push('Đi lại nhiều: nên chọn loại dày và chắc, mình sẽ tư vấn thêm khi xem mẫu.');
  if (a.want === 'em') reasons.push('Muốn êm: có thể kèm lớp lót đệm.');
  const picks: Pick[] = [];
  const hoa = a.look === 'hoa' || a.look === 'chua' && a.want === 'dep';
  if (kind === 'deco') picks.push({ name: 'Thảm trang trí Art', why: 'Thảm mỹ thuật để làm điểm nhấn.', to: '/mau-tham?loai=trangtri' });
  else if (kind === 'tam') {
    if (hoa) picks.push({ name: 'Thảm tấm hoa văn: Shining, Melody, JD-CPT', why: 'Các dòng thảm tấm có hoa văn.', to: '/mau-tham?loai=tam' });
    else picks.push({ name: 'Sapphire (thảm tấm trơn)', why: 'Thảm tấm một màu, dễ phối.', to: '/mau-tham?dong=Sapphire' });
    picks.push({ name: 'Mọi thảm tấm', why: 'Xem toàn bộ các dòng thảm tấm.', to: '/mau-tham?loai=tam' });
  } else {
    if (hoa) picks.push({ name: 'Thảm cuộn hoa văn: Manila, Wilton, Diamond, SKY', why: 'Các dòng thảm cuộn có hoa văn.', to: '/mau-tham?loai=cuon' });
    else if (a.want === 'gia') picks.push({ name: 'Rainbow 866 (thảm cuộn trơn)', why: 'Cuộn mỏng hơn, cân đối chi phí trên diện tích rộng.', to: '/san-pham?nhom=rainbow-866' });
    else if (a.want === 'em') picks.push({ name: 'Rainbow PT (thảm cuộn xén)', why: 'Bề mặt xén mịn, dày 10 mm.', to: '/san-pham?nhom=rainbow-pt' });
    else picks.push({ name: 'Rainbow C (thảm cuộn trơn dày)', why: 'Dày dặn, sợi vòng, hợp nơi cần chắc.', to: '/san-pham?nhom=rainbow-c' });
    picks.push({ name: 'Mọi thảm cuộn', why: 'Xem toàn bộ các dòng thảm cuộn.', to: '/mau-tham?loai=cuon' });
  }
  const kindLabel = { tam: 'Thảm tấm', cuon: 'Thảm cuộn', deco: 'Thảm trang trí' }[kind];
  return { kind, kindLabel, reasons, picks };
}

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

      <div className="mt-6 h-2 overflow-hidden rounded-full bg-stone-300" aria-hidden>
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

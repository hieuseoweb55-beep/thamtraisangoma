import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ToolShell from './ToolShell';

type Opt = { v: string; label: string };
const Q: { k: string; title: string; opts: Opt[] }[] = [
  { k: 'site', title: 'Công trình của bạn là gì?', opts: [
    { v: 'vp', label: 'Văn phòng' }, { v: 'sr', label: 'Showroom, cửa hàng' }, { v: 'quan', label: 'Quán cà phê, nhà hàng' },
    { v: 'sk', label: 'Sự kiện, hội trường' }, { v: 'nha', label: 'Nhà ở' } ] },
  { k: 'shape', title: 'Mặt bằng có nhiều góc cạnh, cột, ngóc ngách không?', opts: [
    { v: 'don', label: 'Đơn giản, gần hình chữ nhật' }, { v: 'phuc', label: 'Nhiều góc cạnh' } ] },
  { k: 'want', title: 'Bạn ưu tiên điều gì nhất?', opts: [
    { v: 'gia', label: 'Giá thấp' }, { v: 'ben', label: 'Chắc, bền' }, { v: 'em', label: 'Cảm giác êm' }, { v: 'thay', label: 'Dễ thay từng phần' } ] },
];

const GROUPS: Record<string, { name: string; why: string }> = {
  sapphire: { name: 'Sapphire (thảm tấm 50 x 50 cm)', why: 'Lát từng tấm, ít hao hụt ở mặt bằng nhiều góc, thay từng tấm khi bẩn hoặc hỏng.' },
  'rainbow-c': { name: 'Rainbow C (thảm cuộn dày 5,5 mm, 1900 g/m²)', why: 'Cuộn dày dặn, sợi vòng, hợp nơi cần chắc và trải liền.' },
  'rainbow-866': { name: 'Rainbow 866 (thảm cuộn 5 mm, 1400 g/m²)', why: 'Cuộn mỏng hơn, sợi vòng đan phẳng, hợp khi cần cân đối chi phí trên diện tích rộng.' },
  'rainbow-pt': { name: 'Rainbow PT (thảm cuộn sợi xén 10 mm)', why: 'Bề mặt xén mịn, dày 10 mm, cho cảm giác êm hơn.' },
};

export default function Picker() {
  const [a, setA] = useState<Record<string, string>>({});
  const done = Q.every((q) => a[q.k]);

  const picks = useMemo(() => {
    if (!done) return [];
    const score: Record<string, number> = { sapphire: 0, 'rainbow-c': 0, 'rainbow-866': 0, 'rainbow-pt': 0 };
    if (a.shape === 'phuc') score.sapphire += 3; else { score['rainbow-c'] += 1; score['rainbow-866'] += 1; score['rainbow-pt'] += 1; }
    if (a.want === 'gia') { score['rainbow-866'] += 3; }
    if (a.want === 'ben') { score['rainbow-c'] += 3; score.sapphire += 1; }
    if (a.want === 'em') { score['rainbow-pt'] += 3; }
    if (a.want === 'thay') { score.sapphire += 3; }
    if (a.site === 'vp') { score.sapphire += 1; score['rainbow-c'] += 1; }
    if (a.site === 'sr') { score['rainbow-c'] += 1; score['rainbow-pt'] += 1; }
    if (a.site === 'quan') { score.sapphire += 2; }
    if (a.site === 'sk') { score['rainbow-866'] += 2; }
    if (a.site === 'nha') { score['rainbow-pt'] += 2; }
    return Object.entries(score).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([k]) => k);
  }, [a, done]);

  return (
    <ToolShell
      title="Gợi ý loại thảm theo nhu cầu"
      description="Trả lời ba câu hỏi ngắn để được gợi ý loại thảm trải sàn phù hợp: thảm cuộn hay thảm tấm, sợi vòng hay sợi xén."
      path="/cong-cu/chon-tham"
      intro="Ba câu hỏi, không cần đăng ký. Kết quả là gợi ý tham khảo dựa trên các dòng thảm trơn có trong danh mục."
      note="Đây là gợi ý theo quy tắc chung, không thay thế việc xem mẫu thực và trao đổi với nhà cung cấp về công trình cụ thể."
    >
      <div className="space-y-6">
        {Q.map((q) => (
          <fieldset key={q.k}>
            <legend className="font-semibold">{q.title}</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {q.opts.map((o) => (
                <button key={o.v} onClick={() => setA((s) => ({ ...s, [q.k]: o.v }))}
                  className={`rounded-full border px-4 py-1.5 text-sm font-medium ${a[q.k] === o.v ? 'border-brand bg-brand text-white' : 'border-stone-300 bg-white hover:border-brand'}`}>{o.label}</button>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      {done && (
        <div className="mt-8 space-y-3">
          <h2 className="text-lg font-bold">Gợi ý cho bạn</h2>
          {picks.map((k, i) => (
            <div key={k} className="rounded-xl border border-teal-200 bg-teal-50 p-4">
              <p className="font-semibold text-teal-900">{i === 0 ? 'Phù hợp nhất: ' : 'Cũng nên xem: '}{GROUPS[k].name}</p>
              <p className="mt-1 text-sm text-teal-900/80">{GROUPS[k].why}</p>
              <Link to={`/san-pham?nhom=${k}`} className="mt-2 inline-block text-sm font-semibold text-brand underline">Xem các mã trong nhóm này</Link>
            </div>
          ))}
          <p className="text-sm text-stone-600">Đọc thêm: <Link className="text-brand underline" to="/tin-tuc/phan-loai-tham-trai-san">Phân loại thảm trải sàn</Link>.</p>
        </div>
      )}
    </ToolShell>
  );
}

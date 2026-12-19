import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import ToolShell, { inputCls, num } from './ToolShell';
import { estimate, vehicleLabel, type Group } from '../lib/ship';
import { fmtM2 } from '../lib/format';

interface L { id: number; group: Group; m2: string; width: string }
let nid = 2;
const NAMES: Record<Group, string> = { 'rainbow-c': 'Rainbow C (cuộn dày 5,5 mm)', 'rainbow-866': 'Rainbow 866 (cuộn 5 mm)', 'rainbow-pt': 'Rainbow PT (cuộn sợi xén 10 mm)', sapphire: 'Sapphire (thảm tấm 50 x 50)' };
const defWidth = (g: Group) => (g === 'rainbow-pt' ? '3.66' : '4');

export default function ShipEstimate() {
  const [lines, setLines] = useState<L[]>([{ id: 1, group: 'rainbow-c', m2: '', width: '4' }]);
  const [fold, setFold] = useState(true);
  const set = (id: number, patch: Partial<L>) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  const est = useMemo(() => estimate(lines.map((l) => ({ group: l.group, m2: num(l.m2), width: num(l.width) || 4 })), fold), [lines, fold]);

  return (
    <ToolShell
      title="Ước tính khối lượng và loại xe giao hàng"
      description="Nhập loại thảm và số m², công cụ ước tính tổng khối lượng hàng và loại xe thường dùng để giao trong nội thành TP.HCM."
      path="/cong-cu/uoc-tinh-xe"
      intro="Biết trước hàng nặng bao nhiêu và đi xe nào giúp bạn chuẩn bị lối vào, người bốc xếp và dự trù chi phí vận chuyển."
      note="Đây là ước tính cho nội thành TP.HCM, dùng khối lượng trung bình mỗi m² của từng dòng. Xe thực tế do bên giao hàng quyết định theo hàng thật, hẻm ngõ và giờ giao. Phí vận chuyển phụ thuộc quãng đường và chính sách từng đơn, hãy hỏi trong báo giá."
    >
      <div className="space-y-3">
        {lines.map((l) => (
          <div key={l.id} className="grid grid-cols-2 items-end gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-[2fr_1fr_1fr_auto]">
            <label className="col-span-2 text-sm sm:col-span-1">Loại thảm
              <select className={inputCls} value={l.group} onChange={(e) => set(l.id, { group: e.target.value as Group, width: defWidth(e.target.value as Group) })}>
                {(Object.keys(NAMES) as Group[]).map((g) => <option key={g} value={g}>{NAMES[g]}</option>)}
              </select>
            </label>
            <label className="text-sm">Số m²<input className={inputCls} value={l.m2} onChange={(e) => set(l.id, { m2: e.target.value })} inputMode="decimal" /></label>
            {l.group === 'sapphire' ? <div /> : (
              <label className="text-sm">Khổ cuộn (m)
                <select className={inputCls} value={l.width} onChange={(e) => set(l.id, { width: e.target.value })}><option value="4">4</option><option value="3.66">3,66</option></select>
              </label>
            )}
            <button onClick={() => setLines((ls) => ls.filter((x) => x.id !== l.id))} disabled={lines.length === 1} aria-label="Xóa dòng" className="p-2 text-stone-400 hover:text-red-600 disabled:opacity-30"><Trash2 className="h-5 w-5" /></button>
          </div>
        ))}
        <button onClick={() => setLines((ls) => [...ls, { id: nid++, group: 'rainbow-c', m2: '', width: '4' }])} className="inline-flex items-center gap-1 text-sm font-semibold text-brand"><Plus className="h-4 w-4" /> Thêm dòng</button>
      </div>

      <label className="mt-5 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={fold} onChange={(e) => setFold(e.target.checked)} />
        Thảm cuộn được phép gấp khi vận chuyển
      </label>

      {est ? (
        <div className="mt-8 rounded-xl border border-teal-200 bg-teal-50 p-5" aria-live="polite">
          <h2 className="text-lg font-bold text-teal-900">Ước tính</h2>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <div className="flex justify-between"><dt>Tổng diện tích</dt><dd className="font-semibold">{fmtM2(est.totalM2)} m²</dd></div>
            <div className="flex justify-between"><dt>Khối lượng hàng</dt><dd className="font-semibold">khoảng {fmtM2(est.weightKg)} kg</dd></div>
            <div className="flex justify-between sm:col-span-2"><dt>Xe thường dùng</dt><dd className="font-semibold">{vehicleLabel[est.vehicle]}{est.motoSize ? `, cỡ hàng ${est.motoSize}` : ''}</dd></div>
          </dl>
          <p className={`mt-3 rounded-lg px-3 py-2 text-sm ${est.supportByArea ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}`}>
            {est.supportByArea
              ? 'Đơn từ 20 m² đủ điều kiện được hỗ trợ một phần phí vận chuyển. Mức hỗ trợ có giới hạn theo loại xe, nên đơn giao xa vẫn có thể phải trả thêm, không phải miễn phí hoàn toàn.'
              : 'Đơn dưới 20 m² chỉ được hỗ trợ phí vận chuyển khi giá trị đơn đạt mức quy định (khoảng 2 triệu đồng). Nếu chưa đạt, khách trả toàn bộ phí theo quãng đường. Báo giá sẽ ghi rõ.'}
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-stone-700">{est.notes.map((n) => <li key={n}>{n}</li>)}</ul>
          <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold">
            <Link to="/bao-gia" state={{ note: `Đơn khoảng ${fmtM2(est.totalM2)} m², nặng khoảng ${est.weightKg} kg, dự kiến ${vehicleLabel[est.vehicle]}. Nhờ báo giá kèm phí vận chuyển.` }} className="text-brand underline">Nhờ báo giá kèm vận chuyển</Link>
            <Link to="/cong-cu/tinh-m2" className="text-brand underline">Tính lại số m² theo mặt bằng</Link>
          </div>
        </div>
      ) : <p className="mt-8 text-stone-500">Nhập số m² để xem ước tính.</p>}
    </ToolShell>
  );
}

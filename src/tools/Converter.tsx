import { useState } from 'react';
import ToolShell, { inputCls, num } from './ToolShell';
import { fmtM2, tamFromM2 } from '../lib/format';

const weights: { name: string; kg: (m2: number) => number; basis: string }[] = [
  { name: 'Rainbow C (cuộn)', kg: (m) => (m * 1900) / 1000, basis: '1900 g/m²' },
  { name: 'Rainbow 866 (cuộn)', kg: (m) => (m * 1400) / 1000, basis: '1400 g/m²' },
  { name: 'Rainbow PT (cuộn)', kg: (m) => (m * 1650) / 1000, basis: '1650 g/m²' },
  { name: 'Sapphire (tấm)', kg: (m) => (tamFromM2(m) * 925) / 1000, basis: '925 g/tấm, 4 tấm/m²' },
];

export default function Converter() {
  const [m2, setM2] = useState('');
  const [tam, setTam] = useState('');
  const m = num(m2);
  const t = num(tam);
  return (
    <ToolShell
      title="Quy đổi m², số tấm và trọng lượng thảm"
      description="Quy đổi nhanh giữa m² và số tấm thảm 50 x 50 cm, và ước tính trọng lượng thảm để tính vận chuyển."
      path="/cong-cu/quy-doi"
      intro="Dùng để đổi đơn vị và ước tính khối lượng hàng khi cần tính xe vận chuyển."
      note="Trọng lượng tính theo thông số công bố của từng dòng, chưa gồm bao bì hay lõi cuộn. Hãy hỏi nhà cung cấp trọng lượng thực khi cần tính chính xác."
    >
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="font-semibold">Từ m² sang số tấm</h2>
          <label className="mt-3 block text-sm">Diện tích (m²)<input className={inputCls} value={m2} onChange={(e) => setM2(e.target.value)} inputMode="decimal" /></label>
          {m > 0 && <p className="mt-3 text-lg">{fmtM2(m)} m² = <b>{tamFromM2(m)} tấm</b> <span className="text-sm text-stone-500">(làm tròn lên)</span></p>}
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="font-semibold">Từ số tấm sang m²</h2>
          <label className="mt-3 block text-sm">Số tấm<input className={inputCls} value={tam} onChange={(e) => setTam(e.target.value)} inputMode="numeric" /></label>
          {t > 0 && <p className="mt-3 text-lg">{fmtM2(t)} tấm = <b>{fmtM2(t / 4)} m²</b></p>}
        </div>
      </div>
      {m > 0 && (
        <div className="mt-8 overflow-x-auto rounded-xl border border-stone-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-stone-100 text-left"><tr><th className="p-3">Dòng thảm</th><th className="p-3">Cơ sở tính</th><th className="p-3 text-right">Ước tính cho {fmtM2(m)} m²</th></tr></thead>
            <tbody>{weights.map((w) => (
              <tr key={w.name} className="border-t border-stone-100"><td className="p-3 font-medium">{w.name}</td><td className="p-3 text-stone-500">{w.basis}</td><td className="p-3 text-right font-semibold">{fmtM2(w.kg(m))} kg</td></tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </ToolShell>
  );
}

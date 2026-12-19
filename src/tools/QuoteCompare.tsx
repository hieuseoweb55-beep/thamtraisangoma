import { useMemo, useState } from 'react';
import ToolShell, { inputCls, num } from './ToolShell';
import { offerCost } from '../lib/calc';
import { fmtVnd } from '../lib/format';

interface O { name: string; price: string; buyM2: string; ship: string; vat: string }
const blank = (n: string): O => ({ name: n, price: '', buyM2: '', ship: '', vat: '0' });

export default function QuoteCompare() {
  const [usable, setUsable] = useState('');
  const [offers, setOffers] = useState<O[]>([blank('Báo giá A'), blank('Báo giá B')]);
  const up = (i: number, k: keyof O, v: string) => setOffers((os) => os.map((o, j) => (j === i ? { ...o, [k]: v } : o)));

  const res = useMemo(() => {
    const u = num(usable);
    const out = offers.map((o) => {
      if (!num(o.price) || !num(o.buyM2) || !u) return null;
      return offerCost({ price: num(o.price), buyM2: num(o.buyM2), ship: num(o.ship), vatPct: num(o.vat) }, u);
    });
    const vals = out.filter((x): x is NonNullable<typeof x> => !!x).map((x) => x.perUsableM2);
    return { out, best: vals.length > 1 ? Math.min(...vals) : null };
  }, [offers, usable]);

  return (
    <ToolShell
      title="So sánh báo giá thảm"
      description="So sánh hai hoặc ba báo giá thảm trải sàn theo giá thực trên mỗi m² dùng được, đã gồm vận chuyển, thuế và hao hụt."
      path="/cong-cu/so-sanh-bao-gia"
      intro="Đơn giá thấp chưa chắc rẻ hơn. Nhập từng báo giá để biết tổng tiền thật và giá trên mỗi m² thực dùng."
      note="Mẹo: số m² phải mua của mỗi nơi có thể khác nhau vì khổ cuộn và cách cắt khác nhau. Dùng công cụ Tính số m² để lấy số này."
    >
      <label className="mb-6 block max-w-xs text-sm font-medium">Diện tích thực dùng (m²)
        <input className={inputCls} value={usable} onChange={(e) => setUsable(e.target.value)} inputMode="decimal" placeholder="Ví dụ 120" />
      </label>
      <div className="grid gap-4 md:grid-cols-3">
        {offers.map((o, i) => {
          const r = res.out[i];
          const isBest = r && res.best !== null && Math.abs(r.perUsableM2 - res.best) < 0.5;
          return (
            <div key={i} className={`rounded-xl border bg-white p-4 ${isBest ? 'border-brand ring-2 ring-brand/30' : 'border-stone-200'}`}>
              <input className="mb-3 w-full border-b border-stone-200 pb-1 font-semibold" value={o.name} onChange={(e) => up(i, 'name', e.target.value)} />
              <div className="space-y-3 text-sm">
                <label className="block">Đơn giá (đồng/m²)<input className={inputCls} value={o.price} onChange={(e) => up(i, 'price', e.target.value)} inputMode="numeric" /></label>
                <label className="block">m² phải mua<input className={inputCls} value={o.buyM2} onChange={(e) => up(i, 'buyM2', e.target.value)} inputMode="decimal" /></label>
                <label className="block">Phí vận chuyển (đồng)<input className={inputCls} value={o.ship} onChange={(e) => up(i, 'ship', e.target.value)} inputMode="numeric" /></label>
                <label className="block">VAT (%)
                  <select className={inputCls} value={o.vat} onChange={(e) => up(i, 'vat', e.target.value)}><option value="0">Không / đã gồm</option><option value="8">8%</option><option value="10">10%</option></select>
                </label>
              </div>
              {r && (
                <div className="mt-4 border-t border-stone-100 pt-3 text-sm">
                  <p className="flex justify-between"><span>Tổng tiền</span><b>{fmtVnd(r.total)}</b></p>
                  <p className="flex justify-between"><span>Giá / m² thực dùng</span><b className={isBest ? 'text-brand' : ''}>{fmtVnd(r.perUsableM2)}</b></p>
                  {isBest && <p className="mt-1 text-xs font-semibold text-brand">Thấp nhất</p>}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {offers.length < 3 && <button onClick={() => setOffers((os) => [...os, blank('Báo giá C')])} className="mt-4 text-sm font-semibold text-brand">+ Thêm báo giá thứ ba</button>}
    </ToolShell>
  );
}

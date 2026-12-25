import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, Plus, Search } from 'lucide-react';
import { useQuote } from '../context/QuoteContext';
import { catId } from '../lib/quoteItem';
import { retailPriceOf } from '../data/priceFrom';
import thickness from '../data/thickness.json';
import StockLine from '../components/StockLine';
import { PAUSED } from '../lib/packaging';
import raw from '../data/catalog.json';
import { useSeo } from '../lib/seo';

interface Item { c: string; s: string; i: string; t: string; l: string; w: string; r: string }
const items = raw as Item[];
const typeLabel: Record<string, string> = { cuon: 'Thảm cuộn', tam: 'Thảm tấm', trangtri: 'Thảm trang trí' };
const lines = Array.from(new Set(items.map((x) => x.l))).sort((a, b) => items.filter((x) => x.l === b).length - items.filter((x) => x.l === a).length);
const PAGE = 60;
// Nhóm theo số liệu thật, một mã nằm trong nhiều nhóm (loại, dòng, độ dày, ngân sách). Mã chưa có số liệu thì không thuộc nhóm đó.
const TH = thickness as Record<string, number>;
const thickOf = (s: string) => { const d = TH[s]; return d == null ? '' : d <= 5.5 ? 'mong' : d < 9 ? 'vua' : 'day'; };
const thickLabel: Record<string, string> = { mong: 'Mỏng (đến 5,5 mm)', vua: 'Vừa (6 đến 7,5 mm)', day: 'Dày (từ 9 mm)' };
const bandOf = (s: string) => { const p = retailPriceOf(s); return !p ? '' : p < 150000 ? 're' : p <= 250000 ? 'tb' : 'cao'; };
const bandLabel: Record<string, string> = { re: 'Dưới 150.000 đ/m²', tb: '150.000 đến 250.000 đ/m²', cao: 'Trên 250.000 đ/m²' };

export default function Catalog() {
  useSeo('Tất cả mã thảm', 'Danh mục hơn 200 mã thảm cuộn, thảm tấm và thảm trang trí: thảm trơn, hoa văn, sang trọng. Lọc theo loại thảm và dòng thảm.', '/mau-tham');
  const { add, has } = useQuote();
  const [sp] = useSearchParams();
  const [type, setType] = useState(sp.get('loai') ?? '');
  const [line, setLine] = useState(sp.get('dong') ?? '');
  const [thick, setThick] = useState(sp.get('day') ?? '');
  const [band, setBand] = useState(sp.get('gia') ?? '');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(PAGE);
  useEffect(() => { setType(sp.get('loai') ?? ''); setLine(sp.get('dong') ?? ''); setThick(sp.get('day') ?? ''); setBand(sp.get('gia') ?? ''); setLimit(PAGE); }, [sp]);
  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    return items.filter((x) => (!type || x.t === type) && (!line || x.l === line) && (!thick || thickOf(x.s) === thick) && (!band || bandOf(x.s) === band) && (!k || x.c.toLowerCase().includes(k)));
  }, [type, line, thick, band, q]);
  const reset = (f: () => void) => { f(); setLimit(PAGE); };
  const chip = (on: boolean) => `rounded-full border px-3 py-1.5 text-sm ${on ? 'border-brand bg-brand text-white' : 'border-stone-300 bg-white hover:border-brand'}`;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold">Tất cả mã thảm</h1>
      <p className="mt-2 max-w-3xl text-stone-600">{items.length} mã gồm thảm trơn, hoa văn và dòng sang trọng. Ảnh chỉ để tham khảo, màu thực tế có thể khác trên màn hình.</p>
      <p className="mt-2 text-sm text-stone-600">Giá trên thẻ là giá tham khảo cho đơn dưới 20 m², chưa VAT. Đơn nhiều hơn được giảm theo số lượng.</p>

      <div className="mt-6 space-y-3">
        <label className="flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-2">
          <Search className="h-4 w-4 text-stone-400" />
          <input value={q} onChange={(e) => reset(() => setQ(e.target.value))} placeholder="Gõ mã thảm, ví dụ C101, AL-01, Sunset" className="w-full outline-none" />
        </label>
        <div className="flex flex-wrap gap-2">
          <button className={chip(!type)} onClick={() => reset(() => setType(''))}>Mọi loại</button>
          {Object.entries(typeLabel).map(([k, v]) => <button key={k} className={chip(type === k)} onClick={() => reset(() => setType(k))}>{v}</button>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={chip(!line)} onClick={() => reset(() => setLine(''))}>Mọi dòng</button>
          {lines.map((l) => <button key={l} className={chip(line === l)} onClick={() => reset(() => setLine(l))}>{l}</button>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={chip(!thick)} onClick={() => reset(() => setThick(''))}>Mọi độ dày</button>
          {Object.entries(thickLabel).map(([k, v]) => <button key={k} className={chip(thick === k)} onClick={() => reset(() => setThick(k))}>{v}</button>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={chip(!band)} onClick={() => reset(() => setBand(''))}>Mọi mức giá</button>
          {Object.entries(bandLabel).map(([k, v]) => <button key={k} className={chip(band === k)} onClick={() => reset(() => setBand(k))}>{v}</button>)}
        </div>
      </div>

      <p className="mt-5 text-sm text-stone-500">{list.length} mã phù hợp</p>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {list.slice(0, limit).map((x) => (
          <div key={x.s} className="overflow-hidden rounded-xl border border-stone-200 bg-white">
            <Link to={`/mau-tham/${x.s}`} className="block aspect-square bg-stone-100">
              <img src={x.i} alt={`Thảm ${x.c}`} loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
            </Link>
            <div className="p-3">
              <Link to={`/mau-tham/${x.s}`} className="font-semibold hover:text-brand hover:underline">{x.c}</Link>
              <p className="text-xs text-stone-500">{x.l} · {typeLabel[x.t] ?? 'Thảm'}</p>
              <p className="text-sm font-semibold text-brand">{retailPriceOf(x.s) ? <>{retailPriceOf(x.s)!.toLocaleString('vi-VN')} đ/m² <span className="text-xs font-normal text-stone-600">chưa VAT</span></> : 'Giá: liên hệ'}</p>
              <StockLine slug={x.s} />
              <button onClick={() => add(catId(x.s))} disabled={has(catId(x.s)) || PAUSED.has(x.s)} className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-lg border border-brand px-2 py-1.5 text-xs font-semibold text-brand hover:bg-brand hover:text-white disabled:border-stone-200 disabled:bg-stone-100 disabled:text-stone-500">
                {PAUSED.has(x.s) ? <>Tạm ngừng kinh doanh</> : has(catId(x.s)) ? <><Check className="h-3.5 w-3.5" /> Đã trong danh sách</> : <><Plus className="h-3.5 w-3.5" /> Thêm vào báo giá</>}
              </button>
            </div>
          </div>
        ))}
      </div>
      {limit < list.length && (
        <div className="mt-8 text-center">
          <button onClick={() => setLimit((n) => n + PAGE)} className="rounded-lg border border-stone-300 bg-white px-6 py-3 font-semibold hover:border-brand">Xem thêm ({list.length - limit} mã)</button>
        </div>
      )}
      {list.length === 0 && <p className="mt-8 text-stone-600">Không có mã nào khớp. Thử bỏ bớt bộ lọc.</p>}
    </div>
  );
}

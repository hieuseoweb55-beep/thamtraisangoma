import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import raw from '../data/catalog.json';
import { useSeo } from '../lib/seo';

interface Item { c: string; s: string; i: string; t: string; l: string; w: string; r: string }
const items = raw as Item[];
const typeLabel: Record<string, string> = { cuon: 'Thảm cuộn', tam: 'Thảm tấm', trangtri: 'Thảm trang trí' };
const lines = Array.from(new Set(items.map((x) => x.l))).sort((a, b) => items.filter((x) => x.l === b).length - items.filter((x) => x.l === a).length);
const weights = ['600g', '800g', '1000g', '1200g'];
const PAGE = 60;

export default function Catalog() {
  useSeo('Tất cả mã thảm', 'Danh mục hơn 300 mã thảm cuộn, thảm tấm và thảm trang trí: thảm trơn, hoa văn, sang trọng. Lọc theo loại, dòng thảm và nhóm trọng lượng.', '/mau-tham');
  const [type, setType] = useState('');
  const [line, setLine] = useState('');
  const [wt, setWt] = useState('');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    return items.filter((x) => (!type || x.t === type) && (!line || x.l === line) && (!wt || x.w === wt) && (!k || x.c.toLowerCase().includes(k)));
  }, [type, line, wt, q]);
  const reset = (f: () => void) => { f(); setLimit(PAGE); };
  const chip = (on: boolean) => `rounded-full border px-3 py-1.5 text-sm ${on ? 'border-brand bg-brand text-white' : 'border-stone-300 bg-white hover:border-brand'}`;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold">Tất cả mã thảm</h1>
      <p className="mt-2 max-w-3xl text-stone-600">{items.length} mã gồm thảm trơn, hoa văn và dòng sang trọng. Ảnh chỉ để tham khảo, màu thực tế có thể khác trên màn hình. Nhóm trọng lượng là gram trên mỗi m², thường nặng hơn thì sợi dày hơn.</p>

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
          <button className={chip(!wt)} onClick={() => reset(() => setWt(''))}>Mọi trọng lượng</button>
          {weights.map((w) => <button key={w} className={chip(wt === w)} onClick={() => reset(() => setWt(w))}>{w}/m²</button>)}
        </div>
      </div>

      <p className="mt-5 text-sm text-stone-500">{list.length} mã phù hợp</p>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {list.slice(0, limit).map((x) => (
          <div key={x.s} className="overflow-hidden rounded-xl border border-stone-200 bg-white">
            <div className="aspect-square bg-stone-100">
              <img src={x.i} alt={`Thảm ${x.c}`} loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
            </div>
            <div className="p-3">
              <p className="font-semibold">{x.c}</p>
              <p className="text-xs text-stone-500">{x.l} · {typeLabel[x.t] ?? 'Thảm'}</p>
              {x.w && <p className="mt-1 text-xs text-stone-500">{x.w}/m²</p>}
              <Link to="/bao-gia" className="mt-2 inline-block text-xs font-semibold text-brand">Hỏi báo giá mã này</Link>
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

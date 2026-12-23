import { useState } from 'react';
import { useStock, useStockAt } from '../lib/useStock';
import { fmtM2 } from '../lib/format';

const vi = (n: number) => n.toLocaleString('vi-VN');

export default function StockBox({ slug, type }: { slug: string; type: string }) {
  const data = useStock();
  const at = useStockAt();
  const [all, setAll] = useState(false);
  if (type !== 'cuon' && type !== 'tam') return null;
  const s = data?.[slug];
  return (
    <section className="mt-6 rounded-xl border border-stone-200 bg-white p-4 text-sm">
      <h2 className="font-semibold">Tồn kho</h2>
      {type === 'tam' && <p className="mt-1 text-stone-600">1 tấm = 0,25 m², 4 tấm = 1 m².</p>}
      {data === undefined && <p className="mt-1 text-stone-500">Đang tải số tồn…</p>}
      {data !== undefined && !s && <p className="mt-1 text-stone-600">Chưa có số tồn cho mã này, vui lòng liên hệ để kiểm tra.</p>}
      {s?.type === 'tam' && <p className="mt-1 text-base">Còn <b>{vi(s.sheets)} tấm</b> = <b>{vi(s.m2)} m²</b></p>}
      {s?.type === 'cuon' && (
        <>
          <p className="mt-1 text-base">Còn <b>{vi(s.m2)} m²</b> ({s.rolls.length} cuộn). Cuộn lớn nhất {vi(s.rolls[0].m2)} m².</p>
          <table className="mt-2 w-full">
            <thead>
              <tr className="text-left text-stone-500"><th className="py-1 font-medium">Mã cuộn</th><th className="text-right font-medium">m²</th><th className="text-right font-medium">Mét dài</th></tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(all ? s.rolls : s.rolls.slice(0, 10)).map((r, i) => (
                <tr key={`${r.code}-${i}`}><td className="break-all py-1">{r.code}</td><td className="text-right">{fmtM2(r.m2)}</td><td className="text-right">{r.len ? vi(r.len) : '—'}</td></tr>
              ))}
            </tbody>
          </table>
          {s.rolls.length > 10 && <button type="button" onClick={() => setAll(!all)} className="mt-2 font-semibold text-brand underline">{all ? 'Thu gọn' : `Xem tất cả ${s.rolls.length} cuộn`}</button>}
        </>
      )}
      {s && <p className="mt-2 text-xs text-stone-500">Số tồn tham khảo{at ? `, lấy lúc ${new Date(at).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}` : ''}. Liên hệ để giữ hàng.</p>}
    </section>
  );
}

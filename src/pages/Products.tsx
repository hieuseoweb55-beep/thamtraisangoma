import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BULK_NOTE } from '../data/priceFrom';
import { groups } from '../data/groups';
import { products, families } from '../data/products';
import ProductTile from '../components/ProductTile';
import { useSeo } from '../lib/seo';

const chip = (on: boolean) =>
  `rounded-full border px-3 py-1.5 text-sm font-medium ${on ? 'border-brand bg-brand text-white' : 'border-stone-300 bg-white text-stone-700 hover:border-brand'}`;

export default function Products() {
  const [sp, setSp] = useSearchParams();
  const nhom = sp.get('nhom') || '';
  const mau = sp.get('mau') || '';
  const q = (sp.get('q') || '').trim().toLowerCase();

  useSeo('Mã thảm trơn đang bán', 'Danh sách thảm trơn cuộn và thảm tấm một màu: Rainbow C, Rainbow 866, Rainbow PT, Sapphire. Lọc theo nhóm và màu.', '/san-pham');

  const list = useMemo(
    () =>
      products.filter(
        (p) =>
          (!nhom || p.group === nhom) &&
          (!mau || p.family === mau) &&
          (!q || p.code.toLowerCase().includes(q) || p.color.toLowerCase().includes(q)),
      ),
    [nhom, mau, q],
  );

  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v); else n.delete(k);
    setSp(n, { replace: true });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold">Mã thảm trơn đang bán</h1>
      <p className="mt-2 text-stone-600">Phần hàng của người bán. Chọn mã rồi thêm vào danh sách báo giá. Giá trên thẻ là giá tham khảo cho đơn dưới 20 m², chưa VAT. Đơn nhiều hơn được giảm theo số lượng. {BULK_NOTE}</p>

      <div className="mt-6 space-y-3">
        <div className="flex flex-wrap gap-2" aria-label="Lọc theo nhóm">
          <button className={chip(!nhom)} onClick={() => set('nhom', '')}>Tất cả nhóm</button>
          {groups.map((g) => (
            <button key={g.slug} className={chip(nhom === g.slug)} onClick={() => set('nhom', g.slug)}>{g.name}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" aria-label="Lọc theo màu">
          <button className={chip(!mau)} onClick={() => set('mau', '')}>Mọi màu</button>
          {families.map((f) => (
            <button key={f} className={chip(mau === f)} onClick={() => set('mau', f)}>{f}</button>
          ))}
        </div>
        <input
          value={sp.get('q') || ''}
          onChange={(e) => set('q', e.target.value)}
          placeholder="Tìm theo mã hoặc màu, ví dụ C102 hoặc xám"
          className="w-full max-w-md rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm"
        />
      </div>

      <p className="mt-6 text-sm text-stone-500">{list.length} mã</p>
      <div className="mt-3 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {list.map((p) => <ProductTile key={p.id} p={p} />)}
      </div>
      {list.length === 0 && <p className="mt-10 text-center text-stone-500">Không có mã nào khớp. Thử bỏ bớt bộ lọc.</p>}
    </div>
  );
}

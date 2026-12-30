import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { productById } from '../data/products';
import { groupBySlug } from '../data/groups';
import { catBySlug } from '../lib/catalogItem';
import StockBox from '../components/StockBox';
import PriceBlock from '../components/PriceBlock';
import { Swatch } from '../components/ProductTile';
import { PhotoGallery, PhotoSet, RoomGallery } from '../components/PhotoGallery';
import { site } from '../config/site';
import { useQuote } from '../context/QuoteContext';
import { useSeo } from '../lib/seo';
import { tamFromM2, fmtM2 } from '../lib/format';

export default function ProductDetail() {
  const { id = '' } = useParams();
  const p = productById(id);
  const g = p ? groupBySlug(p.group) : undefined;
  const nav = useNavigate();
  const { add } = useQuote();
  const [qty, setQty] = useState('');
  const n = parseFloat(qty.replace(',', '.'));

  useSeo(
    p ? `Thảm ${p.code} ${g?.name ?? ''}` : 'Không tìm thấy mã thảm',
    p ? `Thảm ${p.type === 'cuon' ? 'cuộn' : 'tấm'} ${p.code} nhóm ${g?.name}, màu ${p.color.toLowerCase()}, ${p.thickness}, ${p.weight}. Nhập số m² để nhận báo giá.` : 'Mã thảm không tồn tại.',
    // Mã thảm trơn có cả trang /mau-tham (đủ thông số hơn). Báo Google lấy trang đó làm bản chính để không bị trùng.
    catBySlug(id) ? `/mau-tham/${id}` : `/san-pham/${id}`,
    undefined,
    !p,
  );

  if (!p) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Không tìm thấy mã thảm này</h1>
        <Link to="/san-pham" className="mt-6 inline-block text-brand underline">Về danh mục</Link>
      </div>
    );
  }

  const rows: [string, string][] = [
    ['Nhóm', g?.name ?? ''],
    ['Loại', p.type === 'cuon' ? 'Thảm cuộn' : 'Thảm tấm'],
    [p.type === 'cuon' ? 'Khổ' : 'Kích thước', p.width],
    ['Màu', p.color],
    ['Chất liệu sợi', p.fiber],
    ['Cấu trúc', p.pile],
    ['Đế', p.backing],
    ['Độ dày', p.thickness.replace('.', ',')],
    ['Trọng lượng', p.weight],
  ];

  const imgs = site.showProductImages ? p.images : [];

  const submit = () => {
    if (n > 0) { add(p.id, n); nav('/bao-gia'); } else { add(p.id); nav('/bao-gia'); }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <button onClick={() => nav(-1)} className="mb-6 inline-flex items-center gap-1 text-sm text-stone-600 hover:text-brand">
        <ArrowLeft className="h-4 w-4" /> Quay lại
      </button>
      <div className="flex flex-col gap-6 md:grid md:grid-cols-2 md:items-start md:gap-8">
        <PhotoSet slug={p.id} code={p.code} imgs={imgs} alt={`Thảm ${p.code} ${g?.name ?? ''}`}>
        <div className="contents md:block md:space-y-6">
          <div className="order-1">
            {imgs.length > 0
              ? <PhotoGallery key={p.id} />
              : <Swatch p={p} className="aspect-square w-full md:aspect-[16/9] rounded-xl" />}
          </div>
          <RoomGallery />
          <div className="order-3 rounded-xl border border-stone-200 bg-white p-5">
            <label htmlFor="qty" className="block text-sm font-semibold">Số m² cần dùng (ước lượng cũng được)</label>
            <input
              id="qty" inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)}
              placeholder="Ví dụ 120"
              className="mt-2 w-full rounded-lg border border-stone-300 px-4 py-2"
            />
            {n > 0 && <PriceBlock slug={p.id} m2={n} bare />}
            {p.type === 'tam' && n > 0 && (
              <p className="mt-2 text-sm text-stone-600">{fmtM2(n)} m² ≈ {tamFromM2(n)} tấm (chưa tính hao hụt)</p>
            )}
            <button onClick={submit} className="mt-4 w-full rounded-lg bg-brand px-4 py-3 font-semibold text-white hover:bg-brand-dark">
              Thêm vào báo giá
            </button>
          </div>
        </div>
        </PhotoSet>
        <div className="contents md:block">
          <div className="order-2">
          <p className="text-sm font-medium text-brand">{g?.name}</p>
          <h1 className="text-4xl font-bold">Thảm {p.code}</h1>
          <PriceBlock slug={p.id} m2={0} />
          </div>
          <div className="order-4">
          <StockBox key={p.id} slug={p.id} type={p.type} />

          <dl className="mt-6 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 px-4 py-2.5">
                <dt className="text-stone-500">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          </div>
        </div>
      </div>
    </div>
  );
}

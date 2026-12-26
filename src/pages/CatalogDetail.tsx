import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check } from 'lucide-react';
import { site } from '../config/site';
import { useQuote } from '../context/QuoteContext';
import { useSeo } from '../lib/seo';
import { catId } from '../lib/quoteItem';
import { catBySlug, imagesOf, sameLine, specsOf, typeLabel } from '../lib/catalogItem';
import StockBox from '../components/StockBox';
import PriceBlock from '../components/PriceBlock';
import { ROOM_PHOTOS } from '../data/roomPhotos';
import { PAUSED, estimate, packOf, packRows } from '../lib/packaging';

export default function CatalogDetail() {
  const { slug = '' } = useParams();
  const x = catBySlug(slug);
  const nav = useNavigate();
  const { add, has } = useQuote();
  const [qty, setQty] = useState('');
  const [pic, setPic] = useState(0);
  const n = parseFloat(qty.replace(',', '.'));
  const rows = x ? specsOf(x.s) : [];
  const pack = x ? packOf(x.s, x.l) : null;
  const est = pack ? estimate(pack, n) : null;
  const paused = x ? PAUSED.has(x.s) : false;
  const kind = x ? typeLabel[x.t] ?? 'Thảm' : '';

  useSeo(
    x ? `Thảm ${x.c} dòng ${x.l}` : 'Không tìm thấy mã thảm',
    x ? `${kind} ${x.c} dòng ${x.l}.${rows.length ? ' ' + rows.slice(0, 4).map(([k, v]) => `${k}: ${v}`).join(', ') + '.' : ''} Nhập số m² để nhận báo giá.` : 'Mã thảm không tồn tại.',
    `/mau-tham/${slug}`,
  );

  if (!x) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Không tìm thấy mã thảm này</h1>
        <Link to="/mau-tham" className="mt-6 inline-block text-brand underline">Về tất cả mã thảm</Link>
      </div>
    );
  }

  const imgs = site.showProductImages ? imagesOf(x) : [];
  const inList = has(catId(x.s));
  const submit = () => { add(catId(x.s), n > 0 ? n : undefined); nav('/bao-gia'); };
  const rel = sameLine(x);
  const rooms = (ROOM_PHOTOS[x.s] ?? []).map((f) => `/anh/phong/g/${f}`);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <button onClick={() => nav(-1)} className="mb-6 inline-flex items-center gap-1 text-sm text-stone-600 hover:text-brand">
        <ArrowLeft className="h-4 w-4" /> Quay lại
      </button>
      <div className="flex flex-col gap-6 md:grid md:grid-cols-2 md:items-start md:gap-8">
        <div className="contents md:block md:space-y-6">
          <div className="order-1">
          <div className="aspect-square md:aspect-[16/9] overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
            {imgs[pic] && (
              <img src={imgs[pic]} alt={`Thảm ${x.c} dòng ${x.l}`} referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
            )}
          </div>
          {imgs.length > 1 && (
            <div className="mt-3 grid grid-cols-5 gap-2">
              {imgs.map((u, i) => (
                <button key={u} onClick={() => setPic(i)} aria-label={`Ảnh ${i + 1}`} className={`aspect-square overflow-hidden rounded-lg border-2 bg-stone-100 ${i === pic ? 'border-brand' : 'border-stone-200'}`}>
                  <img src={u} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
                </button>
              ))}
            </div>
          )}
          </div>
          {rooms.length > 0 && (
            <div className="mt-6">
              <h2 className="text-sm font-semibold text-stone-700">Thảm {x.c} khi trải trong không gian</h2>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {rooms.map((u, i) => (
                  <a key={u} href={u} target="_blank" rel="noreferrer" aria-label={`Ảnh không gian ${i + 1}`} className="aspect-square overflow-hidden rounded-lg border border-stone-200 bg-stone-100">
                    <img src={u} alt={`Thảm ${x.c} trải trong không gian, ảnh minh họa`} loading="lazy" className="h-full w-full object-cover" />
                  </a>
                ))}
              </div>
              <p className="mt-2 text-xs text-stone-500">Ảnh phối cảnh do AI tạo, chỉ mang tính tham khảo; màu và vân thực tế có thể chênh nhẹ, vui lòng xem mẫu thật.</p>
            </div>
          )}
          {paused ? (
            <p className="order-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">Mã này tạm ngừng kinh doanh. Bạn xem các mã khác cùng dòng bên dưới, hoặc nhắn để được gợi ý mã thay thế.</p>
          ) : (
          <div className="order-3 rounded-xl border border-stone-200 bg-white p-5">
            <label htmlFor="qty" className="block text-sm font-semibold">Số m² cần dùng (ước lượng cũng được)</label>
            <input id="qty" inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Ví dụ 120" className="mt-2 w-full rounded-lg border border-stone-300 px-4 py-2" />
            {n > 0 && <PriceBlock slug={x.s} m2={n} bare />}
            {est && <p className="mt-2 text-sm text-stone-600">{est}</p>}
            <button onClick={submit} className="mt-4 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-brand px-4 py-3 font-semibold text-white hover:bg-brand-dark">
              {inList ? <><Check className="h-4 w-4" /> Đã trong danh sách, xem báo giá</> : 'Thêm vào báo giá'}
            </button>
          </div>
          )}
        </div>

        <div className="contents md:block">
          <div className="order-2">
          <p className="text-sm font-medium text-brand">
            <Link to={`/mau-tham?dong=${encodeURIComponent(x.l)}`} className="hover:underline">{x.l}</Link> · {kind}
          </p>
          <h1 className="text-4xl font-bold">{x.c}</h1>

          <PriceBlock slug={x.s} m2={0} />
          </div>
          <div className="order-4">
          <StockBox key={x.s} slug={x.s} type={x.t} />

          <h2 className="mt-6 text-sm font-semibold uppercase tracking-wide text-stone-500">Thông số</h2>
          {rows.length > 0 ? (
            <dl className="mt-2 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white text-sm">
              <div className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-stone-500">Loại</dt><dd className="text-right font-medium">{kind}</dd></div>
              <div className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-stone-500">Dòng</dt><dd className="text-right font-medium">{x.l}</dd></div>
              {rows.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-4 py-2.5">
                  <dt className="text-stone-500">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-2 rounded-xl border border-stone-200 bg-white p-4 text-sm text-stone-600">Mã này chưa có thông số công khai. Gửi mã cho chúng tôi để được cung cấp thông số và quy cách.</p>
          )}
          <h2 className="mt-6 text-sm font-semibold uppercase tracking-wide text-stone-500">Quy cách đóng gói</h2>
          {pack ? (
            <dl className="mt-2 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white text-sm">
              {packRows(pack).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-stone-500">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
              ))}
            </dl>
          ) : (
            <p className="mt-2 rounded-xl border border-stone-200 bg-white p-4 text-sm text-stone-600">Quy cách đóng gói của mã này sẽ được báo khi bạn gửi yêu cầu báo giá.</p>
          )}
          <p className="mt-2 text-xs text-stone-500">Thông số theo nhà cung cấp, có thể sai lệch nhỏ theo lô hàng. Màu trên màn hình có thể khác màu thật.</p>

          </div>
        </div>
      </div>

      {rel.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-bold">Các mã khác trong dòng {x.l}</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {rel.map((y) => (
              <Link key={y.s} to={`/mau-tham/${y.s}`} className="overflow-hidden rounded-xl border border-stone-200 bg-white hover:border-brand">
                <div className="aspect-square bg-stone-100">
                  {site.showProductImages && <img src={y.i} alt={`Thảm ${y.c}`} loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />}
                </div>
                <p className="p-3 font-semibold">{y.c}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

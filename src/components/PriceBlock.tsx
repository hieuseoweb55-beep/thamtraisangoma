import { Link } from 'react-router-dom';
import { BULK_NOTE, PRICE_DATE, RETAIL_LIMIT_M2, money, retailPriceOf, unitPrice } from '../data/priceFrom';

export default function PriceBlock({ slug, m2, bare = false }: { slug: string; m2: number; bare?: boolean }) {
  const retail = retailPriceOf(slug);
  if (retail === null) return bare ? null : <p className="mt-3 text-stone-600">Liên hệ để nhận giá theo m² và địa điểm giao.</p>;
  const qty = m2 > 0 ? m2 : 0;
  const price = unitPrice(slug, qty)!;
  const off = retail - price;
  return (
    <div className="mt-3" aria-live="polite">
      <p className="text-2xl font-bold text-brand">
        {off > 0 && <s className="mr-2 text-base font-normal text-stone-400">{money(retail)} đ</s>}
        {money(price)} đ/m²
        <span className="ml-2 inline-block rounded bg-amber-100 px-2 py-0.5 align-middle text-xs font-semibold text-amber-900">Chưa gồm VAT</span>
      </p>
      {off > 0 && <p className="text-sm font-semibold text-red-700">Giảm {money(off)} đ/m² (khoảng {Math.round((off / retail) * 100)}%) cho {qty.toLocaleString('vi-VN')} m²</p>}
      {qty > 0 && (
        <p className="text-sm text-stone-700">
          Tạm tính: {off > 0 && <s className="mr-1 text-stone-400">{money(retail * qty)} đ</s>}
          <b>{money(price * qty)} đ</b> (chưa VAT)
          {off > 0 && <> · tiết kiệm {money(off * qty)} đ</>}
        </p>
      )}
      {!bare && (
        <>
          <p className="text-sm text-stone-600">Giá tham khảo, chưa VAT, chưa gồm vận chuyển và thi công. Cập nhật {PRICE_DATE}.</p>
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {BULK_NOTE} <Link to="/bao-gia" className="font-semibold underline">Gửi yêu cầu báo giá</Link>
          </p>
        </>
      )}
    </div>
  );
}

import { Link } from 'react-router-dom';
import { Check, Plus } from 'lucide-react';
import type { Product } from '../data/products';
import { groupBySlug } from '../data/groups';
import { retailPriceOf } from '../data/priceFrom';
import StockLine from './StockLine';
import { site } from '../config/site';
import { useQuote } from '../context/QuoteContext';

export function Swatch({ p, className = '' }: { p: Product; className?: string }) {
  if (site.showProductImages && p.images[0]) {
    return <img src={p.images[0]} alt={`Thảm ${p.code}`} loading="lazy" referrerPolicy="no-referrer" className={`object-cover ${className}`} />;
  }
  return (
    <div className={`pile flex items-end ${className}`} style={{ backgroundColor: p.swatch }} role="img" aria-label={`Màu ${p.color}`}>
      <span className="m-2 rounded bg-white/85 px-2 py-0.5 text-[11px] text-stone-600">Màu tham khảo</span>
    </div>
  );
}

export default function ProductTile({ p }: { p: Product }) {
  const { add, has } = useQuote();
  const g = groupBySlug(p.group);
  const added = has(p.id);
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white">
      <Link to={`/san-pham/${p.id}`} className="block">
        <Swatch p={p} className="aspect-[4/3] w-full" />
      </Link>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <Link to={`/san-pham/${p.id}`} className="text-lg font-semibold hover:text-brand">
          {p.code}
        </Link>
        <p className="text-sm text-stone-600">
          {g?.name} · {p.color}
        </p>
        <p className="text-sm text-stone-500">
          {p.type === 'cuon' ? 'Thảm cuộn, khổ ' : 'Thảm tấm '}
          {p.width}
        </p>
        <p className="text-sm font-semibold text-brand">{retailPriceOf(p.id) ? <>{retailPriceOf(p.id)!.toLocaleString('vi-VN')} đ/m² <span className="text-xs font-normal text-stone-600">chưa VAT</span></> : 'Giá: liên hệ'}</p>
        <StockLine slug={p.id} />
        <button
          onClick={() => add(p.id)}
          disabled={added}
          className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg border border-brand px-3 py-2 text-sm font-semibold text-brand hover:bg-brand hover:text-white disabled:border-stone-200 disabled:bg-stone-100 disabled:text-stone-500"
        >
          {added ? <><Check className="h-4 w-4" /> Đã trong danh sách</> : <><Plus className="h-4 w-4" /> Thêm vào báo giá</>}
        </button>
      </div>
    </div>
  );
}

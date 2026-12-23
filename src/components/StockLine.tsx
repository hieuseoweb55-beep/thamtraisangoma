import { useStock } from '../lib/useStock';

export default function StockLine({ slug }: { slug: string }) {
  const s = useStock()?.[slug];
  return s ? <p className="text-xs text-stone-600">Tồn: {s.m2.toLocaleString('vi-VN')} m²</p> : null;
}

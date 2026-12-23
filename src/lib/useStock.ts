import { useEffect, useState } from 'react';
import type { Stock } from './stock';

export type StockMap = Record<string, Stock>;
let pending: Promise<StockMap | null> | null = null;

const load = () =>
  (pending ??= fetch('/api/ton-kho')
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => (d?.ok ? (d.items as StockMap) : null))
    .catch(() => null)
    .then((v) => { if (!v) pending = null; return v; }));

/** undefined: đang tải; null: không lấy được. */
export function useStock() {
  const [data, setData] = useState<StockMap | null | undefined>(undefined);
  useEffect(() => { let on = true; void load().then((v) => { if (on) setData(v); }); return () => { on = false; }; }, []);
  return data;
}

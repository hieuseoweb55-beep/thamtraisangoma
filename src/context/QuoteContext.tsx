import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { resolveItem } from '../lib/quoteItem';

export interface QuoteItem { id: string; qty: number }

interface Ctx {
  items: QuoteItem[];
  add: (id: string, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  has: (id: string) => boolean;
}

const KEY = 'quote-list-v1';
const QuoteCtx = createContext<Ctx | null>(null);

function load(): QuoteItem[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    // Bỏ mã đã gỡ khỏi web để số đếm trên nút Báo giá không lệch.
    return Array.isArray(v) ? v.filter((x) => x && typeof x.id === 'string' && typeof x.qty === 'number' && resolveItem(x.id)) : [];
  } catch {
    return [];
  }
}

export function QuoteProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<QuoteItem[]>(load);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* bỏ qua nếu trình duyệt chặn */ }
  }, [items]);

  const value: Ctx = {
    items,
    add: (id, qty = 0) =>
      setItems((cur) => (cur.some((i) => i.id === id) ? cur.map((i) => (i.id === id && qty > 0 ? { ...i, qty } : i)) : [...cur, { id, qty }])),
    setQty: (id, qty) => setItems((cur) => cur.map((i) => (i.id === id ? { ...i, qty: Math.max(0, qty) } : i))),
    remove: (id) => setItems((cur) => cur.filter((i) => i.id !== id)),
    clear: () => setItems([]),
    has: (id) => items.some((i) => i.id === id),
  };
  return <QuoteCtx.Provider value={value}>{children}</QuoteCtx.Provider>;
}

export function useQuote() {
  const c = useContext(QuoteCtx);
  if (!c) throw new Error('useQuote phải nằm trong QuoteProvider');
  return c;
}

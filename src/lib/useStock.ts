import { useSyncExternalStore } from 'react';
import type { Stock } from './stock';

export type StockMap = Record<string, Stock>;
interface State { items: StockMap; at: number }

const KEY = 'stock-v1';
const EVERY = 15 * 60 * 1000;

const saved = (): State | undefined => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    return v?.items ? (v as State) : undefined;
  } catch { return undefined; }
};

// undefined: đang tải lần đầu; null: chưa lấy được lần nào.
let state: State | null | undefined = saved();
let tried = 0;
let started = false;
const subs = new Set<() => void>();
const set = (v: State | null) => { state = v; subs.forEach((f) => f()); };

async function refresh() {
  tried = Date.now();
  try {
    const r = await fetch('/api/ton-kho');
    const d = r.ok ? await r.json() : null;
    if (!d?.ok) throw new Error('stock');
    const next: State = { items: d.items, at: d.at ?? Date.now() };
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* trình duyệt chặn lưu */ }
    set(next);
  } catch {
    if (!state) set(null); // lỗi thì giữ số cũ
  }
}

/** Tải ngầm ngay khi khách vào, sau đó 15 phút một lần. */
export function startStock() {
  if (started || typeof window === 'undefined') return;
  started = true;
  void refresh();
  setInterval(() => void refresh(), EVERY);
  // Điện thoại tạm dừng hẹn giờ khi tắt màn hình: quay lại mà đã quá hạn thì tải ngay.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && Date.now() - tried >= EVERY) void refresh();
  });
}

const subscribe = (f: () => void) => { startStock(); subs.add(f); return () => { subs.delete(f); }; };
const useState = () => useSyncExternalStore(subscribe, () => state, () => undefined);

export function useStock() { const s = useState(); return s ? s.items : s; }
export function useStockAt() { return useState()?.at; }

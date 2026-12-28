import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { site, zaloHref } from '../config/site';
import { codeIndex } from '../lib/codeIndex';
import { searchCodes } from '../lib/search';
import { retailPriceOf } from '../data/priceFrom';

const SHOW = 8;

/** Ô tìm theo mã hàng, dùng trong thanh đầu trang. onDone: gọi khi khách đã chọn hoặc bấm Esc. */
export default function CodeSearch({ autoFocus = false, onDone }: { autoFocus?: boolean; onDone?: () => void }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(-1);
  const box = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const nav = useNavigate();
  const loc = useLocation();
  const res = useMemo(() => searchCodes(q, codeIndex), [q]);
  const shown = res.hits.slice(0, SHOW);
  const typed = q.trim();
  const listUrl = `/mau-tham?ma=${encodeURIComponent(typed)}`;

  useEffect(() => { setOpen(false); setQ(''); setAt(-1); }, [loc.key]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const go = (to: string) => { input.current?.blur(); nav(to); onDone?.(); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!typed) return;
    const pick = shown[at] ?? res.exact ?? (!res.near && res.hits.length === 1 ? res.hits[0] : undefined);
    go(pick ? pick.to : listUrl);
  };
  const key = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Escape') { setOpen(false); onDone?.(); return; }
    if ((e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || !shown.length) return;
    e.preventDefault();
    setOpen(true);
    setAt((n) => (e.key === 'ArrowDown' ? (n + 1) % shown.length : n <= 0 ? shown.length - 1 : n - 1));
  };
  const drop = open && typed !== '';

  return (
    <form ref={box} role="search" onSubmit={submit} className="relative w-full">
      <div className="flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 focus-within:border-brand">
        <Search className="h-4 w-4 shrink-0 text-stone-500" aria-hidden />
        <input
          ref={input} value={q} autoFocus={autoFocus} type="text" enterKeyHint="search"
          autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false}
          role="combobox" aria-label="Tìm theo mã hàng" aria-autocomplete="list" aria-expanded={drop} aria-controls={`${id}-list`}
          aria-activedescendant={drop && at >= 0 ? `${id}-${at}` : undefined}
          placeholder="Tìm mã, ví dụ C106"
          onChange={(e) => { setQ(e.target.value); setAt(-1); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={key}
          className="h-11 w-full min-w-0 bg-transparent text-base outline-none lg:h-9 lg:text-sm"
        />
        {q && (
          <button type="button" aria-label="Xóa chữ đã gõ" onClick={() => { setQ(''); setAt(-1); input.current?.focus(); }} className="-mr-2 shrink-0 p-2 text-stone-500 hover:text-stone-900 lg:p-1">
            <X className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>
      {drop && (
        <div className="absolute right-0 top-full z-50 mt-2 max-h-[min(28rem,60dvh)] w-full overflow-y-auto rounded-xl border border-stone-200 bg-white p-2 shadow-2xl lg:w-80">
          {(res.near || !shown.length) && (
            <p className="break-words px-2 py-2 text-sm text-stone-700" role="status">
              Không có mã “{typed}”.{res.near && ' Các mã gần giống:'}
            </p>
          )}
          <ul id={`${id}-list`} role="listbox" aria-label="Mã hàng tìm thấy">
            {shown.map((x, i) => {
              const price = retailPriceOf(x.s);
              return (
                <li key={x.s} id={`${id}-${i}`} role="option" aria-selected={i === at}>
                  <Link to={x.to} tabIndex={-1} onClick={onDone} className={`flex items-center gap-3 rounded-lg p-2 hover:bg-stone-100 ${i === at ? 'bg-stone-100' : ''}`}>
                    <span className="h-11 w-11 shrink-0 overflow-hidden rounded-md bg-stone-100">
                      {site.showProductImages && x.i && <img src={x.i} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-stone-900">{x.c}</span>
                      <span className="block text-xs text-stone-600">{x.l}{price ? ` · ${price.toLocaleString('vi-VN')} đ/m² chưa VAT` : ''}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {!res.near && res.hits.length > SHOW && (
            <Link to={listUrl} onClick={onDone} className="block rounded-lg p-2 text-sm font-semibold text-brand hover:bg-stone-100">Xem cả {res.hits.length} mã</Link>
          )}
          {(res.near || !shown.length) && (
            <div className="mt-1 border-t border-stone-200 pt-1 text-sm font-semibold text-brand">
              <Link to="/mau-tham" onClick={onDone} className="block rounded-lg p-2 hover:bg-stone-100">Xem tất cả mã thảm</Link>
              <Link to="/cong-cu/tim-tham-theo-anh" onClick={onDone} className="block rounded-lg p-2 hover:bg-stone-100">Tìm thảm theo ảnh</Link>
              {zaloHref && <a href={zaloHref} target="_blank" rel="noopener noreferrer" className="block rounded-lg p-2 hover:bg-stone-100">Hỏi mã này qua Zalo</a>}
            </div>
          )}
        </div>
      )}
    </form>
  );
}

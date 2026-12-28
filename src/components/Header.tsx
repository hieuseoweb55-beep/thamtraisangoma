import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ClipboardList, Search, X } from 'lucide-react';
import { site } from '../config/site';
import MegaMenu from './MegaMenu';
import CodeSearch from './CodeSearch';
import { useQuote } from '../context/QuoteContext';

const nav = [
  { to: '/tu-van', label: 'Tư vấn chọn thảm' },
  { to: '/cong-cu', label: 'Công cụ' },
  { to: '/tin-tuc', label: 'Tin tức' },
  { to: '/hoi-dap', label: 'Hỏi đáp' },
];

export default function Header() {
  const { items } = useQuote();
  const [find, setFind] = useState(false);
  return (
    <header className={`sticky top-0 ${find ? 'z-50' : 'z-40'} border-b border-stone-200 bg-white/90 backdrop-blur`}>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link to="/" className="inline-flex shrink-0 items-center gap-2 text-lg font-bold tracking-tight text-stone-900">
          <img src="/logo.png" alt="" width={36} height={36} className="h-9 w-9" />
          {site.brandName}
        </Link>
        <nav className="hidden items-center gap-5 whitespace-nowrap text-sm font-medium text-stone-600 lg:flex">
          <MegaMenu />
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => (isActive ? 'text-brand' : 'hover:text-stone-900')}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden min-w-0 max-w-64 flex-1 lg:block"><CodeSearch /></div>
        <button type="button" onClick={() => setFind((v) => !v)} aria-expanded={find} aria-label={find ? 'Đóng ô tìm mã hàng' : 'Tìm theo mã hàng'} className="ml-auto inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-300 text-stone-700 lg:hidden">
          {find ? <X className="h-5 w-5" aria-hidden /> : <Search className="h-5 w-5" aria-hidden />}
        </button>
        <Link
          to="/bao-gia"
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          <ClipboardList className="h-4 w-4" aria-hidden />
          Báo giá
          {items.length > 0 && (
            <span className="rounded-full bg-white px-2 text-xs font-bold text-brand">{items.length}</span>
          )}
        </Link>
      </div>
      {find && <div className="px-4 pb-3 lg:hidden"><CodeSearch autoFocus onDone={() => setFind(false)} /></div>}
      <nav className="flex gap-6 overflow-x-auto whitespace-nowrap border-t border-stone-100 px-4 py-2 text-sm font-medium text-stone-600 lg:hidden">
        <NavLink to="/mau-tham" className={({ isActive }) => (isActive ? 'text-brand' : '')}>Các loại thảm</NavLink>
        <NavLink to="/san-pham" className={({ isActive }) => (isActive ? 'text-brand' : '')}>Thảm trơn</NavLink>
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} className={({ isActive }) => (isActive ? 'text-brand' : '')}>
            {n.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}

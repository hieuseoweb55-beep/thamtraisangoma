import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import raw from '../data/catalog.json';
import { photoOf } from '../lib/photos';

interface Item { c: string; i: string; t: string; l: string }
const items = raw as Item[];
const count = (l: string) => items.filter((x) => x.l === l).length;
const thumb = (l: string) => items.find((x) => x.l === l)?.i;

const cols = [
  { title: 'Thảm cuộn', to: '/mau-tham?loai=cuon', lines: ['Rainbow', 'Manila', 'ThaiSilk', 'Wilton', 'Diamond', 'SKY', 'Imperial', 'Boulevard'], note: 'Trải liền cả phòng' },
  { title: 'Thảm tấm', to: '/mau-tham?loai=tam', lines: ['Sapphire', 'Melody', 'Shining', 'JD-CPT'], note: 'Ô 50 x 50 cm, thay từng ô' },
  { title: 'Thảm trang trí', to: '/mau-tham?loai=trangtri', lines: ['Art Rug'], note: 'Thảm mỹ thuật, điểm nhấn' },
];

export default function MegaMenu() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const active = pathname.startsWith('/mau-tham') || pathname.startsWith('/san-pham');
  return (
    <div className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button aria-expanded={open} onClick={() => setOpen((o) => !o)} className={`inline-flex items-center gap-1 ${active ? 'text-brand' : 'hover:text-stone-900'}`}>
        Các loại thảm <ChevronDown className={`h-4 w-4 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute left-1/2 top-full z-50 w-[min(60rem,92vw)] -translate-x-1/2 pt-3">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl" onClick={() => setOpen(false)}>
            <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
              {cols.map((c) => (
                <div key={c.title}>
                  <Link to={c.to} className="text-sm font-bold uppercase tracking-wide text-stone-900 hover:text-brand">{c.title}</Link>
                  <p className="mb-3 text-xs font-normal text-stone-500">{c.note}</p>
                  <ul className={`gap-x-3 ${c.lines.length > 4 ? 'grid grid-cols-2' : ''}`}>
                    {c.lines.map((l) => (
                      <li key={l}>
                        <Link to={`/mau-tham?dong=${encodeURIComponent(l)}`} className="flex items-center gap-2 rounded-lg py-1.5 pr-1 hover:bg-stone-50">
                          {thumb(l) && <img src={thumb(l)} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-9 w-9 shrink-0 rounded-md bg-stone-100 object-cover" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />}
                          <span className="min-w-0"><span className="block text-sm font-medium text-stone-800">{l.replace(' Rug', '')}</span><span className="block text-[11px] font-normal text-stone-400">{count(l)} mã</span></span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div>
                <Link to="/san-pham" className="text-sm font-bold uppercase tracking-wide text-stone-900 hover:text-brand">Thảm trơn</Link>
                <p className="mb-3 text-xs font-normal text-stone-500">Rainbow C, 866, PT, Sapphire</p>
                {photoOf('c101') && (
                  <Link to="/san-pham" className="grid grid-cols-3 gap-1">
                    {['c101', 'c102', 'c104', '866-01', 'pt05', 'c204'].map((id) => <img key={id} src={photoOf(id)} alt="" loading="lazy" referrerPolicy="no-referrer" className="aspect-square rounded-md object-cover" />)}
                  </Link>
                )}
                <Link to="/mau-tham" className="mt-3 inline-block text-sm font-semibold text-brand">Xem tất cả mã thảm</Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

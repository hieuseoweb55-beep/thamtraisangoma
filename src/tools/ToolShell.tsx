import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useSeo } from '../lib/seo';

export default function ToolShell(p: { title: string; description: string; path: string; intro: string; children: ReactNode; note?: string }) {
  useSeo(p.title, p.description, p.path);
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link to="/cong-cu" className="mb-4 inline-flex items-center gap-1 text-sm text-stone-600 hover:text-brand"><ArrowLeft className="h-4 w-4" /> Tất cả công cụ</Link>
      <h1 className="text-3xl font-bold">{p.title}</h1>
      <p className="mt-2 text-stone-600">{p.intro}</p>
      <div className="mt-8">{p.children}</div>
      {p.note && <p className="mt-8 rounded-lg bg-stone-100 px-4 py-3 text-sm text-stone-600">{p.note}</p>}
    </div>
  );
}

export const inputCls = 'w-full rounded-lg border border-stone-300 bg-white px-3 py-2';
export const num = (s: string) => {
  const v = parseFloat(String(s).replace(',', '.'));
  return Number.isFinite(v) && v > 0 ? v : 0;
};

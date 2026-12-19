import { Link } from 'react-router-dom';
import { tools } from '../data/tools';
import { useSeo } from '../lib/seo';
import { ToolArt } from '../components/Illus';

export default function ToolsIndex() {
  useSeo('Công cụ tính toán thảm trải sàn', 'Công cụ miễn phí: tính số m² thảm, so sánh báo giá, gợi ý loại thảm, quy đổi tấm và trọng lượng.', '/cong-cu');
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold">Công cụ tính toán</h1>
      <p className="mt-2 text-stone-600">Miễn phí, không cần đăng ký, tính ngay trên trình duyệt.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {tools.map((t) => (
          <Link key={t.to} to={t.to} className="flex gap-4 rounded-xl border border-stone-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md">
            <ToolArt slug={t.to.split('/').pop() ?? ''} className="h-16 w-24 shrink-0" />
            <div>
            <h2 className="font-semibold">{t.title}</h2>
            <p className="mt-1 text-sm text-stone-600">{t.text}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Calculator } from 'lucide-react';
import { site } from '../config/site';
import { groups } from '../data/groups';
import { products } from '../data/products';
import { sortedArticles } from '../data/articles';
import { viDate } from '../lib/ld';
import { tools } from '../data/tools';
import { faq } from '../data/faq';
import { useSeo } from '../lib/seo';

export default function Home() {
  useSeo(
    'Tin tức, kiến thức và công cụ về thảm trải sàn',
    'Hướng dẫn chọn thảm trải sàn, phân loại thảm cuộn và thảm tấm, cách đọc thông số, giá cả, cách lót, kèm công cụ tính số m² và so sánh báo giá.',
    '/',
  );
  return (
    <>
      <section className="border-b border-stone-200 bg-gradient-to-b from-white to-stone-100">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">Hiểu rõ thảm trải sàn trước khi bạn chọn và mua</h1>
          <p className="mt-4 text-xl font-semibold text-brand">{site.slogan}</p>
          <p className="mt-3 max-w-2xl text-lg text-stone-600">{site.tagline}. Phân loại thảm, cách đọc thông số, giá cả, cách lót và các công cụ tính toán, miễn phí.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/cong-cu" className="inline-flex items-center gap-2 rounded-lg bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-dark"><Calculator className="h-4 w-4" /> Dùng công cụ</Link>
            <Link to="/tin-tuc" className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-6 py-3 font-semibold hover:border-brand"><BookOpen className="h-4 w-4" /> Đọc tin tức</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16">
        <h2 className="text-2xl font-bold">Công cụ tính toán</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((t) => (
            <Link key={t.to} to={t.to} className="rounded-xl border border-stone-200 bg-white p-5 hover:border-brand">
              <h3 className="font-semibold">{t.title}</h3>
              <p className="mt-1 text-sm text-stone-600">{t.text}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16">
        <div className="flex items-baseline justify-between">
          <h2 className="text-2xl font-bold">Tin tức mới</h2>
          <Link to="/tin-tuc" className="text-sm font-semibold text-brand">Xem tất cả</Link>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {sortedArticles().slice(0, 6).map((a) => (
            <Link key={a.slug} to={`/tin-tuc/${a.slug}`} className="rounded-xl border border-stone-200 bg-white p-5 hover:border-brand">
              <p className="text-xs text-stone-500"><span className="font-semibold text-brand">{a.category}</span> · {viDate(a.date)}</p>
              <h3 className="mt-1 font-semibold leading-snug">{a.title}</h3>
              <p className="mt-2 line-clamp-3 text-sm text-stone-600">{a.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16">
        <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
          <h2 className="text-2xl font-bold">Đang cần mua thảm trơn?</h2>
          <p className="mt-2 max-w-2xl text-stone-600">
            Ngoài chia sẻ kiến thức, chúng tôi cũng có bán thảm trơn cuộn và thảm tấm cho công trình nhỏ và vừa. Phần này là hàng của người bán, bạn có thể bỏ qua nếu chỉ cần tham khảo.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {groups.map((g) => (
              <Link key={g.slug} to={`/san-pham?nhom=${g.slug}`} className="rounded-lg border border-stone-200 p-4 hover:border-brand">
                <p className="font-semibold">{g.name}</p>
                <p className="text-xs text-stone-500">{g.type === 'cuon' ? 'Thảm cuộn' : 'Thảm tấm'} · {products.filter((p) => p.group === g.slug).length} mã</p>
              </Link>
            ))}
          </div>
          <Link to="/bao-gia" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand">Gửi yêu cầu báo giá <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 pt-16">
        <h2 className="text-2xl font-bold">Hỏi đáp nhanh</h2>
        <div className="mt-6 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
          {faq.map((f) => (
            <details key={f.q} className="p-5">
              <summary className="cursor-pointer font-semibold">{f.q}</summary>
              <p className="mt-2 text-sm text-stone-600">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}

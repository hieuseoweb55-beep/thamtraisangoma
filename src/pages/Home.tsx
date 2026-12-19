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
import { ArticleCover, HeroArt, RollVsTile, SwatchStrip, ToolArt } from '../components/Illus';
import { allPhotos, photoOf } from '../lib/photos';

export default function Home() {
  useSeo(
    'Tin tức, kiến thức và công cụ về thảm trải sàn',
    'Hướng dẫn chọn thảm trải sàn, phân loại thảm cuộn và thảm tấm, cách đọc thông số, giá cả, cách lót, kèm công cụ tính số m² và so sánh báo giá.',
    '/',
  );
  return (
    <>
      <section className="border-b border-stone-200 bg-gradient-to-b from-white to-stone-100">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:py-20 lg:grid-cols-2">
          <div>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">Hiểu rõ thảm trải sàn trước khi bạn chọn và mua</h1>
          <p className="mt-4 text-xl font-semibold text-brand">{site.slogan}</p>
          <p className="mt-3 max-w-2xl text-lg text-stone-600">{site.tagline}. Phân loại thảm, cách đọc thông số, giá cả, cách lót và các công cụ tính toán, miễn phí.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/cong-cu" className="inline-flex items-center gap-2 rounded-lg bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-dark"><Calculator className="h-4 w-4" /> Dùng công cụ</Link>
            <Link to="/tin-tuc" className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-6 py-3 font-semibold hover:border-brand"><BookOpen className="h-4 w-4" /> Đọc tin tức</Link>
          </div>
          </div>
          {photoOf('c101') ? (
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {['c101', 'c104', 'c102', '866-09', 'pt05', 'c05'].map((id, i) => (
                <img key={id} src={photoOf(id)} alt={`Thảm ${id.toUpperCase()}`} loading={i < 3 ? 'eager' : 'lazy'} referrerPolicy="no-referrer" className={`aspect-square w-full rounded-xl object-cover shadow-sm ${i % 2 ? 'translate-y-3' : ''}`} />
              ))}
            </div>
          ) : <HeroArt className="w-full" />}
        </div>
      </section>

      {allPhotos().length > 0 && (
        <section className="pt-12">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="text-2xl font-bold">Bộ màu thảm trơn</h2>
            <p className="mt-1 text-sm text-stone-600">Vuốt ngang để xem, bấm vào ảnh để xem mã. Màu trên màn hình chỉ mang tính tham khảo.</p>
          </div>
          <div className="mt-5 flex gap-3 overflow-x-auto px-4 pb-3 [scrollbar-width:thin] sm:px-[max(1rem,calc((100vw-72rem)/2+1rem))]">
            {allPhotos().map((ph) => (
              <Link key={ph.id} to={`/san-pham/${ph.id}`} className="group w-40 shrink-0 sm:w-48">
                <img src={ph.src} alt={`Thảm ${ph.code}, ${ph.color}`} loading="lazy" referrerPolicy="no-referrer" className="aspect-square w-full rounded-xl object-cover transition group-hover:scale-[1.02] group-hover:shadow-md" />
                <p className="mt-1.5 text-sm font-semibold">{ph.code}</p>
                <p className="text-xs text-stone-500">{ph.color}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4 pt-16">
        <div className="grid items-center gap-8 rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 lg:grid-cols-2">
          <HeroArt className="w-full" />
          <div>
            <h2 className="text-2xl font-bold">Từ mặt bằng đến số mét dài cần mua</h2>
            <p className="mt-3 text-stone-600">Nhập phòng chữ nhật hoặc chữ L, công cụ chia dải thảm theo khổ, đếm mối nối và tính hao hụt. Với thảm tấm, công cụ đếm số tấm 50 x 50 cm kèm tấm dự phòng.</p>
            <Link to="/cong-cu/tinh-m2" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand">Tính ngay <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16">
        <h2 className="text-2xl font-bold">Công cụ tính toán</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((t) => (
            <Link key={t.to} to={t.to} className="rounded-xl border border-stone-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md">
              <ToolArt slug={t.to.split('/').pop() ?? ''} className="mb-3 h-16 w-24" />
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
          {sortedArticles().slice(0, 6).map((a, i) => (
            <Link key={a.slug} to={`/tin-tuc/${a.slug}`} className="overflow-hidden rounded-xl border border-stone-200 bg-white transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md">
              <ArticleCover category={a.category} seed={a.slug.length} photo={photoOf(['c102','c204','866-09','pt05','c104','c05'][i % 6])} className="h-36 w-full" />
              <div className="p-5">
              <p className="text-xs text-stone-500"><span className="font-semibold text-brand">{a.category}</span> · {viDate(a.date)}</p>
              <h3 className="mt-1 font-semibold leading-snug">{a.title}</h3>
              <p className="mt-2 line-clamp-3 text-sm text-stone-600">{a.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16">
        <div className="grid items-center gap-8 rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold">Thảm cuộn hay thảm tấm?</h2>
            <p className="mt-3 text-stone-600">Thảm cuộn trải liền cả mặt bằng, ít mối nối, cắt theo mét dài nên cần tính hao hụt theo khổ. Thảm tấm vuông 50 x 50 cm lát từng miếng, dễ thay riêng tấm bị bẩn hoặc hỏng.</p>
            <Link to="/cong-cu/chon-tham" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand">Làm bài trắc nghiệm 3 câu <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <RollVsTile className="w-full" />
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
                {allPhotos().length > 0 ? (
                  <div className="mb-3 grid grid-cols-3 gap-1.5">
                    {products.filter((p) => p.group === g.slug && p.images[0]).slice(0, 3).map((p) => <img key={p.id} src={p.images[0]} alt="" loading="lazy" referrerPolicy="no-referrer" className="aspect-square w-full rounded-md object-cover" />)}
                  </div>
                ) : <SwatchStrip colors={products.filter((p) => p.group === g.slug).slice(0, 6).map((p) => p.swatch)} className="mb-3 h-10" />}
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

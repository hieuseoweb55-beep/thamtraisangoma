import { Link, useParams } from 'react-router-dom';
import { articleBySlug, articles } from '../data/articles';
import { useSeo } from '../lib/seo';
import { articleLd, viDate } from '../lib/ld';
import { inline } from '../lib/inline';
import { site } from '../config/site';
import NotFound from './NotFound';
import { ArticleCover } from '../components/Illus';
import { photoOf } from '../lib/photos';
import { picksFromLines } from '../lib/pattern';

const COVERS: (string | undefined)[] = picksFromLines([['Shining', 2], ['Wilton', 1], ['Art Rug', 1], ['Manila', 1], ['Diamond', 1], ['Melody', 1]]).map((x) => x.src);

const rich = (s: string) => inline(s).map((p, i) => (p.a ? <a key={i} href={p.a} rel="noreferrer" className="break-words text-brand underline">{p.x}</a> : p.b ? <b key={i}>{p.x}</b> : p.x));

export default function ArticlePage() {
  const { slug = '' } = useParams();
  const a = articleBySlug(slug);
  useSeo(a?.title ?? 'Không tìm thấy bài viết', a?.description ?? '', `/tin-tuc/${slug}`, a ? articleLd(a, site.siteUrl, site.brandName) : undefined);
  if (!a) return <NotFound />;
  // Ba bài liền sau trong danh sách (hết thì quay vòng), để bài nào cũng có bài khác dẫn tới.
  const at = articles.indexOf(a);
  const more = [...articles.slice(at + 1), ...articles.slice(0, at)].slice(0, 3);
  // Ảnh đầu bài trùng ảnh đại diện thì chỉ hiện một lần, ở đầu trang (kèm chú thích).
  const lead = a.body.find((b) => b.t === 'img');
  const same = lead?.t === 'img' && lead.src === a.cover ? lead : undefined;
  return (
    <article className="mx-auto max-w-3xl px-4 py-10">
      <Link to="/tin-tuc" className="text-sm text-stone-600 hover:text-brand">← Tất cả bài viết</Link>
      <p className="mt-4 text-xs text-stone-500"><span className="font-semibold text-brand">{a.category}</span> · Đăng <time dateTime={a.date}>{viDate(a.date)}</time> · Cập nhật <time dateTime={a.updated}>{viDate(a.updated)}</time> · {a.minutes} phút đọc</p>
      <h1 className="mt-2 text-3xl font-bold leading-tight">{a.title}</h1>
      <ArticleCover category={a.category} seed={a.slug.length} photo={a.cover ?? COVERS[0]} className={`mt-6 ${a.cover ? 'aspect-[2/1]' : 'h-40'} w-full overflow-hidden rounded-xl border border-stone-200`} />
      {same?.cap && <p className="mt-1.5 text-center text-xs text-stone-500">{same.cap}</p>}
      <div className="mt-8 space-y-4 text-stone-700">
        {a.body.map((b, i) => {
          if (b === same) return null;
          if (b.t === 'h2') return <h2 key={i} className="pt-4 text-xl font-bold text-stone-900">{b.x}</h2>;
          if (b.t === 'p') return <p key={i} className="leading-relaxed">{rich(b.x)}</p>;
          if (b.t === 'ul') return <ul key={i} className="list-disc space-y-1.5 pl-5">{b.x.map((x) => <li key={x}>{rich(x)}</li>)}</ul>;
          if (b.t === 'ol') return <ol key={i} className="list-decimal space-y-1.5 pl-5">{b.x.map((x) => <li key={x}>{rich(x)}</li>)}</ol>;
          if (b.t === 'img') return (
            <figure key={i}>
              <img src={b.src} alt={b.alt} width={b.w ?? 1600} height={b.h ?? 900} loading="lazy" className="mx-auto h-auto rounded-xl border border-stone-200" style={{ width: b.w && b.w < 800 ? b.w : '100%' }} />
              {b.cap && <figcaption className="mt-1.5 text-center text-xs text-stone-500">{b.cap}</figcaption>}
            </figure>
          );
          if (b.t === 'video') return (
            <figure key={i}>
              <iframe src={`https://www.youtube-nocookie.com/embed/${b.id}`} title={b.title} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className={`mx-auto w-full rounded-xl border border-stone-200 bg-stone-900 ${b.wide ? 'aspect-video' : 'aspect-[9/16] max-w-xs'}`} />
              {b.cap && <figcaption className="mt-1.5 text-center text-xs text-stone-500">{b.cap}</figcaption>}
            </figure>
          );
          if (b.t === 'note') return <p key={i} className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">{b.x}</p>;
          return (
            <div key={i} className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="bg-stone-100"><tr>{b.head.map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
                <tbody>{b.rows.map((r, j) => <tr key={j} className="border-t border-stone-100">{r.map((c, k) => <td key={k} className={`p-3 ${k === 0 ? 'font-medium' : ''}`}>{c}</td>)}</tr>)}</tbody>
              </table>
            </div>
          );
        })}
      </div>
      <p className="mt-10 rounded-lg border border-stone-200 bg-white px-4 py-3 text-sm text-stone-600"><b>Cơ sở nội dung:</b> {a.basis} Trang này cũng có bán thảm trơn nên hãy đối chiếu thêm với nguồn khác khi quyết định mua.</p>
      {a.tool && (
        <Link to={a.tool.to} className="mt-10 inline-block rounded-lg bg-brand px-5 py-3 font-semibold text-white hover:bg-brand-dark">{a.tool.label}</Link>
      )}
      <aside className="mt-12 border-t border-stone-200 pt-6">
        <h2 className="font-semibold">Đọc tiếp</h2>
        <ul className="mt-2 space-y-1 text-sm">{more.map((m) => <li key={m.slug}><Link className="text-brand underline" to={`/tin-tuc/${m.slug}`}>{m.title}</Link></li>)}</ul>
      </aside>
    </article>
  );
}

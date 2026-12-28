import { Link, useSearchParams } from 'react-router-dom';
import { categories, sortedArticles } from '../data/articles';
import { useSeo } from '../lib/seo';
import { viDate } from '../lib/ld';
import { ArticleCover } from '../components/Illus';
import { photoOf } from '../lib/photos';
import { picksFromLines } from '../lib/pattern';

const COVERS: (string | undefined)[] = picksFromLines([['Shining', 2], ['Wilton', 1], ['Art Rug', 1], ['Manila', 1], ['Diamond', 1], ['Melody', 1]]).map((x) => x.src);

export default function NewsIndex() {
  const [sp, setSp] = useSearchParams();
  const cat = sp.get('muc') || '';
  useSeo('Tin tức và kiến thức thảm trải sàn', 'Bài viết về phân loại thảm, cách đọc thông số, giá cả, cách lót thảm cuộn và thảm tấm, chọn thảm theo công trình. Có ngày đăng và cơ sở nội dung.', '/tin-tuc');
  const list = sortedArticles().filter((a) => !cat || a.category === cat);
  const chip = (on: boolean) => `rounded-full border px-3 py-1.5 text-sm font-medium ${on ? 'border-brand bg-brand text-white' : 'border-stone-300 bg-white hover:border-brand'}`;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">Tin tức và kiến thức</h1>
      <p className="mt-2 text-stone-600">Mỗi bài ghi ngày đăng, ngày cập nhật và cơ sở nội dung để bạn biết mức độ tin cậy.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        <button className={chip(!cat)} onClick={() => setSp({})}>Tất cả</button>
        {categories.map((c) => <button key={c} className={chip(cat === c)} onClick={() => setSp({ muc: c })}>{c}</button>)}
      </div>
      <div className="mt-6 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
        {list.map((a, i) => (
          <Link key={a.slug} to={`/tin-tuc/${a.slug}`} className="flex gap-4 p-5 hover:bg-stone-50">
            <ArticleCover category={a.category} seed={a.slug.length} photo={a.cover ?? COVERS[i % COVERS.length]} className="hidden h-24 w-40 shrink-0 rounded-lg sm:block" />
            <div>
            <p className="text-xs text-stone-500"><span className="font-semibold text-brand">{a.category}</span> · <time dateTime={a.date}>{viDate(a.date)}</time> · {a.minutes} phút đọc</p>
            <h2 className="mt-1 font-semibold">{a.title}</h2>
            <p className="mt-1 text-sm text-stone-600">{a.description}</p>
            </div>
          </Link>
        ))}
      </div>
      <p className="mt-6 text-sm text-stone-500">
        Bản Markdown và danh sách bài cho máy đọc: <a className="text-brand underline" href="/llms.txt">llms.txt</a>, <a className="text-brand underline" href="/feed.xml">feed.xml</a>.
      </p>
    </div>
  );
}

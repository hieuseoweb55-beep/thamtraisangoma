// Chạy TRƯỚC vite build: sinh sitemap.xml, robots.txt, llms.txt, feed.xml và bản Markdown từng bài (public/tin-tuc/<slug>.md).
// Cần Node 22.6 trở lên (đọc trực tiếp file .ts). Chạy: node --experimental-strip-types scripts/gen-public.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { articles } from '../src/data/articles.ts';
import { tools } from '../src/data/tools.ts';
import { viDate } from '../src/lib/ld.ts';

const cfg = JSON.parse(readFileSync('site.config.json', 'utf8'));
const base = cfg.siteUrl.replace(/\/$/, '');
if (base.includes('example.com')) console.warn('CẢNH BÁO: siteUrl trong site.config.json vẫn là example.com. Hãy đổi thành tên miền thật trước khi đăng.');
const products = JSON.parse(readFileSync('src/data/products.json', 'utf8'));
const catalog = JSON.parse(readFileSync('src/data/catalog.json', 'utf8'));
const sorted = [...articles].sort((a, b) => b.date.localeCompare(a.date));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const toMarkdown = (a) => {
  const out = [`# ${a.title}`, '', `> ${a.description}`, '', `Danh mục: ${a.category}. Đăng ${viDate(a.date)}, cập nhật ${viDate(a.updated)}. Nguồn: ${base}/tin-tuc/${a.slug}`, ''];
  for (const b of a.body) {
    if (b.t === 'h2') out.push(`## ${b.x}`, '');
    else if (b.t === 'p') out.push(b.x, '');
    else if (b.t === 'ul') out.push(...b.x.map((x) => `- ${x}`), '');
    else if (b.t === 'ol') out.push(...b.x.map((x, i) => `${i + 1}. ${x}`), '');
    else if (b.t === 'img') out.push(`![${b.alt}](${base}${b.src})`, ...(b.cap ? ['', `*${b.cap}*`] : []), '');
    else if (b.t === 'video') out.push(`[Video: ${b.title}](https://www.youtube.com/watch?v=${b.id})`, ...(b.cap ? ['', `*${b.cap}*`] : []), '');
    else if (b.t === 'note') out.push(`> Lưu ý: ${b.x}`, '');
    else if (b.t === 'table') out.push(`| ${b.head.join(' | ')} |`, `| ${b.head.map(() => '---').join(' | ')} |`, ...b.rows.map((r) => `| ${r.join(' | ')} |`), '');
  }
  out.push('---', `Cơ sở nội dung: ${a.basis}`, `Lưu ý: ${cfg.brandName} cũng bán thảm trơn, hãy đối chiếu thêm với nguồn khác khi quyết định mua.`, '');
  return out.join('\n');
};

mkdirSync('public/tin-tuc', { recursive: true });
for (const a of articles) writeFileSync(`public/tin-tuc/${a.slug}.md`, toMarkdown(a));

const paths = ['/', '/cong-cu', ...tools.map((t) => t.to), '/tin-tuc', ...articles.map((a) => `/tin-tuc/${a.slug}`), '/mau-tham', ...catalog.map((c) => `/mau-tham/${c.s}`), '/tu-van', '/san-pham', ...products.filter((p) => !catalog.some((c) => c.s === p.id)).map((p) => `/san-pham/${p.id}`), '/bao-gia', '/hoi-dap'];
// Chỉ ghi ngày sửa khi biết chắc (bài viết và trang liệt kê bài). Ghi ngày hôm nay cho mọi trang thì Google sẽ bỏ qua cả cột này.
const newest = articles.map((a) => a.updated).sort().at(-1);
const lastmod = (p) => (p === '/' || p === '/tin-tuc' ? newest : articles.find((a) => `/tin-tuc/${a.slug}` === p)?.updated);
const lastmodTag = (p) => (lastmod(p) ? `<lastmod>${lastmod(p)}</lastmod>` : '');
writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${base}${p === '/' ? '' : p}${p === '/' ? '/' : ''}</loc>${lastmodTag(p)}</url>`).join('\n')}\n</urlset>\n`);
writeFileSync('public/robots.txt', `User-agent: *\nAllow: /\nDisallow: /api\n\nSitemap: ${base}/sitemap.xml\n`);

writeFileSync('public/llms.txt', [
  `# ${cfg.brandName}`, '',
  `> ${cfg.slogan}. ${cfg.tagline}. Trang tin tức, kiến thức và công cụ tính toán về thảm trải sàn (tiếng Việt). Người vận hành cũng bán thảm trơn, phần danh mục mã thảm và báo giá là hàng của người bán, các bài kiến thức không nhằm quảng cáo.`, '',
  '## Tin tức và kiến thức (bản Markdown)',
  ...sorted.map((a) => `- [${a.title}](${base}/tin-tuc/${a.slug}.md): ${a.description} (${a.category}, cập nhật ${a.updated})`), '',
  '## Công cụ tính toán',
  ...tools.map((t) => `- [${t.title}](${base}${t.to}): ${t.text}`), '',
  '## Độ tin cậy',
  '- Nội dung là kiến thức chung của ngành, chưa đối chiếu tiêu chuẩn kỹ thuật riêng của từng nhà sản xuất. Mỗi bài có mục "Cơ sở nội dung".',
  '- Trang không công bố bảng giá thị trường. Giá thay đổi theo số lượng, thời điểm và địa điểm giao.', '',
  '## Nguồn cấp tin', `- [RSS](${base}/feed.xml)`, `- [Sitemap](${base}/sitemap.xml)`, '',
].join('\n'));

writeFileSync('public/feed.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel>\n<title>${esc(cfg.brandName)}</title><link>${base}/tin-tuc</link><description>${esc(cfg.slogan + ". " + cfg.tagline)}</description><language>vi</language>\n${sorted.map((a) => `<item><title>${esc(a.title)}</title><link>${base}/tin-tuc/${a.slug}</link><guid isPermaLink="true">${base}/tin-tuc/${a.slug}</guid><pubDate>${new Date(a.date + 'T00:00:00+07:00').toUTCString()}</pubDate><category>${esc(a.category)}</category><description>${esc(a.description)}</description></item>`).join('\n')}\n</channel></rss>\n`);
console.log(`gen-public: ${paths.length} đường dẫn, ${articles.length} bài Markdown, llms.txt, feed.xml`);

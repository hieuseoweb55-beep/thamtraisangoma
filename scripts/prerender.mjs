// Chạy SAU vite build (cả bản --ssr): dựng sẵn HTML đầy đủ nội dung cho MỌI trang trong sitemap, 30 trang /san-pham/<mã>, /admin và 404, để công cụ tìm kiếm và AI
// không chạy JavaScript vẫn đọc được. Khi trình duyệt tải xong, React sẽ thay nội dung này bằng bản tương tác.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { articles, sortedArticles } from '../src/data/articles.ts';
import { inline } from '../src/lib/inline.ts';
import { render } from '../.ssr/entry-server.js';
import { articleLd, websiteLd, viDate } from '../src/lib/ld.ts';

const cfg = JSON.parse(readFileSync('site.config.json', 'utf8'));
const base = cfg.siteUrl.replace(/\/$/, '');
const tpl = readFileSync('dist/index.html', 'utf8');
const e = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const rich = (s) => inline(s).map((p) => (p.a ? `<a href="${e(p.a)}">${e(p.x)}</a>` : p.b ? `<strong>${e(p.x)}</strong>` : e(p.x))).join('');

const bodyHtml = (a) => a.body.map((b) => {
  if (b.t === 'img') return `<img src="${b.src}" alt="${e(b.alt)}" width="${b.w ?? 1600}" height="${b.h ?? 900}">${b.cap ? `<p><small>${e(b.cap)}</small></p>` : ''}`;
  if (b.t === 'video') return `<p><a href="https://www.youtube.com/watch?v=${e(b.id)}">Video: ${e(b.title)}</a></p>${b.cap ? `<p><small>${e(b.cap)}</small></p>` : ''}`;
  if (b.t === 'h2') return `<h2>${e(b.x)}</h2>`;
  if (b.t === 'p') return `<p>${rich(b.x)}</p>`;
  if (b.t === 'note') return `<p><em>${e(b.x)}</em></p>`;
  if (b.t === 'ul') return `<ul>${b.x.map((x) => `<li>${rich(x)}</li>`).join('')}</ul>`;
  if (b.t === 'ol') return `<ol>${b.x.map((x) => `<li>${rich(x)}</li>`).join('')}</ol>`;
  return `<table><thead><tr>${b.head.map((h) => `<th>${e(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${e(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}).join('\n');

function page(path, title, description, root, ld, image, { file = `${path === '/' ? '' : path}/index.html`, canonical = path, noindex = false } = {}) {
  const full = `${title} | ${cfg.brandName}`;
  const url = base + canonical;
  let h = tpl
    .replace(/<title>.*?<\/title>/s, `<title>${e(full)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${e(description)}" />`);
  if (noindex) h = h.replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex" />');
  const extra = [
    noindex ? '' : `<link rel="canonical" href="${url}" />`,
    `<meta property="og:title" content="${e(full)}" />`,
    `<meta property="og:description" content="${e(description)}" />`,
    `<meta property="og:type" content="${ld?.['@type'] === 'Article' ? 'article' : 'website'}" />`,
    `<meta property="og:url" content="${url}" />`,
    image ? `<meta property="og:image" content="${base}${image}" />\n    <meta name="twitter:card" content="summary_large_image" />` : '',
    ld ? `<script type="application/ld+json" data-ld="1">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : '',
  ].filter(Boolean).join('\n    ');
  // Dùng hàm thay thế: nội dung có ký tự $ sẽ không bị hiểu nhầm.
  h = h.replace('</head>', () => `    ${extra}\n  </head>`).replace('<div id="root"></div>', () => `<div id="root">${root}</div>`);
  const out = `dist${file}`;
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, h);
}

// Khung trang (đầu trang, chân trang) lấy từ React; phần bài viết giữ bản HTML gọn ở trên.
const frame = (path, inner) => render(path).html.replace(/<main[^>]*>.*<\/main>/s, () => `<main class="flex-1">${inner}</main>`);

for (const a of articles) {
  const root = `<article><p>${e(a.category)} · Đăng ${viDate(a.date)} · Cập nhật ${viDate(a.updated)}</p><h1>${e(a.title)}</h1>\n${bodyHtml(a)}\n<p><strong>Cơ sở nội dung:</strong> ${e(a.basis)}</p><p><a href="/tin-tuc">Tất cả bài viết</a></p></article>`;
  page(`/tin-tuc/${a.slug}`, a.title, a.description, frame(`/tin-tuc/${a.slug}`, root), articleLd(a, base, cfg.brandName), a.cover);
}
const listRoot = `<h1>Tin tức và kiến thức</h1><ul>${sortedArticles().map((a) => `<li><a href="/tin-tuc/${a.slug}">${e(a.title)}</a> (${e(a.category)}, ${viDate(a.date)}): ${e(a.description)}</li>`).join('')}</ul>`;
page('/tin-tuc', 'Tin tức và kiến thức thảm trải sàn', 'Bài viết về phân loại thảm, cách đọc thông số, giá cả, cách lót thảm cuộn và thảm tấm, chọn thảm theo công trình. Có ngày đăng và cơ sở nội dung.', frame('/tin-tuc', listRoot), websiteLd(base, cfg.brandName, cfg.tagline));

// Các trang còn lại: đúng những gì khách thấy, dựng từ chính các trang React.
const sitemap = [...readFileSync('public/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].slice(base.length) || '/');
const products = JSON.parse(readFileSync('src/data/products.json', 'utf8'));
const rest = [...new Set([...sitemap, ...products.map((p) => `/san-pham/${p.id}`)])].filter((p) => !p.startsWith('/tin-tuc'));
const image = (html) => html.match(/<main.*?<img[^>]* src="(\/anh\/[^"]+)"/s)?.[1];
for (const path of rest) {
  const { html, seo } = render(path);
  if (seo.noindex) throw new Error(`${path} nằm trong sitemap nhưng không có nội dung`);
  page(path, seo.title, seo.description, html, seo.ld ?? (path === '/' ? websiteLd(base, cfg.brandName, cfg.tagline) : undefined), image(html), { canonical: seo.path });
}
const nf = render('/404');
page('/404', nf.seo.title, nf.seo.description, nf.html, undefined, undefined, { file: '/404.html', noindex: true });
page('/admin', 'Quản trị', 'Trang quản trị nội bộ.', '', undefined, undefined, { noindex: true });
console.log(`prerender: ${articles.length + 1 + rest.length} trang HTML dựng sẵn, thêm 404 và /admin`);

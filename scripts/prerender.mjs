// Chạy SAU vite build: dựng sẵn HTML đầy đủ nội dung cho /tin-tuc và từng bài, để công cụ tìm kiếm và AI
// không chạy JavaScript vẫn đọc được. Khi trình duyệt tải xong, React sẽ thay nội dung này bằng bản tương tác.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { articles, sortedArticles } from '../src/data/articles.ts';
import { inline } from '../src/lib/inline.ts';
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

function page(path, title, description, root, ld, image) {
  const full = `${title} | ${cfg.brandName}`;
  const url = base + path;
  let h = tpl
    .replace(/<title>.*?<\/title>/s, `<title>${e(full)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${e(description)}" />`);
  const extra = [
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:title" content="${e(full)}" />`,
    `<meta property="og:description" content="${e(description)}" />`,
    `<meta property="og:type" content="${ld?.['@type'] === 'Article' ? 'article' : 'website'}" />`,
    `<meta property="og:url" content="${url}" />`,
    image ? `<meta property="og:image" content="${base}${image}" />\n    <meta name="twitter:card" content="summary_large_image" />` : '',
    ld ? `<script type="application/ld+json" data-ld="1">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : '',
  ].join('\n    ');
  h = h.replace('</head>', `    ${extra}\n  </head>`).replace('<div id="root"></div>', `<div id="root">${root}</div>`);
  const dir = `dist${path}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/index.html`, h);
}

for (const a of articles) {
  const root = `<article><p>${e(a.category)} · Đăng ${viDate(a.date)} · Cập nhật ${viDate(a.updated)}</p><h1>${e(a.title)}</h1>\n${bodyHtml(a)}\n<p><strong>Cơ sở nội dung:</strong> ${e(a.basis)}</p><p><a href="/tin-tuc">Tất cả bài viết</a></p></article>`;
  page(`/tin-tuc/${a.slug}`, a.title, a.description, root, articleLd(a, base, cfg.brandName), a.cover);
}
const listRoot = `<h1>Tin tức và kiến thức</h1><ul>${sortedArticles().map((a) => `<li><a href="/tin-tuc/${a.slug}">${e(a.title)}</a> (${e(a.category)}, ${viDate(a.date)}): ${e(a.description)}</li>`).join('')}</ul>`;
page('/tin-tuc', 'Tin tức và kiến thức thảm trải sàn', 'Bài viết về phân loại thảm, cách đọc thông số, giá cả, cách lót thảm cuộn và thảm tấm, chọn thảm theo công trình. Có ngày đăng và cơ sở nội dung.', listRoot, websiteLd(base, cfg.brandName, cfg.tagline));
console.log(`prerender: ${articles.length + 1} trang HTML dựng sẵn`);

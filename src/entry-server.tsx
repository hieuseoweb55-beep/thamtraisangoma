// Chỉ dùng lúc build (scripts/prerender.mjs): dựng HTML đầy đủ cho từng đường dẫn, để Google đọc được mà không cần chạy JavaScript.
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import App from './App';
import { seoState, type Seo } from './lib/seo';

export function render(path: string): { html: string; seo: Seo } {
  seoState.last = null;
  const html = renderToString(<StaticRouter location={path}><App /></StaticRouter>);
  if (!seoState.last) throw new Error(`Trang ${path} không khai báo tiêu đề (useSeo)`);
  return { html, seo: seoState.last };
}

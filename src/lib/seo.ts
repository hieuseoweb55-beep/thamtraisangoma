import { useEffect } from 'react';
import { site } from '../config/site';

function setMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export interface Seo { title: string; description: string; path: string; ld?: object; noindex?: boolean }
/** Lúc build, trang vừa dựng ghi thông tin vào đây để prerender.mjs đưa vào thẻ head. */
export const seoState: { last: Seo | null } = { last: null };

export function useSeo(title: string, description: string, path: string, ld?: object, noindex = false) {
  if (typeof window === 'undefined') seoState.last = { title, description, path, ld, noindex };
  useEffect(() => {
    const full = `${title} | ${site.brandName}`;
    document.title = full;
    setMeta('meta[name="description"]', 'name', 'description', description);
    setMeta('meta[name="robots"]', 'name', 'robots', noindex ? 'noindex' : 'index, follow');
    setMeta('meta[property="og:title"]', 'property', 'og:title', full);
    setMeta('meta[property="og:description"]', 'property', 'og:description', description);
    setMeta('meta[property="og:type"]', 'property', 'og:type', 'website');
    const url = site.siteUrl.replace(/\/$/, '') + path;
    setMeta('meta[property="og:url"]', 'property', 'og:url', url);
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = url;
    let script = document.head.querySelector<HTMLScriptElement>('script[data-ld]');
    if (ld) {
      if (!script) {
        script = document.createElement('script');
        script.type = 'application/ld+json';
        script.setAttribute('data-ld', '1');
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(ld);
    } else if (script) {
      script.remove();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, description, path, ld ? JSON.stringify(ld) : '', noindex]);
}

// Dữ liệu có cấu trúc (JSON-LD) cho Google và các AI đọc trang. Không import gì để script build dùng lại được.
export interface LdArticle { slug: string; title: string; description: string; date: string; updated: string; category: string; cover?: string }

export function articleLd(a: LdArticle, siteUrl: string, brand: string) {
  const base = siteUrl.replace(/\/$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.title,
    description: a.description,
    inLanguage: 'vi',
    articleSection: a.category,
    ...(a.cover ? { image: `${base}${a.cover}` } : {}),
    datePublished: a.date,
    dateModified: a.updated,
    mainEntityOfPage: `${base}/tin-tuc/${a.slug}`,
    author: { '@type': 'Organization', name: brand },
    publisher: { '@type': 'Organization', name: brand },
  };
}

/** Đường dẫn phân cấp (Trang chủ > Mã thảm > C4). Mục cuối là trang hiện tại. */
export function breadcrumbLd(siteUrl: string, items: [name: string, path: string][]) {
  const base = siteUrl.replace(/\/$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: base + path })),
  };
}

export function websiteLd(siteUrl: string, brand: string, description: string) {
  return { '@context': 'https://schema.org', '@type': 'WebSite', name: brand, url: siteUrl.replace(/\/$/, ''), inLanguage: 'vi', description };
}

/** Trang chủ: thông tin web và cửa hàng cho Google. Chỉ ghi điều đang công khai ở chân trang. */
export function homeLd(cfg: { siteUrl: string; brandName: string; tagline: string; phone: string; address: string; profiles?: string[] }) {
  const base = cfg.siteUrl.replace(/\/$/, '');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': `${base}/#web`, name: cfg.brandName, url: `${base}/`, inLanguage: 'vi', description: cfg.tagline, publisher: { '@id': `${base}/#cua-hang` } },
      {
        '@type': 'HomeGoodsStore', '@id': `${base}/#cua-hang`, name: cfg.brandName, url: `${base}/`, logo: `${base}/logo.png`, image: `${base}/logo.png`,
        telephone: `+84${cfg.phone.replace(/\D/g, '').replace(/^0/, '')}`,
        address: { '@type': 'PostalAddress', streetAddress: cfg.address, addressLocality: 'Thành phố Hồ Chí Minh', addressCountry: 'VN' },
        ...(cfg.profiles?.length ? { sameAs: cfg.profiles } : {}),
      },
    ],
  };
}

export const viDate = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

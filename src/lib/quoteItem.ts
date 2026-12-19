import { products } from '../data/products';
import { groupBySlug } from '../data/groups';
import { site } from '../config/site';
import raw from '../data/catalog.json';

interface Cat { c: string; s: string; i: string; t: string; l: string }
const catalog = raw as Cat[];

export const catId = (slug: string) => `c:${slug}`;

export interface ResolvedItem {
  code: string;
  group: string;       // tên dòng/nhóm
  type: string;        // cuon | tam | trangtri
  width: string;       // khổ nếu có, có thể rỗng
  img?: string;
  swatch?: string;
  href: string;
  sub: string;         // dòng mô tả ngắn
}

const typeName: Record<string, string> = { cuon: 'Thảm cuộn', tam: 'Thảm tấm', trangtri: 'Thảm trang trí' };

export function resolveItem(id: string): ResolvedItem | null {
  if (id.startsWith('c:')) {
    const x = catalog.find((c) => c.s === id.slice(2));
    if (!x) return null;
    return { code: x.c, group: x.l, type: x.t, width: '', img: site.showProductImages ? x.i : undefined, href: `/mau-tham?dong=${encodeURIComponent(x.l)}`, sub: `${x.l} · ${typeName[x.t] ?? 'Thảm'}` };
  }
  const p = products.find((q) => q.id === id);
  if (!p) return null;
  const g = groupBySlug(p.group)?.name ?? p.group;
  return {
    code: p.code, group: g, type: p.type, width: p.width,
    img: site.showProductImages ? p.images[0] : undefined, swatch: p.swatch, href: `/san-pham/${p.id}`,
    sub: `${g} · ${p.color} · ${p.type === 'cuon' ? `khổ ${p.width}` : p.width}`,
  };
}

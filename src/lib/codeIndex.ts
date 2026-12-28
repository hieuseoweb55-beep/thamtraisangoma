import { catalog } from './catalogItem';
import { products } from '../data/products';

export interface CodeItem { c: string; s: string; l: string; i?: string; to: string }
/** Mọi mã khách tìm được: danh mục chung, cộng mã chỉ có ở /san-pham (nếu có). */
export const codeIndex: CodeItem[] = [
  ...catalog.map((x) => ({ c: x.c, s: x.s, l: x.l, i: x.i, to: `/mau-tham/${x.s}` })),
  ...products.filter((p) => !catalog.some((x) => x.s === p.id)).map((p) => ({ c: p.code, s: p.id, l: p.group.startsWith('rainbow') ? 'Rainbow' : 'Sapphire', i: p.images[0], to: `/san-pham/${p.id}` })),
];

import raw from '../data/catalog.json';
import { site } from '../config/site';

interface Cat { c: string; s: string; i: string; t: string; l: string }
const catalog = raw as Cat[];

export interface Pic { code: string; line: string; src: string }

/** Lấy ảnh từ các dòng, mỗi dòng n ảnh cách đều nhau để đa dạng, xen kẽ giữa các dòng. */
export function picksFromLines(spec: [string, number][]): Pic[] {
  if (!site.showProductImages) return [];
  const per = spec.map(([line, n]) => {
    const all = catalog.filter((x) => x.l === line);
    if (all.length === 0) return [];
    const step = Math.max(1, Math.floor(all.length / n));
    return Array.from({ length: Math.min(n, all.length) }, (_, k) => all[k * step]).map((x) => ({ code: x.c, line: x.l, src: x.i }));
  });
  const out: Pic[] = [];
  for (let k = 0; k < 20; k++) for (const p of per) if (p[k]) out.push(p[k]);
  return out;
}

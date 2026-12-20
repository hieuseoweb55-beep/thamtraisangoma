import raw from '../data/catalog.json';
import specsRaw from '../data/catalogSpecs.json';

export interface Cat { c: string; s: string; i: string; t: string; l: string }
export const catalog = raw as Cat[];
const specs = specsRaw as unknown as Record<string, { f: [string, string][]; g: string[] }>;
const UP = 'https://gomacarpet.com/wp-content/uploads/';

export const typeLabel: Record<string, string> = { cuon: 'Thảm cuộn', tam: 'Thảm tấm', trangtri: 'Thảm trang trí', khac: 'Thảm' };

export const catBySlug = (s: string) => catalog.find((x) => x.s === s);
export const specsOf = (s: string) => specs[s]?.f ?? [];
/** Ảnh: ảnh đại diện của danh mục trước, rồi các ảnh khác của mã (bỏ trùng). */
export function imagesOf(x: Cat): string[] {
  const g = (specs[x.s]?.g ?? []).map((r) => UP + r);
  const base = x.i.replace(/-\d+x\d+(?=\.\w+$)/, '');
  return [x.i, ...g.filter((u) => u !== x.i && u !== base)].slice(0, 6);
}
export const sameLine = (x: Cat, n = 5) => {
  const all = catalog.filter((y) => y.l === x.l && y.s !== x.s);
  const at = catalog.filter((y) => y.l === x.l).findIndex((y) => y.s === x.s);
  const rot = [...all.slice(at), ...all.slice(0, at)];
  return rot.slice(0, n);
};

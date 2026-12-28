// Tìm mã thảm theo chữ khách gõ. Không phụ thuộc dữ liệu hay trình duyệt để kiểm thử được bằng Node.
export interface Codeish { c: string; l: string }
export interface SearchResult<T> { hits: T[]; /** Mã trùng hẳn với chữ đã gõ (chỉ có khi đúng một mã). */ exact?: T; /** true: không có mã khớp, hits là các mã gần giống. */ near: boolean }

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd');
const words = (s: string) => plain(s).split(/[^a-z0-9]+/).filter(Boolean);
/** Bỏ dấu, dấu gạch, khoảng trắng: "Forest 03" thành "forest03". */
const strict = (s: string) => words(s).join('');
/** Thêm: chữ O gõ thay số 0, và số 0 đứng đầu cụm số ("DK-1" bằng "DK-01"). */
const loose = (s: string) => words(s).map((w) => w.replace(/o/g, '0').replace(/(?<!\d)0+(?=\d)/g, '')).join('');

const STOP = new Set(['tham', 'ma', 'so', 'hang', 'san', 'pham', 'cuon', 'tam', 'mau', 'loai', 'dong', 'gia']);

/** Số ký tự sai ít nhất giữa q và cả mã (full) hoặc phần đầu của mã (prefix). */
function distance(q: string, code: string) {
  let row = Array.from({ length: code.length + 1 }, (_, j) => j);
  for (let i = 1; i <= q.length; i++) {
    const next = [i];
    for (let j = 1; j <= code.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (q[i - 1] === code[j - 1] ? 0 : 1));
    row = next;
  }
  return { full: row[code.length], prefix: Math.min(...row) };
}

function rank(q: string, x: Codeish): number {
  const qs = strict(q), ql = loose(q), cs = strict(x.c), cl = loose(x.c);
  if (cs === qs) return 0;
  if (cs.replace(/o/g, '0') === qs.replace(/o/g, '0')) return 0.5;
  if (cl === ql) return 1;
  if (cs.startsWith(qs)) return 2;
  if (/[a-z]/.test(qs) && cl.startsWith(ql)) return 3;
  if (cs.includes(qs)) return 4;
  if (qs.length >= 2 && strict(x.l).startsWith(qs)) return 5;
  return -1;
}

function direct<T extends Codeish>(q: string, items: T[]): SearchResult<T> | null {
  const r = items.map((x) => ({ x, k: rank(q, x) })).filter((y) => y.k >= 0).sort((a, b) => a.k - b.k);
  if (!r.length) return null;
  const same = r.filter((y) => y.k === r[0].k);
  return { hits: r.map((y) => y.x), exact: r[0].k <= 1 && same.length === 1 ? r[0].x : undefined, near: false };
}

export function searchCodes<T extends Codeish>(query: string, items: T[]): SearchResult<T> {
  const all = words(query);
  if (!all.length) return { hits: [], near: false };
  const kept = all.filter((w) => !STOP.has(w));
  const q = (kept.length ? kept : all).join(' ');
  const found = direct(q, items);
  if (found) return found;

  // Gõ cả câu hoặc nhiều mã ("cho hỏi C106 và C104"): tìm từng cụm có chữ số.
  const parts = kept.length > 1 ? kept.filter((w) => w.length >= 3 && /\d/.test(w)).map((w) => direct(w, items)).filter((r) => r != null) : [];
  if (parts.length === 1) return parts[0];
  if (parts.length) return { hits: Array.from(new Set(parts.flatMap((r) => (r.exact ? [r.exact] : r.hits)))), near: false };

  const ql = loose(q);
  if (ql.length < 3) return { hits: [], near: false };
  const max = ql.length >= 7 ? 2 : 1;
  const near = items.map((x) => ({ x, d: distance(ql, loose(x.c)) })).filter((y) => y.d.prefix <= max)
    .sort((a, b) => a.d.prefix - b.d.prefix || a.d.full - b.d.full || Math.abs(loose(a.x.c).length - ql.length) - Math.abs(loose(b.x.c).length - ql.length)).map((y) => y.x);
  return { hits: near.slice(0, 12), near: near.length > 0 };
}

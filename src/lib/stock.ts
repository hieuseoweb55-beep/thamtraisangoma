// Gộp bảng tồn kho (mảng dòng, dòng đầu là tiêu đề) theo mã trên website.
// Cột: 0 mã, 2 tồn (cuộn: m², tấm: số tấm), 3 loại hàng, 4 khổ (m). Cột vị trí không được đưa ra ngoài.
export const TILE_M2 = 0.25;

export interface Roll { code: string; m2: number; len: number }
export type Stock =
  | { type: 'cuon'; m2: number; rolls: Roll[] }
  | { type: 'tam'; m2: number; sheets: number };

const round = (n: number) => Math.round(n * 100) / 100;
const num = (v: unknown) => {
  if (typeof v === 'number') return v;
  let s = String(v ?? '').trim();
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
};
const norm = (s: string) => s.toUpperCase().replace(/[-_ ]/g, '');

export function buildStock(rows: unknown, catalog: { c: string; s: string }[]): Record<string, Stock> {
  const slugs = new Map(catalog.map((x) => [norm(x.c), x.s]));
  const out: Record<string, Stock> = {};
  if (!Array.isArray(rows)) return out;
  for (const r of rows.slice(1)) {
    if (!Array.isArray(r)) continue;
    const code = String(r[0] ?? '').trim();
    const qty = num(r[2]);
    if (!code || qty <= 0) continue;
    const u = code.toUpperCase();
    if (r[3] === 'Thảm tấm') {
      const slug = slugs.get(norm(u.replace(/^([A-Z]\d{1,2}|C,\d)-/, ''))); // bỏ vị trí kho ở đầu mã
      if (!slug) continue;
      const cur = out[slug];
      const sheets = (cur?.type === 'tam' ? cur.sheets : 0) + qty;
      out[slug] = { type: 'tam', sheets, m2: round(sheets * TILE_M2) };
    } else if (r[3] === 'Thảm cuộn') {
      const lot = u.replace(/^(SG24|24SG|2\d[01]\d[0-3]\d(SG)?|2\d)/, ''); // bỏ tiền tố lô
      const slug = slugs.get(norm(lot.replace(/-[^-]*$/, ''))) ?? slugs.get(norm(lot));
      if (!slug) continue;
      const width = num(r[4]);
      const cur = out[slug];
      const rolls = cur?.type === 'cuon' ? cur.rolls : [];
      rolls.push({ code, m2: round(qty), len: width > 0 ? round(qty / width) : 0 });
      out[slug] = { type: 'cuon', rolls, m2: round((cur?.m2 ?? 0) + qty) };
    }
  }
  for (const s of Object.values(out)) if (s.type === 'cuon') s.rolls.sort((a, b) => b.m2 - a.m2);
  return out;
}

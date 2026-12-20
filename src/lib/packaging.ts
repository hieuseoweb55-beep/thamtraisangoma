/**
 * Quy cách đóng gói theo mã. Nguồn: bảng quy cách nội bộ do Hiếu cung cấp (skill "tính toán quy cách Goma").
 * Mã nào không có trong bảng thì trả null, trang sẽ ghi "liên hệ", KHÔNG suy ra từ mã khác.
 */
export type Pack =
  | { kind: 'tam'; m2PerBox: number; tilesPerBox: number }
  | { kind: 'cuon'; width: number }
  | { kind: 'trangtri' };

const TAM6 = /^(c0[12579]|c1[01]|c[1-6]|x0[1259]|dk-0[1-4]|al-0[1-5]|kn-0[1-6])$/;
const FOREST = /^forest-0[1-5]$/;
const W366 = /^(c10[1-6]|pt0[3-8]|bod-02)$/;

/** Mã tạm ngừng kinh doanh (vẫn có trang, không nhận thêm vào báo giá). */
export const PAUSED = new Set(['c1']);
const W4 = /^(c20[1-7]|brw-0[1-4]|bod-01|866-.*|d\d\d|rp.*|cl-p.*|vg-.*|sunset.*|sea.*|m19\d\d.*)$/;

export function packOf(slug: string, line: string): Pack | null {
  if (line === 'Art Rug') return { kind: 'trangtri' };
  if (FOREST.test(slug)) return { kind: 'tam', m2PerBox: 7, tilesPerBox: 28 };
  if (TAM6.test(slug)) return { kind: 'tam', m2PerBox: 6, tilesPerBox: 24 };
  if (/^shr-0[1-4]$/.test(slug)) return { kind: 'cuon', width: 3.98 };
  if (W366.test(slug)) return { kind: 'cuon', width: 3.66 };
  if (W4.test(slug)) return { kind: 'cuon', width: 4 };
  return null;
}

const f = (n: number, d = 2) => n.toLocaleString('vi-VN', { maximumFractionDigits: d });

export function packRows(p: Pack): [string, string][] {
  if (p.kind === 'tam') return [
    ['Kích thước tấm', '50 x 50 cm (0,25 m²)'],
    ['Đóng thùng', `${p.tilesPerBox} tấm = ${f(p.m2PerBox)} m² một thùng`],
    ['Đơn lẻ', 'Bán được theo tấm lẻ'],
  ];
  if (p.kind === 'cuon') return [
    ['Khổ cuộn', `${f(p.width)} m`],
    ['Cách tính', 'Mét dài = số m² chia khổ cuộn, cắt theo mét'],
  ];
  return [
    ['Cách bán', 'Theo cuộn nguyên, không tính theo m²'],
    ['Kích thước', 'Mỗi mã có 2 loại: 1,6 x 2,3 m và 2 x 3 m'],
  ];
}

/** Ước tính từ số m² khách nhập. */
export function estimate(p: Pack, m2: number): string | null {
  if (!(m2 > 0)) return null;
  if (p.kind === 'tam') {
    const boxes = Math.floor(m2 / p.m2PerBox + 1e-9);
    const rest = Math.round(((m2 - boxes * p.m2PerBox) / 0.25) * 1000) / 1000;
    const tiles = Math.ceil(rest - 1e-9);
    const parts = [boxes > 0 ? `${boxes} thùng` : '', tiles > 0 ? `${tiles} tấm lẻ` : ''].filter(Boolean);
    return `${f(m2)} m² ≈ ${parts.join(' + ') || '0 tấm'} (chưa tính hao hụt)`;
  }
  if (p.kind === 'cuon') return `${f(m2)} m² ≈ ${f(m2 / p.width, 3)} mét dài, khổ ${f(p.width)} m (chưa tính hao hụt)`;
  return null;
}

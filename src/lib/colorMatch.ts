// So màu thuần túy, chạy trong trình duyệt. Chưa hiệu chỉnh bằng ảnh thật: kết quả chỉ để tham khảo.
export type Lab = [number, number, number];

const lin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
export function rgbToLab(r: number, g: number, b: number): Lab {
  const R = lin(r), G = lin(g), B = lin(b);
  const x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  const z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}
export const hexToLab = (hex: string): Lab => {
  const h = hex.replace('#', '');
  return rgbToLab(parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16));
};
export const deltaE = (a: Lab, b: Lab) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export type Tone = 'sang' | 'vua' | 'toi';
export const toneOf = (L: number): Tone => (L >= 68 ? 'sang' : L <= 40 ? 'toi' : 'vua');

export interface Sample { lab: Lab; patternShare: number }
// pixels: RGBA phẳng từ canvas đã thu nhỏ. Lấy vùng giữa ảnh, trung vị từng kênh.
export function sampleColor(data: Uint8ClampedArray, w: number, h: number): Sample {
  const x0 = Math.floor(w * 0.2), x1 = Math.ceil(w * 0.8), y0 = Math.floor(h * 0.2), y1 = Math.ceil(h * 0.8);
  const rs: number[] = [], gs: number[] = [], bs: number[] = [];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (y * w + x) * 4;
    rs.push(data[i]); gs.push(data[i + 1]); bs.push(data[i + 2]);
  }
  const med = (a: number[]) => { const s = [...a].sort((p, q) => p - q); return s[Math.floor(s.length / 2)]; };
  const mr = med(rs), mg = med(gs), mb = med(bs);
  const lab = rgbToLab(mr, mg, mb);
  // tỉ lệ điểm ảnh lệch hẳn khỏi màu trung vị về sắc độ (bỏ qua độ sáng để ít nhạy với bóng đổ)
  let far = 0;
  for (let k = 0; k < rs.length; k++) {
    const l = rgbToLab(rs[k], gs[k], bs[k]);
    if (Math.hypot(l[1] - lab[1], l[2] - lab[2]) > 18) far++;
  }
  return { lab, patternShare: rs.length ? far / rs.length : 0 };
}

export type Band = 'rat-gan' | 'gan' | 'tham-khao';
export const bandOf = (d: number): Band => (d <= 10 ? 'rat-gan' : d <= 20 ? 'gan' : 'tham-khao');
export const bandLabel: Record<Band, string> = { 'rat-gan': 'Rất gần', gan: 'Gần', 'tham-khao': 'Tham khảo' };

export interface Cand { id: string; type: 'cuon' | 'tam'; swatch: string }
export interface Ranked { id: string; de: number; score: number; toneMiss: boolean }
const TONE_PENALTY = 8;

export function rank(lab: Lab, cands: Cand[], kind: 'cuon' | 'tam' | 'khong-ro', tone: Tone | 'auto'): Ranked[] {
  return cands
    .filter((c) => kind === 'khong-ro' || c.type === kind)
    .map((c) => {
      const cl = hexToLab(c.swatch);
      const de = deltaE(lab, cl);
      const toneMiss = tone !== 'auto' && toneOf(cl[0]) !== tone;
      return { id: c.id, de, score: de + (toneMiss ? TONE_PENALTY : 0), toneMiss };
    })
    .sort((a, b) => a.score - b.score);
}

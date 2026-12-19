// Trải thảm theo mặt bằng: phòng chữ nhật hoặc chữ L, thảm cuộn trơn (cho phép nối dải hẹp) và thảm tấm 50 x 50 cm.
// Cách làm: quét từng dải theo khổ cuộn để biết phần phòng nằm trong dải đó, rồi chọn hướng trải tốn ít nhất.
export type Pt = [number, number];
export interface Shape { kind: 'rect' | 'L'; w: number; h: number; notchW?: number; notchH?: number }

export function polyOf(s: Shape): Pt[] {
  if (s.kind === 'L' && s.notchW && s.notchH && s.notchW < s.w && s.notchH < s.h) {
    // khuyết một góc chữ nhật ở góc trên bên phải
    return [[0, 0], [s.w - s.notchW, 0], [s.w - s.notchW, s.notchH], [s.w, s.notchH], [s.w, s.h], [0, s.h]];
  }
  return [[0, 0], [s.w, 0], [s.w, s.h], [0, s.h]];
}
export const polyArea = (P: Pt[]) => Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const r2 = (n: number) => Math.round(n * 100) / 100;

export interface Piece { L: number; w: number }
/** Các mảnh cần phủ khi trải dải song song trục `axis` ('x' = dải chạy theo chiều ngang). */
export function stripsFor(P: Pt[], axis: 'x' | 'y', rw: number): Piece[] {
  const al = axis === 'x' ? 0 : 1, pe = axis === 'x' ? 1 : 0;
  const m0 = Math.min(...P.map((p) => p[pe])), m1 = Math.max(...P.map((p) => p[pe]));
  const n = Math.max(1, Math.ceil((m1 - m0) / rw - 1e-9)), step = Math.min(0.05, rw / 40), out: Piece[] = [];
  for (let k = 0; k < n; k++) {
    const a = m0 + k * rw, b = Math.min(m1, a + rw), ivs: [number, number][] = [];
    for (let c = a + step / 2; c < b; c += step) {
      const xs: number[] = [];
      for (let i = 0; i < P.length; i++) {
        const A = P[i], B = P[(i + 1) % P.length];
        if ((A[pe] <= c && B[pe] > c) || (B[pe] <= c && A[pe] > c)) xs.push(A[al] + ((c - A[pe]) / (B[pe] - A[pe])) * (B[al] - A[al]));
      }
      xs.sort((u, v) => u - v);
      for (let j = 0; j + 1 < xs.length; j += 2) ivs.push([xs[j], xs[j + 1]]);
    }
    ivs.sort((u, v) => u[0] - v[0]);
    const merged: [number, number][] = [];
    for (const iv of ivs) { const last = merged[merged.length - 1]; if (last && iv[0] <= last[1] + 0.05) last[1] = Math.max(last[1], iv[1]); else merged.push([iv[0], iv[1]]); }
    merged.forEach((m) => { if (m[1] - m[0] > 0.01) out.push({ L: m[1] - m[0], w: b - a }); });
  }
  return out;
}

export type Mode = 'save' | 'neat'; // save: tiết kiệm nhất; neat: ít mối nối, chỉ nối dải thừa hẹp
export interface RollOpts { rw: number; trimCm: number; joinPct: number; mode: Mode }
export interface Item { kind: 'full' | 'join'; cost: number; k?: number }

export function layCost(pcs: Piece[], o: RollOpts): Item[] {
  const t = o.trimCm / 100;
  return pcs.map((q) => {
    const full = r2(q.L + t);
    const canJoin = q.w < o.rw - 1e-9 && (o.mode === 'save' || (o.joinPct > 0 && q.w <= (o.rw * o.joinPct) / 100 + 1e-9));
    if (canJoin) {
      const k = Math.ceil((q.L + t) / o.rw - 1e-9), jc = r2(k * (q.w + t));
      if (jc < full - 1e-9) return { kind: 'join', k, cost: jc };
    }
    return { kind: 'full', cost: full };
  });
}
export const seamsOf = (items: Item[]) => Math.max(0, items.length - 1) + items.filter((i) => i.kind === 'join').reduce((s, j) => s + (j.k ?? 1) - 1, 0);

export interface RollPlan { axis: 'x' | 'y'; metres: number; qty: number; seams: number; pieces: number }
export function planRoll(P: Pt[], o: RollOpts): RollPlan {
  let best: { axis: 'x' | 'y'; items: Item[]; tot: number } | null = null;
  for (const axis of ['x', 'y'] as const) {
    const items = layCost(stripsFor(P, axis, o.rw), o), tot = items.reduce((s, x) => s + x.cost, 0);
    const better = !best
      || (o.mode === 'save' ? (tot < best.tot - 1e-9 || (Math.abs(tot - best.tot) <= 1e-9 && seamsOf(items) < seamsOf(best.items)))
        : (items.length !== best.items.length ? items.length < best.items.length : tot < best.tot - 1e-9));
    if (better) best = { axis, items, tot };
  }
  const b = best!;
  const metres = Math.ceil(b.tot * 10 - 1e-6) / 10;
  return { axis: b.axis, metres, qty: metres * o.rw, seams: seamsOf(b.items), pieces: b.items.length };
}

// ---- thảm tấm ----
function clip(poly: Pt[], axis: 0 | 1, val: number, keepGreater: boolean): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const A = poly[i], B = poly[(i + 1) % poly.length];
    const ina = keepGreater ? A[axis] >= val : A[axis] <= val, inb = keepGreater ? B[axis] >= val : B[axis] <= val;
    if (ina) out.push(A);
    if (ina !== inb) { const t = (val - A[axis]) / (B[axis] - A[axis]); const q: Pt = [0, 0]; q[axis] = val; q[1 - axis] = A[1 - axis] + t * (B[1 - axis] - A[1 - axis]); out.push(q); }
  }
  return out;
}
function cellArea(P: Pt[], x0: number, y0: number, x1: number, y1: number) {
  let q = clip(P, 0, x0, true); if (q.length < 3) return 0;
  q = clip(q, 0, x1, false); if (q.length < 3) return 0;
  q = clip(q, 1, y0, true); if (q.length < 3) return 0;
  q = clip(q, 1, y1, false); if (q.length < 3) return 0;
  return polyArea(q);
}
export interface TilePlan { tiles: number; full: number; big: number; small: number }
export function planTiles(P: Pt[], mode: Mode, wastePct: number): TilePlan {
  const s = 0.5, xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), nx = Math.ceil((Math.max(...xs) - x0) / s - 1e-9), ny = Math.ceil((Math.max(...ys) - y0) / s - 1e-9);
  let full = 0, big = 0, small = 0;
  for (let iy = 0; iy < ny; iy++) for (let ix = 0; ix < nx; ix++) {
    const f = cellArea(P, x0 + ix * s, y0 + iy * s, x0 + (ix + 1) * s, y0 + (iy + 1) * s) / (s * s);
    if (f < 0.005) continue;
    if (f > 0.995) full++; else if (f > 0.5) big++; else small++;
  }
  // tiết kiệm: tận dụng mảnh cắt thừa; gọn: mỗi mảnh cắt dùng một tấm riêng, hai mảnh nhỏ ghép một tấm
  const base = mode === 'save' ? Math.ceil(polyArea(P) * 4 - 1e-9) : full + big + Math.ceil(small / 2);
  return { tiles: Math.ceil(base * (1 + wastePct / 100) - 1e-9), full, big, small };
}

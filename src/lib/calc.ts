// Thuật toán tính thảm. Tách riêng để kiểm thử được (scripts/test-calc.mjs).

export interface Room { name: string; length: number; width: number; count: number }

export interface RollResult {
  netM2: number;
  strips: number;
  stripLength: number;   // m, mỗi dải đã gồm phần dư
  buyLength: number;     // tổng mét dài cần mua
  buyM2: number;         // buyLength * khổ
  wasteM2: number;
  wastePct: number;
  along: 'dài' | 'rộng'; // trải dải dọc theo cạnh nào
}

/**
 * Cuộn: thử trải dải dọc theo cạnh dài và dọc theo cạnh rộng, chọn cách tốn ít mét dài hơn.
 * - strips = ceil(cạnh ngang / khổ)
 * - mỗi dải dài = cạnh dọc + phần dư (allowance, mét)
 * Giả định: mỗi dải cắt từ cuộn nguyên khổ, không ghép phần thừa của dải này cho dải khác.
 */
export function rollForRoom(length: number, width: number, rollWidth: number, allowance: number): RollResult {
  const opt = (along: number, across: number, label: 'dài' | 'rộng'): RollResult => {
    const strips = Math.ceil(across / rollWidth - 1e-9);
    const stripLength = along + allowance;
    const buyLength = strips * stripLength;
    const buyM2 = buyLength * rollWidth;
    const netM2 = length * width;
    return { netM2, strips, stripLength, buyLength, buyM2, wasteM2: buyM2 - netM2, wastePct: ((buyM2 - netM2) / netM2) * 100, along: label };
  };
  const a = opt(length, width, 'dài');
  const b = opt(width, length, 'rộng');
  return b.buyLength < a.buyLength ? b : a;
}

export interface TileResult { netM2: number; baseTiles: number; withSpare: number }
export function tilesForArea(m2: number, spareRatio: number): TileResult {
  const baseTiles = Math.ceil(m2 * 4 - 1e-9);
  return { netM2: m2, baseTiles, withSpare: Math.ceil(baseTiles * (1 + spareRatio) - 1e-9) };
}

export interface Offer { price: number; buyM2: number; ship: number; vatPct: number }
/** Tổng tiền và giá trên mỗi m² THỰC DÙNG (usableM2), để so sánh công bằng giữa các báo giá. */
export function offerCost(o: Offer, usableM2: number) {
  const subtotal = o.price * o.buyM2 + o.ship;
  const total = subtotal * (1 + o.vatPct / 100);
  return { subtotal, total, perUsableM2: usableM2 > 0 ? total / usableM2 : NaN };
}

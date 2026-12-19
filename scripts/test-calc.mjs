import assert from 'node:assert/strict';
import { rollForRoom, tilesForArea, offerCost } from '../src/lib/calc.ts';

// Phòng 5 x 8, cuộn khổ 4, dư 0.1: trải dọc cạnh 8 -> ceil(5/4)=2 dải x 8.1 = 16.2 m; trải dọc cạnh 5 -> ceil(8/4)=2 x 5.1 = 10.2 m -> chọn 10.2
let r = rollForRoom(8, 5, 4, 0.1);
assert.equal(r.strips, 2); assert.ok(Math.abs(r.buyLength - 10.2) < 1e-9); assert.equal(r.along, 'rộng'); assert.ok(Math.abs(r.buyM2 - 40.8) < 1e-9);
// Phòng đúng bằng khổ: 4 x 10, khổ 4 -> 1 dải
r = rollForRoom(10, 4, 4, 0); assert.equal(r.strips, 1); assert.equal(r.buyM2, 40); assert.equal(r.wasteM2, 0);
// Sai số dấu phẩy động: 3.66 x 3.66 không được làm tròn lên thành 2 dải
r = rollForRoom(10, 3.66, 3.66, 0); assert.equal(r.strips, 1);
// Thảm tấm: 12.5 m2 = 50 tấm, dự phòng 5% -> 53
const t = tilesForArea(12.5, 0.05); assert.equal(t.baseTiles, 50); assert.equal(t.withSpare, 53);
// 1 m2 = 4 tấm chính xác
assert.equal(tilesForArea(1, 0).baseTiles, 4); assert.equal(tilesForArea(0.1, 0).baseTiles, 1);
// So sánh báo giá: 100.000 x 50 m2 + 1.000.000 ship, VAT 10% => 6.600.000; dùng 48 m2 => 137.500/m2
const c = offerCost({ price: 100000, buyM2: 50, ship: 1000000, vatPct: 10 }, 48);
assert.ok(Math.abs(c.total - 6600000) < 1e-6); assert.ok(Math.abs(c.perUsableM2 - 137500) < 1e-6);
console.log('calc: tất cả kiểm thử đạt');

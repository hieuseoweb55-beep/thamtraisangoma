import assert from 'node:assert/strict';
import { polyOf, polyArea, planRoll, planTiles } from '../src/lib/floor.ts';
import { estimate } from '../src/lib/ship.ts';
const rect = (w, h) => polyOf({ kind: 'rect', w, h });
// diện tích chữ L: 6x4 khuyết 2x2 = 20
assert.equal(polyArea(polyOf({ kind: 'L', w: 6, h: 4, notchW: 2, notchH: 2 })), 20);
// 4x10 khổ 4: một dải 10 m
let p = planRoll(rect(10, 4), { rw: 4, trimCm: 0, joinPct: 50, mode: 'save' });
assert.equal(p.metres, 10); assert.equal(p.seams, 0);
// 10x5 khổ 4: dải 4 m + dải thừa 1 m nối ngang (3 miếng) -> 13 m dài, 1 mối nối chính + 2 mối trong dải nối
p = planRoll(rect(10, 5), { rw: 4, trimCm: 0, joinPct: 50, mode: 'save' });
assert.equal(p.metres, 13);
// ưu tiên gọn, dải thừa 1 m <= 50% khổ cũng nối được
p = planRoll(rect(10, 5), { rw: 4, trimCm: 0, joinPct: 20, mode: 'neat' });
assert.equal(p.metres, 20); // 20% khổ = 0,8 m < 1 m nên không nối: 2 dải x 10 m
// khổ 3,66 không bị làm tròn lên thành 2 dải do sai số số thực
p = planRoll(rect(10, 3.66), { rw: 3.66, trimCm: 0, joinPct: 0, mode: 'neat' });
assert.equal(p.pieces, 1);
// thảm tấm: 3 x 2 = 24 tấm nguyên
assert.equal(planTiles(rect(3, 2), 'neat', 0).tiles, 24); assert.equal(planTiles(rect(3, 2), 'save', 5).tiles, 26);
// xe: 20 m² Rainbow C -> xe máy; 40 m² -> van; dải 25 m -> tải; 400 m² -> tải
assert.equal(estimate([{ group: 'rainbow-c', m2: 20, width: 4 }], true).vehicle, 'xe-may');
assert.equal(estimate([{ group: 'rainbow-c', m2: 40, width: 4 }], true).vehicle, 'van-500');
// 100 m² khổ 4 = một dải dài 25 m, vượt chiều dài xe van nên cần xe tải
assert.equal(estimate([{ group: 'rainbow-c', m2: 100, width: 4 }], true).vehicle, 'tai-2t');
assert.equal(estimate([{ group: 'rainbow-866', m2: 400, width: 4 }], true).vehicle, 'tai-2t');
assert.equal(estimate([{ group: 'rainbow-c', m2: 20, width: 4 }], false).vehicle, 'tai-2t');
assert.equal(estimate([{ group: 'sapphire', m2: 12, width: 0 }], true).vehicle, 'xe-may');
assert.equal(estimate([], true), null);
// cấp xe máy theo bảng: C 4 m² = M, 10 m² = L, 15 m² = XL, 30 m² = 2XL; 866 15 m² = L
const sz = (g, m2) => estimate([{ group: g, m2, width: 4 }], true).motoSize;
assert.equal(sz('rainbow-c', 4), 'M'); assert.equal(sz('rainbow-c', 10), 'L'); assert.equal(sz('rainbow-c', 15), 'XL'); assert.equal(sz('rainbow-c', 30), '2XL'); assert.equal(sz('rainbow-866', 15), 'L');
// hỗ trợ phí vận chuyển theo diện tích: dưới 20 m² chưa đủ, từ 20 m² đủ
assert.equal(estimate([{ group: 'rainbow-c', m2: 15, width: 4 }], true).supportByArea, false);
assert.equal(estimate([{ group: 'rainbow-c', m2: 20, width: 4 }], true).supportByArea, true);
console.log('floor+ship: tất cả kiểm thử đạt');

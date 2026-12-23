import assert from 'node:assert/strict';
import { buildStock } from '../src/lib/stock.ts';

const catalog = [{ c: 'C201', s: 'c201' }, { c: '866-03', s: '866-03' }, { c: 'DK-01', s: 'dk-01' }];
const out = buildStock([
  ['Mã', 'ĐVT', 'Tồn', 'Loại', 'Khổ'],
  ['25C201-112', 'M2', 1, 'Thảm cuộn', 4],
  ['260710SGC201-4', 'M2', '10,4', 'Thảm cuộn', 4],
  ['25866-03-10', 'M2', 2, 'Thảm cuộn', 4],
  ['SG24C201-9', 'M2', 0, 'Thảm cuộn', 4],
  ['J6-DK01', 'tấm', '1.128,00', 'Thảm tấm', ''],
  ['I3-DK01', 'tấm', 4, 'Thảm tấm', ''],
  ['SG24JZ50-1', 'M2', 5, 'Thảm cuộn', 4],
], catalog);

assert.deepEqual(Object.keys(out).sort(), ['866-03', 'c201', 'dk-01']);
assert.equal(out.c201.m2, 11.4);
assert.deepEqual(out.c201.rolls.map((r) => [r.m2, r.len]), [[10.4, 2.6], [1, 0.25]]);
assert.deepEqual(out['dk-01'], { type: 'tam', sheets: 1132, m2: 283 });
assert.deepEqual(buildStock(null, catalog), {});
console.log('stock: tất cả kiểm thử đạt');

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { searchCodes } from '../src/lib/search.ts';

const items = JSON.parse(readFileSync('src/data/catalog.json', 'utf8'));
const exact = (q) => searchCodes(q, items).exact?.c;
const codes = (q) => searchCodes(q, items).hits.map((x) => x.c);

// Mọi mã gõ đúng, gõ thường bỏ dấu, hoặc thay dấu bằng khoảng trắng đều ra đúng mã đó.
for (const x of items) for (const q of [x.c, x.c.toLowerCase().replace(/[^a-z0-9]/g, ''), ` ${x.c.replace(/[-_]/g, ' ')} `]) assert.equal(exact(q), x.c, q);

for (const [q, c] of [
  ['c 106', 'C106'], ['forest3', 'FOREST-03'], ['Forest 03', 'FOREST-03'], ['dk1', 'DK-01'], ['866-1', '866-01'], ['866 01', '866-01'],
  ['m1980 a2', 'M1980A2'], ['M198OA2', 'M1980A2'], ['CO1', 'C01'], ['C1', 'C1'], ['đk-01', 'DK-01'], ['mã C106', 'C106'], ['thảm forest 03', 'FOREST-03'],
  ['cho hỏi C106 còn không', 'C106'], ['skynet-106a', 'Skynet -106A'],
]) assert.equal(exact(q), c, q);

assert.ok(codes('1980').includes('M1980A2'));
assert.ok(codes('forest').length === 5);
assert.ok(codes('106').includes('C106') && codes('106').includes('Hive-106'));
assert.equal(codes('c10')[0], 'C10');
assert.equal(codes('rainbow').length, items.filter((x) => x.l === 'Rainbow').length);
assert.deepEqual(codes('C106 và C104').sort(), ['C104', 'C106']);

// Gõ nhầm: gợi ý mã gần giống, không tự nhận là đúng mã.
const near = searchCodes('c107', items);
assert.ok(near.near && !near.exact && near.hits.some((x) => x.c === 'C106'));
assert.ok(searchCodes('fỏest 03', items).hits[0].c === 'FOREST-03');
for (const q of ['', '   ', '---', 'zzzzzz']) assert.deepEqual(searchCodes(q, items), { hits: [], near: false }, q);
console.log('search: tất cả kiểm thử đạt');

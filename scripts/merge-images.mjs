// CHỈ chạy khi đã được Goma cho phép dùng ảnh. Gộp link ảnh từ src/data/goma-images.json vào products.json,
// rồi đặt "showProductImages": true trong site.config.json.
import { readFileSync, writeFileSync } from 'node:fs';
const prods = JSON.parse(readFileSync('src/data/products.json', 'utf8'));
const imgs = JSON.parse(readFileSync('src/data/goma-images.json', 'utf8'));
for (const p of prods) p.images = imgs[p.id] ?? [];
writeFileSync('src/data/products.json', JSON.stringify(prods, null, 1));
console.log('Đã gộp ảnh cho', prods.filter((p) => p.images.length).length, 'mã');

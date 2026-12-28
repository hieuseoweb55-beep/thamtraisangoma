// In riêng khóa (không xuống dòng) để BAT-DAU.bat đưa vào clipboard. Không hiện khóa ra màn hình.
import fs from 'node:fs';
const s = fs.readFileSync(new URL('./cau-hinh.txt', import.meta.url), 'utf8');
process.stdout.write(/^ZALO_GATEWAY_KEY=(\S+)/m.exec(s)?.[1] ?? '');

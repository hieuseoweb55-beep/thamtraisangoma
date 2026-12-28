// Tạo cau-hinh.txt với khóa ngẫu nhiên. Chạy lại nhiều lần không làm đổi khóa đã có.
import fs from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const f = fileURLToPath(new URL('./cau-hinh.txt', import.meta.url));
if (!fs.existsSync(f)) fs.writeFileSync(f, `SITE_URL=https://easycarpet.io.vn\r\nZALO_GATEWAY_KEY=${randomBytes(24).toString('hex')}\r\nHUMAN_PAUSE_MIN=30\r\n`, { mode: 0o600 });
console.log('Da co file cau-hinh.txt. Khoa nam o dong ZALO_GATEWAY_KEY, phan sau dau bang.');

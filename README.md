# Easy Carpet (bản làm lại, chưa đăng)

Trang cẩm nang và công cụ về thảm trải sàn. Bán hàng chỉ là phần phụ: danh mục mã thảm trơn và form xin báo giá.
Đây là bản sao độc lập, KHÔNG đè lên site `thamtraisangoma.io.vn` đang chạy.

## Cấu trúc
- `/` trang chủ, `/cong-cu/*` 4 công cụ, `/tin-tuc/*` 6 bài, `/san-pham` mã thảm, `/bao-gia` form, `/hoi-dap`
- `site.config.json`: tên, tên miền, số điện thoại, Zalo, email, ngưỡng đơn lớn. Sửa ở đây, không phải sửa code.
- `src/data/articles.ts`: nội dung bài viết. `src/data/faq.ts`: hỏi đáp. `src/data/groups.ts`: mô tả 4 dòng thảm.
- `src/data/products.json`: 31 mã thảm trơn (Rainbow C, 866, PT, Sapphire). Không có giá, không có tồn kho.
- `src/data/pricing.ts`: giá hiển thị công khai (đang để trống). KHÔNG ghi giá đại lý hay giá sàn vào đây.
- `src/lib/calc.ts`: thuật toán tính cuộn, tấm, so sánh báo giá (có kiểm thử).
- `worker/index.ts`: nhận form, gửi Telegram. Token nằm trong secret, không nằm trong JS của trang.

## Chạy thử ở máy
    npm install
    npm run dev            # trang chạy ở http://localhost:3000 (form báo giá cần Worker, xem dưới)
    npm run lint           # kiểm tra kiểu
    npm run test:worker && node --experimental-strip-types scripts/test-calc.mjs

## Đăng lên Cloudflare (khuyến nghị: nối GitHub, Cloudflare tự build)
1. Tạo repo GitHub RIÊNG TƯ, đẩy thư mục này lên.
2. Cloudflare > Workers & Pages > Create > Import a repository. Build command `npm run build`, deploy command `npx wrangler deploy`.
3. Đặt secret: `npx wrangler secret put TELEGRAM_BOT_TOKEN` và `TELEGRAM_CHAT_ID` (tạo bot MỚI ở @BotFather, đừng dùng lại token cũ).
4. Trong `site.config.json` đổi `siteUrl` thành tên miền thật, trong `wrangler.jsonc` điền `ALLOWED_ORIGIN` (ví dụ https://ten-mien.vn).
5. Gắn tên miền ở tab Domains của Worker.
`wrangler.jsonc` đã bật chế độ SPA (route như /tin-tuc/... tải lại không lỗi) và chỉ cho Worker chạy với /api/*.

## Còn thiếu / cần Hiếu quyết trước khi đăng
- Tên miền (tên thương hiệu đã chốt: Easy Carpet; siteUrl vẫn đang là example.com, đổi trong site.config.json).
- Số điện thoại / Zalo / email (đang trống, nút liên hệ tự ẩn).
- Ảnh sản phẩm: đang TẮT, dùng ô màu tham khảo. Chỉ bật khi Goma cho phép: `node scripts/merge-images.mjs` rồi đặt `showProductImages: true`.
- Giá công khai (pricing.ts), hóa đơn, đặt cọc, thời gian giao: chưa hứa gì trên site.
- Đọc lại 6 bài kiến thức bằng con mắt của người trong nghề và sửa chỗ nào chưa đúng thực tế. Bài chỉ nêu kiến thức chung, không ghi giá thị trường.
- Rate limit cho /api/quote: hiện có chặn kích thước, ô bẫy bot, kiểm tra Origin. Nếu bị spam thì thêm Cloudflare Rate Limiting.

## Cập nhật: trang Tin tức và dữ liệu cho AI đọc

- `/tin-tuc`: danh sách bài theo danh mục, mới nhất trước. Mỗi bài có ngày đăng, ngày cập nhật và mục "Cơ sở nội dung" (trong `src/data/articles.ts`).
- Khi `npm run build`, hệ thống tự sinh: `sitemap.xml`, `robots.txt`, `llms.txt`, `feed.xml`, bản Markdown từng bài (`/tin-tuc/<slug>.md`) và HTML dựng sẵn có JSON-LD cho `/tin-tuc` và từng bài (`scripts/gen-public.mjs`, `scripts/prerender.mjs`).
- Cần Node từ 22.6 trở lên (đọc trực tiếp file .ts). Cloudflare Git build: đặt biến môi trường `NODE_VERSION=22` nếu build báo lỗi.
- **Việc bắt buộc trước khi đăng:** đổi `siteUrl` trong `site.config.json` sang tên miền thật, vì sitemap, canonical, llms.txt và RSS đều lấy từ đó.
- Thêm bài mới: thêm một mục vào `articles` trong `src/data/articles.ts`, build lại là các file trên tự cập nhật.

## Hai công cụ mới

- `/cong-cu/tho-tham`: đọc `src/data/installers.json` (đang rỗng). Chỉ hiện người có `"consent": true`. Mẫu dữ liệu ở `installers.example.json`. Chỉ đăng khi thợ đã đồng ý.
- `/cong-cu/vat-tu`: đọc `src/data/supplies.json`, nội dung chung, không hãng, không giá, link tìm Shopee/Lazada theo từ khóa.

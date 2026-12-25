# Cổng Zalo Easy Carpet (zca-js)

Thư viện zca-js không chính thức: dùng có thể bị Zalo khóa số. Chạy trên máy công ty (bật 24/7), không chạy trên Cloudflare.

## Cài một lần
1. Trên Cloudflare Worker thêm Secret `ZALO_GATEWAY_KEY` (chuỗi ngẫu nhiên từ 24 ký tự trở lên). Deploy lại.
2. Trên máy công ty (cần Node 20 trở lên): `cd zalo-gateway`, `npm install`.
3. Đặt biến môi trường (PowerShell): `$env:SITE_URL="https://ten-mien-cua-anh"`, `$env:ZALO_GATEWAY_KEY="<cùng giá trị ở Cloudflare>"`.
4. `npm run login`: mở `qr.png`, quét bằng Zalo trên điện thoại có số 0995858122. Phiên lưu ở `zalo-session.json` (không đưa lên git, không gửi cho ai).
5. `npm start`. Muốn chạy nền và tự bật lại: dùng pm2 (`npm i -g pm2`, `pm2 start index.mjs --name zalo`, `pm2 save`).

## Cách hoạt động
- Chỉ trả lời chat riêng, chữ thuần. Ảnh, sticker, file và nhóm bị bỏ qua để anh xử lý.
- Anh nhắn tay vào một cuộc trò chuyện thì AI nghỉ 30 phút ở cuộc đó (`HUMAN_PAUSE_MIN` để đổi).
- Mỗi khách tối đa 6 tin mỗi phút; Worker còn giới hạn 40 tin mỗi giờ mỗi khách.
- Lịch sử hội thoại hiện ở `/admin`, kênh `zalo`. Đơn AI tạo vẫn báo Telegram như kênh web.
- Không mở Zalo Web trên trình duyệt cùng lúc, vì listener sẽ tự dừng. Dùng Zalo trên điện thoại thì không sao.

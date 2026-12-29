# Cổng Zalo Easy Carpet (zca-js)

Thư viện zca-js không chính thức: dùng có thể bị Zalo khóa số. Chạy trên máy Windows bật 24/7, không chạy trên Cloudflare.

## Cài một lần
Cách nhanh: bấm đúp `BAT-DAU.bat`, làm theo chữ trên màn hình. Hoặc từng bước:
1. Cài Node.js bản LTS (từ 20 trở lên) tại https://nodejs.org.
2. Bấm đúp `1-cai-dat.bat`. File `cau-hinh.txt` mở ra, chép phần sau dấu bằng ở dòng `ZALO_GATEWAY_KEY`.
3. Cloudflare > Workers & Pages > Worker của web > Settings > Variables and Secrets > Add: Type `Secret`, tên `ZALO_GATEWAY_KEY`, dán khóa, bấm Deploy.
4. Bấm đúp `2-dang-nhap.bat`, quét QR bằng Zalo của số 0995858122, bấm xác nhận trên điện thoại.
5. Bấm đúp `3-chay.bat` và để cửa sổ mở. Muốn tự chạy khi mở máy: bấm đúp `4-tu-chay-khi-mo-may.bat` (đặt một lần, đồng thời mở cổng luôn). Chỉ một cổng chạy được trên máy, mở trùng thì cửa sổ sau tự báo và dừng.

`cau-hinh.txt` và `zalo-session.json` là bí mật: ai có `zalo-session.json` là vào được Zalo của số này.

## Cách hoạt động
- Chỉ trả lời chat riêng, tin chữ. Khách gửi ảnh, sticker, file, hoặc nhắn trong nhóm thì cổng bỏ qua để anh xử lý.
- AI giới thiệu mã nào thì cổng gửi ảnh mẫu của mã đó (tối đa 3 ảnh, có ghi mã). Ảnh hỏng thì gửi link thay.
- `index.mjs` được cập nhật thì cổng tự khởi động lại với bản mới.
- Anh nhắn tay vào một cuộc trò chuyện thì AI nghỉ 10 phút ở cuộc đó, tính từ tin nhắn tay cuối cùng (đổi số ở dòng `HUMAN_PAUSE_MIN` trong `cau-hinh.txt` rồi mở lại cổng).
- Mỗi khách tối đa 6 tin mỗi phút; Worker còn giới hạn 40 tin mỗi giờ mỗi khách.
- Lịch sử hội thoại hiện ở `/admin`, kênh `zalo`. Đơn AI tạo vẫn báo Telegram như kênh web.
- Không mở chat.zalo.me của số này trên trình duyệt, vì cổng sẽ bị ngắt. Dùng Zalo trên điện thoại thì không sao.

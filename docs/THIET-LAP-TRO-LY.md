# Thiết lập trợ lý AI (Worker `/api/agent`)

Mọi giá trị dưới đây là **secret**, đặt trong Cloudflare: Workers & Pages > dai-ly-tham-tron / thamtraisangoma > Settings > Variables and Secrets > Add (loại Secret). KHÔNG ghi vào code hay repo (repo công khai).

| Tên | Nội dung | Bắt buộc |
| --- | --- | --- |
| `PRICES_JSON` | Bảng giá bán của Easy Carpet, một dòng JSON, dạng `{"bac":{...},"one":{...}}` (file gửi riêng) | Có, thiếu thì trợ lý không báo giá |
| `GAS_SHIP_URL` | Link GAS Ahamove (`GAS_API_URL` trong Ông Goma) | Có nếu muốn check xe và phí |
| `GAS_STOCK_URL` | Link GAS tồn kho (`GAS_URL`) | Có nếu muốn tra tồn |
| `GAS_IMG_URL` | Link GAS ảnh (`GAS_IMG_URL`) | Có nếu muốn gửi ảnh mã |
| `GOMA_AI_PROXY` + `GOMA_AI_TOKEN` | Proxy Gemini qua GAS đang dùng trong Ông Goma, và token của nó | Một trong ba: proxy, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY` |
| `GEMINI_API_KEY` | Key Gemini riêng (thay cho proxy) | |
| `ANTHROPIC_API_KEY` | Key Claude (dùng khi không có hai mục trên, hoặc `AGENT_PROVIDER=claude`) | |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Nhận liên hệ khách để lại | Có nếu muốn nhận liên hệ |

Biến thường (không bí mật): `AGENT_PROVIDER` = `gemini` hoặc `claude`; `GEMINI_MODEL` (mặc định `gemini-3.6-flash`); `CHAT_MODEL` (Claude); `ALLOWED_ORIGIN` = `https://thamtraisangoma.io.vn`.

## Quy tắc đã cài trong code
- Giá chỉ là giá bán đại lý. Trợ lý không có đường nào đọc giá tổng kho: cột "giá tiền" của sheet ảnh không được đọc, chữ có số kiểu giá bị cắt.
- Tồn kho chỉ trả "còn hàng / đủ / không đủ / hết", không trả số.
- Ship: chỉ trả số khách bù, số km, loại xe. Không trả mức hỗ trợ hay tổng cước.
- Giới hạn: 30 lượt hỏi mỗi giờ mỗi IP, tối đa 5 vòng gọi công cụ mỗi câu, lịch sử 12 tin.

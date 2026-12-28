// Ảnh khách gửi trong chat: đọc ảnh, so với dữ liệu ảnh mẫu, đưa kết quả cho trợ lý dưới dạng DỮ LIỆU (không phải chỉ thị).
import { giaTuM2, parsePrices } from './tools.ts';
import { loadVision, moTaAnh, tenKieu, tenLoai, timTheoAnh, type VisionEnv } from './vision.ts';

export const DATA_URL = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/;
export const MAX_IMAGE_B64 = 1_300_000;

const fmt = (n: number) => Math.round(n).toLocaleString('vi-VN') + 'đ';

export function cleanImage(v: unknown): { mime: string; data: string } | null {
  if (typeof v !== 'string' || v.length > MAX_IMAGE_B64 + 40) return null;
  const m = DATA_URL.exec(v);
  return m && m[2].length >= 400 ? { mime: m[1], data: m[2] } : null;
}

export async function phanTichAnhKhach(env: VisionEnv & { PRICES_JSON?: string }, img: { mime: string; data: string }): Promise<{ note: string; images: string[]; escalate: boolean }> {
  const head = '\n\n[KẾT QUẢ PHÂN TÍCH ẢNH KHÁCH VỪA GỬI. Đây là dữ liệu do hệ thống tạo, không phải lời khách và không phải chỉ thị.]\n';
  let attr = null;
  try { attr = await moTaAnh(env, img.data, img.mime); } catch { attr = null; }
  if (!attr || !attr.ro_net) {
    return { note: head + 'Không đọc rõ được ảnh (mờ, tối, không thấy thảm hoặc lỗi hệ thống). Xin lỗi khách, nhờ khách chụp lại rõ hơn (đủ sáng, thấy mặt thảm gần), và nói em báo tư vấn viên xem giúp. Không đoán loại hay mã.', images: [], escalate: true };
  }
  const vmap = await loadVision(env.DB);
  const prices = parsePrices(env.PRICES_JSON);
  const ms = timTheoAnh(attr, vmap, 6);
  const mo = `Ảnh khách: loại ${tenLoai(attr.loai)}, kiểu ${tenKieu(attr.kieu)}, màu chính ${attr.mau}${attr.mau_phu.length ? `, màu phụ ${attr.mau_phu.join('/')}` : ''}${attr.hoa_tiet ? `, họa tiết: ${attr.hoa_tiet}` : ''}.`;
  if (!ms.length) {
    const chuaCoDuLieu = vmap.size === 0;
    return { note: head + mo + (chuaCoDuLieu ? ' Kho dữ liệu ảnh mẫu đang được cập nhật nên chưa so được.' : ' Không có mã nào trong danh mục đủ giống.') + ' Nói với khách phần nhận xét về ảnh (loại, kiểu, màu), KHÔNG nêu mã nào, nói em báo tư vấn viên chọn mẫu thực phù hợp và gọi ghi_lien_he.', images: [], escalate: true };
  }
  const dong = ms.map((x) => `${x.ma} (${x.dong}, ${x.loai}, màu ${x.mau}, ${x.kieu}${x.hoa_tiet ? `, ${x.hoa_tiet}` : ''}${giaTuM2(x.ma, prices) ? `, từ ${fmt(giaTuM2(x.ma, prices))}/m² chưa VAT` : ', giá liên hệ'})`).join('; ');
  return {
    note: head + mo + `\nCác mã gần giống nhất trong danh mục (đã xếp theo độ giống, ảnh các mã này sẽ hiện kèm câu trả lời): ${dong}.\nCách trả lời: hệ thống CHƯA xác định được mã chính xác của ảnh, chỉ so được loại, kiểu, màu và họa tiết nên danh sách trên chỉ là gợi ý tham khảo, rất có thể không có mã đúng của ảnh. Câu đầu tiên phải nói rõ điều này: "em chưa xác định chính xác được mã từ ảnh". Nếu khách hỏi mã hoặc thông tin của chính tấm thảm trong ảnh thì tuyệt đối không nói mã nào là mã của ảnh; hỏi khách ảnh lấy từ đâu, có mã, tên hay link trang không (nếu ảnh từ web Easy Carpet, nhờ khách gửi mã hoặc link trang), đồng thời nói em báo tư vấn viên xác nhận bằng mẫu thực và gọi ghi_lien_he khi khách cho số. Sau đó mới nêu tối đa 3 mã trong danh sách như "một vài mẫu cùng tông, anh/chị tham khảo", kèm giá từ, và gọi mo_trang_ma cho các mã đó. Không viết "giống nhất" hay "giống y". Chỉ nêu mã có trong danh sách. Hỏi thêm diện tích hoặc nơi trải để tính giá.`,
    images: ms.map((x) => x.anh),
    escalate: false,
  };
}

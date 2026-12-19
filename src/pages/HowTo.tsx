import { Link } from 'react-router-dom';
import { useSeo } from '../lib/seo';
import { faq } from '../data/faq';

export default function HowTo() {
  useSeo('Hỏi đáp và cách đặt hàng', 'Hướng dẫn chọn mã thảm, tính số m², gửi yêu cầu báo giá thảm trơn trải sàn.', '/hoi-dap');
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">Hỏi đáp và cách đặt hàng</h1>
      <ol className="mt-6 list-decimal space-y-3 pl-5 text-stone-700">
        <li>Vào <Link className="text-brand underline" to="/san-pham">Danh mục</Link>, chọn mã thảm và thêm vào danh sách báo giá.</li>
        <li>Đo mặt bằng: lấy chiều dài nhân chiều rộng của từng khu vực, cộng lại. Mặt bằng nhiều góc cạnh thì ghi chú để chúng tôi tính hao hụt.</li>
        <li>Nhập số m² cho từng mã trong <Link className="text-brand underline" to="/bao-gia">danh sách báo giá</Link>, điền tên, số điện thoại, khu vực giao rồi gửi.</li>
        <li>Chúng tôi liên hệ lại, xác nhận mã, khổ, số lượng, đơn giá, phí giao và điều khoản. Bạn đồng ý rồi mới tiến hành đặt hàng.</li>
      </ol>
      <h2 className="mt-12 text-2xl font-bold">Câu hỏi thường gặp</h2>
      <div className="mt-4 space-y-5">
        {faq.map((f) => (
          <div key={f.q}>
            <h3 className="font-semibold">{f.q}</h3>
            <p className="mt-1 text-sm text-stone-600">{f.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

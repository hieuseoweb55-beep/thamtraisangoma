import { Link } from 'react-router-dom';
import { site, phoneHref, telegramHref, zaloHref } from '../config/site';

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-stone-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 text-sm text-stone-600 sm:flex-row sm:justify-between">
        <div>
          <p className="font-semibold text-stone-900">{site.brandName}</p>
          <p className="mt-1 max-w-xs font-medium text-stone-700">{site.slogan}</p>
          <p className="mt-1 max-w-xs">{site.tagline}</p>
        </div>
        <nav aria-label="Các mục chính" className="space-y-1">
          {[['/mau-tham', 'Tất cả mã thảm'], ['/san-pham', 'Thảm trơn'], ['/tin-tuc', 'Tin tức và kiến thức'], ['/cong-cu', 'Công cụ tính toán'], ['/hoi-dap', 'Hỏi đáp và cách đặt hàng']].map(([to, label]) => <p key={to}><Link className="hover:text-brand" to={to}>{label}</Link></p>)}
        </nav>
        <div className="space-y-1 pr-16 sm:pr-0">
          {site.phone && <p>Điện thoại: <a className="text-brand" href={phoneHref}>{site.phone}</a></p>}
          {zaloHref && <p>Zalo: <a className="text-brand" href={zaloHref} target="_blank" rel="noopener noreferrer">{site.phone}</a></p>}
          {telegramHref && <p>Telegram: <a className="text-brand" href={telegramHref} target="_blank" rel="noopener noreferrer">{site.phone}</a></p>}
          {site.address && <p>Địa chỉ liên hệ: {site.address} (xem mẫu vui lòng hẹn trước)</p>}
          {site.email && <p>Email: <a className="text-brand" href={`mailto:${site.email}`}>{site.email}</a></p>}
          <p>
            <Link className="text-brand" to="/bao-gia">Gửi yêu cầu báo giá</Link>
          </p>
        </div>
      </div>
      <p className="mx-auto max-w-6xl px-4 pb-6 text-xs text-stone-500">
        Minh bạch: đây là trang chia sẻ kiến thức và công cụ về thảm trải sàn. Chúng tôi cũng bán thảm trơn, phần danh mục mã thảm và báo giá là hàng của người bán.
      </p>
      <p className="border-t border-stone-100 py-4 text-center text-xs text-stone-400">
        © {new Date().getFullYear()} {site.brandName}. Màu trên màn hình chỉ mang tính tham khảo.
      </p>
    </footer>
  );
}

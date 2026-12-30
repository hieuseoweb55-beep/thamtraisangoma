import { Link } from 'react-router-dom';
import { useSeo } from '../lib/seo';

export default function NotFound() {
  useSeo('Không tìm thấy trang', 'Trang bạn tìm không tồn tại.', '/', undefined, true);
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-bold">Không tìm thấy trang</h1>
      <Link to="/" className="mt-6 inline-block text-brand underline">Về trang chủ</Link>
    </div>
  );
}

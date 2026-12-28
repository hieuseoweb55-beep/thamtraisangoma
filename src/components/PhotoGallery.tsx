import { useState } from 'react';
import { ROOM_PHOTOS } from '../data/roomPhotos';

/** Ảnh thật của mã: một ảnh lớn và hàng ảnh nhỏ bấm để đổi. Trang gọi cần đặt key theo mã để về ảnh đầu khi đổi mã. */
export function PhotoGallery({ imgs, alt }: { imgs: string[]; alt: string }) {
  const [pic, setPic] = useState(0);
  return (
    <>
      <div className="aspect-square md:aspect-[16/9] overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
        {imgs[pic] && (
          <img key={imgs[pic]} src={imgs[pic]} alt={alt} referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
        )}
      </div>
      {imgs.length > 1 && (
        <div className="mt-3 grid grid-cols-5 gap-2">
          {imgs.map((u, i) => (
            <button key={u} onClick={() => setPic(i)} aria-label={`Ảnh ${i + 1}`} className={`aspect-square overflow-hidden rounded-lg border-2 bg-stone-100 ${i === pic ? 'border-brand' : 'border-stone-200'}`}>
              <img src={u} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
            </button>
          ))}
        </div>
      )}
    </>
  );
}

/** Ảnh phối cảnh do AI tạo, luôn tách khỏi ảnh thật và có ghi chú. Trên điện thoại (order-4) nằm sau giá và ô tính m². */
export function RoomGallery({ slug, code }: { slug: string; code: string }) {
  const rooms = (ROOM_PHOTOS[slug] ?? []).map((f) => `/anh/phong/g/${f}`);
  if (!rooms.length) return null;
  return (
    <div className="order-4">
      <h2 className="text-sm font-semibold text-stone-700">Thảm {code} khi trải trong không gian</h2>
      <div className={`mt-2 grid gap-2 ${rooms.length > 3 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
        {rooms.map((u, i) => (
          <a key={u} href={u} target="_blank" rel="noreferrer" aria-label={`Ảnh không gian ${i + 1}`} className="aspect-square overflow-hidden rounded-lg border border-stone-200 bg-stone-100">
            <img src={u} alt={`Thảm ${code} trải trong không gian, ảnh minh họa`} loading="lazy" className="h-full w-full object-cover" />
          </a>
        ))}
      </div>
      <p className="mt-2 text-xs text-stone-500">Ảnh phối cảnh do AI tạo, chỉ mang tính tham khảo; màu và vân thực tế có thể chênh nhẹ, vui lòng xem mẫu thật.</p>
    </div>
  );
}

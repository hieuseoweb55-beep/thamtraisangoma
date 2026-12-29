import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode, SyntheticEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react';
import { ROOM_PHOTOS } from '../data/roomPhotos';

interface Photo { src: string; ai: boolean }
interface PhotoSetValue { imgs: string[]; rooms: string[]; alt: string; code: string; open: (i: number) => void }

const Ctx = createContext<PhotoSetValue | null>(null);
const usePhotoSet = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error('PhotoGallery và RoomGallery phải nằm trong PhotoSet');
  return v;
};
const hide = (e: SyntheticEvent<HTMLImageElement>) => { e.currentTarget.style.visibility = 'hidden'; };
const roomAlt = (code: string) => `Thảm ${code} trải trong không gian, ảnh phối cảnh do AI tạo`;

/**
 * Gộp ảnh sản phẩm (đứng trước) và ảnh phối cảnh AI của một mã thành một bộ, xem trong khung ngay trên trang.
 * Khung mở bằng một bước lịch sử cùng địa chỉ, nên nút Back của máy đóng khung chứ không rời trang.
 */
export function PhotoSet({ slug, code, imgs, alt, children }: { slug: string; code: string; imgs: string[]; alt: string; children: ReactNode }) {
  const nav = useNavigate();
  const loc = useLocation();
  const rooms = useMemo(() => (ROOM_PHOTOS[slug] ?? []).map((f) => `/anh/phong/g/${f}`), [slug]);
  const photos: Photo[] = [...imgs.map((src) => ({ src, ai: false })), ...rooms.map((src) => ({ src, ai: true }))];
  const at = (loc.state as { anh?: number } | null)?.anh;
  const open = (i: number) => nav({ pathname: loc.pathname, search: loc.search, hash: loc.hash }, { state: { anh: i } });
  return (
    <Ctx.Provider value={{ imgs, rooms, alt, code, open }}>
      {children}
      {typeof at === 'number' && photos[at] && <Viewer key={loc.key} photos={photos} start={at} alt={alt} code={code} onClose={() => nav(-1)} />}
    </Ctx.Provider>
  );
}

function Viewer({ photos, start, alt, code, onClose }: { photos: Photo[]; start: number; alt: string; code: string; onClose: () => void }) {
  const [cur, setCur] = useState(start);
  const dlg = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const many = photos.length > 1;

  useLayoutEffect(() => {
    const d = dlg.current!;
    d.showModal();
    track.current!.scrollLeft = start * track.current!.clientWidth;
    const root = document.documentElement;
    const old = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => { root.style.overflow = old; d.close(); };
  }, [start]);

  // Giữ ảnh nhỏ đang xem nằm giữa hàng.
  useEffect(() => {
    const s = strip.current;
    const b = s?.children[cur] as HTMLElement | undefined;
    if (s && b) s.scrollTo({ left: b.offsetLeft - (s.clientWidth - b.clientWidth) / 2, behavior: 'smooth' });
  }, [cur]);

  // Chỉ lùi lịch sử một lần, bấm đóng hai lần liền cũng không rời trang.
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    onClose();
  };
  // Đổi ảnh tức thì để bấm nhanh liên tiếp không bị sót tấm; vuốt tay thì vẫn trượt mượt.
  const go = (i: number) => {
    const t = track.current!;
    t.scrollLeft = ((i + photos.length) % photos.length) * t.clientWidth;
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    go(cur + (e.key === 'ArrowRight' ? 1 : -1));
  };
  const arrow = 'absolute top-1/2 hidden -translate-y-1/2 rounded-full bg-black/60 p-3 text-white hover:bg-black/80 sm:block';

  return (
    <dialog
      ref={dlg}
      aria-label={`Bộ ảnh thảm ${code}`}
      onCancel={(e) => { e.preventDefault(); close(); }}
      onClose={() => { if (dlg.current && !dlg.current.open) close(); }}
      onKeyDown={onKey}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-stone-950 p-0 text-white"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-3 px-4 py-2">
          <p className="font-semibold">Thảm {code} <span aria-live="polite" className="ml-2 font-normal text-white/70">{cur + 1}/{photos.length}</span></p>
          <button onClick={close} aria-label="Đóng bộ ảnh" className="-mr-2 inline-flex items-center gap-1 rounded-lg px-3 py-2.5 font-semibold hover:bg-white/10"><X className="h-6 w-6" /> Đóng</button>
        </div>
        <div className="relative min-h-0 flex-1">
          <div
            ref={track}
            onScroll={(e) => setCur(Math.min(photos.length - 1, Math.max(0, Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))))}
            className="flex h-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-contain [scrollbar-width:none]"
          >
            {photos.map((p, i) => (
              <div key={p.src} aria-hidden={i !== cur} className="h-full w-full shrink-0 snap-center snap-always">
                <img src={p.src} alt={p.ai ? roomAlt(code) : alt} loading={Math.abs(i - cur) <= 1 ? 'eager' : 'lazy'} referrerPolicy="no-referrer" className="h-full w-full object-contain" onError={hide} />
              </div>
            ))}
          </div>
          {many && <button onClick={() => go(cur - 1)} aria-label="Ảnh trước" className={`${arrow} left-3`}><ChevronLeft className="h-7 w-7" /></button>}
          {many && <button onClick={() => go(cur + 1)} aria-label="Ảnh sau" className={`${arrow} right-3`}><ChevronRight className="h-7 w-7" /></button>}
        </div>
        <p className="flex min-h-12 items-center justify-center px-4 py-1.5 text-center text-sm">
          {photos[cur].ai
            ? <span><b className="mr-1.5 rounded bg-amber-400 px-1.5 py-0.5 text-xs text-stone-950">AI</b>Ảnh phối cảnh do AI tạo, màu và vân thực tế có thể chênh nhẹ.</span>
            : <span>Ảnh sản phẩm</span>}
        </p>
        {many && (
          <div ref={strip} className="relative flex gap-2 overflow-x-auto px-4 pb-4 pt-1 [scrollbar-width:none]">
            {photos.map((p, i) => (
              <button key={p.src} onClick={() => go(i)} aria-label={`${p.ai ? 'Ảnh phối cảnh AI' : 'Ảnh sản phẩm'}, ảnh ${i + 1}`} aria-current={i === cur} className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 bg-stone-800 first:ml-auto last:mr-auto ${i === cur ? 'border-white' : 'border-transparent opacity-60'}`}>
                <img src={p.src} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={hide} />
                {p.ai && <span className="absolute bottom-0 right-0 rounded-tl bg-amber-400 px-1 text-[10px] font-bold text-stone-950">AI</span>}
              </button>
            ))}
          </div>
        )}
      </div>
    </dialog>
  );
}

/** Ảnh sản phẩm của mã: một ảnh lớn (bấm để mở bộ ảnh) và hàng ảnh nhỏ bấm để đổi. Trang gọi cần đặt key theo mã để về ảnh đầu khi đổi mã. */
export function PhotoGallery() {
  const { imgs, rooms, alt, open } = usePhotoSet();
  const [pic, setPic] = useState(0);
  const total = imgs.length + rooms.length;
  return (
    <>
      <div className="relative aspect-square md:aspect-[16/9] overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
        {imgs[pic] && (
          <button onClick={() => open(pic)} aria-label={`Xem ảnh lớn, bộ ${total} ảnh`} className="block h-full w-full cursor-zoom-in">
            <img key={imgs[pic]} src={imgs[pic]} alt={alt} referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={hide} />
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 text-sm font-semibold text-white"><Images className="h-4 w-4" /> {total > 1 ? `Xem ${total} ảnh` : 'Xem ảnh lớn'}</span>
          </button>
        )}
      </div>
      {imgs.length > 1 && (
        <div className="mt-3 grid grid-cols-5 gap-2">
          {imgs.map((u, i) => (
            <button key={u} onClick={() => setPic(i)} aria-label={`Ảnh ${i + 1}`} className={`aspect-square overflow-hidden rounded-lg border-2 bg-stone-100 ${i === pic ? 'border-brand' : 'border-stone-200'}`}>
              <img src={u} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={hide} />
            </button>
          ))}
        </div>
      )}
    </>
  );
}

/** Ảnh phối cảnh do AI tạo, luôn có ghi chú. Trên điện thoại (order-4) nằm sau giá và ô tính m². */
export function RoomGallery() {
  const { imgs, rooms, code, open } = usePhotoSet();
  if (!rooms.length) return null;
  return (
    <div className="order-4">
      <h2 className="text-sm font-semibold text-stone-700">Thảm {code} khi trải trong không gian</h2>
      <div className={`mt-2 grid gap-2 ${rooms.length > 3 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
        {rooms.map((u, i) => (
          <button key={u} onClick={() => open(imgs.length + i)} aria-label={`Xem ảnh không gian ${i + 1}`} className="aspect-square cursor-zoom-in overflow-hidden rounded-lg border border-stone-200 bg-stone-100">
            <img src={u} alt={roomAlt(code)} loading="lazy" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-stone-500">Ảnh phối cảnh do AI tạo, chỉ mang tính tham khảo; màu và vân thực tế có thể chênh nhẹ, vui lòng xem mẫu thật.</p>
    </div>
  );
}

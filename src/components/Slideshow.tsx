import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { photoOf } from '../lib/photos';
import { picksFromLines } from '../lib/pattern';
import { HeroArt, RollVsTile } from './Illus';

interface Slide {
  tag: string;
  title: string;
  text: string;
  cta: string;
  to: string;
  spec?: [string, number][];
  ids?: string[];
  bg: string;
  rooms?: { src: string; alt: string }[];
}

// Thứ tự: hoa văn, sang trọng đứng đầu để tạo ấn tượng đầu; thảm trơn và thi công đứng sau.
const slides: Slide[] = [
  { tag: 'Thảm hoa văn', title: 'Không gian sang trọng bắt đầu từ tấm thảm hoa văn', text: 'Thảm hoa văn cho phòng khách, khách sạn, nhà hàng, văn phòng. Xem hàng trăm mã, chọn đúng phong cách cho không gian của bạn.', cta: 'Xem thảm hoa văn', to: '/mau-tham', spec: [['Shining', 2], ['Wilton', 1], ['Imperial', 1], ['Boulevard', 1], ['Art Rug', 1]], bg: 'from-stone-950 to-amber-950' },
  { tag: 'Thảm cuộn hoa văn', title: 'Thảm cuộn hoa văn: trải liền, sang và gọn', text: 'Manila, Wilton, Diamond, SKY, ThaiSilk. Trải liền một khối cho sảnh, hành lang, phòng họp, phòng khách sạn.', cta: 'Xem thảm cuộn', to: '/mau-tham?loai=cuon', spec: [['Manila', 2], ['Diamond', 1], ['SKY', 1], ['ThaiSilk', 1], ['Wilton', 1]], bg: 'from-rose-950 to-stone-900' },
  { tag: 'Thảm tấm hoa văn', title: 'Thảm tấm: phối họa tiết, hỏng ô nào thay ô đó', text: 'Shining, Melody, JD-CPT. Ghép như một bức tranh, dễ vận chuyển, dễ lắp, dễ thay từng phần.', cta: 'Xem thảm tấm', to: '/mau-tham?loai=tam', spec: [['Shining', 2], ['Melody', 2], ['JD-CPT', 2]], bg: 'from-slate-950 to-indigo-950' },
  { tag: 'Thảm trơn', title: 'Thảm trơn cho công trình cần gọn và bền', text: 'Rainbow C, 866, PT, Sapphire. Màu cơ bản, dễ phối, công cụ tính m² và hao hụt đi kèm.', cta: 'Xem thảm trơn', to: '/san-pham', ids: ['c101', 'c104', 'c102', 'c204', '866-09', 'pt05'], bg: 'from-stone-900 to-slate-800' },
  { tag: 'Thảm trong không gian thực', title: 'Hình dung tấm thảm trong chính căn phòng của bạn', text: 'Ảnh phối cảnh minh họa các dòng Diamond, Manila, SKY, ThaiSilk, Wilton, Rainbow trải trong phòng khách. Màu và hoa văn thực tế có thể khác đôi chút, xin xem mã cụ thể hoặc xin mẫu.', cta: 'Chọn mã thảm', to: '/mau-tham', bg: 'from-stone-900 to-emerald-950', rooms: [
    { src: '/anh/phong/diamond-d10.jpg', alt: 'Phối cảnh thảm Diamond D10 trong phòng khách' },
    { src: '/anh/phong/manila-sea1961a8.jpg', alt: 'Phối cảnh thảm Manila Sea 1961A8 trong phòng khách' },
    { src: '/anh/phong/sky-clp603a.jpg', alt: 'Phối cảnh thảm SKY CL-P603A trong phòng khách' },
    { src: '/anh/phong/thaisilk-shr04.jpg', alt: 'Phối cảnh thảm ThaiSilk SHR-04 trong phòng khách' },
    { src: '/anh/phong/wilton-rp07805b.jpg', alt: 'Phối cảnh thảm Wilton RP07805B trong phòng khách' },
    { src: '/anh/phong/rainbow-c104.jpg', alt: 'Phối cảnh thảm Rainbow C104 trong phòng khách' },
  ] },
  { tag: 'Thợ thảm và thi công', title: 'Kiến thức thi công: lót, nối mối, dán keo', text: 'Vật tư cần chuẩn bị, cách lót thảm, ước tính xe chở. Tài liệu cho người tự làm và cho thợ.', cta: 'Công cụ cho thợ thảm', to: '/cong-cu/tho-tham', spec: [['Wilton', 1], ['Shining', 1], ['Manila', 1], ['Melody', 1], ['Diamond', 1], ['Art Rug', 1]], bg: 'from-amber-950 to-stone-900' },
];

export default function Slideshow({ title }: { title: string }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const t = window.setInterval(() => setI((n) => (n + 1) % slides.length), 5500);
    return () => window.clearInterval(t);
  }, [paused]);
  const go = (n: number) => setI((n + slides.length) % slides.length);
  return (
    <section
      aria-roledescription="carousel"
      aria-label="Giới thiệu"
      className="relative overflow-hidden border-b border-stone-200 text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="grid">
        {slides.map((s, k) => {
          const imgs = s.rooms ? s.rooms.map((r) => ({ id: r.alt, src: r.src })) : s.spec ? picksFromLines(s.spec).map((x) => ({ id: x.code, src: x.src })) : (s.ids ?? []).map((id) => ({ id, src: photoOf(id) })).filter((x) => x.src);
          const Heading = k === 0 ? 'h1' : 'h2';
          return (
            <div key={s.tag} aria-hidden={k !== i} className={`col-start-1 row-start-1 bg-gradient-to-br ${s.bg} transition-opacity duration-700 ${k === i ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
              <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 sm:py-16 lg:grid-cols-[1fr_1.1fr]">
                <div className="order-2 lg:order-1">
                  <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide">{s.tag}</span>
                  <Heading className="mt-4 text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">{k === 0 ? title : s.title}</Heading>
                  <p className="mt-4 max-w-xl text-lg text-white/85">{s.text}</p>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <Link to={s.to} tabIndex={k === i ? 0 : -1} className="rounded-lg bg-white px-6 py-3 font-semibold text-stone-900 hover:bg-stone-100">{s.cta}</Link>
                    <Link to="/tin-tuc" tabIndex={k === i ? 0 : -1} className="rounded-lg border border-white/50 px-6 py-3 font-semibold hover:bg-white/10">Đọc kiến thức</Link>
                  </div>
                </div>
                <div className="order-1 lg:order-2">
                  {imgs.length >= 4 ? (
                    <div className="grid grid-cols-3 gap-2 sm:gap-3">
                      {imgs.slice(0, 6).map((x, n) => (
                        <img key={x.id} src={x.src} alt={s.rooms ? x.id : `Mẫu thảm ${x.id.toUpperCase()}`} loading={k === 0 ? 'eager' : 'lazy'} referrerPolicy="no-referrer" className={`aspect-square w-full rounded-lg object-cover shadow-lg ring-1 ring-white/20 ${n === 0 ? 'col-span-2 row-span-2' : ''}`} />
                      ))}
                    </div>
                  ) : k === 2 ? <RollVsTile className="w-full rounded-xl bg-white p-3" /> : <HeroArt className="w-full rounded-xl bg-white p-3" />}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <button aria-label="Slide trước" onClick={() => go(i - 1)} className="absolute left-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/40 p-2 hover:bg-black/60 sm:block"><ChevronLeft className="h-5 w-5" /></button>
      <button aria-label="Slide sau" onClick={() => go(i + 1)} className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/40 p-2 hover:bg-black/60 sm:block"><ChevronRight className="h-5 w-5" /></button>
      <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-2">
        {slides.map((s, k) => (
          <button key={s.tag} aria-label={`Slide ${k + 1}: ${s.tag}`} onClick={() => setI(k)} className={`h-2 rounded-full transition-all ${k === i ? 'w-6 bg-white' : 'w-2 bg-white/50'}`} />
        ))}
      </div>
    </section>
  );
}

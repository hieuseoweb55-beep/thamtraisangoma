import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { photoOf } from '../lib/photos';
import { picksFromLines } from '../lib/pattern';
import { HeroArt, RollVsTile } from './Illus';
import { catalog } from '../lib/catalogItem';

const nk = (v: string) => v.toLowerCase().replace(/[^a-z0-9]/g, '');
/** Link tới trang đúng mã thảm; mã chưa có trang riêng thì đưa về danh sách dòng đó. */
function linkOfRoom(src: string): string {
  const file = (src.split('/').pop() ?? '').replace(/\.\w+$/, '');
  const m = file.match(/^(diamond|manila|sky|thaisilk|wilton|rainbow)-(.+)$/);
  const code = nk(m ? m[2] : file);
  const hit = catalog.find((x) => nk(x.c) === code);
  if (hit) return `/mau-tham/${hit.s}`;
  return m && m[1] === 'diamond' ? '/mau-tham?dong=Diamond' : '/mau-tham';
}
const linkOfCode = (code: string) => {
  const hit = catalog.find((x) => x.c === code);
  return hit ? `/mau-tham/${hit.s}` : '/mau-tham';
};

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
  { tag: 'Thảm hoa văn', title: 'Hoa văn tinh tế, phong cách sang trọng', text: 'Họa tiết cổ điển ấm áp, tông đỏ rượu và vàng đồng, mang lại vẻ sang trọng cho phòng khách, khách sạn, nhà hàng. Xem hàng trăm mã để chọn đúng phong cách.', cta: 'Xem thảm hoa văn', to: '/mau-tham', bg: 'from-stone-950 to-amber-950', rooms: [{ src: '/anh/phong/diamond-d10.jpg', alt: 'Thảm hoa văn Diamond D10, tông đỏ rượu họa tiết cổ điển' }, { src: '/anh/phong/sky-clp603a.jpg', alt: 'Thảm hoa văn SKY CL-P603A, nền đỏ họa tiết vàng' }, { src: '/anh/phong/wilton-rp00548m.jpg', alt: 'Thảm Wilton RP00548M, họa tiết xoắn vàng đồng' }, { src: '/anh/phong/diamond-d01.jpg', alt: 'Thảm Diamond D01, họa tiết hình học kem xám' }, { src: '/anh/phong/manila-sea1961a8.jpg', alt: 'Thảm Manila Sea 1961A8, vân xanh ánh vàng' }, { src: '/anh/phong/diamond-d05.jpg', alt: 'Thảm Diamond D05, nền vàng hoa văn nhỏ' }] },
  { tag: 'Thảm cuộn', title: 'Thảm cuộn trải liền một khối, gọn và sang', text: 'Manila, Wilton, Diamond, SKY, ThaiSilk. Vân đá mềm, ánh kim nhẹ, trải liền cho sảnh, hành lang, phòng họp, phòng khách sạn.', cta: 'Xem thảm cuộn', to: '/mau-tham?loai=cuon', bg: 'from-rose-950 to-stone-900', rooms: [{ src: '/anh/phong/manila-m1980a2.jpg', alt: 'Thảm cuộn Manila M1980A2, vân đá xám ấm' }, { src: '/anh/phong/thaisilk-shr04.jpg', alt: 'Thảm cuộn ThaiSilk SHR-04, xanh navy' }, { src: '/anh/phong/wilton-rp07805b.jpg', alt: 'Thảm cuộn Wilton RP07805B, navy họa tiết nhỏ' }, { src: '/anh/phong/diamond-d06.jpg', alt: 'Thảm cuộn Diamond D06, xanh đậm chấm họa tiết' }, { src: '/anh/phong/manila-sea1984a.jpg', alt: 'Thảm cuộn Manila Sea 1984A, kẻ xanh ánh đồng' }, { src: '/anh/phong/thaisilk-shr02.jpg', alt: 'Thảm cuộn ThaiSilk SHR-02, xám than' }] },
  { tag: 'Thảm tấm hoa văn', title: 'Thảm tấm: phối họa tiết, hỏng ô nào thay ô đó', text: 'Shining, Melody, JD-CPT. Ghép như một bức tranh, dễ vận chuyển, dễ lắp, dễ thay từng phần.', cta: 'Xem thảm tấm', to: '/mau-tham?loai=tam', spec: [['Shining', 2], ['Melody', 2], ['JD-CPT', 2]], bg: 'from-slate-950 to-indigo-950' },
  { tag: 'Thảm trơn', title: 'Màu tối giản, nền nhã cho mọi không gian', text: 'Rainbow C, 866, PT, Sapphire. Gam màu cơ bản, dễ phối nội thất, bền cho công trình, kèm công cụ tính m² và hao hụt.', cta: 'Xem thảm trơn', to: '/san-pham', bg: 'from-stone-900 to-slate-800', rooms: [{ src: '/anh/phong/rainbow-c103.jpg', alt: 'Thảm trơn Rainbow C103, màu be' }, { src: '/anh/phong/rainbow-c104.jpg', alt: 'Thảm trơn Rainbow C104, xanh dương' }, { src: '/anh/phong/rainbow-c105.jpg', alt: 'Thảm trơn Rainbow C105, xanh trời' }, { src: '/anh/phong/rainbow-c106.jpg', alt: 'Thảm trơn Rainbow C106, nâu đất' }, { src: '/anh/phong/rainbow-866-01.jpg', alt: 'Thảm trơn Rainbow 866-01, đỏ' }, { src: '/anh/phong/rainbow-866-09.jpg', alt: 'Thảm trơn Rainbow 866-09, xám' }] },
  { tag: 'Thợ thảm và thi công', title: 'Kiến thức thi công: lót, nối mối, dán keo', text: 'Vật tư cần chuẩn bị, cách lót thảm, ước tính xe chở. Tài liệu cho người tự làm và cho thợ.', cta: 'Công cụ cho thợ thảm', to: '/cong-cu/tho-tham', bg: 'from-amber-950 to-stone-900', rooms: [{ src: '/anh/phong/wilton-vg6425be.jpg', alt: 'Thảm Wilton VG-6425BE' }, { src: '/anh/phong/sky-clp2043b.jpg', alt: 'Thảm SKY CL-P2043B, vân kem' }, { src: '/anh/phong/diamond-d06.jpg', alt: 'Thảm Diamond D06' }, { src: '/anh/phong/manila-m1980a2.jpg', alt: 'Thảm Manila M1980A2' }, { src: '/anh/phong/rainbow-c104.jpg', alt: 'Thảm Rainbow C104' }, { src: '/anh/phong/thaisilk-shr04.jpg', alt: 'Thảm ThaiSilk SHR-04' }] },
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
          const imgs = s.rooms ? s.rooms.map((r) => ({ id: r.alt, src: r.src, to: linkOfRoom(r.src) })) : s.spec ? picksFromLines(s.spec).map((x) => ({ id: x.code, src: x.src, to: linkOfCode(x.code) })) : (s.ids ?? []).map((id) => ({ id, src: photoOf(id), to: `/san-pham/${id}` })).filter((x) => x.src);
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
                        <Link key={x.id} to={x.to} tabIndex={k === i ? 0 : -1} title={s.rooms ? x.id : `Xem thảm ${x.id.toUpperCase()}`} className={n === 0 ? 'col-span-2 row-span-2 block' : 'block'}><img src={x.src} alt={s.rooms ? x.id : `Mẫu thảm ${x.id.toUpperCase()}`} loading={k === 0 ? 'eager' : 'lazy'} referrerPolicy="no-referrer" className={`aspect-square w-full rounded-lg object-cover shadow-lg ring-1 ring-white/20`} /></Link>
                      ))}
                      {s.rooms && <p className="col-span-3 text-xs text-white/70">Ảnh phối cảnh do AI tạo, chỉ mang tính tham khảo. Bấm vào ảnh để xem đúng mã thảm.</p>}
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

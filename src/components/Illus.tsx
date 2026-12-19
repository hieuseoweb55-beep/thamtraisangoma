import type { ReactElement } from 'react';

// Hình minh họa vẽ bằng SVG: không dùng ảnh của bên nào, không cần tải thêm file.
const RED = '#b91c1c';
const BLUE = '#1d4ed8';
const SKY = '#93c5fd';
const GOLD = '#eab308';
const GREY = '#d6d3d1';
const BROWN = '#78350f';
const DARK = '#57534e';

function Pile({ id }: { id: string }) {
  return (
    <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse">
      <circle cx="1.5" cy="1.5" r="1" fill="#000" opacity="0.14" />
      <circle cx="4.5" cy="4.5" r="1" fill="#fff" opacity="0.16" />
    </pattern>
  );
}

function Dim({ x1, y1, x2, y2, label, v = false }: { x1: number; y1: number; x2: number; y2: number; label: string; v?: boolean }) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  return (
    <g stroke={DARK} strokeWidth="1.5" fill={DARK}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      <line x1={x1} y1={y1} x2={v ? x1 + 6 : x1} y2={v ? y1 : y1 + 6} />
      <line x1={x1} y1={y1} x2={v ? x1 - 6 : x1} y2={v ? y1 : y1 - 6} />
      <line x1={x2} y1={y2} x2={v ? x2 + 6 : x2} y2={v ? y2 : y2 + 6} />
      <line x1={x2} y1={y2} x2={v ? x2 - 6 : x2} y2={v ? y2 : y2 - 6} />
      <rect x={mx - 30} y={my - 9} width="60" height="18" rx="9" fill="#fff" stroke="none" />
      <text x={mx} y={my + 4} textAnchor="middle" fontSize="11" fontWeight="600" stroke="none">{label}</text>
    </g>
  );
}

// Mặt bằng phòng có thảm cuộn (2 dải, 1 mối nối), thảm tấm 50 x 50 và cuộn thảm nhìn từ đầu.
export function HeroArt({ className = '' }: { className?: string }) {
  const tiles: ReactElement[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 5; c++) {
      tiles.push(<rect key={`${r}-${c}`} x={398 + c * 34} y={216 + r * 34} width="32" height="32" rx="2" fill={(r + c) % 2 ? BLUE : SKY} />);
    }
  }
  return (
    <svg viewBox="0 0 600 400" className={className} role="img" aria-label="Minh họa mặt bằng phòng, thảm cuộn có mối nối, thảm tấm 50 nhân 50 cm và một cuộn thảm">
      <defs><Pile id="hp" /></defs>
      <rect x="2" y="2" width="596" height="396" rx="20" fill="#f5f5f4" stroke="#e7e5e4" strokeWidth="2" />
      <rect x="36" y="60" width="330" height="290" fill="#fff" stroke="#a8a29e" strokeWidth="4" />
      <rect x="40" y="64" width="322" height="164" fill={RED} />
      <rect x="40" y="228" width="322" height="118" fill={RED} />
      <rect x="40" y="64" width="322" height="282" fill="url(#hp)" />
      <line x1="40" y1="228" x2="362" y2="228" stroke="#fff" strokeWidth="2" strokeDasharray="7 5" />
      <text x="200" y="152" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">Dải 1</text>
      <text x="200" y="293" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">Dải 2 (cắt bớt)</text>
      <Dim x1={40} y1={42} x2={362} y2={42} label="5 m" />
      <Dim x1={382} y1={64} x2={382} y2={228} label="khổ 3,66 m" v />
      <circle cx="486" cy="112" r="64" fill={GOLD} />
      <circle cx="486" cy="112" r="64" fill="url(#hp)" />
      {[50, 38, 27, 17].map((r) => <circle key={r} cx="486" cy="112" r={r} fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="2" />)}
      <circle cx="486" cy="112" r="8" fill={GREY} />
      <text x="486" y="196" textAnchor="middle" fontSize="12" fontWeight="600" fill={DARK}>Thảm cuộn</text>
      {tiles}
      <text x="482" y="372" textAnchor="middle" fontSize="12" fontWeight="600" fill={DARK}>Thảm tấm 50 × 50 cm</text>
    </svg>
  );
}

// Cuộn nằm ngang so với tấm vuông, dùng cho khối "Cuộn hay tấm".
export function RollVsTile({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 220" className={className} role="img" aria-label="So sánh thảm cuộn và thảm tấm">
      <defs><Pile id="rp" /></defs>
      <rect x="20" y="90" width="210" height="78" fill={BROWN} /><rect x="20" y="90" width="210" height="78" fill="url(#rp)" />
      <ellipse cx="20" cy="129" rx="22" ry="39" fill="#92400e" /><ellipse cx="20" cy="129" rx="12" ry="22" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="2" />
      <ellipse cx="20" cy="129" rx="4" ry="8" fill={GREY} />
      <text x="125" y="196" textAnchor="middle" fontSize="13" fontWeight="700" fill={DARK}>Cuộn: ít mối nối, cắt theo mét dài</text>
      {[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={300 + c * 62} y={40 + r * 46 + (r === 1 ? 0 : 0)} width="58" height="42" rx="3" fill={(r + c) % 2 ? SKY : BLUE} />))}
      <text x="392" y="196" textAnchor="middle" fontSize="13" fontWeight="700" fill={DARK}>Tấm: thay lẻ từng tấm</text>
    </svg>
  );
}

const icon = (c: ReactElement) => c;

// Biểu tượng nhỏ cho từng công cụ, nhận theo đường dẫn.
export function ToolArt({ slug, className = '' }: { slug: string; className?: string }) {
  const body: Record<string, ReactElement> = {
    'tinh-m2': icon(<><rect x="8" y="10" width="64" height="44" fill="#fff" stroke={DARK} strokeWidth="2.5" /><rect x="10" y="12" width="60" height="22" fill={RED} /><rect x="10" y="34" width="60" height="18" fill={RED} opacity="0.8" /><line x1="10" y1="34" x2="70" y2="34" stroke="#fff" strokeDasharray="4 3" /><rect x="74" y="26" width="14" height="14" fill={SKY} /></>),
    'so-sanh-bao-gia': icon(<><rect x="10" y="30" width="16" height="26" fill={GREY} /><rect x="32" y="16" width="16" height="40" fill="#0f766e" /><rect x="54" y="38" width="16" height="18" fill={GREY} /><circle cx="76" cy="16" r="10" fill={GOLD} /><text x="76" y="20" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">đ</text></>),
    'chon-tham': icon(<><rect x="8" y="14" width="30" height="42" rx="3" fill={BROWN} /><rect x="46" y="14" width="14" height="14" fill={BLUE} /><rect x="62" y="14" width="14" height="14" fill={SKY} /><rect x="46" y="30" width="14" height="14" fill={SKY} /><rect x="62" y="30" width="14" height="14" fill={BLUE} /><text x="68" y="58" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0f766e">?</text></>),
    'quy-doi': icon(<><rect x="8" y="14" width="30" height="30" fill={SKY} stroke={DARK} strokeWidth="2" /><path d="M42 29h22m-8-8l8 8-8 8" fill="none" stroke={DARK} strokeWidth="2.5" /><rect x="68" y="18" width="10" height="10" fill={BLUE} /><rect x="79" y="18" width="10" height="10" fill={SKY} /><rect x="68" y="29" width="10" height="10" fill={SKY} /><rect x="79" y="29" width="10" height="10" fill={BLUE} /><text x="46" y="58" textAnchor="middle" fontSize="11" fontWeight="600" fill={DARK}>m² → tấm</text></>),
    'tho-tham': icon(<><path d="M48 8a14 14 0 0 1 14 14c0 12-14 28-14 28S34 34 34 22A14 14 0 0 1 48 8z" fill={RED} /><circle cx="48" cy="22" r="5" fill="#fff" /><rect x="14" y="52" width="68" height="6" rx="3" fill={GREY} /></>),
    'vat-tu': icon(<><rect x="10" y="26" width="26" height="26" rx="3" fill={GOLD} /><circle cx="56" cy="38" r="14" fill="none" stroke={DARK} strokeWidth="6" /><rect x="72" y="18" width="12" height="36" fill={GREY} stroke={DARK} strokeWidth="2" /></>),
    'tim-tham-theo-anh': icon(<><rect x="8" y="14" width="52" height="40" rx="5" fill="#fff" stroke={DARK} strokeWidth="2.5" /><circle cx="34" cy="34" r="11" fill={GOLD} /><circle cx="34" cy="34" r="5" fill="#fff" /><rect x="66" y="18" width="12" height="12" fill={RED} /><rect x="66" y="32" width="12" height="12" fill={BLUE} /><rect x="80" y="18" width="12" height="12" fill={SKY} /><rect x="80" y="32" width="12" height="12" fill={GREY} /></>),
    'uoc-tinh-xe': icon(<><rect x="6" y="20" width="44" height="28" fill="#0f766e" /><path d="M50 28h18l8 10v10H50z" fill={DARK} /><circle cx="22" cy="50" r="7" fill="#1c1917" /><circle cx="64" cy="50" r="7" fill="#1c1917" /><circle cx="22" cy="50" r="2.5" fill={GREY} /><circle cx="64" cy="50" r="2.5" fill={GREY} /></>),
  };
  return (
    <svg viewBox="0 0 96 64" className={className} role="img" aria-hidden="true">
      <rect width="96" height="64" rx="10" fill="#f0fdfa" />
      {body[slug] ?? null}
    </svg>
  );
}

const palettes: Record<string, [string, string, string]> = {
  'Kiến thức': [BLUE, SKY, '#eff6ff'],
  'Giá cả': [GOLD, '#ca8a04', '#fefce8'],
  'Thi công': [RED, '#7f1d1d', '#fef2f2'],
};

// Ảnh bìa bài viết theo danh mục: lớp cắt ngang của thảm, thanh giá, mối nối.
export function ArticleCover({ category, seed = 0, className = '', photo }: { category: string; seed?: number; className?: string; photo?: string }) {
  const [a, b, bg] = palettes[category] ?? ['#0f766e', '#115e59', '#f0fdfa'];
  const id = `ac${seed}${category.length}`;
  if (photo) {
    return (
      <div className={`relative overflow-hidden bg-stone-200 ${className}`}>
        <img src={photo} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold" style={{ color: a }}>{category}</span>
      </div>
    );
  }
  let art: ReactElement;
  if (category === 'Giá cả') {
    art = (
      <>
        {[34, 52, 78, 58, 92].map((h, i) => <rect key={i} x={30 + i * 44} y={124 - h} width="32" height={h} rx="3" fill={i === 4 ? b : a} opacity={i === 4 ? 1 : 0.85} />)}
        <circle cx="236" cy="38" r="18" fill={b} /><text x="236" y="45" textAnchor="middle" fontSize="20" fontWeight="700" fill="#fff">đ</text>
      </>
    );
  } else if (category === 'Thi công') {
    art = (
      <>
        <rect x="20" y="32" width="120" height="88" fill={a} /><rect x="140" y="32" width="120" height="88" fill={b} />
        <rect x="20" y="32" width="240" height="88" fill={`url(#${id})`} />
        <line x1="140" y1="26" x2="140" y2="126" stroke="#fff" strokeWidth="3" strokeDasharray="8 5" />
        <rect x="128" y="70" width="24" height="10" fill={GOLD} opacity="0.9" />
      </>
    );
  } else {
    art = (
      <>
        <rect x="24" y="30" width="232" height="26" rx="4" fill={a} /><rect x="24" y="30" width="232" height="26" fill={`url(#${id})`} />
        <rect x="24" y="58" width="232" height="20" fill={b} /><rect x="24" y="80" width="232" height="14" fill="#a8a29e" /><rect x="24" y="96" width="232" height="26" fill="#78716c" />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => <path key={i} d={`M${34 + i * 23} 30v-9`} stroke={a} strokeWidth="5" strokeLinecap="round" />)}
      </>
    );
  }
  return (
    <svg viewBox="0 0 280 150" className={className} role="img" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs><Pile id={id} /></defs>
      <rect width="280" height="150" fill={bg} />
      {art}
    </svg>
  );
}

// Dải 4 màu nhỏ đại diện cho từng dòng thảm.
export function SwatchStrip({ colors, className = '' }: { colors: string[]; className?: string }) {
  return (
    <div className={`flex overflow-hidden rounded-md ${className}`} aria-hidden="true">
      {colors.map((c, i) => <span key={i} className="pile h-full flex-1" style={{ backgroundColor: c }} />)}
    </div>
  );
}

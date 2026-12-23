import { useEffect, useRef, useState } from 'react';
import { Pause, Play, X } from 'lucide-react';
import MascotFace, { type Mood } from './MascotFace';
import { LINES } from '../data/mascotLines';

const STILL = 'mascot-still';
const read = () => { try { return localStorage.getItem(STILL) === '1'; } catch { return false; } };
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Quãng chạy tối đa (px) tính từ góc phải. */
const range = () => Math.max(0, Math.min(window.innerWidth - 112, 520));

/** Bé cuộn thảm ở góc phải dưới. quiet = không tự nói nữa. */
export default function Mascot({ quiet, onOpen, onHush }: { quiet: boolean; onOpen: () => void; onHush: () => void }) {
  const [still, setStill] = useState(read);
  const [pos, setPos] = useState({ x: 0, sec: 0, dir: -1 });
  const [running, setRunning] = useState(false);
  const [line, setLine] = useState<number | null>(null);
  // Phản ứng ngắn khi khách bấm nút: ghi đè nét mặt trong vài giây.
  const [react, setReact] = useState<Mood | null>(null);
  const reactTimer = useRef(0);
  const feel = (m: Mood) => {
    window.clearTimeout(reactTimer.current);
    setReact(m);
    reactTimer.current = window.setTimeout(() => setReact(null), 3500);
  };
  useEffect(() => () => window.clearTimeout(reactTimer.current), []);
  const x = useRef(0);
  const count = useRef(0);
  const quietRef = useRef(quiet);
  quietRef.current = quiet;

  // Vòng đời: chạy tới một chỗ, đứng lại, thỉnh thoảng nói một câu, rồi chạy tiếp.
  useEffect(() => {
    let timer = 0;
    let turn = 0;
    const later = (f: () => void, ms: number) => { timer = window.setTimeout(f, ms); };
    const go = (to: number) => {
      const sec = Math.max(0.6, Math.abs(to - x.current) / 110);
      setPos({ x: to, sec, dir: to < x.current ? -1 : 1 });
      x.current = to;
      setRunning(true);
      later(rest, sec * 1000);
    };
    const rest = () => {
      setRunning(false);
      const talk = !quietRef.current && turn % 2 === 0;
      turn += 1;
      if (talk) setLine(count.current++ % LINES.length);
      later(() => { setLine(null); if (!still && !calm()) later(run, 400); else later(rest, 16000); }, talk ? 5000 : 2500);
    };
    const run = () => {
      const max = range();
      // Đổi qua lại giữa nửa trái và nửa phải để quãng chạy luôn dài.
      go(Math.round(x.current > -max / 2 ? -max * (0.7 + Math.random() * 0.3) : -max * Math.random() * 0.2));
    };
    if (still || calm()) { if (x.current !== 0) go(0); else later(rest, 4000); } else later(run, 1500);
    return () => window.clearTimeout(timer);
  }, [still]);

  useEffect(() => { if (quiet) setLine(null); }, [quiet]);

  const toggle = () => {
    const v = !still;
    setStill(v);
    setLine(null);
    feel(v ? 'sad' : 'happy');
    try { localStorage.setItem(STILL, v ? '1' : '0'); } catch { /* bỏ qua */ }
  };

  // Giữ bong bóng nằm trong màn hình khi bé chạy sang mép trái.
  const bubbleShift = Math.max(0, Math.min(-pos.x, range() + 112 - 224));
  const mood: Mood = react ?? (line !== null ? LINES[line][0] : 'normal');

  return (
    <div className="relative h-[84px] w-20">
      {line !== null && (
        <div className="mascot-say absolute bottom-full right-0 mb-1 flex w-52 items-start justify-between gap-1 rounded-2xl border-2 border-pink-200 bg-white py-2 pl-3 pr-1 shadow-xl" style={{ translate: `${-bubbleShift}px 0` }}>
          <button onClick={onOpen} className="text-left text-sm font-semibold">{LINES[line][1]}</button>
          <button onClick={() => { feel('cry'); onHush(); }} aria-label="Tắt lời chào" className="rounded-full p-1 text-stone-400 hover:bg-stone-100"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}
      <div className="absolute inset-0" style={{ transform: `translateX(${pos.x}px)`, transition: `transform ${pos.sec}s linear` }}>
        <button onClick={toggle} aria-label={still ? 'Cho bé chạy tiếp' : 'Cho bé đứng yên'} title={still ? 'Cho bé chạy tiếp' : 'Cho bé đứng yên'}
          className="absolute -left-3 top-1 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-stone-300 bg-white text-stone-600 shadow">
          {still ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
        </button>
        <button onClick={onOpen} aria-label="Mở khung chat tư vấn" className={`block ${running ? 'mascot-run' : mood === 'cry' || mood === 'angry' ? 'mascot-shake' : 'mascot-idle'}`}>
          <svg viewBox="0 0 80 84" width="80" height="84" aria-hidden className="overflow-visible">
            <ellipse cx="40" cy="80" rx="22" ry="3.5" fill="#000" opacity=".14" />
            <g style={{ transform: `scaleX(${running && pos.dir > 0 ? -1 : 1})`, transformOrigin: '40px 42px' }}>
              <g className="mascot-body">
                {/* chân mũm mĩm */}
                <ellipse className="mascot-foot" cx="30" cy="75" rx="8" ry="5" fill="#134e4a" />
                <ellipse className="mascot-foot mascot-foot2" cx="50" cy="75" rx="8" ry="5" fill="#134e4a" />
                {/* tay */}
                <ellipse cx="11" cy="52" rx="5" ry="8" fill="#0d9488" transform="rotate(28 11 52)" />
                <ellipse className="mascot-wave" cx="70" cy="45" rx="5" ry="9" fill="#0d9488" />
                {/* thân tròn */}
                <path d="M12 24v32c0 11 12 18 28 18s28-7 28-18V24z" fill="#14b8a6" stroke="#fff" strokeWidth="2.5" />
                <path d="M13 60c4 7 14 11 27 11s23-4 27-11" fill="none" stroke="#fde68a" strokeWidth="4" strokeDasharray="2 5" strokeLinecap="round" />
                {/* đầu cuộn xoắn như cái nón */}
                <ellipse cx="40" cy="24" rx="28" ry="14" fill="#5eead4" stroke="#fff" strokeWidth="2.5" />
                <path d="M59 24c0 6-9 9-19 9s-17-4-17-9 8-8 17-8 13 3 13 7-6 6-12 6-9-3-9-5 4-4 8-4" fill="none" stroke="#0f766e" strokeWidth="2.5" strokeLinecap="round" />
                {/* nơ hồng */}
                <path d="M59 13l-11-6v13zM59 13l11-6v13z" fill="#fb7185" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
                <circle cx="59" cy="13" r="3.5" fill="#f43f5e" />
                <MascotFace mood={mood} />
              </g>
            </g>
            {(mood === 'happy' || mood === 'love') && (
              <g fill="#f43f5e">
                <path className="mascot-heart" d="M6 20c-5-4-5-9-1.500-9 1 0 1.500 1 1.500 1s.5-1 1.500-1c3.500 0 3.500 5-1.500 9z" />
                <path className="mascot-heart mascot-heart2" d="M76 30c-4-3-4-7-1-7 .5 0 1 1 1 1s.5-1 1-1c3 0 3 4-1 7z" />
              </g>
            )}
          </svg>
        </button>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Pause, Play, X } from 'lucide-react';
import MascotFace, { type Mood } from './MascotFace';
import { ACTS, type Act } from '../data/mascotActs';

const STILL = 'mascot-still';
const POKES = ['Nhột quá, hi hi~', 'Ủa, rê chuột chọc tui hả?', 'Xoa đầu tui đi~', 'Kéo tui đi chơi nè!'];
const HELD = ['Á á, từ từ thôi!', 'Kéo lẹ quá, tui chóng mặt!', 'Đi đâu vậy bạn?'];
const read = () => { try { return localStorage.getItem(STILL) === '1'; } catch { return false; } };
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Quãng đi tối đa (px) tính từ góc phải: bé chỉ ở cạnh dưới, từ giữa màn hình đến góc phải. */
const range = () => Math.max(0, Math.round(window.innerWidth / 2) - 56);
const shuffle = <T,>(a: T[]): T[] => a.map((v) => [Math.random(), v] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];

/** Bé cuộn thảm ở góc phải dưới. quiet = không tự nói nữa. */
export default function Mascot({ quiet, onOpen, onHush }: { quiet: boolean; onOpen: () => void; onHush: () => void }) {
  const [still, setStill] = useState(read);
  const [pos, setPos] = useState({ x: 0, sec: 0, dir: -1 });
  const [running, setRunning] = useState(false);
  const [held, setHeld] = useState(false);
  const [y, setY] = useState(0);
  const [poke, setPoke] = useState<string | null>(null);
  const pokeTimer = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ px: number; py: number; base: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const started = useRef(false);
  const wasStill = useRef(still);
  const [line, setLine] = useState<string | null>(null);
  const [act, setAct] = useState<Act | null>(null);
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
  const quietRef = useRef(quiet);
  quietRef.current = quiet;

  // Vòng đời kiểu thú ảo: làm một trò, nghỉ chút, thỉnh thoảng chạy sang chỗ khác.
  useEffect(() => {
    let timer = 0;
    let hush = 0;
    let bag: Act[] = [];
    let turn = 0;
    const later = (f: () => void, ms: number) => { timer = window.setTimeout(f, ms); };
    const go = (to: number, then: () => void) => {
      const sec = Math.max(0.6, Math.abs(to - x.current) / 110);
      setPos({ x: to, sec, dir: to < x.current ? -1 : 1 });
      x.current = to;
      setRunning(true);
      later(() => { setRunning(false); then(); }, sec * 1000);
    };
    const perform = (a: Act) => {
      setAct(a);
      setLine(quietRef.current ? null : pick(a.lines));
      hush = window.setTimeout(() => setLine(null), Math.min(a.ms, 4500));
      later(() => { setAct(null); setLine(null); later(next, 1200); }, a.ms);
    };
    const next = () => {
      if (calm()) return;
      turn += 1;
      if (!still && turn % 3 === 0) {
        const max = range();
        go(Math.round(x.current > -max / 2 ? -max * (0.7 + Math.random() * 0.3) : -max * Math.random() * 0.2), () => later(next, 300));
        return;
      }
      // Xáo đủ một vòng rồi mới lặp, để trò nào cũng được diễn.
      if (!bag.length) bag = shuffle(ACTS);
      perform(bag.pop()!);
    };
    setAct(null);
    if (held) return;
    const toggled = wasStill.current !== still;
    wasStill.current = still;
    if (toggled && still && x.current !== 0) go(0, () => later(next, 1500));
    else if (started.current) later(next, 2500);
    else later(() => { started.current = true; perform(ACTS[0]); }, 1500);
    return () => { window.clearTimeout(timer); window.clearTimeout(hush); setLine(null); };
  }, [still, held]);

  // Mắt nhìn theo con trỏ: ghi thẳng biến CSS, không vẽ lại cả bé.
  useEffect(() => {
    let frame = 0;
    const look = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = box.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const k = 3.5 / Math.max(60, Math.hypot(dx, dy));
        el.style.setProperty('--ex', `${(dx * k).toFixed(1)}px`);
        el.style.setProperty('--ey', `${(dy * k).toFixed(1)}px`);
      });
    };
    window.addEventListener('pointermove', look, { passive: true });
    return () => { window.removeEventListener('pointermove', look); cancelAnimationFrame(frame); window.clearTimeout(pokeTimer.current); };
  }, []);

  const say = (text: string, m: Mood) => {
    feel(m);
    setPoke(text);
    window.clearTimeout(pokeTimer.current);
    pokeTimer.current = window.setTimeout(() => setPoke(null), 2500);
  };

  // Nhấn giữ rồi kéo để bế bé đi chỗ khác; nhấn nhả tại chỗ vẫn là mở khung tư vấn.
  const down = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    dragged.current = false;
    const t = box.current ? new DOMMatrix(getComputedStyle(box.current).transform).m41 : x.current;
    drag.current = { px: e.clientX, py: e.clientY, base: t, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.px;
    if (!d.moved && Math.hypot(dx, e.clientY - d.py) < 8) return;
    if (!d.moved) { d.moved = true; setHeld(true); setRunning(false); setLine(null); say(pick(HELD), 'wow'); }
    const nx = Math.max(-range(), Math.min(0, d.base + dx));
    x.current = nx;
    setPos((p) => ({ ...p, x: nx, sec: 0 }));
    setY(-10); // chỉ nhấc nhẹ, không bế lên giữa màn hình
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    dragged.current = true;
    setHeld(false);
    setY(0);
    say('Ui da… vui ghê, chơi nữa đi!', 'happy');
  };
  const click = () => { if (dragged.current) { dragged.current = false; return; } onOpen(); };

  useEffect(() => { if (quiet) setLine(null); }, [quiet]);

  const toggle = () => {
    const v = !still;
    setStill(v);
    setLine(null);
    feel(v ? 'sad' : 'happy');
    try { localStorage.setItem(STILL, v ? '1' : '0'); } catch { /* bỏ qua */ }
  };

  // Giữ bong bóng nằm trong màn hình khi bé chạy sang mép trái.
  const bubbleShift = Math.max(0, Math.min(-pos.x, window.innerWidth - 232));
  const mood: Mood = react ?? (running ? 'happy' : act?.mood ?? 'normal');
  const text = poke ?? line;
  const anim = held ? 'dance' : running ? 'run' : react === 'cry' ? 'shake' : act?.anim ?? 'idle';
  const fx = running ? undefined : act?.fx;

  return (
    <div className="relative h-[84px] w-20">
      {text !== null && (
        <div className="mascot-say absolute bottom-full right-0 mb-1 flex w-52 items-start justify-between gap-1 rounded-2xl border-2 border-pink-200 bg-white py-2 pl-3 pr-1 shadow-xl" style={{ translate: `${-bubbleShift}px ${y}px` }}>
          <button onClick={onOpen} className="text-left text-sm font-semibold">{text}</button>
          <button onClick={() => { feel('cry'); onHush(); }} aria-label="Tắt lời chào" className="rounded-full p-1 text-stone-400 hover:bg-stone-100"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}
      <div ref={box} className="absolute inset-0" style={{ transform: `translate(${pos.x}px, ${y}px)`, transition: held ? 'none' : `transform ${y === 0 && !running ? 0.35 : pos.sec}s ${running ? 'linear' : 'ease-in'}` }}>
        <button onClick={toggle} aria-label={still ? 'Cho bé chạy tiếp' : 'Cho bé đứng yên'} title={still ? 'Cho bé chạy tiếp' : 'Cho bé đứng yên'}
          className="absolute -left-3 top-1 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-stone-300 bg-white text-stone-600 shadow">
          {still ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
        </button>
        <button onClick={click} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          onPointerEnter={(e) => { if (e.pointerType === 'mouse' && !drag.current) say(pick(POKES), 'love'); }}
          aria-label="Mở khung chat tư vấn" className={`block cursor-grab touch-none select-none active:cursor-grabbing mascot-${anim}`}>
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
            {(fx === 'hearts' || mood === 'love') && (
              <g fill="#f43f5e">
                <path className="mascot-heart" d="M6 20c-5-4-5-9-1.500-9 1 0 1.500 1 1.500 1s.5-1 1.500-1c3.500 0 3.500 5-1.500 9z" />
                <path className="mascot-heart mascot-heart2" d="M76 30c-4-3-4-7-1-7 .5 0 1 1 1 1s.5-1 1-1c3 0 3 4-1 7z" />
              </g>
            )}
            {fx === 'notes' && (
              <g fill="#7c3aed" fontSize="18" fontWeight="700">
                <text className="mascot-heart" x="0" y="24">♪</text><text className="mascot-heart mascot-heart2" x="68" y="14" fill="#db2777">♫</text>
              </g>
            )}
            {fx === 'sparkle' && (
              <g fill="#f59e0b">
                <path className="mascot-twinkle" d="M6 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" /><path className="mascot-twinkle mascot-twinkle2" d="M74 4l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
              </g>
            )}
            {fx === 'sweat' && <path className="mascot-tear" d="M72 30q-7 10 0 12t0-12z" fill="#38bdf8" />}
          </svg>
        </button>
      </div>
    </div>
  );
}

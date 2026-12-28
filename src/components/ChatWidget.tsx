import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ExternalLink, ImagePlus, Maximize2, Mic, Minus, Send, Volume2, VolumeX, X } from 'lucide-react';
import { L, Q, recommend } from '../lib/advise';
import Mascot from './Mascot';
import { site } from '../config/site';
import { catalog, imagesOf, type Cat } from '../lib/catalogItem';

// Khung chat tư vấn: câu hỏi bấm nút theo kịch bản. Khi khách gõ chữ, trợ lý AI (Worker /api/agent) trả lời, có tra giá, ship, tồn kho bằng công cụ phía máy chủ.
const KEYS = ['space', 'area', 'shape', 'look', 'want'] as const;

type Answers = Record<string, string>;
type Msg =
  | { k: 'bot'; text: string; chips?: { v: string; label: string }[]; qk?: string; imgs?: string[] }
  | { k: 'me'; text: string; img?: string }
  | { k: 'result'; a: Answers }
  | { k: 'lead' };

// Giọng nói dùng sẵn của trình duyệt (Web Speech API): không tốn phí, tiếng Việt, tùy trình duyệt có hỗ trợ hay không.
type SpeechRec = { lang: string; interimResults: boolean; continuous: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start: () => void; stop: () => void; abort: () => void };
const speechCtor = (): (new () => SpeechRec) | null => {
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
};
const canTalk = () => typeof window !== 'undefined' && 'speechSynthesis' in window;
// Đọc số thành lời: 100.000 -> "một trăm nghìn", 9.720.000đ -> "chín triệu bảy trăm hai mươi nghìn đồng".
const D = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
const ba = (n: number, full: boolean): string => {
  const t = Math.floor(n / 100), c = Math.floor((n % 100) / 10), u = n % 10;
  const out: string[] = [];
  if (t > 0 || full) out.push(D[t], 'trăm');
  if (c > 1) out.push(D[c], 'mươi'); else if (c === 1) out.push('mười'); else if ((t > 0 || full) && u > 0) out.push('lẻ');
  if (u > 0) out.push(c > 1 && u === 1 ? 'mốt' : c > 0 && u === 5 ? 'lăm' : D[u]);
  return out.join(' ');
};
const docSo = (n: number): string => {
  if (n === 0) return 'không';
  const units = ['', 'nghìn', 'triệu', 'tỷ'];
  const groups: number[] = [];
  for (let r = n; r > 0; r = Math.floor(r / 1000)) groups.push(r % 1000);
  const parts: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    if (groups[i] === 0) continue;
    parts.push(`${ba(groups[i], i < groups.length - 1)} ${units[i] ?? ''}`.trim());
  }
  return parts.join(' ');
};
const forSpeech = (t: string) => {
  let x = t.replace(/https?:\/\/\S+/g, '').replace(/[*_#`]/g, '');
  x = x.replace(/(?<![A-Za-z0-9\-])(\d{1,3}(?:[.,]\d{3})+|\d+)(?!-\d)(?:\s?(đồng|vnđ|vnd|đ|₫|km|k|m2|m²|%)(?![A-Za-zÀ-ỹ0-9]))?/gi, (_m, num: string, unit?: string) => {
    const n = Number(num.replace(/[.,]/g, ''));
    if (!Number.isFinite(n) || n > 99_999_999_999) return num;
    const u = (unit || '').toLowerCase();
    const w = docSo(/^\d{1,3}(?:[.,]\d{3})+$/.test(num) ? n : Number(num));
    const tail = u === 'đ' || u === '₫' || u === 'đồng' || u === 'vnđ' || u === 'vnd' ? ' đồng' : u === 'k' ? ' nghìn' : u === 'm2' || u === 'm²' ? ' mét vuông' : u === 'km' ? ' ki lô mét' : u === '%' ? ' phần trăm' : '';
    return w + tail;
  });
  x = x.replace(/\/\s?(m2|m²)/gi, ' trên mét vuông').replace(/(nghìn|trăm|mươi|lăm|mốt|một|hai|ba|bốn|sáu|bảy|tám|chín|mười)\s+m(?![a-zà-ỹ0-9²])/gi, '$1 mét');
  return x.replace(/\bVAT\b/g, 'vê át').replace(/\s+/g, ' ').trim().slice(0, 350);
};

// Thu nhỏ ảnh khách chọn hoặc dán trước khi gửi: tối đa 1024 px cạnh dài, JPEG, dưới khoảng 900 KB.
const shrinkImage = (file: File): Promise<string> => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const im = new Image();
  im.onload = () => {
    try {
      for (const [side, q] of [[1024, 0.82], [800, 0.7], [640, 0.6]] as const) {
        const k = Math.min(1, side / Math.max(im.width, im.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
        c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height);
        const d = c.toDataURL('image/jpeg', q);
        if (d.length < 900_000) { URL.revokeObjectURL(url); return resolve(d); }
      }
      URL.revokeObjectURL(url); reject(new Error('big'));
    } catch (e) { URL.revokeObjectURL(url); reject(e as Error); }
  };
  im.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad')); };
  im.src = url;
});
const PHOTO_TEXT = 'Mình gửi ảnh, tìm giúp mình loại thảm giống ảnh này.';


// Lịch sử chat dùng chung cho khung nổi và ô chat ở trang Tư vấn chọn thảm: giữ khi chuyển trang, lưu trong tab trình duyệt (không lưu ảnh khách gửi).
type Store = { msgs: Msg[] | null; answers: Answers; notes: string[]; leadDone: boolean };
const SKEY = 'ec_chat_v1';
const loadStore = (): Store => {
  try {
    const o = JSON.parse(sessionStorage.getItem(SKEY) || 'null') as Store | null;
    if (o && Array.isArray(o.msgs)) return { msgs: o.msgs, answers: o.answers || {}, notes: Array.isArray(o.notes) ? o.notes : [], leadDone: !!o.leadDone };
  } catch { /* bỏ qua */ }
  return { msgs: null, answers: {}, notes: [], leadDone: false };
};
let store: Store = loadStore();
const subs = new Set<() => void>();
const patch = (p: Partial<Store>) => {
  store = { ...store, ...p };
  try { sessionStorage.setItem(SKEY, JSON.stringify({ ...store, msgs: store.msgs?.slice(-40).map((m) => (m.k === 'me' && m.img ? { ...m, img: undefined } : m)) ?? null })); } catch { /* bỏ qua */ }
  subs.forEach((f) => f());
};
const useStore = () => useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => store, () => store);

// Nhận ra mã thảm trong câu trả lời (FOREST-03, C201, 866-01...) để hiện nút mở đúng trang mã đó.
const nrm = (x: string) => x.toUpperCase().replace(/[^A-Z0-9]/g, '');
const byCode = new Map<string, Cat>(catalog.filter((x) => nrm(x.c).length >= 3).map((x) => [nrm(x.c), x]));
const baseOf = (u: string) => u.replace(/-\d+x\d+(?=\.\w+$)/, '');
let imgIndex: Map<string, Cat> | null = null;
const catOfImage = (u: string): Cat | undefined => {
  if (!imgIndex) { imgIndex = new Map(); for (const x of catalog) for (const g of imagesOf(x)) { const k = baseOf(g); if (!imgIndex.has(k)) imgIndex.set(k, x); } }
  return imgIndex.get(baseOf(u));
};
const codesIn = (text: string): Cat[] => {
  const w = text.split(/[^A-Za-z0-9]+/).filter(Boolean);
  const out: Cat[] = [];
  for (let i = 0; i < w.length; i++) for (let n = 1; n <= 3 && i + n <= w.length; n++) {
    const hit = byCode.get(w.slice(i, i + n).join('').toUpperCase());
    if (hit && !out.includes(hit)) out.push(hit);
  }
  return out.slice(0, 3);
};

const qOf = (k: string) => Q.find((x) => x.k === k)!;
const labelOf = (k: string, v: string) => qOf(k).opts.find((o) => o.v === v)?.label ?? v;
const phoneOk = (s: string) => /^(0|\+?84)\d{9,10}$/.test(s.replace(/[\s.\-]/g, ''));

const sidOf = () => {
  try {
    let v = sessionStorage.getItem('ec_sid');
    if (!v) { v = (crypto.randomUUID?.() ?? String(Date.now()) + Math.random().toString(36).slice(2)).replace(/[^A-Za-z0-9_-]/g, ''); sessionStorage.setItem('ec_sid', v); }
    return v;
  } catch { return ''; }
};

type Who = { name: string; phone: string };
const CK = 'ec_contact';
// Nhớ khách trong trình duyệt để không bắt nhập lại
const loadWho = (): Who | null => {
  try {
    const o = JSON.parse(localStorage.getItem(CK) || 'null') as Who | null;
    return o && typeof o.phone === 'string' && phoneOk(o.phone) ? { name: String(o.name || '').slice(0, 40), phone: o.phone } : null;
  } catch { return null; }
};
const saveWho = (w: Who | null) => { try { if (w) localStorage.setItem(CK, JSON.stringify(w)); else localStorage.removeItem(CK); } catch { /* bỏ qua */ } };
const introFor = (w: Who | null): Msg[] => [
  { k: 'bot', text: `${w?.name ? `Chào ${w.name}, mình` : 'Xin chào, mình'} là trợ lý AI của Easy Carpet. Mình hỏi vài câu ngắn để biết bạn cần loại thảm nào, mất khoảng 30 giây.` },
];
const freeIntro = (w: Who | null): Msg[] => [
  { k: 'bot', text: `${w?.name ? `Chào ${w.name}, mình` : 'Xin chào, mình'} là trợ lý AI của Easy Carpet. Bạn cứ hỏi tự do: nhà bạn trải phòng nào, bao nhiêu mét vuông, thích kiểu nào, hay hỏi mã thảm, giá, phí ship, tồn kho. Mình trả lời ngắn gọn.` },
];
const askMsg = (k: string): Msg => ({ k: 'bot', text: qOf(k).title, chips: qOf(k).opts.map((o) => ({ v: o.v, label: o.label })), qk: k });

// Phần lõi của khung chat: dùng cho nút nổi (mọi trang) và cho ô chat nhúng trong trang Tư vấn chọn thảm.
function ChatCore({ embedded = false, active = true, onClose }: { embedded?: boolean; active?: boolean; onClose?: () => void }) {
  const [who, setWho] = useState<Who | null>(() => loadWho());
  const [gate, setGate] = useState({ name: '', phone: '' });
  const [gateErr, setGateErr] = useState('');
  const startMsgs = (w: Who | null): Msg[] => (embedded ? freeIntro(w) : [...introFor(w), askMsg(KEYS[0])]);
  const st = useStore();
  const msgs = st.msgs ?? [];
  const setMsgs = (m: Msg[]) => patch({ msgs: m });
  const answers = st.answers;
  const setAnswers = (a: Answers) => patch({ answers: a });
  const notes = st.notes;
  const setNotes = (f: (n: string[]) => string[]) => patch({ notes: f(store.notes) });
  const leadDone = st.leadDone;
  const setLeadDone = (v: boolean) => patch({ leadDone: v });
  const [zoom, setZoom] = useState<{ u: string; cat?: Cat; mine?: boolean } | null>(null);
  const [zq, setZq] = useState('');
  useEffect(() => { if (active && store.msgs === null) patch({ msgs: startMsgs(loadWho()) }); }, [active, st.msgs === null]); // eslint-disable-line react-hooks/exhaustive-deps
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [aiOn, setAiOn] = useState(true);
  const [lead, setLead] = useState({ name: '', phone: '', website: '' });
  const [leadErr, setLeadErr] = useState('');
  const boxRef = useRef<HTMLDivElement>(null);
  const recRef = useRef<SpeechRec | null>(null);
  const [listening, setListening] = useState(false);
  const [speakOn, setSpeakOn] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoErr, setPhotoErr] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const takePhoto = async (f: File | null | undefined) => {
    if (!f || !f.type.startsWith('image/')) return;
    setPhotoErr('');
    if (f.size > 25_000_000) return setPhotoErr('Ảnh quá lớn, bạn chọn ảnh khác nhé.');
    try { setPhoto(await shrinkImage(f)); } catch { setPhotoErr('Chưa đọc được ảnh này, bạn thử ảnh khác nhé.'); }
  };
  const [micOk] = useState(() => typeof window !== 'undefined' && !!speechCtor());
  const [talkOk] = useState(() => canTalk());

  const speak = (t: string) => {
    if (!canTalk()) return;
    const clean = forSpeech(t);
    if (!clean) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = 'vi-VN'; u.rate = 1.05; u.pitch = 1.08;
    const v = window.speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith('vi'));
    if (v) u.voice = v;
    window.speechSynthesis.speak(u);
  };
  const toggleSpeak = () => { if (speakOn && canTalk()) window.speechSynthesis.cancel(); setSpeakOn((v) => !v); };
  useEffect(() => () => { recRef.current?.abort(); if (canTalk()) window.speechSynthesis.cancel(); }, []);

  // Cuộn trong khung chat, không cuộn cả trang (ô chat nhúng nằm giữa trang).
  useEffect(() => { const b = boxRef.current; if (b) b.scrollTop = b.scrollHeight; }, [msgs, busy]);

  const next = (a: Answers, base: Msg[]) => {
    const k = KEYS.find((x) => !a[x]);
    setMsgs(k ? [...base, askMsg(k)] : [...base, { k: 'bot', text: 'Cảm ơn bạn, mình đã đủ thông tin. Đây là gợi ý ban đầu cho bạn:' }, { k: 'result', a }, { k: 'lead' }]);
  };

  const choose = (qk: string, v: string) => {
    if (busy) return;
    const a = { ...answers, [qk]: v };
    setAnswers(a);
    next(a, [...msgs.map((m) => (m.k === 'bot' && m.chips ? { ...m, chips: undefined } : m)), { k: 'me', text: labelOf(qk, v) }]);
  };

  const sendText = (e: FormEvent) => { e.preventDefault(); void send(text); };

  const listen = () => {
    if (listening) { recRef.current?.stop(); return; }
    const C = speechCtor();
    if (!C || busy) return;
    if (canTalk()) window.speechSynthesis.cancel();
    const r = new C();
    r.lang = 'vi-VN'; r.interimResults = true; r.continuous = false;
    let got = '';
    r.onresult = (e) => { got = Array.from(e.results).map((x) => x[0].transcript).join(' ').trim(); setText(got); };
    r.onerror = () => { got = ''; };
    r.onend = () => { setListening(false); recRef.current = null; if (got) { setSpeakOn(true); void send(got, true); } };
    recRef.current = r; setListening(true);
    try { r.start(); } catch { setListening(false); }
  };

  const send = async (raw: string, spoken = false) => {
    const sendPhoto = photo;
    const t = (raw.trim() || (sendPhoto ? PHOTO_TEXT : '')).slice(0, 500);
    if (!t || busy) return;
    setText(''); setPhoto(null); setPhotoErr('');
    const base: Msg[] = [...msgs.map((m) => (m.k === 'bot' && m.chips ? { ...m, chips: undefined } : m)), sendPhoto ? { k: 'me', text: t, img: sendPhoto } : { k: 'me', text: t }];
    setMsgs(base);
    setNotes((n) => [...n, t]);
    if (aiOn) {
      setBusy(true);
      try {
        const turns = base.flatMap((m) => (m.k === 'me' ? [{ role: 'user', text: m.text }] : m.k === 'bot' && !m.chips ? [{ role: 'assistant', text: m.text }] : [])).slice(-12);
        const res = await fetch('/api/agent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: turns, sid: sidOf(), contact: who, voice: spoken || speakOn, ...(sendPhoto ? { image: sendPhoto } : {}) }) });
        const d = await res.json().catch(() => null);
        if (res.ok && d?.ok) {
          setBusy(false);
          const imgs: string[] = site.showProductImages && Array.isArray(d.images) ? d.images.filter((u: unknown) => typeof u === 'string' && u.startsWith('https://gomacarpet.com/')).slice(0, 6) : [];
          setMsgs([...base, { k: 'bot', text: String(d.reply), imgs }]);
          if (speakOn || spoken) speak(String(d.reply));
          return;
        }
        if (d?.error === 'ai_off') setAiOn(false);
        else if (res.status === 429) { setBusy(false); setMsgs([...base, { k: 'bot', text: String(d?.error || 'Bạn đã hỏi nhiều lần, hãy để lại liên hệ để được tư vấn.') }, { k: 'lead' }]); return; }
      } catch { /* chuyển sang kịch bản */ }
      setBusy(false);
    }
    next(answers, [...base, { k: 'bot', text: 'Mình đã ghi lại ý này để tư vấn viên xem. Mình hỏi tiếp nhé.' }]);
  };

  const summary = () => `Nhu cầu: ${KEYS.filter((k) => answers[k]).map((k) => `${L[k]}: ${labelOf(k, answers[k])}`).join('; ') || 'chưa trả lời câu nào'}.` + (notes.length ? ` Khách viết: ${notes.join(' | ')}` : '');

  const sendLead = async (e: FormEvent) => {
    e.preventDefault();
    const f = who ?? lead;
    if (!phoneOk(f.phone)) return setLeadErr('Số điện thoại chưa đúng.');
    setLeadErr(''); setBusy(true);
    try {
      const res = await fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: f.name, phone: f.phone, website: lead.website, summary: summary() }) });
      const d = await res.json().catch(() => null);
      if (res.ok && d?.ok) setLeadDone(true); else setLeadErr(d?.error || 'Chưa gửi được, vui lòng thử lại.');
    } catch { setLeadErr('Mất kết nối, vui lòng thử lại.'); }
    setBusy(false);
  };

  const restart = () => { try { sessionStorage.removeItem('ec_sid'); } catch { /* bỏ qua */ } setMsgs(startMsgs(who)); setAnswers({}); setNotes(() => []); setLeadDone(false); setLead({ name: '', phone: '', website: '' }); };

  const submitGate = (e: FormEvent) => {
    e.preventDefault();
    const name = gate.name.replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!name) return setGateErr('Bạn cho mình xin tên nhé.');
    if (!phoneOk(gate.phone)) return setGateErr('Số điện thoại chưa đúng, bạn kiểm tra lại giúp mình.');
    const w = { name, phone: gate.phone.replace(/[\s.\-]/g, '') };
    saveWho(w); setWho(w); setGateErr('');
    setMsgs(startMsgs(w));
  };
  const changeWho = () => { saveWho(null); setWho(null); setGate({ name: '', phone: '' }); setAnswers({}); setNotes(() => []); setLeadDone(false); try { sessionStorage.removeItem('ec_sid'); } catch { /* bỏ qua */ } };

  const lastIdx = msgs.length - 1;
  return (
        <section aria-label="Trợ lý tư vấn" className={`flex flex-col overflow-hidden rounded-2xl border border-stone-300 bg-white ${embedded ? 'h-[34rem] max-h-[80vh] w-full shadow-sm' : 'h-[min(34rem,calc(100vh-6rem))] w-[min(23rem,calc(100vw-2rem))] shadow-2xl'}`}>
          <header className="flex items-center justify-between bg-brand px-4 py-3 text-white">
            <div><p className="font-semibold leading-tight">Trợ lý Easy Carpet</p><p className="text-xs text-white/80">{who ? <>Đang tư vấn cho {who.name || who.phone} · <button type="button" onClick={changeWho} className="underline">đổi</button></> : 'Trợ lý AI, trả lời trong vài câu'}</p></div>
            {embedded ? (
              <button onClick={restart} className="rounded-full px-3 py-1 text-xs font-semibold hover:bg-white/15">Làm lại</button>
            ) : (
              <div className="flex gap-1">
                <Link to="/tu-van" onClick={() => onClose?.()} aria-label="Mở trang tư vấn lớn hơn" title="Mở trang Tư vấn chọn thảm, cuộc trò chuyện được giữ nguyên" className="rounded-full p-1.5 hover:bg-white/15"><Maximize2 className="h-4 w-4" /></Link>
                <button onClick={() => onClose?.()} aria-label="Thu gọn" className="rounded-full p-1.5 hover:bg-white/15"><Minus className="h-4 w-4" /></button>
                <button onClick={() => { onClose?.(); restart(); }} aria-label="Đóng và làm lại" className="rounded-full p-1.5 hover:bg-white/15"><X className="h-4 w-4" /></button>
              </div>
            )}
          </header>

          {!who ? (
            <form onSubmit={submitGate} className="flex flex-1 flex-col justify-center gap-3 overflow-y-auto bg-stone-50 p-4 text-sm">
              <p className="text-base font-semibold">Cho mình xin tên và số điện thoại nhé</p>
              <p className="text-stone-600">Để tư vấn đúng người, và nếu bị ngắt giữa chừng thì tư vấn viên gọi lại được. Lần sau bạn không phải nhập lại.</p>
              <input value={gate.name} onChange={(e) => setGate({ ...gate, name: e.target.value })} placeholder="Tên của bạn" maxLength={40} autoComplete="name" className="w-full rounded-lg border border-stone-300 px-3 py-2" />
              <input value={gate.phone} onChange={(e) => setGate({ ...gate, phone: e.target.value })} placeholder="Số điện thoại" inputMode="tel" maxLength={20} autoComplete="tel" className="w-full rounded-lg border border-stone-300 px-3 py-2" />
              {gateErr && <p className="text-xs text-red-700">{gateErr}</p>}
              <button className="rounded-lg bg-brand px-4 py-2 font-semibold text-white">Bắt đầu tư vấn</button>
              <p className="text-[11px] text-stone-500">Thông tin chỉ dùng để tư vấn và liên hệ về nhu cầu của bạn, lưu trong trình duyệt của bạn và trong hội thoại để tư vấn viên hỗ trợ.</p>
            </form>
          ) : (<>
          <div ref={boxRef} className="flex-1 space-y-3 overflow-y-auto bg-stone-50 p-3 text-sm">
            {msgs.map((m, i) => {
              if (m.k === 'me') return <div key={i} className="flex justify-end"><div className="max-w-[80%] rounded-2xl rounded-br-sm bg-brand px-3 py-2 text-white">{m.img && <button type="button" onClick={() => { setZq(''); setZoom({ u: m.img!, mine: true }); }} aria-label="Xem ảnh to" className="mb-1.5 block"><img src={m.img} alt="Ảnh bạn đã gửi" className="max-h-40 rounded-lg" /></button>}<p>{m.text}</p></div></div>;
              if (m.k === 'bot') return (
                <div key={i}>
                  {(() => {                    const q = m.text.match(/https?:\/\/[^\s]+\/api\/(?:bao-gia\?ma=DH\d{6}-\d{4}|bang-gia\?ma=[A-Za-z0-9%\-]{1,30})&k=[0-9a-f]{16}/);
                    const isBG = !!q && q[0].includes('/api/bang-gia');
                    const body = q ? m.text.replace(q[0], '').replace(/[ \t]+([.,;:])/g, '$1').replace(/\n{3,}/g, '\n\n').trim() : m.text;
                    return <div className="max-w-[85%]"><p className="whitespace-pre-line rounded-2xl rounded-bl-sm border border-stone-200 bg-white px-3 py-2">{body}</p>
                      {q && <div className="mt-2 flex gap-2"><a href={q[0]} target="_blank" rel="noopener noreferrer" className="rounded-full bg-brand px-3 py-1.5 font-semibold text-white">{isBG ? 'Xem bảng giá' : 'Xem báo giá'}</a><a href={q[0] + '&dl=1'} download className="rounded-full border border-brand bg-white px-3 py-1.5 font-semibold text-brand">Tải về</a></div>}</div>;
                  })()}
                  {m.imgs && m.imgs.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{m.imgs.map((u) => { const c = catOfImage(u); return (
                    <button key={u} type="button" onClick={() => { setZq(''); setZoom({ u, cat: c }); }} aria-label={c ? `Xem to ảnh mã ${c.c}` : 'Xem to ảnh mẫu thảm'} className="group relative h-24 w-24 overflow-hidden rounded-lg border border-stone-200">
                      <img src={u} alt={c ? `Thảm ${c.c}` : 'Mẫu thảm'} loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                      <span className="absolute right-1 top-1 rounded bg-black/55 p-0.5 text-white"><Maximize2 className="h-3 w-3" /></span>
                      {c && <span className="absolute inset-x-0 bottom-0 bg-black/55 px-1 text-center text-[10px] font-semibold text-white">{c.c}</span>}
                    </button>); })}</div>}
                  {m.imgs && m.imgs.length > 0 && <p className="mt-1 text-[11px] text-stone-500">Bấm vào ảnh để xem to và hỏi tiếp về ảnh đó.</p>}
                  {!m.chips && codesIn(m.text).length > 0 && <div className="mt-2 flex flex-wrap gap-2">{codesIn(m.text).map((c) => <Link key={c.s} to={`/mau-tham/${c.s}`} onClick={() => onClose?.()} className="inline-flex items-center gap-1 rounded-full border border-brand bg-white px-3 py-1.5 font-semibold text-brand hover:bg-teal-50"><ExternalLink className="h-3.5 w-3.5" />Xem trang mã {c.c}</Link>)}</div>}
                  {m.chips && i === lastIdx && (
                    <div className="mt-2 flex flex-wrap gap-2">{m.chips.map((c) => <button key={c.v} onClick={() => choose(m.qk!, c.v)} className="rounded-full border border-brand bg-white px-3 py-1.5 font-medium text-brand hover:bg-teal-50">{c.label}</button>)}</div>
                  )}
                </div>
              );
              if (m.k === 'result') {
                const r = recommend(m.a);
                return (
                  <div key={i} className="rounded-xl border border-teal-300 bg-teal-50 p-3">
                    <p className="text-xs font-semibold text-teal-800">Hướng phù hợp</p>
                    <p className="text-lg font-bold text-teal-950">{r.kindLabel}</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-teal-950/90">{r.reasons.slice(0, 2).map((x) => <li key={x}>{x}</li>)}</ul>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                      {r.picks.slice(0, 1).map((p) => <Link key={p.name} to={p.to} onClick={() => onClose?.()} className="font-semibold text-brand underline">{p.name}</Link>)}
                      {!embedded && <Link to="/tu-van" onClick={() => onClose?.()} className="font-semibold text-brand underline">Xem đầy đủ</Link>}
                    </div>
                  </div>
                );
              }
              return (
                <div key={i} className="rounded-xl border border-stone-200 bg-white p-3">
                  {leadDone ? (
                    <p>Đã gửi. Tư vấn viên sẽ liên hệ lại với bạn. Cảm ơn bạn!</p>
                  ) : (
                    <form onSubmit={sendLead} className="space-y-2">
                      <p className="font-semibold">Muốn tư vấn viên gọi lại?</p>
                      {who ? <p className="text-xs text-stone-500">Tư vấn viên sẽ gọi số {who.phone}{who.name ? ` (${who.name})` : ''}.</p> : <p className="text-xs text-stone-500">Để lại số điện thoại, chỉ dùng để liên hệ về nhu cầu này. Không bắt buộc.</p>}
                      {!who && <input value={lead.name} onChange={(e) => setLead({ ...lead, name: e.target.value })} placeholder="Tên (không bắt buộc)" maxLength={80} className="w-full rounded-lg border border-stone-300 px-3 py-2" />}
                      {!who && <input value={lead.phone} onChange={(e) => setLead({ ...lead, phone: e.target.value })} placeholder="Số điện thoại" inputMode="tel" maxLength={20} className="w-full rounded-lg border border-stone-300 px-3 py-2" />}
                      <input value={lead.website} onChange={(e) => setLead({ ...lead, website: e.target.value })} tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
                      {leadErr && <p className="text-xs text-red-700">{leadErr}</p>}
                      <div className="flex gap-2">
                        <button disabled={busy} className="rounded-lg bg-brand px-4 py-2 font-semibold text-white disabled:opacity-60">Gửi cho tư vấn viên</button>
                        {!embedded && <button type="button" onClick={() => onClose?.()} className="rounded-lg border border-stone-300 px-3 py-2 font-semibold">Không cần</button>}
                      </div>
                    </form>
                  )}
                  <button onClick={restart} className="mt-2 text-xs font-semibold text-stone-500 underline">Làm lại từ đầu</button>
                </div>
              );
            })}
            {busy && <p className="text-stone-500">Đang trả lời...</p>}
          </div>

          {(photo || photoErr) && (
            <div className="flex items-center gap-2 border-t border-stone-200 bg-white px-2 pt-2 text-xs">
              {photo && <><img src={photo} alt="Ảnh chuẩn bị gửi" className="h-14 w-14 rounded-lg border border-stone-200 object-cover" /><span className="text-stone-600">Ảnh sẽ được gửi kèm. Bấm gửi để tìm loại thảm giống ảnh.</span><button type="button" onClick={() => setPhoto(null)} className="ml-auto rounded-full border border-stone-300 px-2 py-1 font-semibold">Bỏ ảnh</button></>}
              {photoErr && <span className="text-red-700">{photoErr}</span>}
            </div>
          )}
          <form onSubmit={sendText} className="flex items-center gap-2 border-t border-stone-200 bg-white p-2">
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { void takePhoto(e.target.files?.[0]); e.target.value = ''; }} />
            <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} aria-label="Gửi ảnh" title="Gửi ảnh thảm để tìm loại giống (có thể dán ảnh bằng Ctrl+V)" className="rounded-lg border border-stone-300 p-2.5 text-stone-700 disabled:opacity-50"><ImagePlus className="h-4 w-4" /></button>
            {micOk && <button type="button" onClick={listen} disabled={busy} aria-label={listening ? 'Dừng nghe' : 'Nói để hỏi'} title={listening ? 'Đang nghe, bấm để dừng' : 'Bấm rồi nói tiếng Việt'} className={`rounded-lg border p-2.5 disabled:opacity-50 ${listening ? 'animate-pulse border-red-500 bg-red-50 text-red-600' : 'border-stone-300 text-stone-700'}`}><Mic className="h-4 w-4" /></button>}
            {talkOk && <button type="button" onClick={toggleSpeak} aria-label={speakOn ? 'Tắt đọc câu trả lời' : 'Bật đọc câu trả lời'} title={speakOn ? 'Đang đọc câu trả lời, bấm để tắt' : 'Bật đọc câu trả lời'} className={`rounded-lg border p-2.5 ${speakOn ? 'border-brand bg-teal-50 text-brand' : 'border-stone-300 text-stone-700'}`}>{speakOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}</button>}
            <input value={text} onChange={(e) => setText(e.target.value)} onPaste={(e) => { const f = Array.from(e.clipboardData?.files ?? []).find((x) => x.type.startsWith('image/')); if (f) { e.preventDefault(); void takePhoto(f); } }} maxLength={500} placeholder={listening ? 'Đang nghe, bạn cứ nói...' : 'Hỏi mã thảm, giá, ship, tồn kho...'} className="min-w-0 flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm" />
            <button aria-label="Gửi" disabled={busy || (!text.trim() && !photo)} className="rounded-lg bg-brand p-2.5 text-white disabled:opacity-50"><Send className="h-4 w-4" /></button>
          </form>
          <p className="bg-white px-3 pb-2 text-[11px] text-stone-400">Cuộc trò chuyện được lưu để tư vấn viên hỗ trợ bạn tốt hơn. Ảnh bạn gửi chỉ dùng để tìm mẫu giống, hệ thống không lưu ảnh.</p>
          </>)}
          {zoom && (
            <div role="dialog" aria-modal="true" aria-label="Xem ảnh to" className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-3" onClick={() => setZoom(null)}>
              <div className="flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between px-4 py-2">
                  <p className="font-semibold">{zoom.mine ? 'Ảnh bạn đã gửi' : zoom.cat ? `Thảm ${zoom.cat.c}` : 'Mẫu thảm'}</p>
                  <button type="button" onClick={() => setZoom(null)} aria-label="Đóng ảnh" className="rounded-full p-1.5 hover:bg-stone-100"><X className="h-5 w-5" /></button>
                </div>
                <div className="min-h-0 flex-1 overflow-auto bg-stone-100"><img src={zoom.mine ? zoom.u : baseOf(zoom.u)} onError={(e) => { if (e.currentTarget.src !== zoom.u) e.currentTarget.src = zoom.u; }} alt={zoom.cat ? `Thảm ${zoom.cat.c}` : 'Ảnh mẫu thảm'} referrerPolicy="no-referrer" className="mx-auto max-h-[60vh] w-auto max-w-full object-contain" /></div>
                {!zoom.mine && (
                  <form className="space-y-2 p-3" onSubmit={(e) => { e.preventDefault(); const q = zq.trim() || 'Cho mình biết thêm về mã này: giá, tồn kho, ship.'; const z = zoom; setZoom(null); setZq(''); void send(`Về ảnh mẫu${z.cat ? ` mã ${z.cat.c}` : ' thảm vừa gửi'}: ${q}`); }}>
                    <input value={zq} onChange={(e) => setZq(e.target.value)} maxLength={400} placeholder="Nhắn câu hỏi về ảnh này (không bắt buộc)" className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
                    <div className="flex flex-wrap gap-2">
                      <button disabled={busy} className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">Hỏi về ảnh này</button>
                      {zoom.cat && <Link to={`/mau-tham/${zoom.cat.s}`} onClick={() => { setZoom(null); onClose?.(); }} className="inline-flex items-center gap-1 rounded-lg border border-brand px-4 py-2 text-sm font-semibold text-brand"><ExternalLink className="h-4 w-4" />Xem trang mã {zoom.cat.c}</Link>}
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}
        </section>
  );
}

// Nút nổi (mascot) + khung chat ở mọi trang. Trang Báo giá không hiện, trang Tư vấn chọn thảm có ô chat nhúng riêng.
export default function ChatWidget() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  // Chỉ tắt lời thoại khi khách bấm ×, và chỉ đến khi tải lại trang.
  const [quiet, setQuiet] = useState(false);
  // Ẩn (không gỡ) ở trang Báo giá và Tư vấn chọn thảm để giữ nguyên cuộc trò chuyện khi khách quay lại trang khác.
  const hide = pathname === '/bao-gia' || pathname === '/tu-van';
  return (
    <div className={`fixed bottom-4 right-4 z-50 print:hidden ${hide ? 'hidden' : ''}`}>
      <div className={open ? '' : 'hidden'}><ChatCore active={open} onClose={() => setOpen(false)} /></div>
      {!open && <Mascot quiet={quiet} onOpen={() => setOpen(true)} onHush={() => setQuiet(true)} />}
    </div>
  );
}

export function EmbeddedChat() {
  return <ChatCore embedded />;
}

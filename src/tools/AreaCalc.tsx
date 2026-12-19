import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import ToolShell, { inputCls, num } from './ToolShell';
import { planRoll, planTiles, polyArea, polyOf, type Mode, type Pt, type Shape } from '../lib/floor';
import { fmtM2 } from '../lib/format';

interface R { id: number; name: string; shape: 'rect' | 'L'; length: string; width: string; nl: string; nw: string; count: string }
let nid = 2;
const blank = (id: number, name: string): R => ({ id, name, shape: 'rect', length: '', width: '', nl: '', nw: '', count: '1' });

function Preview({ P, axis, rw }: { P: Pt[]; axis?: 'x' | 'y'; rw?: number }) {
  const W = Math.max(...P.map((p) => p[0])), H = Math.max(...P.map((p) => p[1]));
  const s = 200 / Math.max(W, H), pad = 6;
  const pts = P.map((p) => `${pad + p[0] * s},${pad + p[1] * s}`).join(' ');
  const lines: number[] = [];
  if (axis && rw) { const span = axis === 'x' ? H : W; for (let v = rw; v < span - 1e-9; v += rw) lines.push(v); }
  return (
    <svg viewBox={`0 0 ${W * s + pad * 2} ${H * s + pad * 2}`} className="h-32 w-auto" role="img" aria-label="Sơ đồ mặt bằng và các dải thảm">
      <polygon points={pts} fill="#ccfbf1" stroke="#0f766e" strokeWidth="2" />
      {lines.map((v) => axis === 'x'
        ? <line key={v} x1={pad} x2={pad + W * s} y1={pad + v * s} y2={pad + v * s} stroke="#0f766e" strokeDasharray="4 3" />
        : <line key={v} y1={pad} y2={pad + H * s} x1={pad + v * s} x2={pad + v * s} stroke="#0f766e" strokeDasharray="4 3" />)}
    </svg>
  );
}

export default function AreaCalc() {
  const [kind, setKind] = useState<'cuon' | 'tam'>('cuon');
  const [mode, setMode] = useState<Mode>('neat');
  const [rollW, setRollW] = useState('4');
  const [trim, setTrim] = useState('10');
  const [join, setJoin] = useState('50');
  const [spare, setSpare] = useState('5');
  const [rooms, setRooms] = useState<R[]>([blank(1, 'Khu 1')]);
  const up = (id: number, k: keyof R, v: string) => setRooms((rs) => rs.map((r) => (r.id === id ? { ...r, [k]: v } : r)));

  const calc = useMemo(() => {
    const rw = num(rollW), trimCm = Math.max(0, parseFloat(trim.replace(',', '.')) || 0), joinPct = Math.min(100, Math.max(0, parseFloat(join.replace(',', '.')) || 0));
    const sp = Math.max(0, parseFloat(spare.replace(',', '.')) || 0);
    const per = rooms.map((r) => {
      const w = num(r.length), h = num(r.width), n = Math.max(1, Math.round(num(r.count) || 1));
      if (!w || !h) return null;
      const shape: Shape = { kind: r.shape, w, h, notchW: num(r.nl), notchH: num(r.nw) };
      const P = polyOf(shape), area = polyArea(P);
      if (kind === 'cuon') {
        if (!rw) return null;
        const p = planRoll(P, { rw, trimCm, joinPct, mode });
        return { r, P, n, net: area * n, buy: p.qty * n, len: p.metres * n, tiles: 0, seams: p.seams * n, axis: p.axis as 'x' | 'y',
          detail: `Mua ${fmtM2(p.metres)} m dài (${fmtM2(p.qty)} m²), ${p.pieces} tấm cắt, ${p.seams} mối nối` };
      }
      const t = planTiles(P, mode, sp);
      return { r, P, n, net: area * n, buy: 0, len: 0, tiles: t.tiles * n, seams: 0, axis: undefined,
        detail: `${t.tiles} tấm (${t.full} nguyên, ${t.big + t.small} mảnh phải cắt, đã gồm dự phòng)` };
    });
    const ok = per.filter((x): x is NonNullable<typeof x> => !!x);
    const sum = (f: (x: (typeof ok)[number]) => number) => ok.reduce((s, x) => s + f(x), 0);
    return { per, rw, net: sum((x) => x.net), buy: sum((x) => x.buy), len: sum((x) => x.len), tiles: sum((x) => x.tiles), seams: sum((x) => x.seams), any: ok.length > 0 };
  }, [rooms, kind, mode, rollW, trim, join, spare]);

  return (
    <ToolShell
      title="Tính số m² thảm và hao hụt theo mặt bằng"
      description="Nhập kích thước phòng chữ nhật hoặc chữ L, công cụ chọn hướng trải thảm cuộn hoặc lát thảm tấm tốn ít nhất và cho biết mét dài, số mối nối, hao hụt."
      path="/cong-cu/tinh-m2"
      intro="Nhập kích thước từng khu vực, chọn hình dạng. Công cụ thử cả hai hướng trải, tính phần dải thừa sát tường và chọn cách tốn ít thảm nhất."
      note="Số dư mỗi dải, ngưỡng nối dải hẹp và tỷ lệ dự phòng là giả định bạn chỉnh được. Thảm cuộn trơn mới nối được dải; thảm hoa văn phải khớp hoa nên không dùng công cụ này. Kết quả để tham khảo, hãy nhờ thợ hoặc nhà cung cấp xác nhận lại theo mặt bằng thực tế."
    >
      <div className="mb-6 flex flex-wrap gap-2">
        {(['cuon', 'tam'] as const).map((k) => (
          <button key={k} onClick={() => setKind(k)} className={`rounded-full border px-4 py-1.5 text-sm font-medium ${kind === k ? 'border-brand bg-brand text-white' : 'border-stone-300 bg-white'}`}>
            {k === 'cuon' ? 'Thảm cuộn trơn' : 'Thảm tấm 50 x 50 cm'}
          </button>
        ))}
      </div>

      <div className="mb-6 grid gap-4 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-3">
        <fieldset className="sm:col-span-3">
          <legend className="mb-1 text-sm font-semibold">Ưu tiên</legend>
          <div className="flex flex-wrap gap-2">
            {([['neat', 'Gọn, ít mối nối'], ['save', 'Tiết kiệm thảm nhất']] as const).map(([v, l]) => (
              <button key={v} type="button" aria-pressed={mode === v} onClick={() => setMode(v)} className={`rounded-full border px-3 py-1.5 text-sm ${mode === v ? 'border-brand bg-brand text-white' : 'border-stone-300 bg-white'}`}>{l}</button>
            ))}
          </div>
        </fieldset>
        {kind === 'cuon' ? (
          <>
            <label className="text-sm">Khổ cuộn (m)
              <select className={inputCls} value={['3.66', '4'].includes(rollW) ? rollW : 'x'} onChange={(e) => setRollW(e.target.value === 'x' ? '' : e.target.value)}>
                <option value="4">4 m</option><option value="3.66">3,66 m</option><option value="x">Khác...</option>
              </select>
              {!['3.66', '4'].includes(rollW) && <input className={`${inputCls} mt-2`} value={rollW} onChange={(e) => setRollW(e.target.value)} inputMode="decimal" placeholder="Ví dụ 2" />}
            </label>
            <label className="text-sm">Dư mỗi dải (cm)
              <input className={inputCls} value={trim} onChange={(e) => setTrim(e.target.value)} inputMode="decimal" />
            </label>
            <label className="text-sm">Nối dải thừa hẹp tới (% khổ)
              <input className={inputCls} value={join} onChange={(e) => setJoin(e.target.value)} inputMode="decimal" disabled={mode === 'save'} />
              {mode === 'save' && <span className="text-xs text-stone-500">Chế độ tiết kiệm nối mọi dải khi rẻ hơn.</span>}
            </label>
          </>
        ) : (
          <label className="text-sm">Dự phòng tấm (%)
            <input className={inputCls} value={spare} onChange={(e) => setSpare(e.target.value)} inputMode="decimal" />
          </label>
        )}
      </div>

      <div className="space-y-3">
        {rooms.map((r, i) => (
          <div key={r.id} className="rounded-xl border border-stone-200 bg-white p-4">
            <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[1.4fr_1fr_1fr_1fr_.7fr_auto]">
              <label className="col-span-2 text-sm sm:col-span-1">Tên khu vực<input className={inputCls} value={r.name} onChange={(e) => up(r.id, 'name', e.target.value)} /></label>
              <label className="text-sm">Hình dạng
                <select className={inputCls} value={r.shape} onChange={(e) => up(r.id, 'shape', e.target.value)}><option value="rect">Chữ nhật</option><option value="L">Chữ L</option></select>
              </label>
              <label className="text-sm">Dài (m)<input className={inputCls} value={r.length} onChange={(e) => up(r.id, 'length', e.target.value)} inputMode="decimal" /></label>
              <label className="text-sm">Rộng (m)<input className={inputCls} value={r.width} onChange={(e) => up(r.id, 'width', e.target.value)} inputMode="decimal" /></label>
              <label className="text-sm">Số khu<input className={inputCls} value={r.count} onChange={(e) => up(r.id, 'count', e.target.value)} inputMode="numeric" /></label>
              <button onClick={() => setRooms((rs) => rs.filter((x) => x.id !== r.id))} disabled={rooms.length === 1} aria-label="Xóa khu vực" className="p-2 text-stone-400 hover:text-red-600 disabled:opacity-30"><Trash2 className="h-5 w-5" /></button>
            </div>
            {r.shape === 'L' && (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:max-w-md">
                <label className="text-sm">Phần khuyết, dài (m)<input className={inputCls} value={r.nl} onChange={(e) => up(r.id, 'nl', e.target.value)} inputMode="decimal" /></label>
                <label className="text-sm">Phần khuyết, rộng (m)<input className={inputCls} value={r.nw} onChange={(e) => up(r.id, 'nw', e.target.value)} inputMode="decimal" /></label>
                <p className="col-span-2 text-xs text-stone-500">Phần khuyết là ô chữ nhật bị cắt khỏi góc trên bên phải (cột lớn, lõi thang, góc phòng khác).</p>
              </div>
            )}
            {calc.per[i] && (
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <Preview P={calc.per[i]!.P} axis={calc.per[i]!.axis} rw={calc.rw} />
                <p className="text-sm text-stone-600">{calc.per[i]!.detail}</p>
              </div>
            )}
          </div>
        ))}
        <button onClick={() => setRooms((rs) => [...rs, blank(nid++, `Khu ${rs.length + 1}`)])} className="inline-flex items-center gap-1 text-sm font-semibold text-brand"><Plus className="h-4 w-4" /> Thêm khu vực</button>
      </div>

      {calc.any && (
        <div className="mt-8 rounded-xl border border-teal-200 bg-teal-50 p-5">
          <h2 className="text-lg font-bold text-teal-900">Kết quả</h2>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <div className="flex justify-between"><dt>Diện tích thực dùng</dt><dd className="font-semibold">{fmtM2(calc.net)} m²</dd></div>
            {kind === 'cuon' ? (
              <>
                <div className="flex justify-between"><dt>Nên mua (đã gồm hao hụt)</dt><dd className="font-semibold">{fmtM2(calc.buy)} m²</dd></div>
                <div className="flex justify-between"><dt>Tổng mét dài cuộn</dt><dd className="font-semibold">{fmtM2(calc.len)} m</dd></div>
                <div className="flex justify-between"><dt>Số mối nối</dt><dd className="font-semibold">{calc.seams}</dd></div>
                <div className="flex justify-between"><dt>Hao hụt</dt><dd className="font-semibold">{fmtM2(calc.buy - calc.net)} m² ({fmtM2(((calc.buy - calc.net) / calc.net) * 100)}%)</dd></div>
              </>
            ) : (
              <div className="flex justify-between"><dt>Số tấm nên mua</dt><dd className="font-semibold">{fmtM2(calc.tiles)} tấm</dd></div>
            )}
          </dl>
          <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold">
            <Link to="/bao-gia" state={{ note: `Đã tính bằng công cụ: ${kind === 'cuon' ? `${fmtM2(calc.buy)} m² thảm cuộn (khổ ${rollW} m, ${fmtM2(calc.len)} m dài), thực dùng ${fmtM2(calc.net)} m²` : `${calc.tiles} tấm thảm tấm, thực dùng ${fmtM2(calc.net)} m²`}.` }} className="text-brand underline">Muốn nhận báo giá cho số lượng này</Link>
            <Link to="/cong-cu/uoc-tinh-xe" className="text-brand underline">Ước tính xe và khối lượng hàng</Link>
          </div>
        </div>
      )}
    </ToolShell>
  );
}

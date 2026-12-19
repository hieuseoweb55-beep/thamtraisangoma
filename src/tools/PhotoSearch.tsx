import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ToolShell from './ToolShell';
import { products, productById } from '../data/products';
import { groups } from '../data/groups';
import { useQuote } from '../context/QuoteContext';
import { bandLabel, bandOf, rank, sampleColor, toneOf, type Lab, type Tone } from '../lib/colorMatch';

type Kind = 'cuon' | 'tam' | 'khong-ro';
type Surface = 'tron' | 'hoa-van';
type Src = 'may' | 'ban'; // ai chọn: máy đoán hay bạn chọn

const toneName: Record<Tone, string> = { sang: 'Sáng', vua: 'Vừa', toi: 'Tối' };
const groupName = (g: string) => groups.find((x) => x.slug === g)?.name ?? g;

function Radio<T extends string>(p: { label: string; value: T; src: Src | null; opts: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <fieldset className="mb-4">
      <legend className="mb-1 flex items-center gap-2 text-sm font-semibold">
        {p.label}
        {p.src && <span className={`rounded-full px-2 py-0.5 text-xs font-normal ${p.src === 'may' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>{p.src === 'may' ? 'Máy đoán' : 'Bạn chọn'}</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {p.opts.map((o) => (
          <button key={o.v} type="button" onClick={() => p.onChange(o.v)} aria-pressed={p.value === o.v}
            className={`rounded-full border px-3 py-1.5 text-sm ${p.value === o.v ? 'border-brand bg-brand text-white' : 'border-stone-300 bg-white'}`}>{o.label}</button>
        ))}
      </div>
    </fieldset>
  );
}

export default function PhotoSearch() {
  const [photo, setPhoto] = useState<string | null>(null);
  const [lab, setLab] = useState<Lab | null>(null);
  const [kind, setKind] = useState<Kind>('khong-ro');
  const [kindSrc, setKindSrc] = useState<Src | null>(null);
  const [surface, setSurface] = useState<Surface>('tron');
  const [surfaceSrc, setSurfaceSrc] = useState<Src | null>(null);
  const [tone, setTone] = useState<Tone>('vua');
  const [toneSrc, setToneSrc] = useState<Src | null>(null);
  const [area, setArea] = useState('');
  const [err, setErr] = useState('');
  const quote = useQuote();
  const urlRef = useRef<string | null>(null);

  function onFile(f: File | undefined) {
    setErr('');
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { setErr('Chỉ nhận ảnh JPG, PNG hoặc WEBP.'); return; }
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    const url = URL.createObjectURL(f);
    urlRef.current = url;
    const img = new Image();
    img.onload = () => {
      // Ảnh chỉ được xử lý trong trình duyệt, không gửi đi đâu.
      const S = 64;
      const c = document.createElement('canvas');
      c.width = S; c.height = S;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (!ctx) { setErr('Trình duyệt không hỗ trợ đọc ảnh.'); return; }
      ctx.drawImage(img, 0, 0, S, S);
      const s = sampleColor(ctx.getImageData(0, 0, S, S).data, S, S);
      setPhoto(url);
      setLab(s.lab);
      setTone(toneOf(s.lab[0])); setToneSrc('may');
      setSurface(s.patternShare > 0.35 ? 'hoa-van' : 'tron'); setSurfaceSrc('may');
      setKind('khong-ro'); setKindSrc('may'); // máy chưa phân biệt được cuộn hay tấm từ một ảnh
    };
    img.onerror = () => setErr('Không đọc được ảnh này, hãy thử ảnh khác.');
    img.src = url;
  }

  const ranked = useMemo(
    () => (lab ? rank(lab, products, kind, toneSrc ? tone : 'auto').slice(0, 6) : []),
    [lab, kind, tone, toneSrc],
  );
  const m2 = parseFloat(area.replace(',', '.')) || 0;

  return (
    <ToolShell
      title="Tìm mẫu thảm theo ảnh"
      description="Tải ảnh thảm bạn thích, công cụ so màu với các mã thảm trơn của Easy Carpet và gợi ý mã gần nhất. Ảnh được xử lý ngay trên máy bạn."
      path="/cong-cu/tim-tham-theo-anh"
      intro="Tải một ảnh thảm, bảng bên phải sẽ được điền sẵn. Chỗ nào chưa đúng, bạn sửa ngay trên bảng và danh sách gợi ý đổi theo."
      note="Đây là bản thử: công cụ so màu trong ảnh với màu tham khảo của từng mã, chưa so được chất sợi hay độ dày. Màu ảnh phụ thuộc ánh sáng và màn hình, nên hãy xem mẫu thật trước khi đặt hàng."
    >
      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <label className="block rounded-xl border-2 border-dashed border-stone-300 bg-white p-6 text-center">
            <span className="font-medium">Chọn ảnh thảm (JPG, PNG, WEBP)</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" className="mt-3 block w-full text-sm" onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
          {err && <p role="alert" className="mt-2 text-sm text-red-700">{err}</p>}
          {photo && <img src={photo} alt="Ảnh bạn đã chọn" className="mt-4 max-h-72 w-full rounded-xl object-cover" />}
          <p className="mt-2 text-xs text-stone-500">Ảnh không được gửi lên máy chủ.</p>
        </div>

        <div className={photo ? '' : 'opacity-50'}>
          <Radio label="Loại thảm" value={kind} src={kindSrc} onChange={(v) => { setKind(v); setKindSrc('ban'); }}
            opts={[{ v: 'cuon', label: 'Thảm cuộn' }, { v: 'tam', label: 'Thảm tấm' }, { v: 'khong-ro', label: 'Không rõ' }]} />
          <Radio label="Kiểu mặt" value={surface} src={surfaceSrc} onChange={(v) => { setSurface(v); setSurfaceSrc('ban'); }}
            opts={[{ v: 'tron', label: 'Trơn' }, { v: 'hoa-van', label: 'Hoa văn' }]} />
          <Radio label="Tông màu" value={tone} src={toneSrc} onChange={(v) => { setTone(v); setToneSrc('ban'); }}
            opts={(['sang', 'vua', 'toi'] as Tone[]).map((t) => ({ v: t, label: toneName[t] }))} />
          <label className="block text-sm font-semibold">Diện tích dự kiến (m²)
            <input inputMode="decimal" value={area} onChange={(e) => setArea(e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-normal" placeholder="Ví dụ 25" />
          </label>
        </div>
      </div>

      {lab && (
        <section className="mt-10" aria-live="polite">
          <h2 className="text-xl font-semibold">Gợi ý gần nhất</h2>
          {surface === 'hoa-van' ? (
            <div className="mt-3 rounded-xl border border-stone-200 bg-white p-5">
              <p>Easy Carpet hiện chỉ có thảm trơn, chưa có mẫu hoa văn. Nếu ảnh của bạn thực ra là thảm trơn, hãy đổi "Kiểu mặt" sang Trơn ở bảng bên trên.</p>
              <Link to="/bao-gia" state={{ note: 'Tôi đang tìm thảm hoa văn, nhờ tư vấn: ' }} className="mt-3 inline-block text-brand underline">Nhờ tư vấn</Link>
            </div>
          ) : (
            <>
              {kind === 'khong-ro' && <p className="mt-2 text-sm text-stone-600">Chưa rõ loại thảm nên danh sách có cả thảm cuộn và thảm tấm. Thảm cuộn trải liền theo mét dài, thảm tấm lát từng tấm 50 x 50 cm.</p>}
              <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {ranked.map((r) => {
                  const p = productById(r.id)!;
                  const band = bandOf(r.de);
                  return (
                    <li key={r.id} className="rounded-xl border border-stone-200 bg-white p-4">
                      <div className="h-16 rounded-lg border border-stone-200" style={{ background: p.swatch }} role="img" aria-label={`Màu tham khảo ${p.color}`} />
                      <p className="mt-3 font-semibold">{p.code} · {p.color}</p>
                      <p className="text-sm text-stone-600">{groupName(p.group)}, {p.type === 'cuon' ? `khổ ${p.width}` : p.width}, dày {p.thickness}</p>
                      <p className="mt-2 text-sm"><span className={`rounded-full px-2 py-0.5 text-xs ${band === 'rat-gan' ? 'bg-emerald-100 text-emerald-800' : band === 'gan' ? 'bg-amber-100 text-amber-800' : 'bg-stone-100 text-stone-700'}`}>{bandLabel[band]}</span>
                        {r.toneMiss && <span className="ml-2 text-xs text-stone-500">khác tông bạn chọn</span>}</p>
                      <button type="button" onClick={() => quote.add(p.id, m2)} className="mt-3 text-sm font-semibold text-brand underline">
                        {quote.has(p.id) ? 'Đã trong danh sách báo giá' : 'Thêm vào báo giá'}
                      </button>
                    </li>
                  );
                })}
              </ul>
              {ranked.length === 0 && <p className="mt-3 text-stone-600">Không có mã nào khớp lựa chọn này. Thử chọn "Không rõ" ở loại thảm.</p>}
              <p className="mt-4 text-xs text-stone-500">"Rất gần / Gần / Tham khảo" là mức chênh màu so với màu tham khảo của mã, chưa phải tỉ lệ phần trăm. Mã khác khổ (C1xx và C2xx) có cùng màu nên có thể hiện cạnh nhau.</p>
              <Link to="/bao-gia" className="mt-4 inline-block rounded-lg bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand-dark">Xem danh sách báo giá</Link>
            </>
          )}
        </section>
      )}
    </ToolShell>
  );
}

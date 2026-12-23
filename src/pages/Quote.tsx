import { useMemo, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Trash2, CheckCircle2 } from 'lucide-react';
import { useQuote } from '../context/QuoteContext';
import { resolveItem } from '../lib/quoteItem';
import { site, zaloHref, phoneHref, telegramHref } from '../config/site';
import { submitQuote } from '../lib/quote';
import { fmtM2, tamFromM2 } from '../lib/format';
import { money, priceKey, retailPriceOf, unitPrice } from '../data/priceFrom';
import { useSeo } from '../lib/seo';

const projectTypes = ['Văn phòng', 'Showroom / cửa hàng', 'Quán cà phê / nhà hàng', 'Khách sạn / homestay', 'Hội trường / sự kiện', 'Nhà ở', 'Khác'];
const phoneOk = (s: string) => /^(0|\+?84)\d{9,10}$/.test(s.replace(/[\s.\-]/g, ''));

export default function Quote() {
  useSeo('Danh sách báo giá', 'Gửi danh sách mã thảm và số m² để nhận báo giá thảm trơn trải sàn.', '/bao-gia');
  const { items, setQty, remove, clear } = useQuote();
  const loc = useLocation();
  const prefill = (loc.state as { note?: string } | null)?.note ?? '';
  const [form, setForm] = useState({ name: '', phone: '', area: '', projectType: projectTypes[0], note: prefill, website: '' });
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<string | null>(null);

  const rows = useMemo(
    () => items.map((i) => ({ ...i, p: resolveItem(i.id) })).filter((r): r is typeof r & { p: NonNullable<typeof r.p> } => !!r.p),
    [items],
  );
  const total = rows.reduce((s, r) => s + r.qty, 0);
  // Mốc giá tính theo tổng m² của các mã cùng dòng trong đơn. Khóa giá lấy từ slug của mã.
  const slugOf = (id: string) => id.replace(/^c:/, '');
  const lineQty = new Map<string, number>();
  for (const r of rows) {
    const k = priceKey(slugOf(r.id));
    if (k) lineQty.set(k, (lineQty.get(k) ?? 0) + r.qty);
  }
  const priceRow = (id: string) => {
    const s = slugOf(id);
    const retail = retailPriceOf(s);
    if (retail === null) return null;
    return { retail, price: unitPrice(s, lineQty.get(priceKey(s)!) ?? 0)! };
  };
  const sum = rows.reduce((a, r) => {
    const v = priceRow(r.id);
    return v ? { old: a.old + v.retail * r.qty, now: a.now + v.price * r.qty } : a;
  }, { old: 0, now: 0 });
  const unpriced = rows.filter((r) => !priceRow(r.id)).length;
  const missingQty = rows.some((r) => !(r.qty > 0));

  const on = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    if (rows.length === 0) return setErr('Danh sách đang trống. Hãy chọn ít nhất một mã thảm.');
    if (missingQty) return setErr('Còn mã chưa nhập số m². Ghi số ước lượng cũng được.');
    if (!form.name.trim()) return setErr('Vui lòng nhập tên.');
    if (!phoneOk(form.phone)) return setErr('Số điện thoại chưa đúng. Ví dụ 0912 345 678.');
    if (!form.area.trim()) return setErr('Vui lòng nhập khu vực giao hàng (quận/huyện, tỉnh/thành).');
    if (!agree) return setErr('Vui lòng đồng ý để được liên hệ lại về báo giá.');
    setBusy(true);
    const res = await submitQuote({
      ...form,
      items: rows.map((r) => ({ code: r.p.code, group: r.p.group, type: r.p.type, width: r.p.width, qtyM2: r.qty })),
    });
    setBusy(false);
    if (res.ok) { setDone(res.ref); clear(); } else setErr(res.error);
  };

  if (done) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <CheckCircle2 className="mx-auto h-14 w-14 text-brand" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold">Đã nhận yêu cầu báo giá</h1>
        <p className="mt-2 text-stone-600">Mã yêu cầu: <b>{done}</b>. Chúng tôi sẽ liên hệ qua số điện thoại bạn đã để lại.</p>
        <Link to="/mau-tham" className="mt-8 inline-block text-brand underline">Xem thêm mã thảm</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold">Danh sách báo giá</h1>
      {rows.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-stone-300 bg-white p-10 text-center">
          <p className="text-stone-600">Chưa có mã nào trong danh sách.</p>
          {prefill && <p className="mx-auto mt-4 max-w-2xl rounded-lg bg-teal-50 p-3 text-left text-sm text-teal-950">Nhu cầu của bạn: {prefill}<br />Chọn ít nhất một mã thảm, nhu cầu này sẽ được điền sẵn vào ghi chú.</p>}
          <Link to="/mau-tham" state={prefill ? { note: prefill } : undefined} className="mt-4 inline-block rounded-lg bg-brand px-5 py-2.5 font-semibold text-white">Chọn mã thảm</Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <div className="min-w-0 space-y-3">
            {rows.map((r) => (
              <div key={r.id} className="flex items-center gap-4 rounded-xl border border-stone-200 bg-white p-4">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-stone-200" style={r.p.swatch ? { backgroundColor: r.p.swatch } : undefined}>
                  {r.p.img && <img src={r.p.img} alt={`Thảm ${r.p.code}`} loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />}
                </div>
                <div className="min-w-0 flex-1">
                  <Link to={r.p.href} className="font-semibold hover:text-brand">{r.p.code}</Link>
                  <p className="truncate text-sm text-stone-500">{r.p.sub}</p>
                  {(() => {
                    const v = priceRow(r.id);
                    if (!v) return <p className="text-xs text-stone-500">Giá: liên hệ</p>;
                    const off = v.retail - v.price;
                    return (
                      <>
                        <p className="text-sm">
                          {off > 0 && <s className="mr-1 text-stone-400">{money(v.retail)}</s>}
                          <b className="text-brand">{money(v.price)} đ/m²</b> <span className="text-xs text-stone-600">chưa VAT</span>
                        </p>
                        {off > 0 && <p className="text-xs font-semibold text-red-700">Giảm {money(off)} đ/m²</p>}
                        {r.qty > 0 && <p className="text-xs text-stone-700">Thành tiền: {money(v.price * r.qty)} đ</p>}
                      </>
                    );
                  })()}
                  {r.p.type === 'tam' && r.qty > 0 && <p className="text-xs text-stone-500">≈ {tamFromM2(r.qty)} tấm</p>}
                </div>
                <label className="text-sm">
                  <span className="sr-only">Số m² của {r.p.code}</span>
                  <div className="flex items-center gap-1">
                    <input
                      inputMode="decimal"
                      value={r.qty > 0 ? String(r.qty) : ''}
                      onChange={(e) => setQty(r.id, parseFloat(e.target.value.replace(',', '.')) || 0)}
                      placeholder="0"
                      className={`w-24 rounded-lg border px-3 py-2 text-right ${r.qty > 0 ? 'border-stone-300' : 'border-amber-400 bg-amber-50'}`}
                    />
                    <span className="text-stone-500">m²</span>
                  </div>
                </label>
                <button onClick={() => remove(r.id)} aria-label={`Bỏ ${r.p.code}`} className="p-2 text-stone-400 hover:text-red-600">
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
            ))}
            <p className="px-1 text-sm text-stone-600">Tổng: <b>{fmtM2(total)} m²</b></p>
            {sum.now > 0 && (
              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <p className="text-lg">
                  Tạm tính: {sum.old > sum.now && <s className="mr-2 text-base text-stone-400">{money(sum.old)} đ</s>}
                  <b className="text-brand">{money(sum.now)} đ</b>
                  <span className="ml-2 inline-block rounded bg-amber-100 px-2 py-0.5 align-middle text-xs font-semibold text-amber-900">Chưa gồm VAT</span>
                </p>
                {sum.old > sum.now && <p className="text-sm font-semibold text-red-700">Bạn được giảm {money(sum.old - sum.now)} đ</p>}
                <p className="mt-1 text-sm text-stone-600">Giá tham khảo, chưa VAT, chưa gồm vận chuyển và thi công.{unpriced > 0 && ` Chưa gồm ${unpriced} mã cần liên hệ.`}</p>
              </div>
            )}
          </div>

          <form onSubmit={onSubmit} className="min-w-0 space-y-4 rounded-xl border border-stone-200 bg-white p-5" noValidate>
            <h2 className="text-lg font-semibold">Thông tin nhận báo giá</h2>
            <Field label="Tên của bạn *"><input value={form.name} onChange={on('name')} maxLength={80} autoComplete="name" className="input" /></Field>
            <Field label="Số điện thoại *"><input value={form.phone} onChange={on('phone')} inputMode="tel" autoComplete="tel" className="input" /></Field>
            <Field label="Khu vực giao hàng *"><input value={form.area} onChange={on('area')} maxLength={120} placeholder="Quận/huyện, tỉnh/thành" className="input" /></Field>
            <Field label="Loại công trình">
              <select value={form.projectType} onChange={on('projectType')} className="input">{projectTypes.map((t) => <option key={t}>{t}</option>)}</select>
            </Field>
            <Field label="Ghi chú (mặt bằng, tiến độ, yêu cầu khác)"><textarea value={form.note} onChange={on('note')} maxLength={1000} rows={3} className="input" /></Field>
            {/* Ô bẫy bot: người thật không thấy và không điền */}
            <div className="absolute -left-[9999px]" aria-hidden>
              <label>Website <input tabIndex={-1} autoComplete="off" value={form.website} onChange={on('website')} /></label>
            </div>
            <label className="flex items-start gap-2 text-sm text-stone-600">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1" />
              Tôi đồng ý để {site.brandName} liên hệ lại qua số điện thoại này về báo giá trên. Thông tin chỉ dùng cho việc báo giá và giao hàng.
            </label>
            {err && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
            <button disabled={busy} className="w-full rounded-lg bg-brand px-4 py-3 font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
              {busy ? 'Đang gửi…' : 'Gửi yêu cầu báo giá'}
            </button>
            {(zaloHref || phoneHref) && (
              <p className="text-center text-sm text-stone-500">
                Hoặc liên hệ trực tiếp:{' '}
                {zaloHref && <a className="text-brand underline" href={zaloHref} target="_blank" rel="noopener noreferrer">Zalo</a>}
                {zaloHref && telegramHref && ' · '}
                {telegramHref && <a className="text-brand underline" href={telegramHref} target="_blank" rel="noopener noreferrer">Telegram</a>}
                {(zaloHref || telegramHref) && phoneHref && ' · '}
                {phoneHref && <a className="text-brand underline" href={phoneHref}>Gọi điện</a>}
              </p>
            )}
          </form>
        </div>
      )}
      <style>{`.input{width:100%;border:1px solid #d6d3d1;border-radius:.5rem;padding:.5rem .75rem;background:#fff}`}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-stone-700">{label}</span>
      {children}
    </label>
  );
}

import { useState } from 'react';
import ToolShell from './ToolShell';
import raw from '../data/supplies.json';

interface S { id: string; name: string; for: ('cuon' | 'tam')[]; keyword: string; use: string; tips: string[] }
const items = raw as S[];
const q = encodeURIComponent;

export default function Supplies() {
  const [kind, setKind] = useState<'cuon' | 'tam'>('cuon');
  const list = items.filter((i) => i.for.includes(kind));
  return (
    <ToolShell
      title="Vật tư hỗ trợ thi công thảm"
      description="Danh sách vật tư thường cần khi thi công thảm cuộn hoặc thảm tấm: keo, băng keo, nẹp, lót đệm, dụng cụ cắt, kèm lưu ý chọn và nơi tìm mua."
      path="/cong-cu/vat-tu"
      intro="Chọn loại thảm để xem vật tư thường cần. Danh sách mang tính gợi ý chung, không ghi hãng hay giá."
      note="Liên kết Shopee và Lazada là tìm kiếm theo từ khóa, không phải quảng cáo hay đối tác. Luôn hỏi nhà cung cấp thảm loại keo và băng phù hợp với đúng loại thảm và mặt nền của bạn."
    >
      <div className="mb-6 flex gap-2">
        {(['cuon', 'tam'] as const).map((k) => (
          <button key={k} onClick={() => setKind(k)} className={`rounded-full border px-4 py-1.5 text-sm font-medium ${kind === k ? 'border-brand bg-brand text-white' : 'border-stone-300 bg-white'}`}>{k === 'cuon' ? 'Thảm cuộn' : 'Thảm tấm'}</button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {list.map((i) => (
          <div key={i.id} className="rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="font-semibold">{i.name}</h2>
            <p className="mt-1 text-sm text-stone-600">{i.use}</p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-stone-500">{i.tips.map((t) => <li key={t}>{t}</li>)}</ul>
            <p className="mt-3 text-sm">
              Tìm mua:{' '}
              <a className="text-brand underline" href={`https://shopee.vn/search?keyword=${q(i.keyword)}`} target="_blank" rel="noopener noreferrer nofollow">Shopee</a>
              {' · '}
              <a className="text-brand underline" href={`https://www.lazada.vn/catalog/?q=${q(i.keyword)}`} target="_blank" rel="noopener noreferrer nofollow">Lazada</a>
            </p>
          </div>
        ))}
      </div>
    </ToolShell>
  );
}

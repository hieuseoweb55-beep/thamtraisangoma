import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ToolShell, { inputCls } from './ToolShell';
import raw from '../data/installers.json';

interface Installer { id: string; name: string; phone: string; zalo?: string; province: string; districts?: string[]; skills?: ('cuon' | 'tam')[]; note?: string; consent: boolean }

// Chỉ hiển thị người đã đồng ý đăng thông tin (consent: true).
const all = (raw as Installer[]).filter((i) => i.consent === true);

export default function Installers() {
  const provinces = useMemo(() => Array.from(new Set(all.map((i) => i.province))).sort(), []);
  const [prov, setProv] = useState('');
  const list = all.filter((i) => !prov || i.province === prov);
  return (
    <ToolShell
      title="Thợ thảm trải sàn gợi ý"
      description="Danh sách thợ thi công thảm trải sàn theo khu vực, chỉ hiển thị người đã đồng ý đăng thông tin liên hệ."
      path="/cong-cu/tho-tham"
      intro="Gợi ý thợ thi công thảm theo khu vực. Chúng tôi chỉ đăng người đã đồng ý, và không chịu trách nhiệm thay cho thợ về giá hay chất lượng thi công."
      note="Hãy hỏi báo giá nhân công trước, xem công trình đã làm và thống nhất bằng văn bản khi công trình lớn. Danh sách do chúng tôi tổng hợp, không phải xếp hạng."
    >
      {all.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center">
          <p className="text-stone-700">Danh sách đang được cập nhật.</p>
          <p className="mt-1 text-sm text-stone-500">Bạn đang cần thợ? Hãy gửi yêu cầu, chúng tôi sẽ giới thiệu theo khu vực của bạn.</p>
          <Link to="/bao-gia" state={{ note: 'Tôi cần được giới thiệu thợ thi công thảm tại khu vực: ' }} className="mt-4 inline-block rounded-lg bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand-dark">Nhờ giới thiệu thợ</Link>
        </div>
      ) : (
        <>
          <label className="mb-4 block max-w-xs text-sm font-medium">Tỉnh / thành
            <select className={inputCls} value={prov} onChange={(e) => setProv(e.target.value)}>
              <option value="">Tất cả</option>{provinces.map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            {list.map((i) => (
              <div key={i.id} className="rounded-xl border border-stone-200 bg-white p-5">
                <h2 className="font-semibold">{i.name}</h2>
                <p className="text-sm text-stone-600">{i.province}{i.districts?.length ? `: ${i.districts.join(', ')}` : ''}</p>
                {i.skills && <p className="mt-1 text-sm text-stone-500">{i.skills.map((s) => (s === 'cuon' ? 'Thảm cuộn' : 'Thảm tấm')).join(', ')}</p>}
                {i.note && <p className="mt-2 text-sm text-stone-600">{i.note}</p>}
                <p className="mt-3 text-sm"><a className="font-semibold text-brand" href={`tel:${i.phone.replace(/\s/g, '')}`}>{i.phone}</a></p>
              </div>
            ))}
          </div>
        </>
      )}
    </ToolShell>
  );
}

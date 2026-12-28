// RAG nhỏ: các đoạn chính sách lấy từ Sổ tay tư vấn Easy Carpet (nhãn CHỐT/HÀNG) + thông số từng mã. Không có giá tổng kho.
import catalog from '../../src/data/catalog.json' with { type: 'json' };
import specs from '../../src/data/catalogSpecs.json' with { type: 'json' };
import colors from '../../src/data/products.json' with { type: 'json' };
import { vatPct } from './vat.ts';
import { packOf, packRows, PAUSED } from '../../src/lib/packaging.ts';

interface Cat { c: string; s: string; t: string; l: string }
const CAT = catalog as unknown as Cat[];
const SPEC = specs as unknown as Record<string, { f: [string, string][] }>;

export const noDau = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const tok = (s: string) => noDau(s).split(/[^a-z0-9]+/).filter((w) => w.length > 1);

// {VAT} được thay bằng mức VAT hiện hành lúc khách hỏi (xem vat.ts).
export const RULES: { tieu_de: string; noi_dung: string }[] = [
  { tieu_de: 'Giá và VAT', noi_dung: 'Giá là đồng/m², chưa VAT {VAT}%, chưa gồm vận chuyển và thi công. Mốc giá tính theo tổng m² các mã cùng dòng trong một đơn. Chỉ báo giá bán của Easy Carpet, không nêu hay đoán giá đầu vào. Có xuất hóa đơn VAT, giá có VAT bằng giá bán cộng {VAT}%. Mã chưa có giá thì nói liên hệ lại, không đoán. Thảm mỹ thuật báo liên hệ.' },
  { tieu_de: 'Gợi ý lên mốc giá', noi_dung: 'Khi số m² khách cần nằm sát dưới một mốc (20, 101, 201, 300, 500, 700, 900), so tổng tiền khi mua lên mốc kế tiếp; nếu rẻ hơn thì chủ động báo cho khách kèm con số. Không ép, không gợi ý giảm giá. Dùng tinh_gia_ship hoặc tra_thong_so để lấy giá hai mốc rồi nhân tính.' },
  { tieu_de: 'Tính số lượng', noi_dung: 'Thảm cuộn tính theo mét dài cắt nguyên khổ, phần dư do khổ thảm khách chịu: phòng 3x3 m vẫn mua 3 m dài. Mét dài làm tròn lên 0,1 m. Phòng 7x5 m khổ 4 m thì mua 2 tấm 5x4 m, thừa 1x5 m. Dải nối tối đa 50% khổ; nêu hai phương án tiết kiệm (nhiều mối) và đẹp (ít mối), hạn chế nối giữa phòng. Thảm tấm: phần thiếu 30 đến 50% tấm thì một tấm cắt đôi dùng hai chỗ, trên 50% tính nguyên tấm. 1 m² bằng 4 tấm 50x50. Mua tối thiểu: cuộn 1 m dài, tấm 4 tấm. Thảm tấm nên mua dư 5% để thay sau. Không tự tính phòng nhiều góc, mời khách gửi kích thước.' },
  { tieu_de: 'Thảm hoa văn', noi_dung: 'Thảm hoa văn được tự báo giá. Số m² phải cắt còn tùy bước hoa nên tổng tiền chỉ là tạm tính tới khi tính xong so hoa. Không có đúng mẫu khách tả thì đưa mẫu gần nhất của công ty, không từ chối trơn.' },
  { tieu_de: 'Thi công và vệ sinh', noi_dung: 'Easy Carpet không tự thi công, có giới thiệu thợ. Công tham khảo 30.000đ/m², tối thiểu 500.000đ một lần đi. Nền cần phẳng, khô, sạch; nền ẩm phải xử lý trước. Phụ kiện (lót 8 mm, băng keo, nẹp đinh) chưa có giá bán trong hệ thống, khách hỏi thì nói em kiểm tra rồi báo lại. Vệ sinh: hút bụi thường xuyên, vết bẩn thấm ngay, không chà mạnh.' },
  { tieu_de: 'Chống cháy', noi_dung: 'Manila, Wilton, Sky có tiêu chuẩn chống cháy nhưng chưa có giấy tờ: nói để em gửi thông số sau. Không nói là không cháy. Không nói các dòng khác có chứng nhận.' },
  { tieu_de: 'Giao hàng và ship', noi_dung: 'Đơn trên 3 triệu được hỗ trợ ship đến 20 km, có mức trần; xa hơn hoặc vượt trần thì khách bù. Số tiền bù luôn lấy từ công cụ tinh_gia_ship, không tự tính. Khi khách bù chỉ báo số tiền bù, số km và loại xe. Không nói chính sách 5%, mức trần, số được hỗ trợ hay tổng cước. Khách hỏi vì sao phải bù: chính sách bên em chỉ hỗ trợ đến 20 km và một phần phí cho từng loại phương tiện. Giao nội thành trong ngày. Đi tỉnh gửi chành, khách trả cước chành xe và bốc xếp. Hàng chuyển từ Hà Nội: chờ chuyến công ty khoảng 10 ngày thì miễn phí, cần gấp khoảng 4 ngày thì khách chịu cước; đưa phương án miễn phí trước. Chỉ tính ship nội thành TP.HCM.' },
  { tieu_de: 'Thời gian giao', noi_dung: 'Thời gian đi đường ước tính: xe máy 4 phút mỗi km, van 6 phút mỗi km, xe tải 7 phút mỗi km. Xe máy và van chạy được từ 7:00. Xe tải vào nội thành chỉ được chạy 9:00 đến 16:00 và 20:00 đến 6:00, nên giao sáng bằng xe tải thì xe chỉ xuất phát từ 9:00. Ví dụ 16 km: xe tải xuất 9:00 đến khoảng 10:52, van xuất 7:00 đến khoảng 8:36, xe máy xuất 7:00 đến khoảng 8:04. Sau khi khách chuyển cọc, cần dư khoảng 30 phút cho kế toán kiểm tra tiền (tiền đôi khi về chậm) rồi kho cắt hàng 30 phút, xe mới xuất; đơn giao ngay cũng tính như vậy. Khách cọc sớm thì hàng được giữ từ sớm và kịp tiến độ giao. Giờ giao chính xác luôn lấy từ công cụ uoc_gio_giao và chỉ là ước tính, tư vấn viên xác nhận lịch giao sau khi nhận cọc.' },
  { tieu_de: 'Cọc và thanh toán', noi_dung: 'Cọc theo giá trị đơn: trên 10 triệu cọc 10%; trên 5 đến 10 triệu cọc 20%; từ 5 triệu trở xuống trả hết hoặc cọc 30%. Cọc tính trên tiền hàng gồm VAT, không gồm cước. Phần còn lại trả khi nhận hàng sau khi khách kiểm đủ. Cần chuyển hàng thì gợi ý cọc giữ hàng. Đơn khách yêu cầu giao đến tận nơi BẮT BUỘC cọc theo quy định trên, cọc xong mới giao; chưa cọc thì không hẹn giao. Khách chuyển khoản theo thông tin từ công cụ thong_tin_chuyen_khoan, tư vấn viên xác nhận khi nhận được cọc.' },
  { tieu_de: 'Đổi trả', noi_dung: 'Hàng đã cắt không đổi trả. Thảm tấm chưa dùng đổi trong 30 ngày, khách chịu ship. Lỗi sản xuất báo trong 7 ngày và trước khi thi công thì đổi.' },
  { tieu_de: 'Bộ mẫu', noi_dung: 'Bộ mẫu miễn phí hoàn toàn là thế mạnh, chủ động nêu. Đưa cách không tốn tiền trước: mời khách đến xem mẫu (phải hẹn trước), liên hệ 0995 858 122 (điện thoại, Zalo, Telegram). Trước khi bàn cách có phí, gửi ảnh và video mẫu qua Zalo. Chỉ khi khách không đến được mới nói gửi mẫu: khách trả cước gửi (nội thành đi chậm khoảng 30.000 đến 40.000đ), báo trước khi gửi. Đã hứa gửi mẫu thì phải lấy đủ tên và số điện thoại (dùng ghi_lien_he).' },
  { tieu_de: 'Hàng mình không có', noi_dung: 'Luôn hướng khách về sản phẩm đang có, không trả lời không có rồi dừng. Hàng mình không có thì nhận tìm giúp qua đại lý khác, hỏi được hàng và giá rồi mới hứa. Mất khách là mất tiền nhưng không giữ khách bằng cách nói sai.' },
  { tieu_de: 'Các dòng hàng', noi_dung: 'Rainbow C: cuộn, PP sợi vòng đế cước, dày 5,5 mm, C101-C106 khổ 3,66 m, C201-C207 khổ 4 m, phổ thông nhiều màu. Rainbow 866: cuộn khổ 4 m dày 5 mm, tiết kiệm nhất. Rainbow PT: cuộn 3,66 m, sợi cắt dày 10 mm, êm và sang hơn, chỉ có PT03, PT04, PT05, PT06, PT08 (không có PT07). Sapphire: tấm 50x50 cm đế PVC dày 5 mm, dễ thay từng tấm. Cùng đuôi màu thì C1xx và C2xx chỉ khác khổ, riêng C207 chỉ có khổ 4 m. Màu: đỏ (C101, C201, C207, 866-01, PT08, Sapphire C11), xám (C102, C202, 866-02, 866-09 đậm, PT06, Sapphire C02, C09), vàng be (C103, C203, 866-04, PT03, PT05, Sapphire C01), xanh (C104, C204 đậm, C105, C205 nhạt, 866-03 nhạt, 866-05, Sapphire C10), nâu (C106, C206, PT04), đen (Sapphire C05).' },
  { tieu_de: 'Tồn kho', noi_dung: 'Tồn kho tra lúc khách hỏi bằng tra_ton_kho, số thay đổi liên tục. Số tồn chưa gồm đầu Hà Nội: khi thiếu thì nói em kiểm tra đầu Hà Nội rồi báo lại. Không nói con số tồn cụ thể, chỉ nói còn hay không đủ.' },
  { tieu_de: 'Nhận diện và giới thiệu', noi_dung: 'Giới thiệu là trợ lý AI một lần ở đầu cuộc trò chuyện, sau đó nói chuyện bình thường. Khách gửi ảnh hỏi có hàng này không: báo nhận ngay kèm một câu hỏi dễ (ví dụ thảm tấm hay thảm cuộn) rồi mới tra. Câu nào không có trong tài liệu: nói em kiểm tra rồi báo lại, không đoán.' },
];

interface Doc { id: string; title: string; text: string; words: Set<string> }
const DOCS: Doc[] = [];
for (const r of RULES) DOCS.push({ id: 'r:' + r.tieu_de, title: r.tieu_de, text: r.noi_dung, words: new Set(tok(r.tieu_de + ' ' + r.noi_dung)) });
const LINE_NOTE: Record<string, string> = {};
for (const x of CAT) {
  const f = SPEC[x.s]?.f ?? [];
  const text = `${x.c} dòng ${x.l}. ` + f.map(([k, v]) => `${k}: ${v}`).join('; ');
  DOCS.push({ id: 'm:' + x.s, title: `Mã ${x.c}`, text, words: new Set(tok(x.c + ' ' + x.l + ' ' + text)) });
  LINE_NOTE[x.l] = LINE_NOTE[x.l] || '';
}

export function searchKb(q: string): { tieu_de: string; noi_dung: string }[] {
  const qs = tok(q).slice(0, 20);
  if (!qs.length) return [];
  const scored = DOCS.map((d) => {
    let s = 0;
    for (const w of qs) if (d.words.has(w)) s += d.id.startsWith('r:') ? 2 : 3;
    for (const w of qs) if (noDau(d.title).includes(w)) s += 3;
    return { d, s };
  }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 4);
  return scored.map(({ d }) => ({ tieu_de: d.title, noi_dung: d.text.replaceAll('{VAT}', String(vatPct())).slice(0, 900) }));
}

const norm = (s: string) => s.toUpperCase().replace(/[\s_\-]/g, '');
/** Thông số một mã khách hỏi: dòng, thông số từ web tổng kho (chỉ trường kỹ thuật), quy cách đóng gói, trạng thái ngừng kinh doanh. */
export function thongSoMa(ma: string, productId: string | null): Record<string, unknown> {
  const n = norm(ma);
  const x = CAT.find((c) => norm(c.c) === n) ?? CAT.find((c) => norm(c.s) === n);
  if (!x) return productId ? { dong_hang: productId, ghi_chu: 'Chưa có thông số chi tiết của mã này trong dữ liệu. Nói em kiểm tra rồi báo lại.' } : { loi: `Không tìm thấy mã "${ma.slice(0, 30)}".` };
  const pack = packOf(x.s, x.l);
  const out: Record<string, unknown> = { ma: x.c, dong: x.l, loai: x.t === 'tam' ? 'thảm tấm' : x.t === 'cuon' ? 'thảm cuộn' : x.t === 'trangtri' ? 'thảm trang trí' : 'khác', thong_so: Object.fromEntries((SPEC[x.s]?.f ?? []).slice(0, 14)) };
  if (pack) out.quy_cach_dong_goi = Object.fromEntries(packRows(pack));
  if (PAUSED.has(x.s)) out.luu_y = 'Mã này tạm ngừng kinh doanh, hướng khách sang mã tương tự.';
  return out;
}

/** Tìm mã theo loại, màu, dòng hàng. Màu chỉ có cho một số mã (products.json); mã khác trả mau=null. Không có giá ở đây. */
export function timHangTheoTieuChi(a: { loai?: string; mau?: string; dong?: string }, vmau?: Map<string, string>): { ma: string; dong: string; loai: string; mau: string | null }[] {
  const col = new Map((colors as { code: string; color?: string; family?: string }[]).map((x) => [norm(x.code), `${x.color ?? ''} ${x.family ?? ''}`.trim()]));
  const loai = noDau(String(a.loai ?? '')), mau = noDau(String(a.mau ?? '')).trim(), dong = noDau(String(a.dong ?? '')).trim();
  const kind = loai.includes('cuon') ? 'cuon' : loai.includes('tam') ? 'tam' : loai.includes('trang') || loai.includes('my thuat') ? 'trangtri' : '';
  const out: { ma: string; dong: string; loai: string; mau: string | null; s: string }[] = [];
  for (const x of CAT) {
    if (PAUSED.has(x.s)) continue;
    if (kind && x.t !== kind) continue;
    if (dong && !noDau(x.l).includes(dong)) continue;
    const m = col.get(norm(x.c)) ?? vmau?.get(norm(x.c)) ?? null;
    if (mau && !(m && noDau(m).includes(mau))) continue;
    out.push({ ma: x.c, dong: x.l, loai: x.t === 'tam' ? 'thảm tấm' : x.t === 'cuon' ? 'thảm cuộn' : x.t === 'trangtri' ? 'thảm trang trí' : 'khác', mau: m, s: x.s });
  }
  return out;
}

// Nội dung kiến thức tổng quát về ngành thảm. Không ghi giá thị trường cụ thể ở đây vì giá thay đổi.
// Khi sửa: mỗi bài có slug (đường dẫn), title, description (cho Google), và danh sách khối nội dung.
export type Block =
  | { t: 'h2'; x: string }
  | { t: 'p'; x: string }
  | { t: 'ul'; x: string[] }
  | { t: 'table'; head: string[]; rows: string[][] }
  | { t: 'note'; x: string }
  | { t: 'img'; src: string; alt: string; w?: number; h?: number; cap?: string }
  | { t: 'video'; id: string; title: string; cap?: string }; // id: mã video YouTube, dạng dọc (Shorts)

export type Category = 'Kiến thức' | 'Thi công' | 'Giá cả';
export const categories: Category[] = ['Kiến thức', 'Thi công', 'Giá cả'];

export interface Article {
  slug: string;
  category: Category;
  date: string;      // ngày đăng, dạng YYYY-MM-DD
  updated: string;   // ngày cập nhật gần nhất
  basis: string;     // cơ sở nội dung, hiển thị cho người đọc và AI biết độ tin cậy
  title: string;
  description: string;
  minutes: number;
  cover?: string;    // ảnh đại diện (ảnh phòng trong bài), dùng ở danh sách, đầu bài và khi chia sẻ link
  tool?: { to: string; label: string };
  body: Block[];
}

export const articles: Article[] = [
  {
    slug: 'chon-tham-cuon-tron-hay-hoa-van',
    cover: '/anh/chon-tham-cuon-tron-hay-hoa-van/9.jpg',
    category: 'Kiến thức',
    date: '2026-12-28',
    updated: '2026-12-28',
    basis: 'Tổng hợp từ HGTV, FloorCalc (nguồn nước ngoài, link ở cuối bài) và kinh nghiệm chung trong ngành. Ảnh không gian là ảnh phối cảnh do AI tạo.',
    title: 'Chọn thảm cuộn: trơn hay hoa văn, sợi vòng hay sợi cắt?',
    description: 'Các điểm nên xem trước khi chốt thảm cuộn: kiểu sợi, chất sợi, mật độ, trơn hay hoa văn, khổ thảm, đường nối và lớp lót, kèm ví dụ tính m².',
    minutes: 4,
    tool: { to: '/cong-cu/tinh-m2', label: 'Tính m² thảm cho phòng của bạn' },
    body: [
      { t: 'p', x: 'Nhiều người chọn thảm theo màu trước, trải xong mới thấy nhanh xẹp, lộ đường nối hoặc phải mua dư nhiều. Bài này đi qua các điểm nên xem trước khi chốt.' },
      { t: 'video', id: 'DW6KPbMlS8o', title: 'Chọn thảm cuộn: trơn hay hoa văn, sợi vòng hay sợi cắt?', cap: 'Video tóm tắt bài viết, 78 giây. Ảnh phối cảnh do AI tạo, chỉ mang tính minh họa' },
      { t: 'img', src: '/anh/chon-tham-cuon-tron-hay-hoa-van/1.jpg', alt: 'Phòng ngủ trải thảm (ảnh minh họa)', w: 1376, h: 768, cap: 'Ảnh phối cảnh do AI tạo, chỉ mang tính minh họa' },
      { t: 'h2', x: '1. Kiểu sợi: vòng hay cắt' },
      { t: 'p', x: '**Sợi vòng** là sợi uốn thành vòng nhỏ, đầu sợi không bị xén. Mặt thảm chắc, chịu đi lại tốt, ít lộ vết chân, hợp văn phòng, hành lang. Điểm trừ: độ êm ít hơn, móng thú cưng có thể móc vào vòng sợi.' },
      { t: 'p', x: '**Sợi cắt** là loại đã xén đầu vòng. Đi êm và mềm chân hơn, nhìn sang, nhưng dễ in dấu chân và vết kê đồ, hợp phòng ngủ hoặc nơi ít đi lại.' },
      { t: 'img', src: '/anh/chon-tham-cuon-tron-hay-hoa-van/2.jpg', alt: 'Mặt thảm nhìn gần (ảnh minh họa)', w: 600, h: 600, cap: 'Ảnh minh họa' },
      { t: 'h2', x: '2. Chất sợi' },
      { t: 'ul', x: [
        '**Nylon:** bền, đàn hồi tốt, hay dùng cho nơi đông người.',
        '**Polypropylene (PP):** giá dễ chịu, chịu ẩm tốt, thường làm sợi thấp.',
        '**Len:** tự nhiên, êm, giá cao hơn.',
      ] },
      { t: 'p', x: 'Hỏi người bán rõ chất sợi của đúng mã anh chị định mua, vì nhìn bằng mắt rất khó phân biệt.' },
      { t: 'h2', x: '3. Mật độ sợi' },
      { t: 'p', x: 'Cùng chất sợi, sợi càng dày đặc thì càng lâu xẹp. Cách thử nhanh: uốn cong miếng mẫu, nếu lộ lớp đế nhiều là thảm thưa. Chiều cao sợi lớn chưa chắc bền hơn; nơi đi nhiều nên ưu tiên sợi thấp và dày.' },
      { t: 'img', src: '/anh/chon-tham-cuon-tron-hay-hoa-van/6.jpg', alt: 'Cầu thang trải thảm (ảnh minh họa)', w: 1376, h: 768, cap: 'Ảnh phối cảnh do AI tạo, chỉ mang tính minh họa' },
      { t: 'h2', x: '4. Trơn hay hoa văn' },
      { t: 'p', x: '**Thảm trơn, vân nhẹ:** phòng thoáng, dễ phối đồ, ghép nối không cần so hoa. Bù lại dễ lộ vết bẩn, nhất là màu rất sáng hoặc rất tối.' },
      { t: 'p', x: '**Thảm hoa văn, vân loang:** che vết bẩn và dấu chân tốt, hợp nhà hàng, sảnh. Khi ghép phải so bước hoa nên hao hụt cao hơn. Hoa văn lớn trong phòng nhỏ dễ gây rối mắt.' },
      { t: 'img', src: '/anh/chon-tham-cuon-tron-hay-hoa-van/9.jpg', alt: 'Phòng khách thảm vân (ảnh minh họa)', w: 900, h: 481, cap: 'Ảnh phối cảnh do AI tạo, chỉ mang tính minh họa' },
      { t: 'img', src: '/anh/chon-tham-cuon-tron-hay-hoa-van/5.jpg', alt: 'Phòng ngủ thảm trơn (ảnh minh họa)', w: 1376, h: 768, cap: 'Ảnh phối cảnh do AI tạo, chỉ mang tính minh họa' },
      { t: 'h2', x: '5. Khổ thảm quyết định số m² phải mua' },
      { t: 'p', x: 'Thảm cuộn cắt theo mét dài từ cuộn, khổ thường gặp 3,66 m hoặc 4 m. Phần dư do khổ vẫn tính tiền.' },
      { t: 'ul', x: [
        'Phòng 3 × 3 m, khổ 3,66 m: mua 3 m dài = **10,98 m²** cho sàn 9 m².',
        'Phòng 7 × 5 m, khổ 4 m: mua 2 tấm 4 × 5 m = **40 m²** cho sàn 35 m².',
      ] },
      { t: 'p', x: 'Đo cả hai chiều, so với khổ của mã đã chọn rồi mới tính tiền. Thảm hoa văn cần thợ tính riêng.' },
      { t: 'img', src: '/anh/chon-tham-cuon-tron-hay-hoa-van/7.jpg', alt: 'Nhà hàng trải thảm (ảnh minh họa)', w: 1376, h: 768, cap: 'Ảnh phối cảnh do AI tạo, chỉ mang tính minh họa' },
      { t: 'h2', x: '6. Chiều sợi và đường nối' },
      { t: 'p', x: 'Các tấm ghép phải cùng một chiều sợi, nếu ngược chiều sẽ thấy hai màu khác nhau. Đặt đường nối ở nơi ít đi lại, tránh giữa cửa ra vào. Càng ít nối càng đẹp và bền, dù có thể tốn thêm vài mét.' },
      { t: 'img', src: '/anh/chon-tham-cuon-tron-hay-hoa-van/10.jpg', alt: 'Sảnh trải thảm liền mạch (ảnh minh họa)', w: 1376, h: 768, cap: 'Ảnh phối cảnh do AI tạo, chỉ mang tính minh họa' },
      { t: 'h2', x: '7. Lớp lót dưới thảm' },
      { t: 'p', x: 'Lót giúp đi êm, giảm tiếng ồn và che bớt gợn nhỏ của nền. Độ dày thường gặp là 5, 8 và 10 mm. Nơi kéo ghế có bánh xe nhiều không nên lót quá dày vì mặt thảm dễ lún, gợn sóng. Nền cần khô, phẳng và sạch trước khi trải.' },
      { t: 'h2', x: '8. Giữ thảm bền' },
      { t: 'ul', x: [
        'Hút bụi đều, lối đi nhiều thì hút thường hơn.',
        'Nước đổ: thấm ngay bằng khăn trắng, ấn thấm từ ngoài vào, không chà mạnh.',
        'Đặt thảm chùi chân ở cửa để giảm cát bụi.',
        'Kê đệm dưới chân đồ nặng, thỉnh thoảng đổi vị trí.',
      ] },
      { t: 'h2', x: '9. Trước khi chốt' },
      { t: 'ul', x: [
        'Xem mẫu thật dưới ánh sáng của phòng.',
        'Ghi đúng mã, khổ và số mét dài.',
        'Hỏi rõ có gồm keo, lót và công thi công không.',
        'Đặt đủ một lần để tránh lệch màu giữa các lô.',
      ] },
      { t: 'p', x: 'Anh chị có thể tính diện tích và xem giá theo số lượng tại [easycarpet.io.vn](https://easycarpet.io.vn).' },
      { t: 'h2', x: 'Nguồn tham khảo' },
      { t: 'ul', x: [
        'HGTV, hướng dẫn về thảm: https://www.hgtv.com/design/remodel/interior-remodel/carpet-101',
        'FloorCalc, so hoa văn: https://floorcalc-pro.vercel.app/guides/what-is-pattern-match-in-carpet',
        'FloorCalc, chiều đường nối: https://floorcalc-pro.vercel.app/guides/carpet-seam-direction-guide',
      ] },
    ],
  },
  {
    slug: 'tham-cuon-hay-tham-tam-cho-van-phong',
    category: 'Kiến thức',
    date: '2026-12-23',
    updated: '2026-12-23',
    basis: 'Tổng hợp từ Home Depot, DG Floors, Indesignlive (nguồn nước ngoài) và kinh nghiệm chung trong ngành. Hình minh họa là hình vẽ.',
    title: 'Thảm cuộn hay thảm tấm: chọn loại nào cho văn phòng?',
    description: 'So sánh thảm cuộn và thảm tấm cho văn phòng: giá, thi công, hao hụt, sửa chữa, kèm ví dụ tính cho phòng 7 x 5 m.',
    minutes: 4,
    tool: { to: '/cong-cu/tinh-m2', label: 'Tính m² thảm cho phòng của bạn' },
    body: [
      { t: 'p', x: 'Văn phòng hay sửa đổi, có dây đi dưới sàn hoặc mặt bằng nhiều góc cạnh thì nên chọn thảm tấm. Phòng rộng, vuông vắn, ít thay đổi và muốn bề mặt liền mạch thì thảm cuộn đáng cân nhắc.' },
      { t: 'img', src: '/anh/tham-cuon-hay-tham-tam/1-mo-bai.png', alt: 'Thảm cuộn và thảm tấm' },
      { t: 'h2', x: 'So sánh nhanh' },
      { t: 'table', head: ['Tiêu chí', 'Thảm cuộn', 'Thảm tấm'], rows: [
        ['Giá vật liệu', 'Thường thấp hơn', 'Thường cao hơn'],
        ['Thi công', 'Cắt theo phòng, cần thợ tay nghề', 'Lát từng tấm, nhanh hơn'],
        ['Hao hụt', 'Nhiều hơn', 'Ít hơn'],
        ['Sửa chỗ hỏng', 'Khó, miếng vá dễ lộ', 'Thay đúng tấm hỏng'],
        ['Bề mặt', 'Liền mạch', 'Thấy đường ghép'],
        ['Nền bên dưới', 'Lớp lót che bớt lỗi nền', 'Dễ lộ chỗ nền không phẳng'],
      ] },
      { t: 'p', x: 'Bảng tổng hợp từ Home Depot và DG Floors, viết cho thị trường Mỹ, nơi thảm cuộn thường có lớp lót. Về hao hụt, một bài trên Indesignlive đưa con số tới 25% với thảm cuộn và 1–3% với thảm tấm. Mức thực tế tùy kích thước phòng.' },
      { t: 'h2', x: 'Chọn theo không gian' },
      { t: 'table', head: ['Không gian', 'Nên chọn', 'Lý do'], rows: [
        ['Khu làm việc mở', 'Thảm tấm', 'Đi lại nhiều, hỏng đâu thay đó'],
        ['Chỗ có ổ điện, dây âm sàn', 'Thảm tấm', 'Nhấc tấm lên khi cần sửa'],
        ['Phòng họp, phòng giám đốc vuông vắn', 'Thảm cuộn', 'Liền mạch, nhìn sang hơn'],
        ['Văn phòng thuê, sắp chuyển', 'Thảm tấm', 'Dễ tháo và dùng lại hơn'],
      ] },
      { t: 'img', src: '/anh/tham-cuon-hay-tham-tam/2-khu-vuc.png', alt: 'Gợi ý chọn thảm theo khu vực văn phòng' },
      { t: 'h2', x: 'Ví dụ: phòng 7 × 5 m (35 m²)' },
      { t: 'ul', x: [
        'Thảm cuộn khổ 4 m: mua 2 tấm, mỗi tấm 5 × 4 m, tổng 40 m². Dải dư 1 × 5 m khách vẫn phải trả tiền.',
        'Thảm tấm 50 × 50 cm, thùng 6 m²: mua 6 thùng, tổng 36 m².',
      ] },
      { t: 'img', src: '/anh/tham-cuon-hay-tham-tam/3-vi-du-7x5.png', alt: 'So sánh lượng thảm phải mua cho phòng 7 × 5 m' },
      { t: 'p', x: 'Vì vậy đừng chỉ so giá mỗi mét vuông. Hãy so tổng số mét phải mua, cộng keo và công thi công.' },
      { t: 'h2', x: 'Lưu ý trước khi đặt' },
      { t: 'ul', x: [
        'Thảm cuộn hoa văn phải khớp bước hoa khi ghép, nên hao hụt cao hơn thảm trơn. Hãy hỏi thợ trước khi mua.',
        'Thợ thường hạn chế ghép nhiều miếng nhỏ vì mối nối xấu.',
        'Với thảm tấm, nên giữ lại vài tấm dự phòng cùng lô để thay sau này.',
      ] },
    ],
  },
  {
    slug: 'phan-loai-tham-trai-san',
    category: 'Kiến thức',
    date: '2026-12-18',
    updated: '2026-12-18',
    basis: 'Tổng hợp kiến thức chung của ngành thảm trải sàn. Chưa đối chiếu với tiêu chuẩn kỹ thuật hay hướng dẫn riêng của từng nhà sản xuất.',
    title: 'Phân loại thảm trải sàn: cuộn, tấm, chất liệu sợi và cấu trúc bề mặt',
    description: 'Cách phân loại thảm trải sàn theo hình thức, chất liệu sợi, cấu trúc bề mặt và lớp đế, để chọn đúng loại cho công trình.',
    minutes: 6,
    tool: { to: '/cong-cu/chon-tham', label: 'Dùng công cụ gợi ý loại thảm' },
    body: [
      { t: 'p', x: 'Cùng gọi là thảm trải sàn nhưng các loại khác nhau khá nhiều về cách thi công, độ bền, cảm giác khi đi và chi phí. Có bốn cách phân loại hay dùng, bạn chỉ cần nắm bốn cách này là đọc được hầu hết bảng thông số.' },
      { t: 'h2', x: '1. Theo hình thức: thảm cuộn, thảm tấm, thảm mỹ thuật' },
      { t: 'table', head: ['Loại', 'Đặc điểm', 'Thường hợp với'], rows: [
        ['Thảm cuộn', 'Cuộn dài, khổ rộng (ví dụ 3,66 m hoặc 4 m), trải liền ít đường nối', 'Mặt bằng rộng, hình dạng đơn giản'],
        ['Thảm tấm', 'Tấm vuông (phổ biến 50 x 50 cm), lát ghép, thay từng tấm được', 'Mặt bằng nhiều góc cạnh, nơi có thể cần thay cục bộ'],
        ['Thảm mỹ thuật', 'Thảm có họa tiết thiết kế, thường bán theo cuộn hoặc tấm lớn', 'Điểm nhấn thẩm mỹ, không gian cần phong cách riêng'],
      ] },
      { t: 'h2', x: '2. Theo chất liệu sợi' },
      { t: 'ul', x: [
        'Polypropylene (PP): phổ biến ở thảm trải sàn thương mại, giá dễ tiếp cận, ít thấm nước.',
        'Nylon: thường được xem là bền và đàn hồi tốt, giá cao hơn PP.',
        'Polyester: mềm, màu tươi, nhưng thường kém đàn hồi hơn nylon ở nơi đi lại nhiều.',
        'Len: cảm giác cao cấp, giá cao, cần chăm sóc kỹ hơn.',
      ] },
      { t: 'note', x: 'Mỗi nhà sản xuất có công nghệ riêng nên đây chỉ là xu hướng chung. Hãy so sánh theo thông số cụ thể của từng mã, đừng chỉ dựa vào tên chất liệu.' },
      { t: 'h2', x: '3. Theo cấu trúc bề mặt' },
      { t: 'ul', x: [
        'Sợi vòng (loop pile): các sợi uốn thành vòng, bề mặt chắc, ít bị xù, thường dùng nơi đi lại nhiều.',
        'Sợi cắt (cut pile): đầu sợi được xén, bề mặt mềm và êm hơn, dễ thấy vết chân hơn.',
        'Kết hợp vòng và cắt (cut and loop): tạo họa tiết nổi trên cùng một tấm thảm.',
      ] },
      { t: 'h2', x: '4. Theo lớp đế' },
      { t: 'p', x: 'Lớp đế giữ sợi, quyết định độ ổn định kích thước và cách thi công. Các đế thường gặp: đế cước (dệt, hay gặp ở thảm cuộn), đế PVC (thảm tấm), đế bitum hoặc đế cao su. Thảm tấm đế cứng nằm phẳng tốt hơn, thảm cuộn đế mềm dễ uốn theo mặt bằng.' },
      { t: 'p', x: 'Bước tiếp theo: đọc hiểu các con số độ dày, trọng lượng, khổ trong bài Cách đọc thông số thảm.' },
    ],
  },
  {
    slug: 'cach-doc-thong-so-tham',
    category: 'Kiến thức',
    date: '2026-12-18',
    updated: '2026-12-18',
    basis: 'Tổng hợp kiến thức chung của ngành thảm trải sàn. Chưa đối chiếu với tiêu chuẩn kỹ thuật hay hướng dẫn riêng của từng nhà sản xuất.',
    title: 'Cách đọc thông số thảm: độ dày, trọng lượng g/m², mật độ, khổ',
    description: 'Hiểu các thông số trên bảng thông số thảm trải sàn: tổng độ dày, trọng lượng g/m², cấu trúc sợi, khổ cuộn, và cách so sánh giữa các mã.',
    minutes: 6,
    tool: { to: '/cong-cu/quy-doi', label: 'Quy đổi m², tấm và trọng lượng' },
    body: [
      { t: 'p', x: 'Bảng thông số thảm thường có vài dòng như độ dày, trọng lượng, khổ. Đọc đúng giúp bạn so sánh hai báo giá cho công bằng.' },
      { t: 'h2', x: 'Tổng độ dày' },
      { t: 'p', x: 'Thường là độ dày cả sợi và lớp đế. Con số này khác với chiều cao sợi. Hai thảm cùng độ dày tổng có thể có lớp đế mỏng dày khác nhau, nên cảm giác khi đi và độ bền không giống nhau.' },
      { t: 'h2', x: 'Trọng lượng g/m²' },
      { t: 'p', x: 'Khối lượng của một mét vuông thảm. Cần phân biệt trọng lượng sợi (phần mặt) và tổng trọng lượng (gồm cả đế). Khi so sánh, hãy chắc là cùng một loại trọng lượng. Trọng lượng cao thường đi cùng thảm dày dặn hơn, nhưng không tự động có nghĩa là tốt hơn, vì còn phụ thuộc chất liệu và cách dệt.' },
      { t: 'h2', x: 'Mật độ' },
      { t: 'p', x: 'Mật độ nói về sợi xếp dày hay thưa trên bề mặt. Sợi dày đặc thường cho bề mặt chắc, ít lộ đế và bền hơn. Nhiều nhà bán không công bố mật độ, khi đó bạn có thể ước chừng bằng cách xem mặt sau và dùng tay bóp thử mẫu.' },
      { t: 'h2', x: 'Khổ và kích thước' },
      { t: 'p', x: 'Thảm cuộn có khổ cố định (ví dụ 3,66 m hoặc 4 m). Khổ quyết định cách cắt và lượng hao hụt khi trải. Thảm tấm thường 50 x 50 cm, một mét vuông bằng 4 tấm.' },
      { t: 'h2', x: 'Ví dụ so sánh ba dòng thảm cuộn trơn' },
      { t: 'table', head: ['Dòng', 'Dày', 'Trọng lượng', 'Cấu trúc', 'Khổ'], rows: [
        ['Rainbow C', '5,5 mm', '1900 g/m²', 'Sợi vòng', '3,66 m hoặc 4 m'],
        ['Rainbow 866', '5 mm', '1400 g/m²', 'Sợi vòng', '4 m'],
        ['Rainbow PT', '10 mm', '1650 g/m²', 'Sợi xén (cut pile)', '3,66 m'],
      ] },
      { t: 'p', x: 'Từ bảng có thể thấy PT dày nhất nhưng nhẹ hơn Rainbow C, do cấu trúc sợi xén khác sợi vòng. Vì vậy chỉ so sánh trọng lượng khi cùng cấu trúc.' },
    ],
  },
  {
    slug: 'gia-tham-trai-san-phu-thuoc-gi',
    category: 'Giá cả',
    date: '2026-12-18',
    updated: '2026-12-18',
    basis: 'Tổng hợp kiến thức chung của ngành thảm trải sàn. Chưa đối chiếu với tiêu chuẩn kỹ thuật hay hướng dẫn riêng của từng nhà sản xuất.',
    title: 'Giá thảm trải sàn phụ thuộc vào những yếu tố nào?',
    description: 'Các yếu tố quyết định giá thảm trải sàn, đơn vị tính giá, và danh sách cần hỏi khi nhận báo giá để so sánh công bằng.',
    minutes: 7,
    tool: { to: '/cong-cu/so-sanh-bao-gia', label: 'So sánh báo giá thật' },
    body: [
      { t: 'p', x: 'Bài này không đưa bảng giá cố định, vì giá thay đổi theo thời điểm, số lượng và nơi giao. Thay vào đó là cách hiểu giá và hỏi cho đủ, để hai báo giá của hai nơi so sánh được với nhau.' },
      { t: 'h2', x: 'Giá phụ thuộc vào' },
      { t: 'ul', x: [
        'Loại thảm: cuộn, tấm hay mỹ thuật, chất liệu sợi, độ dày, trọng lượng, loại đế.',
        'Số lượng: đơn càng lớn đơn giá thường càng thấp, thường có các mốc bậc giá.',
        'Hao hụt khi cắt trải: phụ thuộc khổ cuộn và hình dạng mặt bằng.',
        'Vận chuyển: theo khoảng cách, trọng lượng và loại xe.',
        'Thi công và vật tư kèm: keo, nẹp, lót đệm, nhân công.',
        'Thuế VAT và hóa đơn: có hoặc không, ảnh hưởng tổng tiền.',
      ] },
      { t: 'h2', x: 'Đơn vị tính giá hay gặp' },
      { t: 'table', head: ['Đơn vị', 'Ý nghĩa', 'Lưu ý'], rows: [
        ['đồng/m²', 'Giá trên mỗi mét vuông', 'Hỏi rõ là m² thực dùng hay m² phải mua (đã gồm hao hụt)'],
        ['đồng/mét dài', 'Giá trên mỗi mét dài của cuộn', 'Phải nhân với khổ để ra giá m², ví dụ khổ 4 m thì 1 mét dài là 4 m²'],
        ['đồng/tấm', 'Giá mỗi tấm 50 x 50 cm', '1 m² là 4 tấm, nên giá m² gấp 4 lần giá tấm'],
      ] },
      { t: 'h2', x: 'Danh sách cần hỏi khi nhận báo giá' },
      { t: 'ul', x: [
        'Đơn giá là cho đơn vị nào, đã gồm hao hụt chưa?',
        'Khổ cuộn là bao nhiêu, loại sợi, độ dày và trọng lượng ra sao?',
        'Phí vận chuyển và nơi giao hàng, có phí hạ hàng không?',
        'Giá đã gồm VAT chưa, có xuất hóa đơn không?',
        'Có kèm keo, nẹp, lót hay không, thi công tính riêng ra sao?',
        'Điều khoản đặt cọc, thanh toán, thời gian giao hàng?',
        'Có mẫu thực để xem màu không?',
      ] },
      { t: 'note', x: 'Một báo giá rẻ hơn 5% nhưng thiếu ship, VAT hoặc tính ít hao hụt có thể thực tế đắt hơn. Công cụ So sánh báo giá giúp quy tất cả về giá trên mỗi m² thực dùng.' },
    ],
  },
  {
    slug: 'cach-lot-tham-cuon',
    category: 'Thi công',
    date: '2026-12-18',
    updated: '2026-12-18',
    basis: 'Tổng hợp kiến thức chung của ngành thảm trải sàn. Chưa đối chiếu với tiêu chuẩn kỹ thuật hay hướng dẫn riêng của từng nhà sản xuất.',
    title: 'Cách lót thảm cuộn: từ chuẩn bị mặt nền đến nối và cố định',
    description: 'Các bước lót thảm cuộn tại công trình: kiểm tra mặt nền, đo cắt dư, thả phẳng, nối thảm, cố định và hoàn thiện viền.',
    minutes: 6,
    tool: { to: '/cong-cu/tinh-m2', label: 'Tính số m² và cách cắt cuộn' },
    body: [
      { t: 'p', x: 'Thảm cuộn trải liền nên cho bề mặt đẹp, nhưng đòi hỏi đo đạc và cắt chính xác. Dưới đây là quy trình chung. Với keo và băng dính, luôn làm theo hướng dẫn của nhà sản xuất loại bạn mua.' },
      { t: 'h2', x: 'Các bước' },
      { t: 'ul', x: [
        'Kiểm tra mặt nền: phẳng, sạch, khô, không bụi, không dầu mỡ. Nền ẩm hoặc gồ ghề sẽ làm thảm kém bám và dễ phồng.',
        'Đo mặt bằng và vẽ sơ đồ: chia thành các dải theo khổ cuộn, ưu tiên ít đường nối và đặt đường nối nơi ít đi lại, tránh đường nối nằm giữa lối đi chính.',
        'Cắt dư mỗi đầu vài cm để chỉnh lại sau khi trải.',
        'Thả thảm phẳng một thời gian (thường vài giờ, có thể lâu hơn) để thảm bớt cong vênh trước khi cắt chính thức.',
        'Cắt chuẩn theo mép tường bằng dao chuyên dụng và thước thẳng.',
        'Nối các dải: đặt sợi cùng hướng, nối bằng băng dính hoặc keo nối phù hợp, ép chặt đường nối.',
        'Cố định: dán toàn bộ bằng keo, dán viền, hoặc trải rời tùy công trình và loại thảm.',
        'Hoàn thiện viền bằng nẹp kết thúc ở cửa và chỗ giáp loại sàn khác.',
      ] },
      { t: 'h2', x: 'Lỗi hay gặp' },
      { t: 'ul', x: [
        'Mua vừa đủ m² mặt bằng, không tính hao hụt khi cắt, dẫn đến thiếu thảm giữa chừng.',
        'Trải thảm khác lô màu cạnh nhau, có thể lệch sắc. Nên mua cùng lô cho cùng một khu vực.',
        'Đường nối đặt ngay lối đi chính hoặc nơi có nắng chiếu ngang.',
      ] },
    ],
  },
  {
    slug: 'cach-lot-tham-tam',
    category: 'Thi công',
    date: '2026-12-18',
    updated: '2026-12-18',
    basis: 'Tổng hợp kiến thức chung của ngành thảm trải sàn. Chưa đối chiếu với tiêu chuẩn kỹ thuật hay hướng dẫn riêng của từng nhà sản xuất.',
    title: 'Cách lát thảm tấm: kiểu lát, thứ tự và số tấm dự phòng',
    description: 'Hướng dẫn lát thảm tấm 50 x 50 cm: bắt đầu từ đâu, các kiểu lát phổ biến, hướng sợi và cách tính số tấm dự phòng.',
    minutes: 5,
    tool: { to: '/cong-cu/quy-doi', label: 'Quy đổi m² sang số tấm' },
    body: [
      { t: 'p', x: 'Thảm tấm dễ thi công, thay thế từng tấm khi bẩn hoặc hỏng, và ít hao hụt ở mặt bằng nhiều góc cạnh. Các bước dưới đây là cách làm phổ biến.' },
      { t: 'h2', x: 'Các bước' },
      { t: 'ul', x: [
        'Chuẩn bị mặt nền sạch, khô, phẳng như thảm cuộn.',
        'Tìm tâm phòng và kẻ hai đường vuông góc làm chuẩn, thường bắt đầu lát từ tâm ra các phía để các tấm viền cắt đều hai bên.',
        'Chọn kiểu lát: thẳng hàng (các tấm thẳng với nhau), so le kiểu gạch (brick) hoặc xoay chiều. Kiểu so le giảm lộ đường nối.',
        'Giữ hướng mũi tên in mặt sau các tấm cùng hướng hoặc xoay có chủ ý, tùy hiệu ứng muốn có.',
        'Cắt các tấm viền khớp tường sau cùng.',
        'Cố định bằng keo dán tấm hoặc miếng dán chuyên dụng theo hướng dẫn của nhà sản xuất.',
      ] },
      { t: 'h2', x: 'Tính số tấm' },
      { t: 'p', x: 'Số tấm cơ bản là diện tích (m²) nhân 4. Nên cộng thêm một tỷ lệ dự phòng cho tấm cắt viền và để lại vài tấm thay thế về sau. Tỷ lệ dự phòng phụ thuộc mặt bằng, công cụ tính m² cho phép bạn tự chỉnh tỷ lệ này.' },
      { t: 'note', x: 'Giữ lại vài tấm cùng lô để thay thế về sau. Tấm mua sau có thể lệch sắc nhẹ so với lô cũ.' },
    ],
  },
  {
    slug: 'chon-tham-theo-cong-trinh',
    category: 'Kiến thức',
    date: '2026-12-18',
    updated: '2026-12-18',
    basis: 'Tổng hợp kiến thức chung của ngành thảm trải sàn. Chưa đối chiếu với tiêu chuẩn kỹ thuật hay hướng dẫn riêng của từng nhà sản xuất.',
    title: 'Chọn thảm theo công trình: văn phòng, showroom, quán, sự kiện, nhà ở',
    description: 'Các tiêu chí chọn thảm trải sàn cho từng loại công trình: lưu lượng đi lại, vệ sinh, khả năng thay thế, ngân sách và thẩm mỹ.',
    minutes: 5,
    tool: { to: '/cong-cu/chon-tham', label: 'Gợi ý loại thảm theo nhu cầu' },
    body: [
      { t: 'p', x: 'Không có loại thảm tốt nhất cho mọi nơi. Hãy cân nhắc năm tiêu chí rồi quyết định loại nào hợp công trình của bạn.' },
      { t: 'h2', x: 'Năm tiêu chí' },
      { t: 'ul', x: [
        'Lưu lượng đi lại: nơi đông người thường hợp sợi vòng chắc hơn.',
        'Vệ sinh và bảo trì: nơi dễ đổ nước hoặc bẩn nên ưu tiên dễ thay thế từng phần, ví dụ thảm tấm.',
        'Hình dạng mặt bằng: nhiều góc cạnh thì thảm tấm giảm hao hụt, mặt bằng chữ nhật rộng thì thảm cuộn trải liền.',
        'Ngân sách và thời gian sử dụng: sự kiện ngắn hạn khác với văn phòng dùng nhiều năm.',
        'Thẩm mỹ: màu trơn dễ phối, bề mặt xén (cut pile) cho cảm giác êm hơn.',
      ] },
      { t: 'table', head: ['Công trình', 'Điểm cần ưu tiên', 'Hướng cân nhắc'], rows: [
        ['Văn phòng', 'Bền, dễ thay thế', 'Thảm tấm hoặc thảm cuộn sợi vòng'],
        ['Showroom, cửa hàng', 'Thẩm mỹ, bề mặt gọn', 'Thảm cuộn trơn, màu trung tính'],
        ['Quán cà phê, nhà hàng', 'Dễ vệ sinh, dễ thay', 'Thảm tấm ở khu dễ đổ bẩn'],
        ['Sự kiện, hội trường', 'Giá, trải nhanh', 'Thảm cuộn trải liền'],
        ['Nhà ở', 'Êm, thẩm mỹ', 'Bề mặt sợi xén, màu ấm'],
      ] },
      { t: 'note', x: 'Bảng chỉ là gợi ý chung. Công trình cụ thể còn phụ thuộc ngân sách và yêu cầu của bạn.' },
    ],
  },
];

export const sortedArticles = () => [...articles].sort((a, b) => b.date.localeCompare(a.date));
export const articleBySlug = (s: string) => articles.find((a) => a.slug === s);

// Nội dung kiến thức tổng quát về ngành thảm. Không ghi giá thị trường cụ thể ở đây vì giá thay đổi.
// Khi sửa: mỗi bài có slug (đường dẫn), title, description (cho Google), và danh sách khối nội dung.
export type Block =
  | { t: 'h2'; x: string }
  | { t: 'p'; x: string }
  | { t: 'ul'; x: string[] }
  | { t: 'table'; head: string[]; rows: string[][] }
  | { t: 'note'; x: string };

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
  tool?: { to: string; label: string };
  body: Block[];
}

export const articles: Article[] = [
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

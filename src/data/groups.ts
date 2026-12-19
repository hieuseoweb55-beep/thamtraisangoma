export interface Group {
  slug: string;
  name: string;
  type: 'cuon' | 'tam';
  summary: string;
  points: string[];
}

// Chỉ ghi thông số có trong dữ liệu sản phẩm. Không thêm lời hứa về công dụng hay bảo hành ở đây.
export const groups: Group[] = [
  {
    slug: 'rainbow-c',
    name: 'Rainbow C',
    type: 'cuon',
    summary: 'Thảm cuộn trơn dày 5,5 mm, nặng nhất trong các dòng thảm cuộn trơn.',
    points: ['Sợi PP vòng, đế cước', '1900 g/m²', 'Khổ 3,66 m (mã C1xx) hoặc 4 m (mã C2xx)'],
  },
  {
    slug: 'rainbow-866',
    name: 'Rainbow 866',
    type: 'cuon',
    summary: 'Thảm cuộn trơn dày 5 mm, bề mặt sợi vòng đan phẳng.',
    points: ['Sợi PP vòng, đế cước', '1400 g/m²', 'Khổ 4 m'],
  },
  {
    slug: 'rainbow-pt',
    name: 'Rainbow PT',
    type: 'cuon',
    summary: 'Thảm cuộn trơn mặt xén mịn (cut pile), dày 10 mm.',
    points: ['Sợi PP xén, đế cước', '1650 g/m²', 'Khổ 3,66 m'],
  },
  {
    slug: 'sapphire',
    name: 'Sapphire',
    type: 'tam',
    summary: 'Thảm tấm 50 x 50 cm, thay từng tấm khi cần, hợp mặt bằng nhiều góc cạnh.',
    points: ['Sợi PP vòng, đế PVC', 'Dày 5 mm, 925 g/tấm', '1 m² = 4 tấm'],
  },
];

export const groupBySlug = (slug: string) => groups.find((g) => g.slug === slug);

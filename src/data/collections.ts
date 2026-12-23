// Dòng thảm có hoa văn / trang trí của tổng kho. Ảnh liên kết tạm từ gomacarpet.com. Không có giá, không có thông số kho.
const U = 'https://gomacarpet.com/wp-content/uploads/';
export interface Collection { name: string; kind: string; style: string; src: string; to: string }
export const collections: Collection[] = [
  { name: 'Shining', kind: 'Thảm tấm', style: 'Sang trọng', src: U + '2023/12/Anh-Bia-Shining-768x1085.jpg', to: '/mau-tham?dong=Shining' },
  { name: 'Manila', kind: 'Thảm cuộn', style: 'Sang trọng', src: U + '2023/12/MANILA-768x1085.jpeg', to: '/mau-tham?dong=Manila' },
  { name: 'Art', kind: 'Thảm trang trí', style: 'Trang trí', src: U + '2023/12/ART-768x1085.jpeg', to: '/mau-tham?dong=Art%20Rug' },
  { name: 'Rainbow', kind: 'Thảm cuộn', style: 'Phổ thông', src: U + '2023/11/z4879072898175_fa625b5fbed395e9fa46e4ff8f57a5cd-min-768x1086.jpg', to: '/mau-tham?dong=Rainbow' },
  { name: 'Melody', kind: 'Thảm tấm', style: 'Hoa văn', src: U + '2023/11/z4879072878295_d5f0831e8126a1a37d7ae7070e017d71-min-768x1086.jpg', to: '/mau-tham?dong=Melody' },
  { name: 'Sunset 1908A6', kind: 'Thảm hoa văn', style: 'Hoa văn', src: U + '2026/05/dd9295e9c84140319420218e8741c58c.jpg', to: '/mau-tham/sunset1908a6' },
  { name: 'Sunset 1885A', kind: 'Thảm hoa văn', style: 'Hoa văn', src: U + '2026/05/dd0a87ab526949298766544ef3b3ddfc.jpg', to: '/mau-tham/sunset1885a' },
  { name: 'Sunset 1873', kind: 'Thảm hoa văn', style: 'Hoa văn', src: U + '2026/05/5edd52e286ba4d059522ab0726c1d226.jpg', to: '/mau-tham/sunset1873' },
  { name: 'Sunset 1830D6', kind: 'Thảm hoa văn', style: 'Hoa văn', src: U + '2026/05/f549036d839c4e359d9c4b5c4fe7b63d.jpg', to: '/mau-tham/sunset1830d6' },
  { name: 'Sea 1984A', kind: 'Thảm hoa văn', style: 'Hoa văn', src: U + '2026/05/79d1c5c769b143249ec4c80a2c6a8325.jpg', to: '/mau-tham/sea1984a' },
  { name: 'Sea 1981A1', kind: 'Thảm hoa văn', style: 'Hoa văn', src: U + '2026/05/c0cac5514ec34a1a9b06de0678e5813b.jpg', to: '/mau-tham/sea1981a1' },
  { name: 'Sea 1959', kind: 'Thảm hoa văn', style: 'Hoa văn', src: U + '2026/05/b3521d614a444f57956baf76276244f0.jpg', to: '/mau-tham/sea1959' },
  { name: 'Sea 1961A8', kind: 'Thảm hoa văn', style: 'Hoa văn', src: U + '2026/05/44b83324d0324d2c93ebd3ce0ecc3852.jpg', to: '/mau-tham/sea1961a8' },
];

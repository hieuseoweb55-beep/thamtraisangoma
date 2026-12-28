import raw from './products.json';
import { catBySlug, imagesOf } from '../lib/catalogItem';

export interface Product {
  id: string;
  code: string;
  group: string;
  type: 'cuon' | 'tam';
  width: string;
  thickness: string;
  weight: string;
  fiber: string;
  backing: string;
  pile: string;
  color: string;
  family: string;
  swatch: string;
  images: string[];
}

// Ảnh lấy từ danh mục chung (đủ bộ, tối đa 6 ảnh) để /san-pham và /mau-tham luôn hiện giống nhau; mã không có trong danh mục (PT07) dùng ảnh trong products.json.
export const products = (raw as Product[]).map((p) => {
  const x = catBySlug(p.id);
  return x ? { ...p, images: imagesOf(x) } : p;
});
export const productById = (id: string) => products.find((p) => p.id === id);
export const families = Array.from(new Set(products.map((p) => p.family)));

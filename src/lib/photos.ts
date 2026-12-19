import { products } from '../data/products';
import { site } from '../config/site';

// Ảnh thảm tạm lấy từ trang của tổng kho (liên kết trực tiếp, chưa tải về). Tắt bằng showProductImages = false trong site.config.json.
export function photoOf(id: string): string | undefined {
  if (!site.showProductImages) return undefined;
  return products.find((p) => p.id === id)?.images[0];
}

export function allPhotos() {
  if (!site.showProductImages) return [];
  return products.filter((p) => p.images[0]).map((p) => ({ id: p.id, code: p.code, color: p.color, src: p.images[0] }));
}

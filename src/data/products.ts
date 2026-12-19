import raw from './products.json';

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

export const products = raw as Product[];
export const productById = (id: string) => products.find((p) => p.id === id);
export const families = Array.from(new Set(products.map((p) => p.family)));

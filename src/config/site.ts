import raw from '../../site.config.json';

export const site = raw as {
  brandName: string;
  slogan: string;
  tagline: string;
  siteUrl: string;
  phone: string;
  zalo: string;
  telegram: string;
  address: string;
  /** Trang chính thức của shop trên mạng xã hội, để Google nối với web. */
  profiles?: string[];
  email: string;
  showProductImages: boolean;
  bigOrderM2: number;
};

export const phoneHref = site.phone ? `tel:${site.phone.replace(/\s|\./g, '')}` : '';
export const zaloHref = site.zalo ? `https://zalo.me/${site.zalo.replace(/\D/g, '')}` : '';
export const telegramHref = site.telegram ? `https://t.me/${site.telegram.replace(/\s/g, '')}` : '';

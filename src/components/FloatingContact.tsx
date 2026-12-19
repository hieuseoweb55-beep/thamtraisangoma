import { Phone, MessageCircle } from 'lucide-react';
import { phoneHref, zaloHref } from '../config/site';

export default function FloatingContact() {
  if (!phoneHref && !zaloHref) return null;
  return (
    <div className="fixed bottom-24 right-4 z-40 flex flex-col gap-3">
      {zaloHref && (
        <a href={zaloHref} target="_blank" rel="noopener noreferrer" aria-label="Nhắn Zalo"
           className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg">
          <MessageCircle className="h-6 w-6" />
        </a>
      )}
      {phoneHref && (
        <a href={phoneHref} aria-label="Gọi điện"
           className="flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white shadow-lg">
          <Phone className="h-6 w-6" />
        </a>
      )}
    </div>
  );
}

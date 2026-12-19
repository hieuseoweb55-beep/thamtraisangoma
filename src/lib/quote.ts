export interface QuotePayload {
  name: string;
  phone: string;
  area: string;
  projectType: string;
  note: string;
  website: string; // ô ẩn chống bot, phải để trống
  items: { code: string; group: string; type: 'cuon' | 'tam'; width: string; qtyM2: number }[];
}

export async function submitQuote(p: QuotePayload): Promise<{ ok: true; ref: string } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(p),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) return { ok: true, ref: String(data.ref) };
    return { ok: false, error: data?.error || 'Chưa gửi được yêu cầu. Vui lòng thử lại.' };
  } catch {
    return { ok: false, error: 'Mất kết nối. Vui lòng thử lại.' };
  }
}

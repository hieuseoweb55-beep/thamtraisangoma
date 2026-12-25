// Đọc ảnh thảm bằng Gemini: (1) một lần cho toàn bộ ảnh mẫu trong danh mục, ghi loại/kiểu/màu vào D1;
// (2) mỗi ảnh khách gửi, rồi so với dữ liệu đã ghi để ra một bộ mã gần giống. Không bao giờ nêu mã ngoài danh mục.
import catalog from '../../src/data/catalog.json' with { type: 'json' };
import { PAUSED } from '../../src/lib/packaging.ts';
import { withAi } from '../hub/aisettings.ts';
import type { D1Like } from '../hub/db.ts';
import { noDau } from './kb.ts';

interface Cat { c: string; s: string; t: string; l: string; i?: string }
const CAT = catalog as unknown as Cat[];

export const MAU = ['đỏ', 'cam', 'vàng', 'be', 'nâu', 'xanh lá', 'xanh dương', 'tím', 'hồng', 'xám', 'đen', 'trắng', 'kem', 'nhiều màu'] as const;
export const LOAI = ['tam', 'cuon', 'trang_tri', 'khong_ro'] as const;
export const KIEU = ['tron', 'hoa_van', 'khong_ro'] as const;

export interface Attr { loai: (typeof LOAI)[number]; kieu: (typeof KIEU)[number]; mau: string; mau_phu: string[]; hoa_tiet: string; ro_net: boolean }
export interface VisionEnv { DB?: D1Like; GOMA_AI_PROXY?: string; GOMA_AI_TOKEN?: string; GEMINI_API_KEY?: string; GEMINI_MODEL?: string; ADMIN_TOKEN?: string }

export const VISION_SCHEMA = 'CREATE TABLE IF NOT EXISTS catalog_vision (code TEXT PRIMARY KEY, loai TEXT, kieu TEXT, mau TEXT, mau_phu TEXT, hoa_tiet TEXT, ro_net INTEGER, status TEXT NOT NULL, err TEXT, err_n INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL)';
let ready: Promise<unknown> | null = null;
const ensure = (db: D1Like) => (ready ||= db.prepare(VISION_SCHEMA).bind().run().catch((e) => { ready = null; throw e; }));

const PROMPT = `Bạn xem MỘT ảnh thảm trải sàn và chỉ mô tả điều nhìn thấy. Trả về đúng một JSON, không thêm chữ nào khác:
{"loai":"tam|cuon|trang_tri|khong_ro","kieu":"tron|hoa_van|khong_ro","mau":"<một màu chính>","mau_phu":["<màu phụ nếu có>"],"hoa_tiet":"<mô tả họa tiết tối đa 12 từ, để rỗng nếu thảm trơn>","ro_net":true|false}
Quy ước: tam = thảm tấm vuông ghép (thường 50x50cm, thấy đường ghép giữa các tấm); cuon = thảm trải liền cả sàn từ cuộn; trang_tri = thảm trang trí có kích thước cố định, có viền, hoa văn nghệ thuật.
tron = một màu hoặc loang nhẹ, không có hoa văn rõ; hoa_van = có họa tiết, kẻ sọc, ô vuông, hoa, hình học.
mau và mau_phu chỉ chọn trong: ${MAU.join(', ')}.
Không đoán thương hiệu hay mã hàng. Ảnh mờ, quá tối, không thấy thảm: ro_net=false và dùng khong_ro.`;

const pick = <T extends string>(v: unknown, list: readonly T[], dflt: T): T => (typeof v === 'string' && (list as readonly string[]).includes(v.trim().toLowerCase()) ? (v.trim().toLowerCase() as T) : dflt);
const pickMau = (v: unknown): string => { const x = noDau(String(v ?? '')).trim(); return MAU.find((m) => noDau(m) === x) ?? ''; };

export function parseAttr(text: string): Attr | null {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  let o: Record<string, unknown>;
  try { o = JSON.parse(m[0]) as Record<string, unknown>; } catch { return null; }
  const mau = pickMau(o.mau);
  const phu = (Array.isArray(o.mau_phu) ? o.mau_phu : []).map(pickMau).filter((x) => x && x !== mau).slice(0, 2);
  return {
    loai: pick(o.loai, LOAI, 'khong_ro'), kieu: pick(o.kieu, KIEU, 'khong_ro'), mau, mau_phu: phu,
    hoa_tiet: String(o.hoa_tiet ?? '').replace(/\s+/g, ' ').trim().slice(0, 80),
    ro_net: o.ro_net !== false && !!mau,
  };
}

async function hoiGemini(env: VisionEnv, b64: string, mime: string): Promise<string | null> {
  const model = env.GEMINI_MODEL || 'gemini-3.6-flash';
  const body = { contents: [{ role: 'user', parts: [{ text: PROMPT }, { inline_data: { mime_type: mime, data: b64 } }] }], generationConfig: { temperature: 0, maxOutputTokens: 300, responseMimeType: 'application/json' } };
  const res = env.GOMA_AI_PROXY
    ? await fetch(env.GOMA_AI_PROXY, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ kind: 'gemini', model, token: env.GOMA_AI_TOKEN || '', body }), signal: AbortSignal.timeout(30000) })
    : await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY || '' }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
  const d = (await res.json().catch(() => null)) as { error?: unknown; candidates?: { content?: { parts?: { text?: string }[] } }[] } | null;
  if (!d || d.error) throw new Error('gemini ' + String((d?.error as { message?: string } | undefined)?.message || res.status).slice(0, 120));
  return (d.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('') || null;
}

/** Mô tả một ảnh (base64 không kèm tiền tố data:). Trả null nếu không đọc được. */
export async function moTaAnh(env0: VisionEnv, b64: string, mime: string): Promise<Attr | null> {
  const env = await withAi(env0);
  if (!env.GOMA_AI_PROXY && !env.GEMINI_API_KEY) throw new Error('Chưa có nguồn AI');
  const t = await hoiGemini(env, b64, mime);
  return t ? parseAttr(t) : null;
}

const b64 = (buf: Uint8Array) => { let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000)); return btoa(s); };

async function layAnh(url: string): Promise<{ data: string; mime: string }> {
  if (!/^https:\/\/gomacarpet\.com\//.test(url)) throw new Error('địa chỉ ảnh không hợp lệ');
  const r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; EasyCarpetBot/1.0)', Accept: 'image/*' } });
  if (!r.ok) throw new Error('tải ảnh mẫu lỗi ' + r.status);
  const mime = (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!/^image\/(jpeg|png|webp)$/.test(mime)) throw new Error('định dạng ảnh ' + (mime || 'không rõ'));
  const buf = new Uint8Array(await r.arrayBuffer());
  if (buf.length > 3_000_000) throw new Error('ảnh mẫu quá lớn');
  return { data: b64(buf), mime };
}

export interface VisionRow { code: string; loai: string; kieu: string; mau: string; mau_phu: string; hoa_tiet: string; ro_net: number }

export async function visionStatus(db: D1Like): Promise<{ tong: number; da_doc: number; loi: number; con_lai: number; loi_gan_nhat: string }> {
  await ensure(db);
  const rows = (await db.prepare('SELECT code, status, err, err_n FROM catalog_vision').bind().all<{ code: string; status: string; err: string | null; err_n: number }>()).results;
  const ok = new Set(rows.filter((r) => r.status === 'ok').map((r) => r.code));
  const dead = new Set(rows.filter((r) => r.status !== 'ok' && r.err_n >= 3).map((r) => r.code));
  const all = CAT.filter((x) => x.i && !PAUSED.has(x.s));
  return { tong: all.length, da_doc: all.filter((x) => ok.has(x.c)).length, loi: dead.size, con_lai: all.filter((x) => !ok.has(x.c) && !dead.has(x.c)).length, loi_gan_nhat: rows.filter((r) => r.err).map((r) => r.err).pop() || '' };
}

/** Đọc thêm n ảnh mẫu chưa có dữ liệu (mỗi mã thử tối đa 3 lần). Gọi từ cron và nút ở trang admin. */
export async function docAnhMau(env0: VisionEnv, n = 8, thuLai = false): Promise<{ da_doc: number; loi: number; con_lai: number; loi_gan_nhat: string }> {
  const db = env0.DB;
  if (!db) throw new Error('Chưa có cơ sở dữ liệu');
  const env = await withAi(env0);
  // Chưa có nguồn AI thì dừng ngay, không tính là lỗi của từng ảnh
  if (!env.GOMA_AI_PROXY && !env.GEMINI_API_KEY) throw new Error('Chưa có nguồn AI (khóa Gemini hoặc proxy)');
  await ensure(db);
  if (thuLai) await db.prepare("UPDATE catalog_vision SET err_n=0 WHERE status='loi'").bind().run();
  const rows = (await db.prepare('SELECT code, status, err_n FROM catalog_vision').bind().all<{ code: string; status: string; err_n: number }>()).results;
  const skip = new Set(rows.filter((r) => r.status === 'ok' || r.err_n >= 3).map((r) => r.code));
  const todo = CAT.filter((x) => x.i && !PAUSED.has(x.s) && !skip.has(x.c));
  let ok = 0, bad = 0, lienTiep = 0, last = '';
  for (const x of todo.slice(0, Math.max(1, Math.min(n, 12)))) {
    try {
      const img = await layAnh(x.i!);
      const a = await moTaAnh(env, img.data, img.mime);
      if (!a) throw new Error('không đọc được kết quả');
      await db.prepare("INSERT INTO catalog_vision (code, loai, kieu, mau, mau_phu, hoa_tiet, ro_net, status, err, err_n, at) VALUES (?,?,?,?,?,?,?,'ok',NULL,0,?) ON CONFLICT(code) DO UPDATE SET loai=excluded.loai, kieu=excluded.kieu, mau=excluded.mau, mau_phu=excluded.mau_phu, hoa_tiet=excluded.hoa_tiet, ro_net=excluded.ro_net, status='ok', err=NULL, err_n=0, at=excluded.at")
        .bind(x.c, x.t, a.kieu, a.mau, a.mau_phu.join(','), a.hoa_tiet, a.ro_net ? 1 : 0, Date.now()).run();
      ok++; lienTiep = 0;
    } catch (e) {
      bad++; last = `${x.c}: ${String((e as Error)?.message || e).slice(0, 140)}`;
      await db.prepare("INSERT INTO catalog_vision (code, status, err, err_n, at) VALUES (?, 'loi', ?, 1, ?) ON CONFLICT(code) DO UPDATE SET status='loi', err=excluded.err, err_n=catalog_vision.err_n+1, at=excluded.at").bind(x.c, last, Date.now()).run();
      // hai lỗi liên tiếp thường là lỗi chung (mạng, khóa, trang mẫu chặn): dừng để khỏi đốt số lần thử
      if (++lienTiep >= 2) break;
    }
  }
  const st = await visionStatus(db);
  return { da_doc: ok, loi: bad, con_lai: st.con_lai, loi_gan_nhat: last || st.loi_gan_nhat };
}

export async function loadVision(db: D1Like | undefined): Promise<Map<string, VisionRow>> {
  const m = new Map<string, VisionRow>();
  if (!db) return m;
  try {
    await ensure(db);
    const r = await db.prepare("SELECT code, loai, kieu, mau, mau_phu, hoa_tiet, ro_net FROM catalog_vision WHERE status='ok'").bind().all<VisionRow>();
    for (const x of r.results) m.set(x.code, x);
  } catch { /* chưa có bảng hoặc lỗi D1: coi như chưa có dữ liệu */ }
  return m;
}

export interface Match { ma: string; dong: string; loai: string; mau: string; kieu: string; hoa_tiet: string; diem: number; anh: string }
const KIND: Record<string, string> = { tam: 'tam', cuon: 'cuon', trang_tri: 'trangtri' };
const words = (s: string) => new Set(noDau(s).split(/[^a-z0-9]+/).filter((w) => w.length >= 3));

/** So thuộc tính ảnh khách với dữ liệu ảnh mẫu. Loại khác nhau thì loại bỏ; màu khớp là tín hiệu chính; chưa đủ điểm thì không trả mã nào. */
export function timTheoAnh(a: Attr, vmap: Map<string, VisionRow>, n = 6): Match[] {
  if (!a.ro_net) return [];
  const mine = words(a.hoa_tiet);
  const out: Match[] = [];
  for (const x of CAT) {
    const v = vmap.get(x.c);
    if (!v || PAUSED.has(x.s) || !x.i) continue;
    if (a.loai !== 'khong_ro' && KIND[a.loai] !== x.t) continue;
    let d = 0;
    if (a.mau && v.mau === a.mau) d += 4; else if (a.mau && v.mau_phu.split(',').includes(a.mau)) d += 2;
    if (v.mau && a.mau_phu.includes(v.mau)) d += 1;
    if (a.kieu !== 'khong_ro' && v.kieu !== 'khong_ro') d += a.kieu === v.kieu ? 3 : -3;
    for (const w of words(v.hoa_tiet)) if (mine.has(w)) d += 1;
    if (d >= 4) out.push({ ma: x.c, dong: x.l, loai: x.t === 'tam' ? 'thảm tấm' : x.t === 'cuon' ? 'thảm cuộn' : x.t === 'trangtri' ? 'thảm trang trí' : 'khác', mau: v.mau, kieu: v.kieu === 'tron' ? 'trơn' : v.kieu === 'hoa_van' ? 'hoa văn' : 'chưa rõ', hoa_tiet: v.hoa_tiet, diem: d, anh: x.i });
  }
  return out.sort((p, q) => q.diem - p.diem || p.ma.localeCompare(q.ma)).slice(0, n);
}

export const tenLoai = (l: Attr['loai']) => (l === 'tam' ? 'thảm tấm' : l === 'cuon' ? 'thảm cuộn' : l === 'trang_tri' ? 'thảm trang trí' : 'chưa rõ');
export const tenKieu = (k: Attr['kieu']) => (k === 'tron' ? 'trơn' : k === 'hoa_van' ? 'hoa văn' : 'chưa rõ');

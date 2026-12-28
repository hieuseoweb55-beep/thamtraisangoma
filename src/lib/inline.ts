// Chữ đậm **...** và liên kết ([chữ](https://...) hoặc https://... viết trần) trong nội dung bài viết.
// Không import gì để script build dùng lại được.
export type Inline = { b?: boolean; a?: string; x: string };

export function inline(s: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const m of s.matchAll(/\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|(https?:\/\/[^\s)]+)/g)) {
    if (m.index > last) out.push({ x: s.slice(last, m.index) });
    if (m[1]) out.push({ b: true, x: m[1] });
    else out.push({ a: m[3] ?? m[4], x: m[2] ?? m[4] });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ x: s.slice(last) });
  return out;
}

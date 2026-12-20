# Dựng src/data/catalogSpecs.json từ file thông số công khai lấy ở trang sản phẩm Goma.
# CHỈ lấy thông số kỹ thuật. Không lấy giá bán, giá đại lý, tồn kho.
import json, re, sys
src, out = sys.argv[1], sys.argv[2]
d = json.load(open(src))
LAB = r'(?:Nhóm hàng|Mã hàng|Thương hiệu(?: \(Brand\))?|Chất liệu sợi|Đế thảm|Đế|Cấu trúc|Tổng độ dày|Độ dày|Tổng trọng lượng|Trọng lượng|Khổ thảm|Sợi cao|Bước hoa|Gauge|Chứng chỉ|Chứng nhận[^:]{0,40}|Mật độ|Phương pháp sản xuất|Thành phần chất liệu|Độ bền màu với ánh sáng|Độ bền màu với ma sát|Keo|Phù hợp với|Kích thước|Chất liệu)'
SKIP = {'Nhóm hàng', 'Mã hàng'}
PRICE = re.compile(r'giá|₫|vnđ|vnd|tồn|đại lý', re.I)
def parse(t):
    t = re.sub(r'<[^>]+>', ' ', t); t = re.sub(r'\s+', ' ', t).strip()
    ms = list(re.finditer(r'(?<![\wÀ-ỹ])(' + LAB + r'):\s*', t))
    rows = []
    for i, m in enumerate(ms):
        end = ms[i + 1].start() if i + 1 < len(ms) else len(t)
        v = re.sub(r'\s*Khổ thảm\b.*$', '', t[m.end():end].strip()) if i + 1 == len(ms) and m.group(1) != 'Khổ thảm' else t[m.end():end].strip()
        if m.group(1) == 'Khổ thảm': v = re.sub(r'\s*Khổ thảm\b.*$', '', v)
        if m.group(1) in SKIP or not v or PRICE.search(m.group(1) + v): continue
        rows.append([m.group(1), v])
    return rows
res = {}; empty = []
for s, v in d.items():
    rows = parse(v['d'])
    if not rows:
        rows = [[k, x] for k, x in v['a'] if k not in SKIP and not PRICE.search(k + x)]
        # Khổ kiểu "SP, 4M" là mã nội bộ, bỏ
        rows = [r for r in rows if not (r[0] == 'Khổ thảm' and re.match(r'^SP\b', r[1]))]
    if not rows: empty.append(s)
    res[s] = {'f': rows, 'g': v['g'][:6]}
json.dump(res, open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(res), 'mã; không có thông số:', len(empty), empty[:20])
from collections import Counter
print(Counter(len(r['f']) for r in res.values()))

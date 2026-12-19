export interface Q { k: string; title: string; hint: string; opts: { v: string; label: string; sub?: string }[] }

// BẢN NHÁP câu hỏi và luật gợi ý, chờ chủ shop duyệt.
export const Q: Q[] = [
  { k: 'space', title: 'Bạn trải thảm ở đâu?', hint: 'Mỗi nơi có mức đi lại và yêu cầu khác nhau.', opts: [
    { v: 'nha', label: 'Nhà ở', sub: 'Phòng khách, phòng ngủ' }, { v: 'vp', label: 'Văn phòng' }, { v: 'ks', label: 'Khách sạn, nhà hàng, quán' },
    { v: 'sr', label: 'Showroom, cửa hàng' }, { v: 'sk', label: 'Hội trường, sự kiện, triển lãm' } ] },
  { k: 'traffic', title: 'Chỗ đó có nhiều người đi lại không?', hint: 'Đi nhiều thì thảm cần chịu mòn tốt hơn.', opts: [
    { v: 'it', label: 'Ít', sub: 'Vài người mỗi ngày' }, { v: 'vua', label: 'Vừa' }, { v: 'nhieu', label: 'Rất nhiều', sub: 'Khách ra vào liên tục' } ] },
  { k: 'area', title: 'Diện tích khoảng bao nhiêu?', hint: 'Ước chừng cũng được, mình sẽ tính chính xác sau.', opts: [
    { v: 's', label: 'Dưới 20 m²' }, { v: 'm', label: '20 đến 100 m²' }, { v: 'l', label: '100 đến 500 m²' }, { v: 'xl', label: 'Trên 500 m²' } ] },
  { k: 'shape', title: 'Mặt bằng có nhiều góc cạnh, cột, ngóc ngách không?', hint: 'Mặt bằng nhiều góc thì thảm tấm ít hao hụt hơn.', opts: [
    { v: 'don', label: 'Đơn giản', sub: 'Gần hình chữ nhật' }, { v: 'phuc', label: 'Nhiều góc cạnh' } ] },
  { k: 'look', title: 'Bạn thích kiểu bề mặt nào?', hint: 'Trơn thì gọn và dễ phối, hoa văn thì có điểm nhấn.', opts: [
    { v: 'tron', label: 'Trơn một màu' }, { v: 'hoa', label: 'Có hoa văn, họa tiết' }, { v: 'deco', label: 'Thảm trang trí, điểm nhấn', sub: 'Thảm mỹ thuật, trải một khu' }, { v: 'chua', label: 'Chưa rõ, cần tư vấn' } ] },
  { k: 'want', title: 'Bạn ưu tiên điều gì nhất?', hint: 'Chọn một điều quan trọng nhất.', opts: [
    { v: 'gia', label: 'Giá hợp lý' }, { v: 'ben', label: 'Chắc, bền' }, { v: 'em', label: 'Cảm giác êm' }, { v: 'dep', label: 'Đẹp, sang' }, { v: 'thay', label: 'Dễ thay từng phần' } ] },
  { k: 'when', title: 'Khi nào bạn cần dùng?', hint: 'Giúp mình biết hàng có sẵn hay phải đặt.', opts: [
    { v: 'gap', label: 'Gấp, trong tuần này' }, { v: 'tuan', label: 'Trong 2 đến 4 tuần' }, { v: 'chua', label: 'Chưa gấp, đang tìm hiểu' } ] },
];

export const L: Record<string, string> = {
  space: 'Nơi trải', traffic: 'Mức đi lại', area: 'Diện tích', shape: 'Mặt bằng', look: 'Kiểu bề mặt', want: 'Ưu tiên', when: 'Thời gian cần',
};

export interface Pick { name: string; why: string; to: string }

export function recommend(a: Record<string, string>) {
  const wantTile = a.shape === 'phuc' || a.want === 'thay';
  let kind: 'tam' | 'cuon' | 'deco' = wantTile && a.area !== 'xl' ? 'tam' : 'cuon';
  if (a.look === 'deco') kind = 'deco';
  const reasons: string[] = [];
  if (kind === 'tam') reasons.push(a.shape === 'phuc' ? 'Mặt bằng nhiều góc: thảm tấm 50 x 50 cm ít hao hụt hơn cắt thảm cuộn.' : 'Bạn muốn thay từng phần: thảm tấm hỏng ô nào thay ô đó.');
  if (kind === 'cuon') reasons.push(a.area === 'xl' || a.area === 'l' ? 'Diện tích lớn: thảm cuộn trải nhanh, ít mối nối nhỏ.' : 'Mặt bằng đơn giản: thảm cuộn trải liền, gọn.');
  if (kind === 'deco') reasons.push('Thảm trang trí dùng làm điểm nhấn cho một khu, không trải kín sàn.');
  if (a.traffic === 'nhieu') reasons.push('Đi lại nhiều: nên chọn loại dày và chắc, mình sẽ tư vấn thêm khi xem mẫu.');
  if (a.want === 'em') reasons.push('Muốn êm: có thể kèm lớp lót đệm.');
  const picks: Pick[] = [];
  const hoa = a.look === 'hoa' || a.look === 'chua' && a.want === 'dep';
  if (kind === 'deco') picks.push({ name: 'Thảm trang trí Art', why: 'Thảm mỹ thuật để làm điểm nhấn.', to: '/mau-tham?loai=trangtri' });
  else if (kind === 'tam') {
    if (hoa) picks.push({ name: 'Thảm tấm hoa văn: Shining, Melody, JD-CPT', why: 'Các dòng thảm tấm có hoa văn.', to: '/mau-tham?loai=tam' });
    else picks.push({ name: 'Sapphire (thảm tấm trơn)', why: 'Thảm tấm một màu, dễ phối.', to: '/mau-tham?dong=Sapphire' });
    picks.push({ name: 'Mọi thảm tấm', why: 'Xem toàn bộ các dòng thảm tấm.', to: '/mau-tham?loai=tam' });
  } else {
    if (hoa) picks.push({ name: 'Thảm cuộn hoa văn: Manila, Wilton, Diamond, SKY', why: 'Các dòng thảm cuộn có hoa văn.', to: '/mau-tham?loai=cuon' });
    else if (a.want === 'gia') picks.push({ name: 'Rainbow 866 (thảm cuộn trơn)', why: 'Cuộn mỏng hơn, cân đối chi phí trên diện tích rộng.', to: '/san-pham?nhom=rainbow-866' });
    else if (a.want === 'em') picks.push({ name: 'Rainbow PT (thảm cuộn xén)', why: 'Bề mặt xén mịn, dày 10 mm.', to: '/san-pham?nhom=rainbow-pt' });
    else picks.push({ name: 'Rainbow C (thảm cuộn trơn dày)', why: 'Dày dặn, sợi vòng, hợp nơi cần chắc.', to: '/san-pham?nhom=rainbow-c' });
    picks.push({ name: 'Mọi thảm cuộn', why: 'Xem toàn bộ các dòng thảm cuộn.', to: '/mau-tham?loai=cuon' });
  }
  const kindLabel = { tam: 'Thảm tấm', cuon: 'Thảm cuộn', deco: 'Thảm trang trí' }[kind];
  return { kind, kindLabel, reasons, picks };
}


import type { Mood } from '../components/MascotFace';

export type Fx = 'notes' | 'hearts' | 'sparkle' | 'sweat';
/** Một trò của bé: nét mặt, kiểu chuyển động (class CSS mascot-<anim>), hiệu ứng, thời gian và các câu nói. */
export interface Act { id: string; mood: Mood; anim: string; ms: number; fx?: Fx; lines: string[] }

/** Muốn thêm câu thì thêm vào "lines"; muốn thêm trò thì thêm một dòng. */
export const ACTS: Act[] = [
  { id: 'chao', mood: 'happy', anim: 'idle', ms: 4000, lines: ['Bạn ơi, tui đây nè!', 'Hê lô, bạn cần giúp gì hông dạ?', 'Ê ê, ngó qua đây xíu đi~'] },
  { id: 'hat', mood: 'happy', anim: 'sway', ms: 6000, fx: 'notes', lines: ['La la lá~ thảm êm quá à ♪', 'Tèn tén ten~ ai mua thảm hôn ♫', 'Tui hát hay hông? Khen đi!'] },
  { id: 'nhay', mood: 'wink', anim: 'dance', ms: 6000, fx: 'notes', lines: ['Coi tui nhảy nè!', 'Một hai ba, lắc lắc~', 'Vũ công cuộn thảm đây!'] },
  { id: 'khoc', mood: 'cry', anim: 'shake', ms: 5000, lines: ['Hu hu, bạn bơ tui thiệt hả?', 'Tự nhiên tủi thân quá à…', 'Chưa ai hỏi giá tui hết, hu hu.'] },
  { id: 'gian', mood: 'angry', anim: 'shake', ms: 4500, lines: ['Hứ! Gọi hoài hông trả lời, dỗi á!', 'Tui giận, năn nỉ đi!', 'Ai đạp lên tui đó?!'] },
  { id: 'me', mood: 'love', anim: 'sway', ms: 4500, fx: 'hearts', lines: ['Thảm êm chân, nhìn là mê luôn~', 'Thương bạn ghé coi nha!', 'Bạn chọn màu nào tui cũng ưng.'] },
  { id: 'phong', mood: 'wow', anim: 'jump', ms: 4000, fx: 'sparkle', lines: ['Yahoo! Coi tui bay nè!', 'Nhiều dòng mua nhiều được giảm đó!', 'Vô coi kho còn bao nhiêu hàng nè!'] },
  { id: 'xoay', mood: 'happy', anim: 'spin', ms: 3500, fx: 'sparkle', lines: ['Xoay xoay chóng mặt quá~', 'Đủ góc đẹp chưa bạn?'] },
  { id: 'lan', mood: 'wink', anim: 'roll', ms: 3500, lines: ['Lăn lăn như cuộn thảm thiệt nè!', 'Tui là cuộn thảm biết lộn nhào.'] },
  { id: 'ngu', mood: 'sleepy', anim: 'sleep', ms: 6500, lines: ['Oáp… vắng khách, tui buồn ngủ quá.', 'Khò khò… 5 phút thôi…'] },
  { id: 'hatxi', mood: 'wow', anim: 'sneeze', ms: 3200, fx: 'sweat', lines: ['Hắt xì! Ai nhắc tui đó?', 'Hắt xì! Bụi quá, hút bụi giùm tui.'] },
  { id: 'tron', mood: 'wink', anim: 'hide', ms: 4500, lines: ['Ú òa!', 'Đố bạn tìm được tui đó.'] },
  { id: 'buon', mood: 'sad', anim: 'idle', ms: 4500, lines: ['Đừng đi mà, coi thêm xíu nữa đi…', 'Nãy giờ chưa ai nói chuyện với tui…'] },
  { id: 'tuvan', mood: 'normal', anim: 'sway', ms: 5000, lines: ['Chọn thảm khó quá hả? Hỏi tui nè.', 'Tui tính m² phụ bạn được đó!', 'Văn phòng, khách sạn hay ở nhà dạ?', 'Cần xem mẫu thật thì hẹn ra kho nha.'] },
];

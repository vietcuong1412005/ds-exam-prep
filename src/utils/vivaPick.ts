import type { VivaProgress, VivaQuestion, VivaTopic } from '../types/viva';

export const MOCK_SIZE = 8;

export function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Câu yếu trước, rồi câu chưa hỏi, cuối cùng là câu đã trả lời được */
export function byNeed(questions: VivaQuestion[], progress: VivaProgress): VivaQuestion[] {
  const rank = (q: VivaQuestion) => (progress[q.id] === 'weak' ? 0 : progress[q.id] === 'ok' ? 2 : 1);
  return [...questions].sort((a, b) => rank(a) - rank(b));
}

/** Một buổi bảo vệ thử: mỗi phần một câu, mở đầu bằng tổng quan, kết bằng phần dễ bị bắt bẻ */
export function pickMock(topics: VivaTopic[], progress: VivaProgress): VivaQuestion[] {
  const first = topics[0];
  const last = topics[topics.length - 1];
  const middle = shuffle(topics.slice(1, -1)).slice(0, MOCK_SIZE - 2);
  return [first, ...middle, last].map((topic) => byNeed(shuffle(topic.questions), progress)[0]);
}

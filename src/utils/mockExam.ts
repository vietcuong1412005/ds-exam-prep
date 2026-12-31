import type { Chapter, QuizQuestion } from '../types/dsa';

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Bốc ngẫu nhiên, chia đều số câu cho các chương đã chọn. Chương hết câu thì chương khác bù vào. */
export function pickMockQuestions(questions: QuizQuestion[], chapters: Chapter[], count: number): QuizQuestion[] {
  const pools = shuffle(chapters).map((chapter) => shuffle(questions.filter((q) => q.chapter === chapter)));
  const picked: QuizQuestion[] = [];
  while (picked.length < count && pools.some((pool) => pool.length > 0)) {
    for (const pool of pools) {
      const question = pool.pop();
      if (question && picked.length < count) picked.push(question);
    }
  }
  return shuffle(picked);
}

export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, totalSeconds);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

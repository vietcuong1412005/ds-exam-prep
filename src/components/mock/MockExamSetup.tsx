import { useState } from 'react';
import type { Chapter, QuizQuestion } from '../../types/dsa';
import { CHAPTERS } from '../../utils/practiceData';
import { BUTTON_PRIMARY, CARD, FIELD } from '../layout/ui';

interface MockExamSetupProps {
  questions: QuizQuestion[];
  onStart: (chapters: Chapter[], count: number, minutes: number) => void;
}

const COUNTS = [10, 20, 30, 50];
const MINUTES = [15, 30, 45, 60, 90];

export function MockExamSetup({ questions, onStart }: MockExamSetupProps) {
  const [count, setCount] = useState(20);
  const [minutes, setMinutes] = useState(30);
  const [chapters, setChapters] = useState<Chapter[]>(CHAPTERS.map((c) => c.id));

  const available = questions.filter((q) => q.chapter && chapters.includes(q.chapter)).length;
  const actual = Math.min(count, available);

  return (
    <section className={`${CARD} max-w-2xl p-5 sm:p-7`}>
      <h2 className="text-xl font-bold">Thi thử tổng hợp</h2>
      <p className="mt-2 leading-relaxed text-slate-700 dark:text-slate-300">
        Câu hỏi được trộn đều từ các chương. Hết giờ bài sẽ tự nộp.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-4">
        <label className="text-sm font-medium">
          Số câu
          <select value={count} onChange={(e) => setCount(Number(e.target.value))} className={`${FIELD} mt-1.5 block w-full font-normal`}>
            {COUNTS.map((n) => (
              <option key={n} value={n}>{n} câu</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Thời gian
          <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className={`${FIELD} mt-1.5 block w-full font-normal`}>
            {MINUTES.map((n) => (
              <option key={n} value={n}>{n} phút</option>
            ))}
          </select>
        </label>
      </div>

      <fieldset className="mt-6">
        <legend className="text-sm font-medium">Chương</legend>
        <div className="mt-2 grid gap-x-4 sm:grid-cols-2">
          {CHAPTERS.map((c) => (
            <label key={c.id} className="flex min-h-10 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={chapters.includes(c.id)}
                onChange={(e) =>
                  setChapters((prev) => (e.target.checked ? [...prev, c.id] : prev.filter((id) => id !== c.id)))
                }
                className="h-4 w-4 accent-indigo-600"
              />
              Ch.{c.id} {c.label}
            </label>
          ))}
        </div>
      </fieldset>

      <button type="button" disabled={actual === 0} onClick={() => onStart(chapters, actual, minutes)} className={`${BUTTON_PRIMARY} mt-6 w-full sm:w-auto`}>
        {actual === 0 ? 'Chọn ít nhất một chương' : `Bắt đầu: ${actual} câu, ${minutes} phút`}
      </button>
      {actual > 0 && actual < count && (
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">Các chương đã chọn chỉ có {available} câu.</p>
      )}
    </section>
  );
}

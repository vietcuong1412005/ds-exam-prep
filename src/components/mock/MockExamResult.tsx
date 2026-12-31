import { useState } from 'react';
import type { MockExamState, QuizQuestion } from '../../types/dsa';
import { formatClock } from '../../utils/mockExam';
import { CHAPTERS } from '../../utils/practiceData';
import { BUTTON_PRIMARY, CARD, Segmented } from '../layout/ui';
import { QuizCard } from '../quiz/QuizCard';
import { QuestionPalette } from '../quiz/QuestionPalette';

interface MockExamResultProps {
  exam: MockExamState;
  questions: QuizQuestion[];
  onRestart: () => void;
}

export function MockExamResult({ exam, questions, onRestart }: MockExamResultProps) {
  const [filter, setFilter] = useState<'all' | 'wrong'>('all');
  const [index, setIndex] = useState(0);

  const isCorrect = (q: QuizQuestion) => exam.answers[q.id] === q.correctKey;
  const numbered = questions.map((question, i) => ({ question, number: i + 1 }));
  const correct = questions.filter(isCorrect).length;
  const blank = questions.filter((q) => !exam.answers[q.id]).length;
  const percent = Math.round((correct / questions.length) * 100);
  const usedSeconds = Math.round(((exam.submittedAt ?? exam.endsAt) - exam.startedAt) / 1000);

  const chapters = CHAPTERS.flatMap((c) => {
    const items = questions.filter((q) => q.chapter === c.id);
    if (items.length === 0) return [];
    const right = items.filter(isCorrect).length;
    return { ...c, total: items.length, right, percent: Math.round((right / items.length) * 100) };
  });
  const weak = chapters.filter((c) => c.percent < 60).sort((a, b) => a.percent - b.percent);

  const visible = filter === 'all' ? numbered : numbered.filter(({ question }) => !isCorrect(question));
  const current = visible[Math.min(index, visible.length - 1)];

  return (
    <div className="space-y-8">
      <section className={`${CARD} p-5 sm:p-7`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-semibold">Kết quả</h2>
            <p className="mt-1 text-4xl font-bold tabular-nums">
              {correct}/{questions.length}
              <span className="ml-3 text-xl font-semibold text-slate-600 dark:text-slate-400">{percent}%</span>
            </p>
            <p className="mt-2 text-slate-700 dark:text-slate-300">
              Sai {questions.length - correct - blank}, bỏ trống {blank}, làm trong {formatClock(usedSeconds)}.
            </p>
          </div>
          <button type="button" onClick={onRestart} className={BUTTON_PRIMARY}>Thi lần nữa</button>
        </div>

        <h3 className="mt-7 font-semibold">Theo chương</h3>
        <ul className="mt-3 space-y-3">
          {chapters.map((c) => (
            <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[14rem_minmax(0,1fr)_5rem]">
              <span>Ch.{c.id} {c.label}</span>
              <span className="text-right tabular-nums sm:order-last">{c.right}/{c.total} đúng</span>
              <span aria-hidden="true" className="col-span-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800 sm:col-span-1">
                <span
                  className={`block h-full rounded-full ${c.percent < 60 ? 'bg-rose-600' : 'bg-emerald-600'}`}
                  style={{ width: `${c.percent}%` }}
                />
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-5 leading-relaxed">
          {weak.length > 0
            ? `Nên ôn lại: ${weak.map((c) => `Ch.${c.id}`).join(', ')}.`
            : 'Các chương đều đạt từ 60% trở lên.'}
        </p>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Xem lại bài làm</h2>
          <Segmented
            label="Câu cần xem"
            value={filter}
            onChange={(value) => {
              setFilter(value);
              setIndex(0);
            }}
            options={[
              { value: 'all', label: 'Tất cả' },
              { value: 'wrong', label: 'Sai và bỏ trống' },
            ]}
          />
        </div>

        {current ? (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
            <aside className="lg:sticky lg:top-20 lg:order-last">
              <QuestionPalette
                currentIndex={visible.indexOf(current)}
                onSelect={setIndex}
                items={visible.map(({ question, number }) => ({
                  id: question.id,
                  number,
                  status: isCorrect(question) ? 'correct' : exam.answers[question.id] ? 'wrong' : 'none',
                }))}
              />
            </aside>
            <QuizCard
              key={current.question.id}
              mode="review"
              question={current.question}
              indexLabel={`Câu ${current.number}/${questions.length}`}
              selectedKey={exam.answers[current.question.id]}
              onSelect={() => {}}
            />
          </div>
        ) : (
          <p className={`${CARD} p-8 text-center`}>Bạn làm đúng tất cả các câu.</p>
        )}
      </section>
    </div>
  );
}

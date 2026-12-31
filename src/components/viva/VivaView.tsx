import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import vivaRaw from '../../data/viva.json';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import type { VivaData, VivaProgress, VivaQuestion } from '../../types/viva';
import { byNeed, MOCK_SIZE, pickMock } from '../../utils/vivaPick';
import { BUTTON, BUTTON_PRIMARY, CARD } from '../layout/ui';
import { VivaSession } from './VivaSession';

const { topics, facts } = vivaRaw as unknown as VivaData;
const allQuestions = topics.flatMap((topic) => topic.questions);

/** Viva: luyện trả lời câu hỏi bảo vệ đồ án. */
export function VivaView() {
  const [progress, setProgress] = useLocalStorage<VivaProgress>('viva-progress', {});
  const [session, setSession] = useState<{ key: number; questions: VivaQuestion[] } | null>(null);

  const start = (questions: VivaQuestion[]) => {
    setSession((prev) => ({ key: (prev?.key ?? 0) + 1, questions }));
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  if (session) {
    return (
      <VivaSession
        key={session.key}
        questions={session.questions}
        onRate={(id, result) => setProgress((prev) => ({ ...prev, [id]: result }))}
        onExit={() => {
          setSession(null);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }}
        onRetry={start}
      />
    );
  }

  const weak = allQuestions.filter((q) => progress[q.id] === 'weak');

  return (
    <div className="space-y-8">
      <section className={`${CARD} space-y-4 p-5 sm:p-8`}>
        <h1 className="text-2xl font-bold">Bảo vệ đồ án thử</h1>
        <p className="max-w-prose leading-relaxed">
          Thầy hỏi, em trả lời như lúc bảo vệ thật. Sau mỗi câu, thầy chỉ ra ý còn thiếu.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => start(pickMock(topics, progress))} className={BUTTON_PRIMARY}>
            Bắt đầu {MOCK_SIZE} câu
          </button>
          {weak.length > 0 && (
            <button type="button" onClick={() => start(weak)} className={BUTTON}>
              Hỏi lại {weak.length} câu còn yếu
            </button>
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">Luyện từng phần</h2>
        <ul className={`${CARD} divide-y divide-slate-200 overflow-hidden dark:divide-slate-800`}>
          {topics.map((topic) => {
            const done = topic.questions.filter((q) => progress[q.id] === 'ok').length;
            return (
              <li key={topic.id}>
                <button
                  type="button"
                  onClick={() => start(byNeed(topic.questions, progress))}
                  className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 sm:px-5"
                >
                  <span className="flex-1 font-medium">{topic.title}</span>
                  <span className="text-sm tabular-nums text-slate-600 dark:text-slate-400">
                    <span className="sr-only">Đã trả lời đủ ý </span>
                    {done}/{topic.questions.length}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <details className={`${CARD} group`}>
        <summary className="flex min-h-14 cursor-pointer list-none items-center px-4 py-3 font-medium sm:px-5 [&::-webkit-details-marker]:hidden">
          <span className="flex-1">Số liệu cần thuộc</span>
          <ChevronRight className="h-4 w-4 text-slate-400 transition group-open:rotate-90" aria-hidden />
        </summary>
        <div className="space-y-6 px-4 pb-5 sm:px-5">
          {facts.map((group) => (
            <div key={group.title}>
              <h3 className="mb-2 font-semibold">{group.title}</h3>
              <dl className="divide-y divide-slate-100 dark:divide-slate-800">
                {group.rows.map(([label, value]) => (
                  <div key={label} className="py-2 sm:flex sm:gap-4">
                    <dt className="text-slate-600 dark:text-slate-400 sm:w-56 sm:shrink-0">{label}</dt>
                    <dd className="font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}

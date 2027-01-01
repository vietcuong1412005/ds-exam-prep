import { useLayoutEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import vivaRaw from '../../data/viva.json';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import type { VivaData, VivaFactGroup, VivaProgress, VivaQuestion } from '../../types/viva';
import { byNeed, MOCK_SIZE, pickMock } from '../../utils/vivaPick';
import { BUTTON, BUTTON_PRIMARY, CARD } from '../layout/ui';
import { VivaFacts } from './VivaFacts';
import { VivaSession, type VivaMode } from './VivaSession';

const { topics, facts } = vivaRaw as unknown as VivaData;
const allQuestions = topics.flatMap((topic) => topic.questions);

/** Viva: luyện trả lời câu hỏi bảo vệ đồ án. */
export function VivaView() {
  const [progress, setProgress] = useLocalStorage<VivaProgress>('viva-progress', {});
  const [session, setSession] = useState<{ key: number; mode: VivaMode; questions: VivaQuestion[] } | null>(null);

  const [factGroup, setFactGroup] = useState<VivaFactGroup | null>(null);
  const homeScroll = useRef(0);

  const start = (mode: VivaMode, questions: VivaQuestion[]) => {
    setSession((prev) => ({ key: (prev?.key ?? 0) + 1, mode, questions }));
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const openFacts = (group: VivaFactGroup | null) => {
    if (group) homeScroll.current = window.scrollY;
    setFactGroup(group);
  };

  // Mở nhóm số liệu thì về đầu trang, đóng lại thì về đúng chỗ vừa bấm
  useLayoutEffect(() => {
    window.scrollTo({ top: factGroup ? 0 : homeScroll.current, behavior: 'instant' });
  }, [factGroup]);

  if (factGroup) {
    return <VivaFacts title={factGroup.title} cards={factGroup.cards} onExit={() => openFacts(null)} />;
  }

  if (session) {
    return (
      <VivaSession
        key={session.key}
        mode={session.mode}
        questions={session.questions}
        onRate={(id, result) => setProgress((prev) => ({ ...prev, [id]: result }))}
        onExit={() => {
          setSession(null);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }}
        onRetry={(questions) => start(session.mode, questions)}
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
          <button type="button" onClick={() => start('talk', pickMock(topics, progress))} className={BUTTON_PRIMARY}>
            Bắt đầu {MOCK_SIZE} câu
          </button>
          {weak.length > 0 && (
            <button type="button" onClick={() => start('choice', weak)} className={BUTTON}>
              Luyện lại {weak.length} câu còn yếu
            </button>
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">Luyện trắc nghiệm từng phần</h2>
        <ul className={`${CARD} divide-y divide-slate-200 overflow-hidden dark:divide-slate-800`}>
          {topics.map((topic) => {
            const done = topic.questions.filter((q) => progress[q.id] === 'ok').length;
            return (
              <li key={topic.id}>
                <button
                  type="button"
                  onClick={() => start('choice', byNeed(topic.questions, progress))}
                  className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 sm:px-5"
                >
                  <span className="flex-1 font-medium">{topic.title}</span>
                  <span className="text-sm tabular-nums text-slate-600 dark:text-slate-400">
                    <span className="sr-only">Đã trả lời đúng </span>
                    {done}/{topic.questions.length}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">Số liệu cần thuộc</h2>
        <ul className={`${CARD} divide-y divide-slate-200 overflow-hidden dark:divide-slate-800`}>
          {facts.map((group) => (
            <li key={group.title}>
              <button
                type="button"
                onClick={() => openFacts(group)}
                className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 sm:px-5"
              >
                <span className="flex-1 font-medium">{group.title}</span>
                <span className="text-sm tabular-nums text-slate-600 dark:text-slate-400">{group.cards.length} hình</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

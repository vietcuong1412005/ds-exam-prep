import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { BUTTON, BUTTON_PRIMARY, CARD } from '../../../src/components/layout/ui';
import { questions, questionsOf, stageNumber, stages } from '../../lib/course';
import { isTyping } from '../../lib/input';
import { href } from '../../lib/route';
import { quizStore, useStore } from '../../lib/storage';
import type { QuizQuestion, Stage } from '../../types';
import { ExampleScore } from '../staff/ExampleScore';

/** Chọn chặng để làm câu hỏi ôn */
export function QuizHome() {
  const answers = useStore(quizStore);
  const total = questions.filter((question) => answers[question.id]).length;
  return (
    <div>
      <h1 className="text-2xl font-bold">Trắc nghiệm nhạc lý</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-400">
        Đã đúng {total}/{questions.length} câu. Mỗi câu có lời giải và chỗ đọc lại trong sách.
      </p>
      <ul className={`${CARD} mt-6 divide-y divide-slate-100 px-5 dark:divide-slate-800`}>
        {stages.map((stage) => {
          const list = questionsOf(stage.id);
          const right = list.filter((question) => answers[question.id]).length;
          const wrong = list.filter((question) => answers[question.id] === false).length;
          return (
            <li key={stage.id}>
              <a href={href(`trac-nghiem/${stageNumber(stage.id)}`)} className="group flex min-h-16 items-center gap-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                    Chặng {stageNumber(stage.id)}: {stage.title}
                  </span>
                  {wrong > 0 && <span className="block text-sm text-rose-700 dark:text-rose-400">{wrong} câu đang sai</span>}
                </span>
                <span className={`shrink-0 text-sm tabular-nums ${right === list.length ? 'font-semibold text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}>
                  {right}/{list.length}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Làm lần lượt từng câu, chấm ngay */
export function QuizRunner({ stage }: { stage: Stage }) {
  const [list, setList] = useState<QuizQuestion[]>(() => questionsOf(stage.id));
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState<Record<string, number>>({});
  const question = list[index];
  const picked = question ? picks[question.id] : undefined;
  const nextButton = useRef<HTMLButtonElement>(null);

  const pick = (option: number) => {
    if (!question || picked !== undefined) return;
    setPicks((prev) => ({ ...prev, [question.id]: option }));
    quizStore.set((all) => ({ ...all, [question.id]: option === question.answer }));
  };
  useEffect(() => {
    if (picked !== undefined) nextButton.current?.focus({ preventScroll: true });
  }, [picked]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isTyping(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
      const option = Number(event.key) - 1;
      if (option >= 0 && option < 4) pick(option);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const restart = (next: QuizQuestion[]) => {
    setList(next);
    setIndex(0);
    setPicks({});
    window.scrollTo({ top: 0 });
  };

  const wrong = list.filter((item) => picks[item.id] !== undefined && picks[item.id] !== item.answer);
  const nextStage = stages[stageNumber(stage.id)];

  return (
    <div>
      <a href={href('trac-nghiem')} className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 font-medium text-slate-600 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100">
        <ArrowLeft className="h-5 w-5" aria-hidden />
        Các chặng
      </a>
      <h1 className="mt-1 text-xl font-bold">
        Chặng {stageNumber(stage.id)}: {stage.title}
      </h1>

      {question ? (
        <>
          <div className="mt-4 flex items-center gap-3 text-sm tabular-nums text-slate-600 dark:text-slate-400">
            <span className="shrink-0">
              Câu {index + 1}/{list.length}
            </span>
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <span className="block h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${((index + (picked !== undefined ? 1 : 0)) / list.length) * 100}%` }} />
            </span>
          </div>
          <section className={`${CARD} mt-4 p-5 sm:p-6`}>
            <h2 className="text-lg font-semibold">{question.question}</h2>
            {question.example && (
              <div className="mt-4">
                {/* Chưa trả lời thì không cho nghe, vì nghe có thể lộ đáp án */}
                <ExampleScore example={question.example} silent={picked === undefined} />
              </div>
            )}
            <ol className="mt-5 space-y-2.5">
              {question.options.map((option, i) => {
                const answer = i === question.answer;
                const tone =
                  picked === undefined
                    ? 'border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/60 dark:border-slate-700 dark:hover:bg-indigo-500/10'
                    : answer
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10'
                      : picked === i
                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-500/10'
                        : 'border-slate-200 opacity-60 dark:border-slate-700';
                return (
                  <li key={option}>
                    <button type="button" disabled={picked !== undefined} onClick={() => pick(i)} className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left transition ${tone}`}>
                      <span className="w-4 shrink-0 text-sm font-semibold text-slate-500 dark:text-slate-400">{i + 1}</span>
                      <span className="flex-1">{option}</span>
                      {picked !== undefined && answer && <Check className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-label="Đáp án đúng" />}
                      {picked === i && !answer && <X className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" aria-label="Bạn chọn sai" />}
                    </button>
                  </li>
                );
              })}
            </ol>
            {picked !== undefined && (
              <div className="mt-5" aria-live="polite">
                <p>
                  <strong className="font-semibold">{picked === question.answer ? 'Đúng.' : `Chưa đúng, đáp án là câu ${question.answer + 1}.`}</strong> {question.explain}
                </p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Nguồn: {question.source}</p>
                <button ref={nextButton} type="button" className={`${BUTTON_PRIMARY} mt-4`} onClick={() => setIndex(index + 1)}>
                  {index + 1 < list.length ? 'Câu tiếp' : 'Xem kết quả'}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            )}
          </section>
        </>
      ) : (
        <section className={`${CARD} mt-4 p-5 sm:p-6`}>
          <h2 className="text-lg font-semibold">
            Đúng {list.length - wrong.length}/{list.length} câu
          </h2>
          {wrong.length > 0 && (
            <ul className="mt-4 space-y-3">
              {wrong.map((item) => (
                <li key={item.id}>
                  <p className="font-medium">{item.question}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Đáp án: {item.options[item.answer]}. {item.explain}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            {wrong.length > 0 && (
              <button type="button" className={BUTTON_PRIMARY} onClick={() => restart(wrong)}>
                Làm lại {wrong.length} câu sai
              </button>
            )}
            <button type="button" className={BUTTON} onClick={() => restart(questionsOf(stage.id))}>
              Làm lại cả chặng
            </button>
            {nextStage && (
              <a href={href(`trac-nghiem/${stageNumber(nextStage.id)}`)} className={wrong.length ? BUTTON : BUTTON_PRIMARY}>
                Chặng {stageNumber(nextStage.id)}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </a>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { BUTTON, BUTTON_PRIMARY, CARD } from '../../../src/components/layout/ui';
import { questions, questionsOf, topics } from '../../lib/course';
import { href } from '../../lib/route';
import { quizStore, useStore } from '../../lib/storage';
import type { QuizQuestion, Topic } from '../../types';
import { QuestionCard } from './QuestionCard';

/** Mỗi lượt tối đa chừng này câu, để làm xong trong vài phút */
const ROUND = 10;

export function QuizHome() {
  const answers = useStore(quizStore);
  const total = questions.filter((question) => answers[question.id]).length;
  return (
    <div>
      <h1 className="text-2xl font-bold">Trắc nghiệm</h1>
      <p className="mt-1 text-slate-600 dark:text-slate-400">
        Đã đúng {total}/{questions.length} câu. Mỗi lượt {ROUND} câu, câu chưa làm và câu đang sai lên trước.
      </p>
      <ul className={`${CARD} mt-6 divide-y divide-slate-100 px-5 dark:divide-slate-800`}>
        {topics.map((topic, i) => {
          const list = questionsOf(topic.id);
          const right = list.filter((question) => answers[question.id]).length;
          const wrong = list.filter((question) => answers[question.id] === false).length;
          return (
            <li key={topic.id}>
              <a href={href(`trac-nghiem/${i + 1}`)} className="group flex min-h-16 items-center gap-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium group-hover:text-indigo-700 dark:group-hover:text-indigo-300">{topic.title}</span>
                  {wrong > 0 && <span className="block text-sm text-rose-700 dark:text-rose-400">{wrong} câu đang sai</span>}
                </span>
                <span className={`shrink-0 text-sm tabular-nums ${right === list.length ? 'font-semibold text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400'}`}>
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

/** Chọn câu cho một lượt: đang sai, chưa làm, rồi tới đã đúng */
function pickRound(topicId: string): QuizQuestion[] {
  const answers = quizStore.get();
  const rank = ({ id }: QuizQuestion) => (answers[id] === false ? 0 : answers[id] === undefined ? 1 : 2);
  const list = questionsOf(topicId).map((question) => ({ question, order: rank(question) + (rank(question) === 2 ? Math.random() / 2 : 0) }));
  return list
    .sort((a, b) => a.order - b.order)
    .slice(0, ROUND)
    .map(({ question }) => question);
}

/** Làm lần lượt từng câu, chấm ngay */
export function QuizRunner({ topic }: { topic: Topic }) {
  const answers = useStore(quizStore);
  const [list, setList] = useState<QuizQuestion[]>(() => pickRound(topic.id));
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState<Record<string, number>>({});
  const question = list[index];
  const picked = question ? picks[question.id] : undefined;

  const restart = (next: QuizQuestion[]) => {
    setList(next);
    setIndex(0);
    setPicks({});
    window.scrollTo({ top: 0 });
  };
  const wrong = list.filter((item) => picks[item.id] !== undefined && picks[item.id] !== item.answer);
  const all = questionsOf(topic.id);
  const known = all.filter(({ id }) => answers[id]).length;

  return (
    <div>
      <a href={href('trac-nghiem')} className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 font-medium text-slate-600 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100">
        <ArrowLeft className="h-5 w-5" aria-hidden />
        Các chủ đề
      </a>
      <h1 className="mt-1 text-xl font-bold">{topic.title}</h1>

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
            <QuestionCard
              key={question.id}
              question={question}
              picked={picked}
              onPick={(option) => setPicks((prev) => ({ ...prev, [question.id]: option }))}
              next={{ label: index + 1 < list.length ? 'Câu tiếp' : 'Xem kết quả', onClick: () => setIndex(index + 1) }}
            />
          </section>
        </>
      ) : (
        <section className={`${CARD} mt-4 p-5 sm:p-6`}>
          <h2 className="text-lg font-semibold">
            Đúng {list.length - wrong.length}/{list.length} câu
          </h2>
          <p className="text-slate-600 dark:text-slate-400">
            Cả chủ đề: {known}/{all.length} câu đang đúng.
          </p>
          {wrong.length > 0 && (
            <ul className="mt-4 space-y-3">
              {wrong.map((item) => (
                <li key={item.id}>
                  <p className="font-medium">{item.question}</p>
                  <p className="text-slate-700 dark:text-slate-300">
                    {item.options[item.answer]}. {item.explain}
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
            <button type="button" className={wrong.length ? BUTTON : BUTTON_PRIMARY} onClick={() => restart(pickRound(topic.id))}>
              Lượt tiếp theo
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

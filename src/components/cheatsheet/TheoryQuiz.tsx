import { useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { theoryQuizByTopic } from '../../utils/practiceData';
import { BUTTON, BUTTON_PRIMARY, CARD } from '../layout/ui';
import { QuizCard } from '../quiz/QuizCard';

export type TheoryAnswers = Record<string, string>;

interface TheoryQuizProps {
  topicId: string;
  answers: TheoryAnswers;
  setAnswers: Dispatch<SetStateAction<TheoryAnswers>>;
}

/** Quiz ngắn cuối mỗi mục lý thuyết. Tiến độ riêng, không tính vào phần Luyện đề. */
export function TheoryQuiz({ topicId, answers, setAnswers }: TheoryQuizProps) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const topRef = useRef<HTMLElement>(null);
  const questions = theoryQuizByTopic.get(topicId);
  if (!questions) return null;

  const answered = questions.filter((q) => answers[q.id]).length;
  const correct = questions.filter((q) => answers[q.id] === q.correctKey).length;
  const finished = answered === questions.length;
  const question = questions[index];

  const clear = (ids: string[]) =>
    setAnswers((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !ids.includes(id))));
  const goTo = (next: number) => {
    setIndex(next);
    if ((topRef.current?.getBoundingClientRect().top ?? 0) < 0) topRef.current?.scrollIntoView({ block: 'start' });
  };
  const restart = () => {
    clear(questions.map((q) => q.id));
    goTo(0);
  };

  return (
    <section ref={topRef} aria-label="Quiz" className="mt-4 scroll-mt-32 space-y-4 lg:scroll-mt-20">
      <div className={`${CARD} flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-7`}>
        <h2 className="font-semibold">
          Quiz
          <span className="ml-2 font-normal tabular-nums text-slate-600 dark:text-slate-400">
            {finished ? `đúng ${correct}/${questions.length}` : answered > 0 ? `${answered}/${questions.length} câu` : `${questions.length} câu`}
          </span>
        </h2>
        <div className="flex flex-wrap gap-2">
          {finished && open && (
            <button type="button" onClick={restart} className={BUTTON}>
              <RotateCcw className="h-4 w-4" /> Làm lại quiz
            </button>
          )}
          <button
            type="button"
            aria-expanded={open}
            onClick={() => {
              // Mở đúng câu chưa làm đầu tiên
              if (!open) setIndex(Math.max(0, questions.findIndex((q) => !answers[q.id])));
              setOpen(!open);
            }}
            className={open ? BUTTON : BUTTON_PRIMARY}
          >
            {open ? 'Đóng quiz' : finished ? 'Xem lại quiz' : answered > 0 ? 'Làm tiếp' : 'Làm quiz'}
          </button>
        </div>
      </div>
      {open && (
        <>
          <QuizCard
            key={question.id}
            question={question}
            indexLabel={`Câu ${index + 1}/${questions.length}`}
            selectedKey={answers[question.id]}
            onSelect={(key) => setAnswers((prev) => ({ ...prev, [question.id]: key }))}
            onRetry={() => clear([question.id])}
          />
          <div className="flex justify-between gap-3">
            <button type="button" disabled={index === 0} onClick={() => goTo(index - 1)} className={BUTTON}>
              <ChevronLeft className="h-4 w-4" /> Câu trước
            </button>
            <button type="button" disabled={index === questions.length - 1} onClick={() => goTo(index + 1)} className={BUTTON_PRIMARY}>
              Câu tiếp <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </>
      )}
    </section>
  );
}

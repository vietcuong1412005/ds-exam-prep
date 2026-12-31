import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Timer } from 'lucide-react';
import type { MockExamState, QuizQuestion } from '../../types/dsa';
import { formatClock } from '../../utils/mockExam';
import { BUTTON, BUTTON_PRIMARY, CARD } from '../layout/ui';
import { QuestionPalette } from '../quiz/QuestionPalette';
import { QuizCard } from '../quiz/QuizCard';

interface MockExamRunnerProps {
  exam: MockExamState;
  questions: QuizQuestion[];
  onAnswer: (questionId: string, key: string) => void;
  onSubmit: () => void;
}

export function MockExamRunner({ exam, questions, onAnswer, onSubmit }: MockExamRunnerProps) {
  const [index, setIndex] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const submitted = useRef(false);
  const questionRef = useRef<HTMLDivElement>(null);

  const secondsLeft = Math.max(0, Math.ceil((exam.endsAt - now) / 1000));
  const answered = questions.filter((q) => exam.answers[q.id]).length;
  const unanswered = questions.length - answered;
  const question = questions[index];

  const submit = () => {
    if (submitted.current) return;
    submitted.current = true;
    onSubmit();
  };

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (secondsLeft === 0) submit();
  });

  const goTo = (value: number) => {
    setIndex(value);
    const top = questionRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0 || top > window.innerHeight) questionRef.current?.scrollIntoView({ block: 'start' });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p
          role="timer"
          aria-label="Thời gian còn lại"
          className={`inline-flex items-center gap-2 text-2xl font-bold tabular-nums ${
            secondsLeft <= 60 ? 'text-rose-700 dark:text-rose-400' : ''
          }`}
        >
          <Timer aria-hidden="true" className="h-5 w-5" /> {formatClock(secondsLeft)}
        </p>
        <div className="flex items-center gap-4">
          <span className="text-sm tabular-nums">Đã chọn {answered}/{questions.length}</span>
          <button type="button" onClick={() => setConfirming(true)} className={BUTTON_PRIMARY}>Nộp bài</button>
        </div>
      </div>

      {confirming && (
        <div role="alertdialog" aria-label="Xác nhận nộp bài" className={`${CARD} flex flex-wrap items-center justify-between gap-3 p-4`}>
          <p>{unanswered > 0 ? `Còn ${unanswered} câu chưa chọn. Bạn vẫn muốn nộp?` : 'Bạn đã chọn hết các câu. Nộp bài?'}</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setConfirming(false)} className={BUTTON}>Làm tiếp</button>
            <button type="button" onClick={submit} className={BUTTON_PRIMARY}>Nộp ngay</button>
          </div>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div ref={questionRef} className="min-w-0 scroll-mt-28 space-y-4 lg:scroll-mt-20">
          <QuizCard
            key={question.id}
            mode="exam"
            question={question}
            indexLabel={`Câu ${index + 1}/${questions.length}`}
            selectedKey={exam.answers[question.id]}
            onSelect={(key) => onAnswer(question.id, key)}
          />
          <div className="flex justify-between gap-3">
            <button type="button" disabled={index === 0} onClick={() => goTo(index - 1)} className={BUTTON}>
              <ChevronLeft className="h-4 w-4" /> Câu trước
            </button>
            <button type="button" disabled={index === questions.length - 1} onClick={() => goTo(index + 1)} className={BUTTON}>
              Câu tiếp <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        <aside className="lg:sticky lg:top-20">
          <QuestionPalette
            currentIndex={index}
            onSelect={goTo}
            items={questions.map((q, i) => ({ id: q.id, number: i + 1, status: exam.answers[q.id] ? 'answered' : 'none' }))}
          />
        </aside>
      </div>
    </div>
  );
}

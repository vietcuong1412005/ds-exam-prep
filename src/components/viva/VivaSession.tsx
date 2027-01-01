import { useState } from 'react';
import type { VivaQuestion } from '../../types/viva';
import { BUTTON, BUTTON_PRIMARY, CARD } from '../layout/ui';
import { VivaChoice } from './VivaChoice';
import { VivaTurn } from './VivaTurn';

/** choice: trắc nghiệm. talk: trả lời thành câu như lúc bảo vệ. */
export type VivaMode = 'choice' | 'talk';

interface VivaSessionProps {
  mode: VivaMode;
  questions: VivaQuestion[];
  onRate: (id: string, result: 'ok' | 'weak') => void;
  onExit: () => void;
  onRetry: (questions: VivaQuestion[]) => void;
}

export function VivaSession({ mode, questions, onRate, onExit, onRetry }: VivaSessionProps) {
  const [index, setIndex] = useState(0);
  const [mainOk, setMainOk] = useState<boolean | null>(null);
  const [following, setFollowing] = useState(false);
  const [followOk, setFollowOk] = useState<boolean | null>(null);
  const [results, setResults] = useState<Record<string, boolean>>({});

  const question = questions[index];

  if (!question) {
    const weak = questions.filter((q) => !results[q.id]);
    return (
      <section className={`${CARD} space-y-5 p-5 sm:p-8`}>
        <h2 className="text-xl font-bold">
          Em trả lời {mode === 'choice' ? 'đúng' : 'đủ ý'} {questions.length - weak.length}/{questions.length} câu
        </h2>
        {weak.length > 0 ? (
          <div>
            <h3 className="mb-2 font-semibold">Cần xem lại</h3>
            <ul className="list-disc space-y-2 pl-5 leading-relaxed">
              {weak.map((q) => (
                <li key={q.id}>{q.ask}</li>
              ))}
            </ul>
          </div>
        ) : (
          <p>Tốt lắm. Em giữ phong độ này khi vào bảo vệ nhé.</p>
        )}
        <div className="flex flex-wrap gap-2">
          {weak.length > 0 && (
            <button type="button" onClick={() => onRetry(weak)} className={BUTTON_PRIMARY}>
              Hỏi lại các câu này
            </button>
          )}
          <button type="button" onClick={onExit} className={BUTTON}>
            Về đầu trang
          </button>
        </div>
      </section>
    );
  }

  const rate = (main: boolean, follow: boolean | null) => {
    const ok = main && follow !== false;
    setResults((prev) => ({ ...prev, [question.id]: ok }));
    onRate(question.id, ok ? 'ok' : 'weak');
  };

  const next = () => {
    setIndex(index + 1);
    setMainOk(null);
    setFollowing(false);
    setFollowOk(null);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const canFollow = mode === 'talk' && question.follow && !following;
  const answered = following ? followOk !== null : mainOk !== null;

  return (
    <section className={`${CARD} space-y-6 p-5 sm:p-8`}>
      <div className="flex items-center justify-between">
        <p className="font-medium tabular-nums">
          Câu {index + 1}/{questions.length}
        </p>
        <button type="button" onClick={onExit} className={BUTTON}>
          Dừng
        </button>
      </div>

      {mode === 'choice' ? (
        <VivaChoice
          key={question.id}
          question={question}
          onResult={(ok) => {
            setMainOk(ok);
            rate(ok, null);
          }}
        />
      ) : (
        <VivaTurn
          key={question.id}
          prompt={question}
          onResult={(ok) => {
            setMainOk(ok);
            rate(ok, followOk);
          }}
        />
      )}

      {following && question.follow && (
        <div className="border-t border-slate-200 pt-6 dark:border-slate-800">
          <VivaTurn
            key={`${question.id}-follow`}
            prompt={question.follow}
            onResult={(ok) => {
              setFollowOk(ok);
              rate(mainOk === true, ok);
            }}
          />
        </div>
      )}

      {answered && (
        <div className="flex flex-wrap gap-2 sm:pl-13">
          {canFollow && (
            <button type="button" onClick={() => setFollowing(true)} className={BUTTON_PRIMARY}>
              Nghe thầy hỏi xoáy
            </button>
          )}
          <button type="button" onClick={next} className={canFollow ? BUTTON : BUTTON_PRIMARY}>
            {index + 1 < questions.length ? 'Câu tiếp' : 'Xem kết quả'}
          </button>
        </div>
      )}
    </section>
  );
}

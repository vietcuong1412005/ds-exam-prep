import { useEffect, useRef, useState } from 'react';
import { Check, ChevronRight, X } from 'lucide-react';
import type { VivaQuestion } from '../../types/viva';
import { shuffle } from '../../utils/vivaPick';
import { VivaAnswer, VivaAsk } from './VivaAsk';

interface VivaChoiceProps {
  question: VivaQuestion;
  onResult: (correct: boolean) => void;
}

/** Một câu trắc nghiệm: chạm một đáp án là chấm ngay. */
export function VivaChoice({ question, onResult }: VivaChoiceProps) {
  const [options] = useState(() => shuffle(question.choices));
  const [chosen, setChosen] = useState<string | null>(null);
  const resultRef = useRef<HTMLParagraphElement>(null);
  const right = question.choices[0];

  useEffect(() => {
    if (chosen !== null) resultRef.current?.focus({ preventScroll: true });
  }, [chosen]);

  const style = (option: string) => {
    if (chosen === null) {
      return 'border-slate-300 hover:border-indigo-500 hover:bg-indigo-50 dark:border-slate-700 dark:hover:border-indigo-400 dark:hover:bg-indigo-500/10';
    }
    if (option === right) return 'border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-500/15';
    if (option === chosen) return 'border-rose-600 bg-rose-50 dark:border-rose-500 dark:bg-rose-500/15';
    return 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400';
  };

  return (
    <div className="space-y-5">
      <VivaAsk prompt={question} answered={chosen !== null} />

      <div className="space-y-5 sm:pl-13">
        <ul className="space-y-2.5">
          {options.map((option, i) => (
            <li key={option}>
              <button
                type="button"
                disabled={chosen !== null}
                onClick={() => {
                  setChosen(option);
                  onResult(option === right);
                }}
                className={`flex min-h-12 w-full items-start gap-3 rounded-xl border px-4 py-3 text-left leading-relaxed transition ${style(option)}`}
              >
                <span className="font-semibold">{'ABCD'[i]}</span>
                <span className="min-w-0 flex-1">{option}</span>
                {chosen !== null && option === right && (
                  <Check aria-label="Đáp án đúng" className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                )}
                {chosen === option && option !== right && (
                  <X aria-label="Em đã chọn, chưa đúng" className="mt-0.5 h-5 w-5 shrink-0 text-rose-700 dark:text-rose-400" />
                )}
              </button>
            </li>
          ))}
        </ul>

        {chosen !== null && (
          <>
            <p ref={resultRef} tabIndex={-1} className="font-semibold outline-none">
              {chosen === right ? 'Đúng rồi.' : 'Chưa đúng, em xem lại chỗ này.'}
            </p>
            <VivaAnswer prompt={question} />
            {question.follow && (
              <details className="group rounded-xl border border-slate-200 dark:border-slate-700">
                <summary className="flex cursor-pointer list-none items-start gap-3 p-4 leading-relaxed [&::-webkit-details-marker]:hidden">
                  <span className="flex-1">
                    <span className="block font-semibold">Thầy có thể hỏi xoáy</span>
                    {question.follow.ask}
                  </span>
                  <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition group-open:rotate-90" aria-hidden />
                </summary>
                <p className="px-4 pb-4 leading-relaxed">{question.follow.answer}</p>
              </details>
            )}
          </>
        )}
      </div>
    </div>
  );
}

import { useEffect, useRef, type ReactNode } from 'react';
import { ArrowRight, Check, Volume2, X } from 'lucide-react';
import { BUTTON, BUTTON_PRIMARY } from '../../../src/components/layout/ui';
import { playProgression } from '../../lib/progression';
import { quizStore } from '../../lib/storage';
import { chordLabel } from '../../lib/theory.js';
import type { Player } from '../../lib/transport';
import type { QuizQuestion } from '../../types';

interface QuestionCardProps {
  question: QuizQuestion;
  picked: number | undefined;
  onPick: (option: number) => void;
  /** Nút sang câu sau; không có thì chỉ hiện lời giải */
  next?: { label: ReactNode; onClick: () => void };
}

/** Một câu hỏi: chọn là chấm ngay, kèm lời giải và nút nghe */
export function QuestionCard({ question, picked, onPick, next }: QuestionCardProps) {
  const nextButton = useRef<HTMLButtonElement>(null);
  const transport = useRef<Player | null>(null);
  useEffect(() => () => transport.current?.stop(), []);
  const pick = (option: number) => {
    if (picked !== undefined) return;
    quizStore.set((all) => ({ ...all, [question.id]: option === question.answer }));
    onPick(option);
  };
  useEffect(() => {
    if (picked !== undefined) nextButton.current?.focus({ preventScroll: true });
  }, [picked]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || event.ctrlKey || event.metaKey || event.altKey) return;
      const option = Number(event.key) - 1;
      if (option >= 0 && option < question.options.length) pick(option);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const { play } = question;

  return (
    <>
      <h2 className="text-lg font-semibold">{question.question}</h2>
      <ol className="mt-5 space-y-2.5">
        {question.options.map((option, i) => {
          const answer = i === question.answer;
          const tone =
            picked === undefined
              ? 'border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/60 dark:border-slate-700 dark:hover:bg-indigo-500/10'
              : answer
                ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-500/10'
                : picked === i
                  ? 'border-rose-600 bg-rose-50 dark:bg-rose-500/10'
                  : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400';
          return (
            <li key={option}>
              <button type="button" disabled={picked !== undefined} onClick={() => pick(i)} className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left transition ${tone}`}>
                <span className="w-4 shrink-0 text-sm font-semibold text-slate-600 dark:text-slate-400">{i + 1}</span>
                <span className="flex-1">{option}</span>
                {picked !== undefined && answer && <Check className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-label="Đáp án đúng" />}
                {picked === i && !answer && <X className="h-5 w-5 shrink-0 text-rose-700 dark:text-rose-400" aria-label="Bạn chọn sai" />}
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
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Nguồn: {question.source}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            {next && (
              <button ref={nextButton} type="button" className={BUTTON_PRIMARY} onClick={next.onClick}>
                {next.label}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            )}
            {play && (
              <button type="button" className={BUTTON} onClick={() => (transport.current = playProgression({ chords: play, bpm: 120, style: 'hold', times: 1 }))}>
                <Volume2 className="h-4 w-4" aria-hidden />
                Nghe {[...new Set(play)].length > 5 ? 'cả vòng' : play.map(chordLabel).slice(0, 5).join(', ')}
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

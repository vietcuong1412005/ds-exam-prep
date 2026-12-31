import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import type { QuizQuestion } from '../../types/dsa';
import { CodeBlock } from '../layout/CodeBlock';

interface QuizCardProps {
  question: QuizQuestion;
  indexLabel?: string;
  selectedKey?: string;
  onSelect: (optionKey: string) => void;
  onRetry?: () => void;
  wrongCountBadge?: number;
  extraAction?: React.ReactNode;
}

export function QuizCard({
  question,
  indexLabel,
  selectedKey,
  onSelect,
  onRetry,
  wrongCountBadge,
  extraAction,
}: QuizCardProps) {
  const isAnswered = Boolean(selectedKey);
  const isCorrect = selectedKey === question.correctKey;

  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-7">
      {/* Vị trí & nguồn câu hỏi */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {indexLabel && <strong className="mr-2 font-semibold text-slate-900 dark:text-white">{indexLabel}</strong>}
          {question.source}, {question.topic}
        </p>

        <div className="flex items-center gap-2">
          {wrongCountBadge !== undefined && wrongCountBadge > 0 && (
            <span className="text-sm font-medium text-rose-700 dark:text-rose-400">
              Đã sai {wrongCountBadge} lần
            </span>
          )}
          {isAnswered && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center min-h-9 gap-1.5 rounded-lg px-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" /> Làm lại
            </button>
          )}
        </div>
      </div>

      {/* Question text */}
      <h3 className="max-w-prose text-lg font-semibold leading-relaxed text-slate-900 dark:text-slate-100">
        {question.question}
      </h3>

      {/* Optional code snippet */}
      {question.code && (
        <div className="mt-4">
          <CodeBlock code={question.code} language={question.codeLanguage ?? 'pseudocode'} />
        </div>
      )}

      {/* Options */}
      <div className="mt-5 space-y-2.5">
        {question.options.map((opt) => {
          const isChosen = selectedKey === opt.key;
          const isRightOption = opt.key === question.correctKey;

          let optionStyle =
            'border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/10';
          let badgeStyle =
            'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';

          if (isAnswered) {
            if (isRightOption) {
              optionStyle =
                'border-emerald-400 bg-emerald-50/80 dark:border-emerald-500/60 dark:bg-emerald-500/15';
              badgeStyle = 'bg-emerald-600 text-white dark:bg-emerald-500';
            } else if (isChosen && !isRightOption) {
              optionStyle =
                'border-rose-400 bg-rose-50/80 dark:border-rose-500/60 dark:bg-rose-500/15';
              badgeStyle = 'bg-rose-600 text-white dark:bg-rose-500';
            } else {
              optionStyle =
                'border-slate-200/70 bg-slate-50/50 opacity-65 dark:border-slate-800/70 dark:bg-slate-950/30';
            }
          }

          return (
            <button
              key={opt.key}
              type="button"
              disabled={isAnswered}
              onClick={() => onSelect(opt.key)}
              className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition ${optionStyle} ${
                isAnswered ? 'cursor-default' : 'cursor-pointer'
              }`}
            >
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${badgeStyle}`}
              >
                {opt.key}
              </span>
              <span className="flex-1 leading-relaxed text-slate-800 dark:text-slate-200">
                {opt.text}
              </span>
              {isAnswered && isRightOption && (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
              {isAnswered && isChosen && !isRightOption && (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Instant Feedback & Explanation */}
      {isAnswered && (
        <div
          className={`mt-5 rounded-xl border p-4 ${
            isCorrect
              ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-500/10'
              : 'border-rose-200 bg-rose-50/70 dark:border-rose-500/30 dark:bg-rose-500/10'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold">
              {isCorrect ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-800 dark:text-emerald-300">
                    Chính xác! Đáp án đúng là {question.correctKey}.
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                  <span className="text-rose-800 dark:text-rose-300">
                    Chưa chính xác (bạn chọn {selectedKey}). Đáp án đúng là {question.correctKey}.
                  </span>
                </>
              )}
            </div>
            {extraAction}
          </div>

          <p className="mt-2 max-w-prose whitespace-pre-line leading-relaxed text-slate-700 dark:text-slate-300">
            {question.explanation}
          </p>
        </div>
      )}
    </div>
  );
}

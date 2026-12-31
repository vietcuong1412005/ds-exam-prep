import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import type { QuizQuestion } from '../../types/dsa';
import { LEVEL_LABELS } from '../../utils/practiceData';
import { CodeBlock } from '../layout/CodeBlock';
import { RichBlocks, RichText } from '../layout/RichText';
import { SaveKnowledgeButton } from '../study/StudyListContext';

interface QuizCardProps {
  question: QuizQuestion;
  indexLabel?: string;
  selectedKey?: string;
  onSelect: (optionKey: string) => void;
  onRetry?: () => void;
  wrongCountBadge?: number;
  extraAction?: React.ReactNode;
  /** practice: chấm ngay. exam: chỉ ghi nhận lựa chọn, đổi được. review: xem lại bài đã nộp.
   *  study: chỉ hiện đáp án và giải thích để ôn. */
  mode?: 'practice' | 'exam' | 'review' | 'study';
}

export function QuizCard({
  question,
  indexLabel,
  selectedKey,
  onSelect,
  onRetry,
  wrongCountBadge,
  extraAction,
  mode = 'practice',
}: QuizCardProps) {
  const isAnswered = mode === 'review' || mode === 'study' || (mode === 'practice' && Boolean(selectedKey));
  const isCorrect = mode === 'study' || selectedKey === question.correctKey;

  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-7">
      {/* Vị trí & nguồn câu hỏi */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {indexLabel && <strong className="mr-2 font-semibold text-slate-900 dark:text-white">{indexLabel}</strong>}
          {[
            question.chapter && `Ch.${question.chapter}`,
            mode !== 'exam' && question.source,
            question.topic,
            question.level && LEVEL_LABELS[question.level],
          ]
            .filter(Boolean)
            .join(' · ')}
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
      <RichBlocks
        text={question.question}
        textClassName="max-w-prose text-[17px] font-medium leading-relaxed text-slate-900 dark:text-slate-100"
      />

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

          if (mode === 'exam' && isChosen) {
            optionStyle = 'border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-500/15';
            badgeStyle = 'bg-indigo-600 text-white';
          }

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
              aria-pressed={isChosen}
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
              <span className="min-w-0 flex-1 break-words leading-relaxed text-slate-800 dark:text-slate-200">
                <RichText text={opt.text} />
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
                    {mode === 'study' ? '' : 'Chính xác! '}Đáp án đúng là {question.correctKey}.
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                  <span className="text-rose-800 dark:text-rose-300">
                    {selectedKey ? `Chưa chính xác (bạn chọn ${selectedKey}).` : 'Bạn chưa trả lời câu này.'} Đáp án đúng là {question.correctKey}.
                  </span>
                </>
              )}
            </div>
            {extraAction}
          </div>

          <p className="mt-2 max-w-prose whitespace-pre-line leading-relaxed text-slate-700 dark:text-slate-300">
            <RichText text={question.explanation} />
          </p>

          {question.steps && (
            <div className="mt-4 max-w-prose text-slate-700 dark:text-slate-300">
              <h4 className="font-semibold text-slate-900 dark:text-white">Từng bước</h4>
              <ol className="mt-2 list-decimal space-y-1.5 pl-6 leading-relaxed marker:font-medium">
                {question.steps.map((step, index) => (
                  <li key={index} className="break-words pl-1">
                    <RichText text={step} />
                  </li>
                ))}
              </ol>
            </div>
          )}

          {question.reference && (
            <p className="mt-4 break-words text-sm text-slate-600 dark:text-slate-400">Xem slide: {question.reference}</p>
          )}
        </div>
      )}

      {mode !== 'study' && (
        <div className="mt-5">
          <SaveKnowledgeButton questionId={question.id} />
        </div>
      )}
    </div>
  );
}

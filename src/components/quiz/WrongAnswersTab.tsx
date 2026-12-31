import { useState } from 'react';
import { CheckCheck, CheckCircle2, RotateCcw, Trash2 } from 'lucide-react';
import type { QuizQuestion, WrongAnswerRecord } from '../../types/dsa';
import { QuizCard } from './QuizCard';

interface WrongAnswersTabProps {
  questions: QuizQuestion[];
  wrongRecords: Record<string, WrongAnswerRecord>;
  onRetryAnswer: (question: QuizQuestion, chosenKey: string) => void;
  onRemoveWrong: (questionId: string) => void;
  onClearAllWrong: () => void;
}

export function WrongAnswersTab({
  questions,
  wrongRecords,
  onRetryAnswer,
  onRemoveWrong,
  onClearAllWrong,
}: WrongAnswersTabProps) {
  const [retryChoices, setRetryChoices] = useState<Record<string, string>>({});

  const wrongQuestions = questions
    .filter((q) => Boolean(wrongRecords[q.id]))
    .sort((a, b) => {
      const recA = wrongRecords[a.id];
      const recB = wrongRecords[b.id];
      return recB.wrongCount - recA.wrongCount || recB.lastAttemptAt.localeCompare(recA.lastAttemptAt);
    });

  if (wrongQuestions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
          Chưa có câu nào làm sai!
        </h3>
        <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
          Mọi câu trả lời sai khi làm bài ở tab <strong>Luyện đề</strong> sẽ tự động được lưu tại đây
          (qua <code className="text-xs">localStorage</code>) để bạn ôn lại tập trung trước ngày thi.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200/80 bg-rose-50/60 p-4 dark:border-rose-500/25 dark:bg-rose-500/10">
        <div>
          <h3 className="text-sm font-bold text-rose-900 dark:text-rose-200">
            Đang có {wrongQuestions.length} câu cần ôn lại
          </h3>
          <p className="text-xs text-rose-700/80 dark:text-rose-300/80">
            Thử trả lời lại từng câu bên dưới. Khi đã hiểu và làm đúng, nhấn &ldquo;Đã khắc phục&rdquo; để bỏ khỏi danh sách.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRetryChoices({})}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Làm lại tất cả
          </button>
          <button
            type="button"
            onClick={onClearAllWrong}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:border-rose-500/30 dark:bg-slate-900 dark:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" /> Xóa danh sách
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {wrongQuestions.map((q, idx) => {
          const rec = wrongRecords[q.id];
          const chosen = retryChoices[q.id];
          const fixedNow = chosen === q.correctKey;

          return (
            <QuizCard
              key={q.id}
              question={q}
              indexLabel={`#${idx + 1}`}
              selectedKey={chosen}
              wrongCountBadge={rec.wrongCount}
              onSelect={(key) => {
                setRetryChoices((prev) => ({ ...prev, [q.id]: key }));
                onRetryAnswer(q, key);
              }}
              onRetry={() => {
                setRetryChoices((prev) => {
                  const next = { ...prev };
                  delete next[q.id];
                  return next;
                });
              }}
              extraAction={
                <button
                  type="button"
                  onClick={() => onRemoveWrong(q.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    fixedNow
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  {fixedNow ? 'Đã khắc phục — Bỏ khỏi danh sách' : 'Xóa khỏi danh sách sai'}
                </button>
              }
            />
          );
        })}
      </div>
    </div>
  );
}

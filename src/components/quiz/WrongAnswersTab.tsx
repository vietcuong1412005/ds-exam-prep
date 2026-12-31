import { useState } from 'react';
import { CheckCheck, CheckCircle2, RotateCcw, Trash2 } from 'lucide-react';
import type { QuizQuestion, WrongAnswerRecord } from '../../types/dsa';
import { QuizCard } from './QuizCard';
import { BUTTON } from '../layout/ui';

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
          Câu nào trả lời sai ở phần luyện từng câu hoặc thi thử sẽ tự động vào đây để bạn ôn lại.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Ôn lại {wrongQuestions.length} câu làm sai</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setRetryChoices({})} className={BUTTON}>
            <RotateCcw className="h-4 w-4" /> Làm lại tất cả
          </button>
          <button type="button" onClick={onClearAllWrong} className={`${BUTTON} text-rose-700 dark:text-rose-400`}>
            <Trash2 className="h-4 w-4" /> Xóa danh sách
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
                  {fixedNow ? 'Đã hiểu, bỏ khỏi danh sách' : 'Xóa khỏi danh sách sai'}
                </button>
              }
            />
          );
        })}
      </div>
    </div>
  );
}

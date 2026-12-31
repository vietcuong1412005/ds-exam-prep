import { useState } from 'react';
import { Check, ChevronRight, RotateCcw } from 'lucide-react';
import type { QuizQuestion } from '../../types/dsa';
import { knowledgeByTopic } from '../../utils/practiceData';
import { RichText } from '../layout/RichText';
import { BUTTON, CARD } from '../layout/ui';
import { QuizCard } from '../quiz/QuizCard';
import { useStudyList } from './StudyListContext';

interface TopicGroup {
  topic: string;
  chapter?: number;
  questions: QuizQuestion[];
}

const SUMMARY =
  'flex cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden';

function SavedQuestion({ question }: { question: QuizQuestion }) {
  // Mở ra thấy ngay đáp án và giải thích. "Làm lại" để tự kiểm tra, không đổi tiến độ luyện đề.
  const [retrying, setRetrying] = useState(false);
  const [choice, setChoice] = useState<string>();
  const [opened, setOpened] = useState(false);
  const preview = question.question.split('```')[0].trim();

  return (
    <details className="group/q" onToggle={(e) => setOpened(e.currentTarget.open)}>
      <summary className={`${SUMMARY} min-h-12 py-2.5`}>
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open/q:rotate-90" />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 group-open/q:hidden"><RichText text={preview} /></span>
          <span className="hidden font-medium group-open/q:inline">{question.source}</span>
        </span>
      </summary>
      {opened && (
        <div className="pb-3 pt-1">
          <QuizCard
            question={question}
            mode={retrying ? 'practice' : 'study'}
            selectedKey={retrying ? choice : undefined}
            onSelect={setChoice}
            onRetry={() => {
              setRetrying(true);
              setChoice(undefined);
            }}
          />
        </div>
      )}
    </details>
  );
}

function TopicCard({ group, learned }: { group: TopicGroup; learned: boolean }) {
  const { setLearned, remove } = useStudyList();
  const points = knowledgeByTopic.get(group.topic);
  const ids = group.questions.map((q) => q.id);

  return (
    <details className={`${CARD} group`}>
      <summary className={`${SUMMARY} min-h-16 px-4 py-3 sm:px-6`}>
        <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-open:rotate-90" />
        <span className="min-w-0 flex-1 font-semibold">{group.topic}</span>
        <span className="shrink-0 text-sm tabular-nums text-slate-600 dark:text-slate-400">
          {group.chapter && `Ch.${group.chapter}, `}{group.questions.length} câu
        </span>
      </summary>
      <div className="px-4 pb-5 sm:px-6 sm:pb-6">
        {points && (
          <ul className="max-w-prose list-disc space-y-2 pl-5 leading-relaxed">
            {points.map((point) => (
              <li key={point} className="break-words"><RichText text={point} /></li>
            ))}
          </ul>
        )}
        <h3 className="mt-6 font-semibold">Câu đã lưu</h3>
        <div className="mt-1 divide-y divide-slate-200 dark:divide-slate-800">
          {group.questions.map((question) => (
            <SavedQuestion key={question.id} question={question} />
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {learned ? (
            <>
              <button type="button" onClick={() => setLearned(ids, false)} className={BUTTON}>
                <RotateCcw className="h-4 w-4" /> Học lại
              </button>
              <button type="button" onClick={() => remove(ids)} className={BUTTON}>Xóa khỏi danh sách</button>
            </>
          ) : (
            <button type="button" onClick={() => setLearned(ids, true)} className={BUTTON}>
              <Check className="h-4 w-4" /> Đã nắm
            </button>
          )}
        </div>
      </div>
    </details>
  );
}

export function StudyListTab({ questions }: { questions: QuizQuestion[] }) {
  const { entries } = useStudyList();

  const groupsOf = (learned: boolean): TopicGroup[] => {
    const groups = new Map<string, TopicGroup>();
    for (const question of questions) {
      if (entries[question.id]?.learned !== learned) continue;
      const group = groups.get(question.topic) ?? { topic: question.topic, chapter: question.chapter, questions: [] };
      group.questions.push(question);
      groups.set(question.topic, group);
    }
    // Chủ đề có nhiều câu cần ôn lên trước, rồi theo thứ tự chương
    return Array.from(groups.values()).sort(
      (a, b) => b.questions.length - a.questions.length || (a.chapter ?? 9) - (b.chapter ?? 9)
    );
  };
  const todo = groupsOf(false);
  const learned = groupsOf(true);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold">Kiến thức cần học</h2>
      {todo.map((group) => (
        <TopicCard key={group.topic} group={group} learned={false} />
      ))}
      {todo.length === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 px-6 py-10 text-center leading-relaxed text-slate-600 dark:border-slate-700 dark:text-slate-400">
          {learned.length > 0
            ? 'Bạn đã nắm hết các phần đã lưu.'
            : 'Chưa có gì. Bấm “Lưu kiến thức” ở câu trắc nghiệm bạn muốn ôn lại.'}
        </p>
      )}
      {learned.length > 0 && (
        <details className="group/learned pt-2">
          <summary className={`${SUMMARY} min-h-11 font-semibold`}>
            <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-open/learned:rotate-90" />
            Đã nắm ({learned.length})
          </summary>
          <div className="mt-2 space-y-4">
            {learned.map((group) => (
              <TopicCard key={group.topic} group={group} learned />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

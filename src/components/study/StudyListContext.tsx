import { createContext, useContext } from 'react';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import type { StudyListState } from '../../types/dsa';

function useStudyListState() {
  const [entries, setEntries] = useLocalStorage<StudyListState>('dsa-prep-study-list', {});

  return {
    entries,
    /** Lưu câu vào Cần học. Lưu lại một câu đã nắm thì đưa nó về danh sách cần học. */
    save: (id: string) => setEntries((prev) => ({ ...prev, [id]: { addedAt: new Date().toISOString(), learned: false } })),
    remove: (ids: string[]) =>
      setEntries((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !ids.includes(id)))),
    setLearned: (ids: string[], learned: boolean) =>
      setEntries((prev) => ({
        ...prev,
        ...Object.fromEntries(ids.filter((id) => prev[id]).map((id) => [id, { ...prev[id], learned }])),
      })),
  };
}

type StudyList = ReturnType<typeof useStudyListState>;
const StudyListContext = createContext<StudyList | null>(null);

export function StudyListProvider({ children }: { children: React.ReactNode }) {
  return <StudyListContext value={useStudyListState()}>{children}</StudyListContext>;
}

export function useStudyList(): StudyList {
  const value = useContext(StudyListContext);
  if (!value) throw new Error('useStudyList phải nằm trong StudyListProvider');
  return value;
}

/** Nút có ở mọi câu trắc nghiệm: đưa kiến thức của câu sang tab Cần học. */
export function SaveKnowledgeButton({ questionId }: { questionId: string }) {
  const { entries, save, remove } = useStudyList();
  const saved = entries[questionId]?.learned === false;
  const Icon = saved ? BookmarkCheck : Bookmark;

  return (
    <button
      type="button"
      aria-pressed={saved}
      title={saved ? 'Bấm để bỏ khỏi Cần học' : 'Đưa kiến thức của câu này sang Cần học'}
      onClick={() => (saved ? remove([questionId]) : save(questionId))}
      className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition ${
        saved
          ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300'
          : 'border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
      }`}
    >
      <Icon className="h-4 w-4" />
      {saved ? 'Đã lưu vào Cần học' : 'Lưu kiến thức'}
    </button>
  );
}

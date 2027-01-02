import { useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { goUp, navigate, useCourseSegments } from '../../hooks/useRoute';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import type { CodingStatus } from '../../types/dsa';
import { codingGroups, codingProblems } from '../../utils/practiceData';
import { BUTTON, FIELD } from '../layout/ui';
import { CodingProblemDetail } from './CodingProblemDetail';

const HOME = 'dsa/luyen-de/lap-trinh';

type StatusFilter = 'all' | 'todo' | CodingStatus;

export function CodingTab() {
  const [progress, setProgress] = useLocalStorage<Record<string, CodingStatus>>('dsa-prep-coding-progress', {});
  const [group, setGroup] = useState('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  // null: chưa chọn bài. Màn hình rộng hiện bài đầu tiên, điện thoại hiện danh sách.
  const requestedId = useCourseSegments()[3];
  const selectedId = codingProblems.some((p) => p.id === requestedId) ? requestedId : null;

  const visible = codingProblems.filter(
    (p) => (group === 'all' || p.group === group) && (status === 'all' || (progress[p.id] ?? 'todo') === status)
  );
  const current = codingProblems.find((p) => p.id === selectedId) ?? visible[0] ?? codingProblems[0];
  const position = codingProblems.indexOf(current);
  const previous = codingProblems[position - 1];
  const next = codingProblems[position + 1];
  const doneCount = codingProblems.filter((p) => progress[p.id] === 'done').length;

  const open = (id: string) => navigate(`${HOME}/${id}`);

  const changeStatus = (value: CodingStatus | null) => {
    // Giữ nguyên bài đang mở dù bộ lọc không còn khớp
    if (!selectedId && window.matchMedia('(min-width: 1024px)').matches) {
      navigate(`${HOME}/${current.id}`, { replace: true, scrollTo: null });
    }
    setProgress((prev) => {
      const nextProgress = { ...prev };
      if (value) nextProgress[current.id] = value;
      else delete nextProgress[current.id];
      return nextProgress;
    });
  };

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
      <nav
        aria-label="Danh sách bài lập trình"
        className={`${selectedId ? 'hidden lg:block' : ''} lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:p-1`}
      >
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
          <select aria-label="Nhóm bài" value={group} onChange={(e) => setGroup(e.target.value)} className={`${FIELD} w-full min-w-0`}>
            <option value="all">Mọi nhóm bài</option>
            {codingGroups.map((g) => (
              <option key={g.id} value={g.id}>{g.label}</option>
            ))}
          </select>
          <select
            aria-label="Trạng thái"
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
            className={`${FIELD} w-full min-w-0`}
          >
            <option value="all">Mọi trạng thái</option>
            <option value="todo">Chưa làm</option>
            <option value="done">Đã làm</option>
            <option value="review">Cần xem lại</option>
          </select>
        </div>

        <div className="my-4 px-3">
          <div className="mb-1.5 flex justify-between text-sm">
            <span>Đã làm</span>
            <span className="tabular-nums">{doneCount}/{codingProblems.length}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div className="h-full rounded-full bg-emerald-600" style={{ width: `${(doneCount / codingProblems.length) * 100}%` }} />
          </div>
        </div>

        {codingGroups.map((g) => {
          const items = visible.filter((p) => p.group === g.id);
          return (
            items.length > 0 && (
              <section key={g.id} className="mt-4">
                <h2 className="px-3 pb-1 text-sm font-semibold text-slate-600 dark:text-slate-400">{g.label}</h2>
                <ul>
                  {items.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => open(p.id)}
                        aria-current={current.id === p.id ? 'true' : undefined}
                        className={`flex min-h-10 w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition ${
                          current.id === p.id
                            ? 'lg:bg-indigo-50 lg:font-semibold lg:text-indigo-700 dark:lg:bg-indigo-500/15 dark:lg:text-indigo-300'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="min-w-0 flex-1">{p.title}</span>
                        {progress[p.id] === 'done' && (
                          <CheckCircle2 aria-label="Đã làm" className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        )}
                        {progress[p.id] === 'review' && (
                          <RotateCcw aria-label="Cần xem lại" className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                        )}
                        <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-400 lg:hidden" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )
          );
        })}
        {visible.length === 0 && <p className="px-3 py-4 text-sm">Không có bài nào khớp bộ lọc.</p>}
      </nav>

      <div className={`min-w-0 ${selectedId ? '' : 'hidden lg:block'}`}>
        <button type="button" onClick={() => goUp(HOME)} className={`${BUTTON} mb-4 lg:hidden`}>
          <ChevronLeft className="h-4 w-4" /> Danh sách bài
        </button>
        <CodingProblemDetail
          key={current.id}
          problem={current}
          groupLabel={codingGroups.find((g) => g.id === current.group)?.label ?? ''}
          status={progress[current.id] ?? null}
          onStatusChange={changeStatus}
        />
        <div className="mt-4 flex justify-between gap-3">
          {previous ? (
            <button type="button" onClick={() => open(previous.id)} className={BUTTON}>
              <ChevronLeft className="h-4 w-4 shrink-0" /> Bài trước
            </button>
          ) : (
            <span />
          )}
          {next && (
            <button type="button" onClick={() => open(next.id)} className={BUTTON}>
              Bài tiếp <ChevronRight className="h-4 w-4 shrink-0" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

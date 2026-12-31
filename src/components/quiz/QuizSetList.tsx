import { ChevronRight } from 'lucide-react';
import { CARD } from '../layout/ui';

export interface QuizSetRow {
  id: string;
  title: string;
  total: number;
  answered: number;
}

interface QuizSetListProps {
  sections: { title?: string; rows: QuizSetRow[] }[];
  onOpen: (id: string) => void;
}

/** Màn hình đầu của Trắc nghiệm: chọn một chương hoặc một đề để làm. */
export function QuizSetList({ sections, onOpen }: QuizSetListProps) {
  return (
    <div className="space-y-6">
      {sections.map((section, index) => (
        <section key={section.title ?? index}>
          {section.title && <h2 className="mb-2 font-semibold">{section.title}</h2>}
          <ul className={`${CARD} divide-y divide-slate-200 overflow-hidden dark:divide-slate-800`}>
            {section.rows.map((row) => (
              <li key={row.id}>
                <button
                  type="button"
                  onClick={() => onOpen(row.id)}
                  className="flex min-h-16 w-full items-center gap-4 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 sm:px-5"
                >
                  <span className="min-w-0 flex-1 font-medium">{row.title}</span>
                  <span
                    aria-hidden="true"
                    className="hidden h-1.5 w-40 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700 sm:block"
                  >
                    <span
                      className="block h-full rounded-full bg-indigo-600 dark:bg-indigo-500"
                      style={{ width: `${(row.answered / row.total) * 100}%` }}
                    />
                  </span>
                  <span className="w-20 shrink-0 text-right text-sm tabular-nums text-slate-600 dark:text-slate-400">
                    {row.answered > 0 ? `${row.answered}/${row.total}` : row.total} câu
                  </span>
                  <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-400" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

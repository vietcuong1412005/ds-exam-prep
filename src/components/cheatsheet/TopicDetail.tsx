import { CheckCircle2, Circle, Code2, Lightbulb } from 'lucide-react';
import type { DataStructureEntry, SortingAlgorithmEntry } from '../../types/dsa';
import { CodeBlock } from '../layout/CodeBlock';
import { BUTTON, CARD } from '../layout/ui';
import { ComplexityValue } from './ComplexityValue';

interface TopicDetailProps {
  item: DataStructureEntry | SortingAlgorithmEntry;
  isMastered: boolean;
  onToggleMastered: () => void;
}

export function TopicDetail({ item, isMastered, onToggleMastered }: TopicDetailProps) {
  const isStructure = item.category === 'data-structure';
  const columns = isStructure ? ['Trung bình', 'Xấu nhất'] : ['Thời gian'];
  const rows = isStructure
    ? [
        { label: 'Truy cập', values: [item.complexity.access.average, item.complexity.access.worst] },
        { label: 'Tìm', values: [item.complexity.search.average, item.complexity.search.worst] },
        { label: 'Chèn', values: [item.complexity.insert.average, item.complexity.insert.worst] },
        { label: 'Xóa', values: [item.complexity.delete.average, item.complexity.delete.worst] },
      ]
    : [
        { label: 'Tốt nhất', values: [item.complexity.best] },
        { label: 'Trung bình', values: [item.complexity.average] },
        { label: 'Xấu nhất', values: [item.complexity.worst] },
      ];

  return (
    <article className={`${CARD} space-y-6 p-5 sm:p-7`}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-60">
          <h2 className="text-xl font-bold">{item.name}</h2>
          <p className="mt-1 text-slate-600 dark:text-slate-400">{item.tagline}</p>
        </div>
        <button
          type="button"
          onClick={onToggleMastered}
          aria-pressed={isMastered}
          className={`${BUTTON} ${isMastered ? 'text-emerald-700 dark:text-emerald-400' : ''}`}
        >
          {isMastered ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
          {isMastered ? 'Đã thuộc' : 'Đánh dấu đã thuộc'}
        </button>
      </header>

      <p className="max-w-prose leading-relaxed">{item.summary}</p>

      <section>
        <h3 className="mb-2 font-semibold">Độ phức tạp</h3>
        <table className="w-full max-w-md text-left text-sm">
          <thead className="text-slate-600 dark:text-slate-400">
            <tr>
              <td />
              {columns.map((column) => (
                <th key={column} scope="col" className="py-1.5 pr-4 font-medium">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 border-y border-slate-100 dark:divide-slate-800 dark:border-slate-800">
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row" className="py-2 pr-4 font-normal">{row.label}</th>
                {row.values.map((value, idx) => (
                  <td key={idx} className="py-2 pr-4"><ComplexityValue value={value} /></td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row" className="py-2 pr-4 font-normal">Bộ nhớ</th>
              <td colSpan={columns.length} className="py-2"><ComplexityValue value={item.complexity.space} /></td>
            </tr>
          </tbody>
        </table>
        {!isStructure && (
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            {item.stable ? 'Ổn định (stable)' : 'Không ổn định (unstable)'},{' '}
            {item.inPlace ? 'tại chỗ (in-place)' : 'cần bộ nhớ phụ (out-of-place)'}
          </p>
        )}
      </section>

      <section>
        <h3 className="mb-2 font-semibold">Cần nhớ</h3>
        <ul className="max-w-prose list-disc space-y-2 pl-5 leading-relaxed marker:text-indigo-500">
          {item.keyPoints.map((point) => <li key={point}>{point}</li>)}
        </ul>
      </section>

      {item.examTips.length > 0 && (
        <section className="rounded-xl bg-amber-50 p-4 text-amber-950 dark:bg-amber-500/10 dark:text-amber-100">
          <h3 className="mb-2 flex items-center gap-2 font-semibold">
            <Lightbulb className="h-4 w-4" /> Bẫy hay gặp khi thi
          </h3>
          <ul className="max-w-prose list-disc space-y-2 pl-5 leading-relaxed">
            {item.examTips.map((tip) => <li key={tip}>{tip}</li>)}
          </ul>
        </section>
      )}

      {/* key: đổi mục thì phần code tự đóng lại */}
      <details key={item.id} className="group">
        <summary className={`${BUTTON} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
          <Code2 className="h-4 w-4" />
          <span className="group-open:hidden">Xem code C++</span>
          <span className="hidden group-open:inline">Ẩn code C++</span>
        </summary>
        <div className="mt-3">
          <CodeBlock code={item.codeCpp} title={item.codeTitle} language="cpp" />
        </div>
      </details>
    </article>
  );
}

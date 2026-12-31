import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Code2,
  Lightbulb,
  Search,
  Sparkles,
} from 'lucide-react';
import type { CheatSheetData, DataStructureEntry, SortingAlgorithmEntry } from '../../types/dsa';
import { ComplexityBadge } from './ComplexityBadge';
import { CodeBlock } from '../layout/CodeBlock';

interface CheatSheetTabProps {
  data: CheatSheetData;
  masteredIds: string[];
  onToggleMastered: (id: string) => void;
}

type FilterMode = 'all' | 'data-structures' | 'sorting' | 'formulas';

export function CheatSheetTab({ data, masteredIds, onToggleMastered }: CheatSheetTabProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [expandedId, setExpandedId] = useState<string | null>('bst');

  const masteredSet = useMemo(() => new Set(masteredIds), [masteredIds]);
  const totalTopics = data.dataStructures.length + data.sortingAlgorithms.length;
  const masteredCount = data.dataStructures.filter((d) => masteredSet.has(d.id)).length +
    data.sortingAlgorithms.filter((s) => masteredSet.has(s.id)).length;

  const query = search.trim().toLowerCase();

  const filteredDS = useMemo(
    () =>
      data.dataStructures.filter(
        (item) =>
          !query ||
          item.name.toLowerCase().includes(query) ||
          item.englishTerm.toLowerCase().includes(query) ||
          item.summary.toLowerCase().includes(query)
      ),
    [data.dataStructures, query]
  );

  const filteredSort = useMemo(
    () =>
      data.sortingAlgorithms.filter(
        (item) =>
          !query ||
          item.name.toLowerCase().includes(query) ||
          item.englishTerm.toLowerCase().includes(query) ||
          item.summary.toLowerCase().includes(query)
      ),
    [data.sortingAlgorithms, query]
  );

  const filteredFormulas = useMemo(
    () =>
      data.quickFormulas.filter(
        (f) =>
          !query ||
          f.title.toLowerCase().includes(query) ||
          f.englishTerm.toLowerCase().includes(query) ||
          f.items.some(
            (i) => i.label.toLowerCase().includes(query) || i.detail.toLowerCase().includes(query)
          )
      ),
    [data.quickFormulas, query]
  );

  const jumpToCard = (id: string) => {
    setExpandedId(id);
    setTimeout(() => {
      document.getElementById(`card-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
  };

  const renderDetailCard = (item: DataStructureEntry | SortingAlgorithmEntry) => {
    const isOpen = expandedId === item.id;
    const isMastered = masteredSet.has(item.id);

    return (
      <article
        key={item.id}
        id={`card-${item.id}`}
        className={`rounded-2xl border transition ${
          isOpen
            ? 'border-indigo-300 bg-white shadow-sm dark:border-indigo-500/40 dark:bg-slate-900'
            : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-slate-700'
        }`}
      >
        <div className="flex items-start justify-between gap-3 p-4 sm:p-5">
          <button
            type="button"
            onClick={() => setExpandedId(isOpen ? null : item.id)}
            className="flex flex-1 items-start gap-3 text-left"
          >
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{item.name}</h3>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {item.englishTerm}
                </span>
                {item.category === 'sorting' && (
                  <>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        item.stable
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {item.stable ? 'Stable' : 'Unstable'}
                    </span>
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                      {item.inPlace ? 'In-place' : 'Out-of-place'}
                    </span>
                  </>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{item.tagline}</p>
            </div>
            <span className="mt-1 text-slate-400">
              {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onToggleMastered(item.id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
              isMastered
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
            title="Đánh dấu đã nắm vững (lưu trong localStorage)"
          >
            {isMastered ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
            <span className="hidden sm:inline">{isMastered ? 'Đã thuộc' : 'Đánh dấu'}</span>
          </button>
        </div>

        {isOpen && (
          <div className="space-y-4 border-t border-slate-100 px-4 pb-5 pt-4 dark:border-slate-800 sm:px-5">
            {/* Summary */}
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {item.summary}
            </p>

            {/* Quick Complexity Strip */}
            {item.category === 'data-structure' ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {[
                  { label: 'Access', val: item.complexity.access.average },
                  { label: 'Search', val: `${item.complexity.search.average} / ${item.complexity.search.worst}` },
                  { label: 'Insert', val: `${item.complexity.insert.average} / ${item.complexity.insert.worst}` },
                  { label: 'Delete', val: `${item.complexity.delete.average} / ${item.complexity.delete.worst}` },
                  { label: 'Space', val: item.complexity.space },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {metric.label}
                    </div>
                    <div className="mt-1 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {metric.val}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { label: 'Best Time', val: item.complexity.best },
                  { label: 'Average Time', val: item.complexity.average },
                  { label: 'Worst Time', val: item.complexity.worst },
                  { label: 'Space', val: item.complexity.space },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {metric.label}
                    </div>
                    <div className="mt-1">
                      <ComplexityBadge value={metric.val} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Key Points */}
            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Nguyên lý & Đặc điểm cốt lõi
              </h4>
              <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                {item.keyPoints.map((pt, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Exam Tips */}
            {item.examTips.length > 0 && (
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3.5 dark:border-amber-500/20 dark:bg-amber-500/10">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  <Lightbulb className="h-4 w-4" />
                  <span>Lưu ý & Bẫy hay gặp khi đi thi</span>
                </div>
                <ul className="space-y-1 text-sm text-amber-900/90 dark:text-amber-200/90">
                  {item.examTips.map((tip, idx) => (
                    <li key={idx}>• {tip}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* C++ Code */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Code2 className="h-4 w-4" />
                <span>Code minh họa chuẩn</span>
              </div>
              <CodeBlock code={item.codeCpp} title={item.codeTitle} language="cpp" />
            </div>
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="space-y-8">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm cấu trúc dữ liệu, thuật toán, Big-O, Master Theorem..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-indigo-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {(
              [
                ['all', 'Tất cả'],
                ['data-structures', 'Cấu trúc (9)'],
                ['sorting', 'Sorting (6)'],
                ['formulas', 'Công thức'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setFilter(val)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  filter === val
                    ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-700 dark:text-indigo-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            <span>
              Đã thuộc: {masteredCount}/{totalTopics}
            </span>
          </div>
        </div>
      </div>

      {/* Section 1: Data Structures Big-O Table */}
      {(filter === 'all' || filter === 'data-structures') && filteredDS.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              1. Bảng Big-O — Cấu trúc dữ liệu (Data Structures)
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Click vào từng dòng để xem chi tiết & code C++
            </span>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full min-w-[740px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <th className="px-4 py-3">Cấu trúc dữ liệu</th>
                  <th className="px-3 py-3">Access</th>
                  <th className="px-3 py-3">Search (Avg / Worst)</th>
                  <th className="px-3 py-3">Insert (Avg / Worst)</th>
                  <th className="px-3 py-3">Delete (Avg / Worst)</th>
                  <th className="px-3 py-3">Space</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredDS.map((ds) => (
                  <tr
                    key={ds.id}
                    onClick={() => jumpToCard(ds.id)}
                    className="cursor-pointer transition hover:bg-indigo-50/50 dark:hover:bg-indigo-500/10"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {masteredSet.has(ds.id) && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                        )}
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {ds.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {ds.englishTerm}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <ComplexityBadge value={ds.complexity.access.average} />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-1">
                        <ComplexityBadge value={ds.complexity.search.average} />
                        <span className="text-slate-400">/</span>
                        <ComplexityBadge value={ds.complexity.search.worst} />
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-1">
                        <ComplexityBadge value={ds.complexity.insert.average} />
                        <span className="text-slate-400">/</span>
                        <ComplexityBadge value={ds.complexity.insert.worst} />
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-1">
                        <ComplexityBadge value={ds.complexity.delete.average} />
                        <span className="text-slate-400">/</span>
                        <ComplexityBadge value={ds.complexity.delete.worst} />
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <ComplexityBadge value={ds.complexity.space} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3">{filteredDS.map((ds) => renderDetailCard(ds))}</div>
        </section>
      )}

      {/* Section 2: Sorting Algorithms Big-O Table */}
      {(filter === 'all' || filter === 'sorting') && filteredSort.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              2. Bảng Big-O — Thuật toán Sắp xếp (Sorting Algorithms)
            </h2>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <th className="px-4 py-3">Thuật toán</th>
                  <th className="px-3 py-3">Best</th>
                  <th className="px-3 py-3">Average</th>
                  <th className="px-3 py-3">Worst</th>
                  <th className="px-3 py-3">Space</th>
                  <th className="px-3 py-3">Tính chất</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredSort.map((algo) => (
                  <tr
                    key={algo.id}
                    onClick={() => jumpToCard(algo.id)}
                    className="cursor-pointer transition hover:bg-indigo-50/50 dark:hover:bg-indigo-500/10"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {masteredSet.has(algo.id) && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                        )}
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {algo.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <ComplexityBadge value={algo.complexity.best} />
                    </td>
                    <td className="px-3 py-3">
                      <ComplexityBadge value={algo.complexity.average} />
                    </td>
                    <td className="px-3 py-3">
                      <ComplexityBadge value={algo.complexity.worst} />
                    </td>
                    <td className="px-3 py-3">
                      <ComplexityBadge value={algo.complexity.space} />
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-400">
                      {algo.stable ? 'Stable' : 'Unstable'} · {algo.inPlace ? 'In-place' : 'O(n) phụ'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3">{filteredSort.map((algo) => renderDetailCard(algo))}</div>
        </section>
      )}

      {/* Section 3: Quick Formulas */}
      {(filter === 'all' || filter === 'formulas') && filteredFormulas.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-indigo-500" />
            <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              3. Công thức & Nguyên tắc ôn nhanh (Từ tài liệu thi)
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {filteredFormulas.map((block) => (
              <div
                key={block.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <h3 className="font-bold text-slate-900 dark:text-white">{block.title}</h3>
                  <span className="font-mono text-xs text-indigo-600 dark:text-indigo-400">
                    {block.englishTerm}
                  </span>
                </div>
                <dl className="mt-3 space-y-2.5 text-sm">
                  {block.items.map((row, idx) => (
                    <div key={idx}>
                      <dt className="font-semibold text-slate-800 dark:text-slate-200">
                        {row.label}
                      </dt>
                      <dd className="mt-0.5 text-slate-600 dark:text-slate-400">{row.detail}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

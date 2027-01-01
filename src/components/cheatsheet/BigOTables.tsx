import { useState } from 'react';
import type { CheatSheetData } from '../../types/dsa';
import { CARD, Segmented } from '../layout/ui';
import { ComplexityValue } from './ComplexityValue';

type CaseMode = 'average' | 'worst';

interface BigOTablesProps {
  data: CheatSheetData;
  onOpen: (id: string) => void;
}

function Table({ columns, rows, onOpen }: {
  columns: string[];
  rows: { id: string; name: string; values: string[]; note?: string }[];
  onOpen: (id: string) => void;
}) {
  return (
    <div className={`${CARD} overflow-x-auto`}>
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400">
            {columns.map((column, idx) => (
              <th
                key={column}
                scope="col"
                className={`whitespace-nowrap px-3 py-3 font-medium ${idx === 0 ? 'sticky left-0 bg-white dark:bg-slate-900' : ''}`}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row" className="sticky left-0 min-w-36 bg-white px-3 py-1 font-normal dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => onOpen(row.id)}
                  className="min-h-10 py-1 text-left font-semibold text-slate-900 underline-offset-4 hover:text-indigo-600 hover:underline dark:text-slate-100 dark:hover:text-indigo-400"
                >
                  {row.name}
                </button>
              </th>
              {row.values.map((value, idx) => (
                <td key={idx} className="px-3 py-1">
                  <ComplexityValue value={value} />
                </td>
              ))}
              {row.note !== undefined && (
                <td className="whitespace-nowrap px-3 py-1 text-slate-600 dark:text-slate-400">{row.note}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function BigOTables({ data, onOpen }: BigOTablesProps) {
  const [mode, setMode] = useState<CaseMode>('average');

  return (
    <div className="space-y-8">
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Cấu trúc dữ liệu</h2>
          <Segmented
            label="Trường hợp độ phức tạp"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'average', label: 'Trung bình' },
              { value: 'worst', label: 'Xấu nhất' },
            ]}
          />
        </div>
        <Table
          columns={['Tên', 'Truy cập', 'Tìm', 'Chèn', 'Xóa', 'Bộ nhớ']}
          onOpen={onOpen}
          rows={data.dataStructures.map(({ id, name, complexity: c }) => ({
            id,
            name,
            values: [c.access[mode], c.search[mode], c.insert[mode], c.delete[mode], c.space],
          }))}
        />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">Thuật toán sắp xếp</h2>
        <Table
          columns={['Tên', 'Tốt nhất', 'Trung bình', 'Xấu nhất', 'Bộ nhớ', 'Ổn định']}
          onOpen={onOpen}
          rows={data.sortingAlgorithms.map(({ id, englishTerm, complexity: c, stable }) => ({
            id,
            name: englishTerm.replace(/\s*\(.*\)/, ''),
            values: [c.best, c.average, c.worst, c.space],
            note: stable ? 'Có' : 'Không',
          }))}
        />
      </section>
    </div>
  );
}

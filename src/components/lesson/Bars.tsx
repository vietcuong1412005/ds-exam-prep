interface BarsProps {
  array: number[];
  max: number;
  /** Giá trị ứng với cột thấp nhất, để thấy rõ chênh lệch khi các số gần nhau. */
  min?: number;
  pivot?: number;
  /** Nhãn dưới từng ô, ví dụ i, j. */
  marks?: Record<number, string>;
  onPick?: (index: number) => void;
  label: string;
}

/** Dãy số dạng cột, bấm được. Các số phải khác nhau; đổi chỗ thì cột trượt sang vị trí mới. */
export function Bars({ array, max, min = 0, pivot, marks = {}, onPick, label }: BarsProps) {
  // Thứ tự phần tử HTML không đổi khi hoán vị, nhờ vậy hiệu ứng trượt không bị ngắt
  const values = [...array].sort((a, b) => a - b);
  return (
    <div role="group" aria-label={label} className="relative h-44 max-w-lg">
      {values.map((value) => {
        const index = array.indexOf(value);
        const isPivot = value === pivot;
        return (
          <button
            key={value}
            type="button"
            disabled={!onPick}
            onClick={() => onPick?.(index)}
            aria-label={`Ô ${index}, giá trị ${value}${isPivot ? ', mốc' : ''}`}
            className="group/bar absolute inset-y-0 flex flex-col justify-end px-1 transition-[left] duration-500 motion-reduce:transition-none"
            style={{ left: `${(index / array.length) * 100}%`, width: `${100 / array.length}%` }}
          >
            <span className="mb-1 text-center font-semibold tabular-nums">{value}</span>
            <span
              className={`block w-full rounded-t-lg transition-colors ${
                isPivot
                  ? 'bg-indigo-600 dark:bg-indigo-500'
                  : 'bg-slate-300 group-enabled/bar:group-hover/bar:bg-slate-400 dark:bg-slate-700 dark:group-enabled/bar:group-hover/bar:bg-slate-600'
              }`}
              style={{ height: `${20 + ((value - min) / (max - min)) * 100}px` }}
            />
            <span className="mt-1.5 h-6 text-center text-sm font-semibold text-indigo-700 dark:text-indigo-300">
              {isPivot ? 'mốc' : ''}
            </span>
          </button>
        );
      })}
      {/* Nhãn i, j gắn với vị trí ô nên không trượt theo cột */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-full flex">
        {array.map((_, index) => (
          <span key={index} className="flex-1 text-center font-mono text-sm font-bold text-amber-700 dark:text-amber-300">
            {marks[index] ?? ''}
          </span>
        ))}
      </div>
    </div>
  );
}

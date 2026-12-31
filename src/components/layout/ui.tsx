import type { LucideIcon } from 'lucide-react';

/** Kiểu dùng chung để mọi nút, ô chọn và khung trong phần DSA trông thống nhất. */
export const CARD = 'rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900';

export const BUTTON =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:pointer-events-none disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800';

export const BUTTON_PRIMARY =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-transparent bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:pointer-events-none disabled:opacity-40';

export const FIELD =
  'min-h-10 rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:text-sm';

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string; icon?: LucideIcon; count?: number }[];
  onChange: (value: T) => void;
  className?: string;
}

export function Segmented<T extends string>({ label, value, options, onChange, className = '' }: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} className={`inline-flex rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800 ${className}`}>
      {options.map(({ value: option, label: text, icon: Icon, count }) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={`inline-flex min-h-9 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition ${
            value === option
              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
          }`}
        >
          {Icon && <Icon className="h-4 w-4 shrink-0" />}
          {text}
          {count !== undefined && count > 0 && (
            <span className="tabular-nums text-rose-600 dark:text-rose-400">{count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

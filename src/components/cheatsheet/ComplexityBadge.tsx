interface ComplexityBadgeProps {
  value: string;
}

function getTone(value: string): string {
  const v = value.toLowerCase();
  if (v === 'n/a') {
    return 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400';
  }
  if (v.includes('2ⁿ') || v.includes('n!') || v.includes('n²') || v.includes('n^2') || v.includes('v²')) {
    return 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30';
  }
  if (v.includes('n log n') || v.includes('nlogn')) {
    return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30';
  }
  if (v.includes('o(n)') || v.includes('v + e') || v.includes('o(v)') || v.includes('deg(')) {
    return 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30';
  }
  if (v.includes('log')) {
    return 'bg-teal-50 text-teal-700 ring-1 ring-teal-200/80 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-500/30';
  }
  if (v.includes('o(1)')) {
    return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30';
  }
  return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
}

export function ComplexityBadge({ value }: ComplexityBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 font-mono text-xs font-medium whitespace-nowrap ${getTone(value)}`}
    >
      {value}
    </span>
  );
}

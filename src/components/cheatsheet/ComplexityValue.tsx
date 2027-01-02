/** Màu chữ theo tốc độ: xanh (nhanh) → đen hoặc trắng → xám → đỏ (chậm). */
function getTone(value: string): string {
  const v = value.toLowerCase();
  if (v === 'n/a') return 'text-slate-400 dark:text-slate-500';
  if (v.includes('²')) return 'text-rose-700 dark:text-rose-400';
  if (v.includes('n log n')) return 'text-slate-500 dark:text-slate-400';
  if (v.includes('log')) return 'text-brand-line';
  if (v.includes('o(1)')) return 'text-brand-line';
  return 'text-slate-700 dark:text-slate-300';
}

export function ComplexityValue({ value }: { value: string }) {
  return <span className={`whitespace-nowrap font-mono text-sm font-medium ${getTone(value)}`}>{value}</span>;
}

import { Minus, Plus } from 'lucide-react';

export const MIN_BPM = 40;
export const MAX_BPM = 160;
const clamp = (bpm: number) => Math.min(MAX_BPM, Math.max(MIN_BPM, bpm));

const STEP =
  'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800';

/** Thanh chỉnh tốc độ 40–160 BPM */
export function BpmControl({ bpm, onChange }: { bpm: number; onChange: (bpm: number) => void }) {
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label="Chậm hơn 5 BPM" className={STEP} onClick={() => onChange(clamp(bpm - 5))}>
        <Minus className="h-4 w-4" aria-hidden />
      </button>
      <label className="flex min-w-0 items-center gap-2">
        <input
          type="range"
          min={MIN_BPM}
          max={MAX_BPM}
          value={bpm}
          aria-label="Tốc độ, BPM"
          onChange={(event) => onChange(Number(event.target.value))}
          className="w-24 min-w-0 accent-brand-line sm:w-28"
        />
        <span className="w-16 shrink-0 text-sm font-semibold whitespace-nowrap tabular-nums">{bpm} BPM</span>
      </label>
      <button type="button" aria-label="Nhanh hơn 5 BPM" className={STEP} onClick={() => onChange(clamp(bpm + 5))}>
        <Plus className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}

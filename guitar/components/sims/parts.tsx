import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Play, Square } from 'lucide-react';
import { BUTTON } from '../../../src/components/layout/ui';
import { pretty, type Degree } from '../../lib/theory.js';
import { CHIP, toneOf } from '../neck/tones';

/** Mọi mô phỏng nhận cấu hình từ data/path.json và báo khi người học làm xong */
export interface SimProps<T> {
  config: T;
  onDone: () => void;
}

/** Lần lượt từng nhiệm vụ; đúng thì dừng một chút để kịp thấy rồi mới sang nhiệm vụ sau */
export function useTasks(count: number, onDone: () => void) {
  const [index, setIndex] = useState(0);
  const [passed, setPassed] = useState(false);
  const timer = useRef(0);
  const done = count > 0 && index >= count;

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (done) onDone();
  }, [done, onDone]);
  const pass = useCallback((wait = 1100) => {
    setPassed(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setPassed(false);
      setIndex((prev) => prev + 1);
    }, wait);
  }, []);
  return { index, passed, done, pass };
}
export type Tasks = ReturnType<typeof useTasks>;

interface TaskBarProps {
  asks: string[];
  tasks: Tasks;
  /** Gợi ý khi làm chưa đúng */
  hint?: string | null;
  /** Hướng dẫn thêm, không phải lỗi */
  info?: string | null;
}

export function TaskBar({ asks, tasks: { index, passed, done }, hint, info }: TaskBarProps) {
  return (
    <div className={`rounded-xl px-4 py-3 transition-colors ${passed || done ? 'bg-emerald-50 dark:bg-emerald-500/10' : 'bg-slate-100 dark:bg-slate-800/70'}`}>
      <div className="flex items-center justify-between gap-4">
        <p className="font-medium" aria-live="polite">
          {done ? 'Xong phần này.' : passed ? 'Đúng rồi.' : pretty(asks[index])}
        </p>
        <span className="flex shrink-0 gap-1.5" role="img" aria-label={`Xong ${Math.min(index + (passed ? 1 : 0), asks.length)} trên ${asks.length}`}>
          {asks.map((_, i) => {
            const ok = i < index || (i === index && passed);
            return (
              <span key={i} className={`flex h-5 w-5 items-center justify-center rounded-full ${ok ? 'bg-emerald-600 text-white' : 'border-2 border-slate-300 dark:border-slate-600'}`}>
                {ok && <Check className="h-3.5 w-3.5" aria-hidden />}
              </span>
            );
          })}
        </span>
      </div>
      {hint && !passed && !done && <p className="mt-1 text-sm text-rose-700 dark:text-rose-400">{pretty(hint)}</p>}
      {info && !hint && !passed && !done && <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{info}</p>}
    </div>
  );
}

export function PlayButton({ playing, onPlay, onStop, label = 'Nghe' }: { playing: boolean; onPlay: () => void; onStop: () => void; label?: string }) {
  return (
    <button type="button" className={`${BUTTON} min-w-24`} onClick={playing ? onStop : onPlay}>
      {playing ? <Square className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
      {playing ? 'Dừng' : label}
    </button>
  );
}

/** Dòng kết luận dưới hình, chừa sẵn chỗ để hình không nhảy */
export function Readout({ children }: { children: ReactNode }) {
  return (
    <p className="min-h-7 text-center text-lg font-semibold" aria-live="polite">
      {children}
    </p>
  );
}

/** Ô màu ghi bậc và tên nốt */
export function DegreeChip({ degree, note }: { degree: Degree; note: string }) {
  return (
    <span className={`flex min-w-14 flex-col items-center rounded-xl px-3 py-1.5 ${CHIP[toneOf(degree)]}`}>
      <span className="text-sm font-medium">{degree === '1' ? 'gốc' : pretty(degree)}</span>
      <span className="text-xl font-bold">{pretty(note)}</span>
    </span>
  );
}

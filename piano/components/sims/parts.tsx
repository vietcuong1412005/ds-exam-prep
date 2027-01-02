import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Play, Square } from 'lucide-react';
import { BUTTON } from '../../../src/components/layout/ui';
import { audio, playNote } from '../../lib/audio';
import { useComputerKeyboard } from '../../lib/input';
import { Keyboard } from '../keyboard/Keyboard';

/** Mọi mô phỏng nhận cấu hình từ data/path.json và báo khi người học làm xong */
export interface SimProps<T> {
  config: T;
  onDone: () => void;
}

/** Đàn trong mô phỏng: hiện đủ phím, nhận cả bàn phím máy tính */
export function SimKeys(props: Parameters<typeof Keyboard>[0]) {
  useComputerKeyboard();
  return <Keyboard compact height={132} {...props} />;
}

/** Phát ngay một hay nhiều nốt */
export function sound(midi: number | number[], seconds = 0.9) {
  const now = audio().currentTime;
  for (const note of [midi].flat()) playNote(note, now, seconds);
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
  const pass = useCallback(() => {
    setPassed(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setPassed(false);
      setIndex((prev) => prev + 1);
    }, 900);
  }, []);
  return { index, passed, done, pass };
}

interface TaskBarProps {
  asks: string[];
  tasks: ReturnType<typeof useTasks>;
  /** Gợi ý khi làm chưa đúng */
  hint?: string | null;
  /** Hướng dẫn thêm, không phải lỗi */
  info?: string | null;
}

export function TaskBar({ asks, tasks: { index, passed, done }, hint, info }: TaskBarProps) {
  if (!asks.length) return null;
  return (
    <div className={`rounded-xl px-4 py-3 transition-colors ${passed || done ? 'bg-emerald-50 dark:bg-emerald-500/10' : 'bg-slate-100 dark:bg-slate-800/70'}`}>
      <div className="flex items-center justify-between gap-4">
        <p className="font-medium" aria-live="polite">
          {done ? 'Xong phần này.' : passed ? 'Đúng rồi.' : asks[index]}
        </p>
        <span className="flex shrink-0 gap-1.5" aria-label={`Xong ${Math.min(index + (passed ? 1 : 0), asks.length)} trên ${asks.length}`}>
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
      {hint && !passed && !done && <p className="mt-1 text-sm text-rose-700 dark:text-rose-400">{hint}</p>}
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

/** Đưa dần các số tới giá trị mới, dùng cho bàn tay di chuyển */
export function useTween(target: number[], ms = 260) {
  const [values, setValues] = useState(target);
  const current = useRef(target);
  const key = target.map((value) => value.toFixed(1)).join();
  useEffect(() => {
    const goal = key.split(',').map(Number);
    const from = current.current.length === goal.length ? current.current : goal;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      current.current = goal;
      setValues(goal);
      return;
    }
    const startedAt = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - startedAt) / ms));
      const eased = 1 - (1 - t) ** 3;
      current.current = goal.map((value, i) => from[i] + (value - from[i]) * eased);
      setValues(current.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [key, ms]);
  return values.length === target.length ? values : target;
}

/** Cung nối hai phím có ghi khoảng cách, vẽ ở dải phía trên đàn */
export function Arcs({ width, height = 54, arcs }: { width: number; height?: number; arcs: { from: number | null; to: number | null; label: string; tone?: 'main' | 'soft' }[] }) {
  return (
    <svg aria-hidden width={width} height={height} className="block">
      {arcs.map(({ from, to, label, tone = 'main' }, i) => {
        if (from === null || to === null) return null;
        const middle = (from + to) / 2;
        const top = Math.max(16, height - 14 - Math.abs(to - from) * 0.35);
        return (
          <g key={i} className={tone === 'main' ? 'text-indigo-600 dark:text-indigo-400' : 'text-amber-600 dark:text-amber-400'}>
            <path d={`M${from} ${height - 2}Q${middle} ${2 * top - height + 2} ${to} ${height - 2}`} fill="none" stroke="currentColor" strokeWidth={2} />
            <text x={middle} y={top - 5} textAnchor="middle" fontSize={12} fontWeight={700} fill="currentColor">
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

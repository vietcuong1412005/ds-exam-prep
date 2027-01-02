import { useEffect, useState } from 'react';
import { sound, TaskBar, useTasks, type SimProps } from './parts';

interface Bar {
  /** repeat: hai chấm ở cuối ô, quay lại từ đầu đoạn */
  mark?: 'repeat';
  volta?: 1 | 2;
  text?: string;
}
export interface RouteSimConfig {
  /** order: thứ tự các ô nhịp phải chơi, đếm từ 0 */
  tasks: { ask: string; bars: Bar[]; order: number[] }[];
}
const TUNE = [60, 64, 67, 72];

/** Bấm các ô nhịp theo đúng đường đi của bài */
export function RouteSim({ config, onDone }: SimProps<RouteSimConfig>) {
  const tasks = useTasks(config.tasks.length, onDone);
  const task = config.tasks[Math.min(tasks.index, config.tasks.length - 1)];
  const [walked, setWalked] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  useEffect(() => {
    setWalked(0);
    setWrong(null);
  }, [tasks.index]);
  const steps = tasks.done ? task.order.length : walked;

  const choose = (bar: number) => {
    if (tasks.passed || tasks.done) return;
    if (bar !== task.order[walked]) return setWrong(bar);
    setWrong(null);
    sound(TUNE[bar], 0.5);
    setWalked(walked + 1);
    if (walked + 1 === task.order.length) tasks.pass();
  };
  const current = steps ? task.order[steps - 1] : null;

  return (
    <div className="space-y-6">
      <TaskBar asks={config.tasks.map(({ ask }) => ask)} tasks={tasks} hint={wrong !== null ? `Chưa phải ô ${wrong + 1}. ${current === null ? 'Bài bắt đầu từ ô 1.' : `Bạn đang ở cuối ô ${current + 1}, nhìn ký hiệu ở đó xem đi đâu.`}` : null} />
      <ol className="flex pt-9 pb-8">
        {task.bars.map((bar, i) => {
          const visits = task.order.slice(0, steps).filter((at) => at === i).length;
          return (
            <li key={i} className="relative min-w-0 flex-1">
              {bar.volta && (
                <span className="absolute -top-8 right-1 left-0 h-7 border-t-2 border-l-2 border-slate-700 pl-2 text-sm font-bold dark:border-slate-300">{bar.volta}.</span>
              )}
              <button
                type="button"
                onClick={() => choose(i)}
                aria-label={`Ô nhịp ${i + 1}${bar.mark ? ', có dấu nhắc lại' : ''}${bar.volta ? `, khung ${bar.volta}` : ''}${bar.text ? `, ${bar.text}` : ''}`}
                className={`relative block h-24 w-full transition-colors ${i === current ? 'bg-indigo-100 dark:bg-indigo-500/25' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
              >
                {[0, 1, 2, 3, 4].map((line) => (
                  <span key={line} className="absolute inset-x-0 border-t border-slate-400 dark:border-slate-500" style={{ top: 24 + line * 12 }} />
                ))}
                <span className="absolute top-6 right-0 h-12 border-r-2 border-slate-700 dark:border-slate-300" />
                {bar.mark && (
                  <span className="absolute top-6 right-0 flex h-12 items-center border-r-6 border-slate-900 pr-1 dark:border-slate-100">
                    <span className="mr-1.5 flex h-full flex-col justify-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-900 dark:bg-slate-100" />
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-900 dark:bg-slate-100" />
                    </span>
                    <span className="h-full border-l-2 border-slate-900 dark:border-slate-100" />
                  </span>
                )}
                <span className={`relative inline-flex h-9 w-9 items-center justify-center rounded-full text-base font-bold ${wrong === i ? 'bg-rose-600 text-white' : visits ? 'bg-indigo-600 text-white' : 'bg-white text-slate-800 ring-1 ring-slate-300 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-600'}`}>
                  {i + 1}
                </span>
              </button>
              {bar.text && <span className="absolute right-1 -bottom-7 text-sm font-bold whitespace-nowrap italic">{bar.text}</span>}
            </li>
          );
        })}
      </ol>
      <p className="flex min-h-9 flex-wrap items-center justify-center gap-1.5" aria-label="Đường đã đi">
        {task.order.slice(0, steps).map((bar, i) => (
          <span key={i} className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 font-semibold text-white">
            {bar + 1}
          </span>
        ))}
        {!tasks.done && !tasks.passed && <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border-2 border-dashed border-slate-400 text-slate-600 dark:text-slate-400">?</span>}
      </p>
    </div>
  );
}

import { useRef, useState } from 'react';
import { findPattern } from '../../lib/course';
import { sound } from '../../lib/audio';
import { midiAt } from '../../lib/theory.js';
import { FINGER_FILL, fingerText, fretOf, parseToken, PatternPlayer } from '../practice/PatternPlayer';
import { TaskBar, useTasks, type SimProps } from './parts';

interface HandConfig {
  /** seq: ngón + dây theo thứ tự gảy, ví dụ p5 i3 m2 a1 */
  tasks: { ask: string; chord: 'C' | 'G7'; seq: string[]; hint: string }[];
}
const FINGERS = ['p', 'i', 'm', 'a'];

/** Gảy đúng dây theo thứ tự ngón, trên sáu dây quanh lỗ thoát âm */
export function HandSim({ config: { tasks }, onDone }: SimProps<HandConfig>) {
  const run = useTasks(tasks.length, onDone);
  const task = tasks[Math.min(run.index, tasks.length - 1)];
  const [step, setStep] = useState(0);
  const [hits, setHits] = useState<Record<number, number>>({});
  const [wrong, setWrong] = useState(false);
  const goal = task.seq[step];
  const line = (string: number) => 22 + (string - 1) * 34;

  const pluck = (string: number) => {
    sound(midiAt(string, fretOf(task.chord, string)), 2.2);
    setHits((prev) => ({ ...prev, [string]: (prev[string] ?? 0) + 1 }));
    if (run.passed || run.done) return;
    const ok = string === parseToken(goal).string;
    setWrong(!ok);
    if (!ok) return setStep(0);
    if (step + 1 < task.seq.length) return setStep(step + 1);
    run.pass();
    window.setTimeout(() => setStep(0), 1100);
  };

  return (
    <div className="space-y-4">
      <TaskBar asks={tasks.map(({ ask }) => ask)} tasks={run} hint={wrong ? `${task.hint} Làm lại từ nốt đầu.` : null} info="Bấm vào từng dây theo thứ tự các ngón bên dưới." />
      <ol className="flex flex-wrap justify-center gap-2">
        {task.seq.map((token, i) => {
          const { finger } = parseToken(token);
          const state = run.done || run.passed || i < step ? 'bg-emerald-600 text-white' : i === step ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-800';
          return (
            <li key={i} className={`flex h-11 w-11 items-center justify-center rounded-xl font-mono text-xl font-bold ${state}`}>
              {finger}
            </li>
          );
        })}
      </ol>
      <svg viewBox="0 0 380 216" className="mx-auto w-full max-w-xl touch-manipulation rounded-xl bg-amber-50 select-none dark:bg-slate-800" role="group" aria-label="Sáu dây đàn quanh lỗ thoát âm">
        <circle cx={200} cy={107} r={92} className="fill-amber-900/80 stroke-amber-700 dark:fill-slate-950 dark:stroke-slate-600" strokeWidth={6} />
        {[1, 2, 3, 4, 5, 6].map((string) => {
          const token = task.seq.find((item) => parseToken(item).string === string);
          const finger = token?.[0];
          return (
            <g
              key={string}
              role="button"
              tabIndex={0}
              data-string={string}
              aria-label={`Gảy dây ${string}`}
              onClick={() => pluck(string)}
              onKeyDown={(event) => (event.key === 'Enter' || event.key === ' ') && (event.preventDefault(), pluck(string))}
              className="cursor-pointer outline-none [&:focus-visible>rect]:fill-indigo-500/20 [&:hover>rect]:fill-indigo-500/15"
            >
              <rect x={0} y={line(string) - 17} width={380} height={34} fill="transparent" />
              <line key={hits[string] ?? 0} x1={42} x2={372} y1={line(string)} y2={line(string)} strokeWidth={1.4 + string * 0.55} className={`${hits[string] ? 'guitar-string' : ''} stroke-slate-500 dark:stroke-slate-300`} />
              <text x={24} y={line(string) + 5} textAnchor="middle" fontSize={15} fontWeight={600} className="fill-slate-700 dark:fill-slate-200">
                {string}
              </text>
              {finger && (
                <g>
                  <circle cx={200 + FINGERS.indexOf(finger) * 26 - 40} cy={line(string)} r={14} className={FINGER_FILL[finger]} />
                  <text x={200 + FINGERS.indexOf(finger) * 26 - 40} y={line(string) + 5.5} textAnchor="middle" fontSize={17} fontWeight={700} className={fingerText(finger)}>
                    {finger}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Tập ngay một mẫu rải trong bài học; chạy đủ số ô nhịp thì xong bước */
export function PatternSim({ config: { pattern, bpm, bars = 8 }, onDone }: SimProps<{ pattern: string; bpm: number; bars?: number }>) {
  const reported = useRef(false);
  const [count, setCount] = useState(0);
  return (
    <div>
      <p className={`mb-4 rounded-xl px-4 py-3 font-medium ${count >= bars ? 'bg-emerald-50 dark:bg-emerald-500/10' : 'bg-slate-100 dark:bg-slate-800/70'}`} aria-live="polite">
        {count >= bars ? 'Đủ rồi. Tập tiếp hoặc sang bước sau.' : `Ôm đàn, bấm Bắt đầu và đánh theo ${bars} ô nhịp liền. Đã được ${count}/${bars}.`}
      </p>
      <PatternPlayer
        pattern={findPattern(pattern)!}
        bpm={bpm}
        onBar={(done) => {
          setCount(done);
          if (done >= bars && !reported.current) {
            reported.current = true;
            onDone();
          }
        }}
      />
    </div>
  );
}

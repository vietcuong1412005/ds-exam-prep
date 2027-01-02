import { useEffect, useRef, useState } from 'react';
import { playNote, audio } from '../../lib/audio';
import { parseNote, pretty, SCALES, scaleNamed, semitones, spell, type Degree, type ScaleId } from '../../lib/theory.js';
import { Transport, type Player } from '../../lib/transport';
import { CHIP, toneOf } from '../neck/tones';
import { PlayButton, TaskBar, useTasks, type SimProps } from './parts';

interface ModeConfig {
  root: string;
  start: ScaleId;
  tasks: { ask: string; target: ScaleId; hint: string }[];
}
/** Mỗi bậc có hai vị trí; bậc 4 thăng lên, các bậc khác giáng xuống */
const PAIRS: Degree[][] = [['1'], ['b2', '2'], ['b3', '3'], ['4', '#4'], ['b5', '5'], ['b6', '6'], ['b7', '7']];

/** Nâng hạ từng bậc của gam để đổi điệu thức, nghe trên nền nốt gốc ngân dài */
export function ModeSim({ config: { root, start, tasks }, onDone }: SimProps<ModeConfig>) {
  const [degrees, setDegrees] = useState<Degree[]>(SCALES[start].degrees);
  const [at, setAt] = useState<number | null>(null);
  const run = useTasks(tasks.length, onDone);
  const task = tasks[run.index];
  const transport = useRef<Player | null>(null);
  useEffect(() => () => transport.current?.stop(), []);

  const base = parseNote(`${root}3`).midi!;
  const play = (list: Degree[]) => {
    const steps = [...list.map((degree, i) => ({ i, midi: base + semitones(degree) })), { i: 0, midi: base + 12 }];
    transport.current = new Transport({
      bpm: 150,
      cue: (i) =>
        i < steps.length
          ? { beat: i, play: (when, beat) => (playNote(steps[i].midi, when, beat * 1.1, 0.7), i % 4 === 0 && playNote(base - 12, when, beat * 4, 0.6)) }
          : i === steps.length
            ? { beat: i + 1 }
            : null,
      onCue: (_, i) => i < steps.length && setAt(steps[i].i),
      onStop: () => setAt(null),
    });
    setAt(-1);
  };
  const flip = (index: number) => {
    if (run.passed) return;
    const next = degrees.map((degree, i) => (i === index ? PAIRS[i].find((item) => item !== degree)! : degree));
    setDegrees(next);
    transport.current?.stop();
    playNote(base + semitones(next[index]), audio().currentTime, 1.2);
    if (task && scaleNamed(next) === task.target) {
      play(next);
      run.pass(1800);
    }
  };
  const name = scaleNamed(degrees);
  return (
    <div className="space-y-5">
      <TaskBar asks={tasks.map(({ ask }) => ask)} tasks={run} info={task?.hint} />
      <p className="text-center text-2xl font-bold" aria-live="polite">
        {pretty(root)} {name ? SCALES[name].name : '?'}
      </p>
      {/* Mười hai nửa cung, nên khoảng cách trên hình đúng bằng số ngăn trên một dây */}
      <div className="mx-auto max-w-2xl">
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5">
          {PAIRS.map((pair, i) => {
            const degree = degrees[i];
            return (
              <button
                key={i}
                type="button"
                disabled={pair.length === 1}
                onClick={() => flip(i)}
                aria-label={`Bậc ${i + 1} đang là ${pretty(degree)}, nốt ${pretty(spell(root, degree))}${pair.length > 1 ? ', bấm để đổi' : ''}`}
                className={`relative h-32 rounded-xl border-2 transition ${at === i ? 'border-indigo-600 dark:border-indigo-300' : 'border-slate-200 dark:border-slate-700'} ${pair.length > 1 ? 'hover:border-indigo-400' : ''}`}
              >
                <span
                  className={`absolute inset-x-1 flex h-14 flex-col items-center justify-center rounded-lg transition-all duration-200 ${CHIP[toneOf(degree)]}`}
                  style={{ top: pair.length === 1 ? 35 : degree === pair[1] ? 4 : 66 }}
                >
                  <span className="text-xs font-medium">{pretty(degree)}</span>
                  <span className="font-bold sm:text-lg">{pretty(spell(root, degree))}</span>
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-center text-sm text-slate-600 dark:text-slate-400">Bấm một cột để nâng hoặc hạ bậc đó nửa cung.</p>
      </div>
      <div className="flex justify-center">
        <PlayButton playing={at !== null} onPlay={() => play(degrees)} onStop={() => transport.current?.stop()} label="Nghe gam" />
      </div>
    </div>
  );
}

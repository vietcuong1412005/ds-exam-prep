import { useEffect, useRef, useState } from 'react';
import { soundShape } from '../../lib/audio';
import { playProgression } from '../../lib/progression';
import { chordLabel, COMMON, parseChord, pcOf, pretty, voicing } from '../../lib/theory.js';
import type { Player } from '../../lib/transport';
import { PlayButton, Readout, TaskBar, useTasks, type SimProps } from './parts';

interface SubConfig {
  tasks: { before: string; from: string; to: string; answer: string }[];
}
const R = 104;
const point = (pc: number, r = R): [number, number] => {
  const angle = (pc / 12) * 2 * Math.PI - Math.PI / 2;
  return [150 + r * Math.cos(angle), 150 + r * Math.sin(angle)];
};

/** Vòng tròn 12 nốt: hợp âm thay nằm đối diện và dùng chung cặp bậc 3, bậc 7 */
export function TritoneSub({ config: { tasks }, onDone }: SimProps<SubConfig>) {
  const run = useTasks(tasks.length, onDone);
  const task = tasks[Math.min(run.index, tasks.length - 1)];
  const [wrong, setWrong] = useState<number | null>(null);
  const [swapped, setSwapped] = useState(false);
  const [at, setAt] = useState<number | null>(null);
  const transport = useRef<Player | null>(null);
  useEffect(() => () => transport.current?.stop(), []);
  useEffect(() => {
    if (run.done) return;
    setSwapped(false);
    setWrong(null);
  }, [run.index, run.done]);

  const chord = parseChord(task.from);
  const shared = [chord.notes[1], chord.notes[3]];
  const root = pcOf(chord.root);
  const answer = pcOf(parseChord(task.answer).root);
  const middle = swapped || run.done ? task.answer : task.from;
  const play = (chords: string[], onEnd?: () => void) => {
    transport.current = playProgression({ chords, bpm: 132, style: 'swing', times: 1, onBar: setAt, onEnd, onStop: () => setAt(null) });
  };
  const pick = (pc: number) => {
    if (run.passed || run.done || swapped) return;
    if (pc !== answer) {
      soundShape(voicing(`${COMMON[pc]}7`));
      return setWrong(pc);
    }
    setWrong(null);
    setSwapped(true);
    play([task.before, task.answer, task.to], () => run.pass(900));
  };
  const [x1, y1] = point(pcOf(shared[0]), R - 20);
  const [x2, y2] = point(pcOf(shared[1]), R - 20);

  return (
    <div className="space-y-4">
      <TaskBar
        asks={tasks.map(({ from, to }) => `Thay ${from} trước ${to}: bấm nốt gốc của hợp âm thay thế.`)}
        tasks={run}
        hint={wrong !== null ? `Hợp âm thay nằm đối diện ${pretty(chord.root)} qua tâm vòng tròn, cách đúng ba cung.` : null}
        info={swapped ? 'Nghe trầm đi xuống từng nửa cung.' : `Đường xanh nối bậc 3 và bậc 7 của ${chordLabel(task.from)}.`}
      />
      <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
        <svg viewBox="0 0 300 300" className="w-full max-w-80 touch-manipulation" role="group" aria-label="Vòng tròn 12 nốt">
          <circle cx={150} cy={150} r={R} fill="none" className="stroke-slate-300 dark:stroke-slate-700" strokeWidth={2} />
          <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={5} strokeLinecap="round" className="stroke-brand-line" />
          {(swapped || run.done) && <line x1={point(root, R - 20)[0]} y1={point(root, R - 20)[1]} x2={point(answer, R - 20)[0]} y2={point(answer, R - 20)[1]} strokeWidth={3} strokeDasharray="6 6" className="stroke-ink" />}
          {COMMON.map((name, pc) => {
            const [x, y] = point(pc);
            const isRoot = pc === root;
            const isAnswer = (swapped || run.done) && pc === answer;
            const isShared = shared.some((note) => pcOf(note) === pc);
            const tone = isRoot || isAnswer ? 'fill-ink' : wrong === pc ? 'fill-rose-600' : isShared ? 'fill-brand' : 'fill-slate-100 dark:fill-slate-800';
            const text = isRoot || isAnswer ? 'fill-white dark:fill-black' : wrong === pc ? 'fill-white' : isShared ? 'fill-on-brand' : 'fill-slate-900 dark:fill-slate-100';
            const label = isAnswer ? parseChord(task.answer).root : isRoot ? chord.root : isShared ? shared.find((note) => pcOf(note) === pc)! : name;
            return (
              <g
                key={pc}
                role="button"
                tabIndex={0}
                data-pc={pc}
                aria-label={`Nốt ${pretty(label)}`}
                onClick={() => pick(pc)}
                onKeyDown={(event) => (event.key === 'Enter' || event.key === ' ') && (event.preventDefault(), pick(pc))}
                className="cursor-pointer outline-none [&:focus-visible>circle]:stroke-brand-line [&:hover>circle]:stroke-brand-mid"
              >
                <circle cx={x} cy={y} r={22} strokeWidth={3} className={`${tone} stroke-white dark:stroke-slate-900`} />
                <text x={x} y={y + 5.5} textAnchor="middle" fontSize={16} fontWeight={700} className={text}>
                  {pretty(label)}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="space-y-4">
          <ol className="flex items-center gap-2">
            {[task.before, middle, task.to].map((symbol, i) => (
              <li key={i} className={`rounded-xl border-2 px-3.5 py-2 text-xl font-bold ${at === i ? 'border-brand-line bg-brand-soft' : i === 1 && middle !== task.from ? 'border-brand-line' : 'border-slate-200 dark:border-slate-700'}`}>
                {chordLabel(symbol)}
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-2.5">
            <PlayButton playing={at !== null} label="Nghe bản gốc" onPlay={() => play([task.before, task.from, task.to])} onStop={() => transport.current?.stop()} />
          </div>
        </div>
      </div>
      <Readout>{swapped || run.done ? `${chordLabel(task.from)} và ${chordLabel(task.answer)} cùng có ${shared.map((note) => pretty(COMMON[pcOf(note)])).join(' và ')}` : ''}</Readout>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { audio, playNote } from '../../lib/audio';
import { chordLabel, midiAt, pretty, type Cell } from '../../lib/theory.js';
import { Transport, type Player } from '../../lib/transport';
import { Fretboard, sameCell, type Dot } from '../neck/Fretboard';
import { toneOf } from '../neck/tones';
import { PlayButton, TaskBar, useTasks, type SimProps } from './parts';

/** Một giọng: [dây, ngăn, bậc, tên nốt] */
type Voice = [number, number, string, string];
interface GuideConfig {
  from: number;
  to: number;
  steps: { chord: string; voices: Voice[]; /** Nốt trầm: [dây, ngăn] */ bass?: [number, number] }[];
  bpm?: number;
}
const cellOf = ([string, fret]: Voice | [number, number]): Cell => ({ string, fret });

/** Dẫn từng giọng sang hợp âm sau bằng đường ngắn nhất */
export function GuideTones({ config: { from, to, steps, bpm = 76 }, onDone }: SimProps<GuideConfig>) {
  // Mỗi lần chuyển hợp âm, lần lượt hỏi từng giọng
  const moves = steps.slice(1).flatMap((step, i) => step.voices.map((_, voice) => ({ step: i + 1, voice })));
  const run = useTasks(moves.length, onDone);
  const [wrong, setWrong] = useState<Cell | null>(null);
  const [at, setAt] = useState<number | null>(null);
  const transport = useRef<Player | null>(null);
  useEffect(() => () => transport.current?.stop(), []);

  const move = moves[run.index];
  /** Cả chuỗi nằm trên một hợp âm (quãng 3, quãng 6 đi theo gam) thì đánh số thay cho tên hợp âm */
  const steady = steps.every(({ chord }) => chord === steps[0].chord);
  const asks = moves.map(({ step, voice }) => {
    const [, , degree, note] = steps[step - 1].voices[voice];
    const same = steps[step].chord === steps[step - 1].chord;
    return `${same ? 'Nốt' : `${chordLabel(steps[step - 1].chord)} sang ${chordLabel(steps[step].chord)}: nốt`} ${pretty(note)} (${degree === '1' ? 'gốc' : `bậc ${pretty(degree)}`}) đi tới đâu?`;
  });
  const ring = (step: (typeof steps)[number], when: number, length: number) => {
    if (step.bass) playNote(midiAt(...step.bass), when, length, 0.75);
    for (const voice of step.voices) playNote(midiAt(voice[0], voice[1]), when + 0.02, length, 0.6);
  };
  const play = () => {
    transport.current = new Transport({
      bpm,
      cue: (i) => (i < steps.length ? { beat: i * 2, play: (when, beat) => ring(steps[i], when, beat * (i === steps.length - 1 ? 3.5 : 1.95)) } : i === steps.length ? { beat: i * 2 + 1 } : null),
      onCue: (_, i) => i < steps.length && setAt(i),
      onStop: () => setAt(null),
    });
    setAt(-1);
  };
  const pick = (cell: Cell) => {
    if (!move || run.passed || at !== null) return;
    const goal = steps[move.step].voices[move.voice];
    if (!sameCell(cell, cellOf(goal))) return setWrong(cell);
    setWrong(null);
    const lastVoice = move.voice === steps[move.step].voices.length - 1;
    if (lastVoice) ring(steps[move.step], audio().currentTime + 0.35, 1.6);
    run.pass(lastVoice ? 1400 : 700);
    if (run.index === moves.length - 1) window.setTimeout(play, 1500);
  };

  const shown = at !== null && at >= 0 ? steps[at] : null;
  const dot = (voice: Voice): Dot => ({ ...cellOf(voice), label: pretty(voice[3]), tone: toneOf(voice[2]) });
  let dots: Dot[];
  let active: Cell[] = [];
  if (shown) dots = shown.voices.map(dot);
  else if (!move) dots = steps.at(-1)!.voices.map(dot);
  else {
    const before = steps[move.step - 1].voices;
    const after = steps[move.step].voices;
    const arrived = move.voice + (run.passed ? 1 : 0);
    // Giọng đã dời nằm ở chỗ mới, giọng chưa dời còn ở chỗ cũ
    dots = before.map((voice, i) => dot(i < arrived ? after[i] : voice));
    if (!run.passed) active = [cellOf(before[move.voice])];
    if (wrong) dots = [...dots.filter((item) => !sameCell(item, wrong)), { ...wrong, tone: 'bad', label: '' }];
  }
  const current = shown ? at! : move ? move.step - (run.passed && move.voice === steps[move.step].voices.length - 1 ? 0 : 1) : steps.length - 1;
  const distance = () => {
    const now = cellOf(steps[move.step - 1].voices[move.voice]);
    const goal = cellOf(steps[move.step].voices[move.voice]);
    const gap = goal.fret - now.fret;
    return gap === 0 ? 'Nốt này có trong cả hai hợp âm, cứ giữ nguyên.' : `Cùng dây, ${gap < 0 ? 'lùi' : 'tiến'} ${Math.abs(gap)} ngăn.`;
  };

  return (
    <div className="space-y-4">
      <TaskBar asks={asks} tasks={run} hint={wrong && move ? distance() : null} info="Nốt đang hỏi có vòng sáng. Bấm vào ô nó sẽ đi tới." />
      <ol className="flex flex-wrap items-center justify-center gap-2">
        {steps.map(({ chord }, i) => (
          <li key={i} className={`rounded-xl px-3.5 py-1.5 text-lg font-bold ${i === current ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-800'}`}>
            {steady ? i + 1 : chordLabel(chord)}
          </li>
        ))}
      </ol>
      <Fretboard dots={dots} active={active} from={from} to={to} onPick={pick} label="Đường đi của từng giọng" />
      <div className="flex justify-center">
        <PlayButton playing={at !== null} onPlay={play} onStop={() => transport.current?.stop()} label="Nghe cả vòng" />
      </div>
    </div>
  );
}

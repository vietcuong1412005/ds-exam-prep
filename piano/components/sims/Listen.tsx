import { useEffect, useMemo, useRef, useState } from 'react';
import { BUTTON, Segmented } from '../../../src/components/layout/ui';
import { findDrill } from '../../lib/course';
import { midiOf } from '../../lib/music';
import { buildTimeline, type TimedEvent } from '../../lib/notation.js';
import { Transport } from '../../lib/transport';
import type { Drill } from '../../types';
import type { KeyMark } from '../keyboard/Keyboard';
import { PlayButton, Readout, SimKeys, TaskBar, useTasks, type SimProps } from './parts';

// Kiểu đệm tay trái

type Pattern = 'block' | 'waltz' | 'broken' | 'alberti';
export interface PatternSimConfig {
  bpm: number;
  patterns: Pattern[];
  guess: Pattern[];
}
/** steps: mỗi bước bấm những nốt nào của hợp âm, 0 là nốt trầm nhất */
const PATTERNS: Record<Pattern, { name: string; beat: number; steps: number[][]; melody: number[] }> = {
  block: { name: 'Khối', beat: 4, steps: [[0, 1, 2]], melody: [67, 65, 62, 60] },
  waltz: { name: 'Valse', beat: 1, steps: [[0], [1, 2], [1, 2]], melody: [67, 65, 62, 60] },
  broken: { name: 'Rải', beat: 1, steps: [[0], [1], [2], [1]], melody: [67, 65, 62, 60] },
  alberti: { name: 'Alberti', beat: 0.5, steps: [[0], [2], [1], [2], [0], [2], [1], [2]], melody: [67, 65, 62, 60] },
};
const CHORDS = [
  { name: 'C', notes: [48, 52, 55] },
  { name: 'F', notes: [48, 53, 57] },
  { name: 'G7', notes: [47, 53, 55] },
  { name: 'C', notes: [48, 52, 55] },
];

/** Cùng bốn hợp âm, đổi kiểu đệm thì cả bài đổi tính cách */
export function PatternSim({ config, onDone }: SimProps<PatternSimConfig>) {
  const { bpm, patterns, guess } = config;
  const [pattern, setPattern] = useState<Pattern>(patterns[0]);
  const [melody, setMelody] = useState(true);
  const [at, setAt] = useState<number | null>(null);
  const [playing, setPlaying] = useState<'show' | 'ear' | null>(null);
  const [wrong, setWrong] = useState<Pattern | null>(null);
  const transport = useRef<Transport | null>(null);
  const withMelody = useRef(melody);
  withMelody.current = melody;
  const tasks = useTasks(guess.length, onDone);
  useEffect(() => () => transport.current?.stop(), []);

  const play = (mode: 'show' | 'ear', which: Pattern) => {
    const { steps, beat, melody: tune } = PATTERNS[which];
    const total = steps.length * CHORDS.length;
    transport.current = new Transport({
      bpm,
      cue: (i) => {
        if (i >= total && mode === 'ear') return i === total ? { beat: i * beat } : null;
        const step = i % total;
        const bar = Math.floor(step / steps.length);
        const notes: { midi: number; beats: number; velocity?: number }[] = steps[step % steps.length].map((k) => ({ midi: CHORDS[bar].notes[k], beats: beat * 0.95, velocity: 0.5 }));
        if (withMelody.current && step % steps.length === 0) notes.push({ midi: tune[bar], beats: steps.length * beat * 0.95, velocity: 0.85 });
        return { beat: i * beat, notes };
      },
      onCue: (_, i) => mode === 'show' && setAt(i % total),
      onStop: () => {
        setPlaying(null);
        setAt(null);
      },
    });
    setPlaying(mode);
  };
  const { steps } = PATTERNS[pattern];
  const bar = at === null ? 0 : Math.floor(at / steps.length);
  const lit = at === null ? [] : steps[at % steps.length];
  const marks = new Map<number, KeyMark>(lit.map((k) => [CHORDS[bar].notes[k], { hand: 'lh' }]));
  if (at !== null && melody) marks.set(PATTERNS[pattern].melody[bar], { hand: 'rh' });
  const answer = guess[tasks.index];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Segmented
          label="Kiểu đệm"
          value={pattern}
          options={patterns.map((value) => ({ value, label: PATTERNS[value].name }))}
          onChange={(value) => {
            setPattern(value);
            play('show', value);
          }}
        />
        <PlayButton playing={playing === 'show'} onPlay={() => play('show', pattern)} onStop={() => transport.current?.stop()} />
        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={melody} onChange={(event) => setMelody(event.target.checked)} className="h-4 w-4 accent-indigo-600" />
          Kèm giai điệu
        </label>
      </div>
      <div className="mx-auto max-w-2xl">
        <div className="mb-2 flex gap-2">
          {CHORDS.map(({ name }, i) => (
            <span key={i} className={`flex-1 rounded-lg py-1.5 text-center font-bold ${at !== null && i === bar ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>
              {name}
            </span>
          ))}
        </div>
        {[2, 1, 0].map((voice) => (
          <div key={voice} className="flex items-center gap-1 py-0.5 sm:gap-2">
            <span className="w-12 text-sm text-slate-600 dark:text-slate-400">{['Thấp', 'Giữa', 'Cao'][voice]}</span>
            {steps.map((step, i) => (
              <span
                key={i}
                className={`h-9 flex-1 rounded-md ${step.includes(voice) ? (at !== null && at % steps.length === i ? 'bg-amber-500' : 'bg-teal-600') : 'bg-slate-100 dark:bg-slate-800'}`}
              />
            ))}
          </div>
        ))}
      </div>
      <SimKeys low={45} high={72} height={120} marks={marks} />
      {guess.length > 0 && (
        <>
          <TaskBar asks={guess.map((_, i) => `Đoạn ${i + 1}: nghe rồi chọn kiểu đệm`)} tasks={tasks} hint={wrong ? `Không phải ${PATTERNS[wrong].name}. Nghe xem các nốt vang cùng lúc hay lần lượt.` : null} />
          {!tasks.done && (
            <div className="flex flex-wrap justify-center gap-2">
              <PlayButton playing={playing === 'ear'} onPlay={() => play('ear', answer)} onStop={() => transport.current?.stop()} label="Nghe đoạn này" />
              {patterns.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={BUTTON}
                  disabled={tasks.passed}
                  onClick={() => {
                    if (value !== answer) return setWrong(value);
                    setWrong(null);
                    transport.current?.stop();
                    tasks.pass();
                  }}
                >
                  {PATTERNS[value].name}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// Bản đồ bài nhạc

export interface FormMapConfig {
  drill: string;
  /** from, to tính bằng phách từ đầu bài */
  phrases: { letter: string; from: number; to: number }[];
  /** pick: vị trí các câu phải chọn, tính từ 0 */
  tasks: { ask: string; pick: number[] }[];
}
const LETTER_TONE: Record<string, string> = { A: 'border-indigo-600 dark:border-indigo-400', B: 'border-amber-500', C: 'border-teal-600 dark:border-teal-400', D: 'border-rose-500' };

/** Mỗi câu nhạc là một ô có hình lên xuống của giai điệu; câu giống nhau thì hình giống nhau */
export function FormMap({ config, onDone }: SimProps<FormMapConfig>) {
  const drill = findDrill(config.drill)!;
  const tasks = useTasks(config.tasks.length, onDone);
  const task = config.tasks[tasks.index];
  const [picked, setPicked] = useState<number[]>([]);
  const [playing, setPlaying] = useState<number | null>(null);
  const transport = useRef<Transport | null>(null);
  useEffect(() => () => transport.current?.stop(), []);
  useEffect(() => setPicked([]), [tasks.index]);

  const { events, length } = useMemo(() => buildTimeline(drill), [drill]);
  // Hình chỉ vẽ tay giữ giai điệu, và mọi câu dùng chung một thang cao độ để so được với nhau
  const hand = drill.rh ? 'rh' : 'lh';
  const tune = events.flatMap((event) => event.notes.filter((note) => note.hand === hand).map((note) => note.midi));
  const range = { low: Math.min(...tune), high: Math.max(...tune) };
  const phrases = useMemo(
    () =>
      config.phrases.map(({ letter, from, to }) => ({ letter, start: from, end: to, events: events.filter((event) => event.beat >= from && event.beat < to) })),
    [config, events]
  );
  const play = (index: number) => {
    const { start, end, events: list } = phrases[index];
    transport.current = new Transport({ bpm: drill.bpm, cue: (i) => (i < list.length ? cueOf(list[i], start) : i === list.length ? { beat: end - start } : null), onStop: () => setPlaying(null) });
    setPlaying(index);
  };
  const choose = (index: number) => {
    play(index);
    if (!task || tasks.passed) return;
    const next = picked.includes(index) ? picked.filter((other) => other !== index) : [...picked, index];
    setPicked(next);
    if ([...next].sort().join() === [...task.pick].sort().join()) tasks.pass();
  };
  const extra = task ? picked.filter((index) => !task.pick.includes(index)) : [];

  return (
    <div className="space-y-5">
      <TaskBar asks={config.tasks.map(({ ask }) => ask)} tasks={tasks} hint={extra.length ? `Câu ${extra[0] + 1} chưa đúng. Bấm lần nữa để bỏ chọn, rồi so hình và nghe lại.` : null} />
      <ol className={`grid grid-cols-2 gap-3 ${phrases.length % 3 ? '' : 'sm:grid-cols-3'}`}>
        {phrases.map(({ letter, start, end, events: list }, i) => (
          <li key={i}>
            <button
              type="button"
              aria-pressed={picked.includes(i)}
              onClick={() => choose(i)}
              className={`w-full rounded-xl border-3 bg-slate-50 p-3 text-left transition dark:bg-slate-950 ${tasks.done ? LETTER_TONE[letter] : picked.includes(i) ? 'border-indigo-600 dark:border-indigo-400' : 'border-slate-200 dark:border-slate-700'}`}
            >
              <span className="flex items-center justify-between text-sm font-semibold">
                <span>Câu {i + 1}</span>
                <span className={tasks.done ? 'text-lg font-bold' : 'text-slate-600 dark:text-slate-400'}>{tasks.done ? letter : playing === i ? 'Đang phát' : ''}</span>
              </span>
              <Contour events={list} start={start} end={end} hand={hand} range={range} />
            </button>
          </li>
        ))}
      </ol>
      <div className="flex justify-center">
        <PlayButton
          playing={playing === -1}
          label="Nghe cả bài"
          onStop={() => transport.current?.stop()}
          onPlay={() => {
            transport.current = new Transport({ bpm: drill.bpm, cue: (i) => (events[i] ? cueOf(events[i], 0) : i === events.length ? { beat: length } : null), onStop: () => setPlaying(null) });
            setPlaying(-1);
          }}
        />
      </div>
    </div>
  );
}
const cueOf = (event: TimedEvent, start: number) => ({ beat: event.beat - start, notes: event.notes.map((note) => ({ midi: note.midi, beats: note.beats * 0.95, velocity: note.hand === 'rh' ? 0.8 : 0.5 })) });

interface ContourProps {
  events: TimedEvent[];
  start: number;
  end: number;
  hand: 'rh' | 'lh';
  range: { low: number; high: number };
}
function Contour({ events, start, end, hand, range }: ContourProps) {
  const melody = events.flatMap((event) => event.notes.filter((note) => note.hand === hand).map((note) => ({ beat: event.beat - start, beats: note.beats, midi: note.midi })));
  const row = 54 / Math.max(1, range.high - range.low);
  return (
    <svg aria-hidden viewBox={`0 0 ${(end - start) * 20} 62`} preserveAspectRatio="none" className="mt-2 block h-16 w-full">
      {melody.map(({ beat, beats, midi }, i) => (
        <rect key={i} x={beat * 20 + 0.6} y={1 + (range.high - midi) * row} width={Math.max(2, beats * 20 - 1.8)} height={6} rx={2} className="fill-indigo-600 dark:fill-indigo-400" />
      ))}
    </svg>
  );
}

// To nhỏ

export interface BalanceSimConfig {
  drill: string;
  /** Tay nào phải nổi hơn */
  tasks: { ask: string; louder: 'rh' | 'lh' }[];
}

/** Chỉnh độ mạnh từng tay khi bài đang phát, tai nghe ra ngay giai điệu nổi hay chìm */
export function BalanceSim({ config, onDone }: SimProps<BalanceSimConfig>) {
  const drill = findDrill(config.drill) as Drill;
  const [level, setLevel] = useState({ rh: 55, lh: 75 });
  const live = useRef(level);
  live.current = level;
  const [playing, setPlaying] = useState(false);
  const transport = useRef<Transport | null>(null);
  const tasks = useTasks(config.tasks.length, onDone);
  const task = config.tasks[tasks.index];
  useEffect(() => () => transport.current?.stop(), []);
  const { events, length } = useMemo(() => buildTimeline(drill), [drill]);

  const play = () => {
    transport.current = new Transport({
      bpm: drill.bpm,
      cue: (i) => {
        const event = events[i % events.length];
        return { beat: Math.floor(i / events.length) * length + event.beat, notes: event.notes.map((note) => ({ midi: midiOf(note.name), beats: note.beats * 0.95, velocity: 0.15 + (live.current[note.hand] / 100) * 0.8 })) };
      },
      onStop: () => setPlaying(false),
    });
    setPlaying(true);
  };
  const judge = () => {
    if (!task || tasks.passed || !playing) return;
    const gap = live.current.rh - live.current.lh;
    if ((task.louder === 'rh' ? gap : -gap) >= 25) tasks.pass();
  };
  const gap = level.rh - level.lh;

  return (
    <div className="space-y-5">
      <TaskBar asks={config.tasks.map(({ ask }) => ask)} tasks={tasks} info={playing ? 'Kéo hai thanh và nghe khác biệt.' : 'Bấm Nghe trước.'} />
      <div className="mx-auto grid max-w-2xl gap-5">
        {(['rh', 'lh'] as const).map((hand) => (
          <label key={hand} className="block">
            <span className="flex justify-between font-semibold">
              {hand === 'rh' ? 'Tay phải, giai điệu' : 'Tay trái, phần đệm'}
              <span className="tabular-nums">{level[hand]}</span>
            </span>
            <input
              type="range"
              min={10}
              max={100}
              value={level[hand]}
              onChange={(event) => setLevel((prev) => ({ ...prev, [hand]: Number(event.target.value) }))}
              onPointerUp={judge}
              onKeyUp={judge}
              className={`mt-2 h-8 w-full ${hand === 'rh' ? 'accent-indigo-600' : 'accent-teal-600'}`}
            />
            <span aria-hidden className={`mt-1 block rounded-full transition-all ${hand === 'rh' ? 'bg-indigo-600' : 'bg-teal-600'}`} style={{ width: `${level[hand]}%`, height: 4 + level[hand] / 5 }} />
          </label>
        ))}
      </div>
      <Readout>{Math.abs(gap) < 12 ? 'Hai tay ngang nhau' : gap > 0 ? 'Giai điệu nổi' : 'Phần đệm lấn giai điệu'}</Readout>
      <div className="flex justify-center">
        <PlayButton playing={playing} onPlay={play} onStop={() => transport.current?.stop()} />
      </div>
    </div>
  );
}

export interface ShapeSimConfig {
  notes: string[];
  bpm: number;
  tasks: { ask: string; shape: 'up' | 'down' | 'arch' }[];
}
const MARK = ['pp', 'p', 'mp', 'mf', 'f', 'ff'];

/** Vẽ độ to của từng nốt rồi nghe: to dần, nhỏ dần, hay phồng lên ở giữa câu */
export function ShapeSim({ config, onDone }: SimProps<ShapeSimConfig>) {
  const notes = useMemo(() => config.notes.map(midiOf), [config]);
  const [levels, setLevels] = useState(() => notes.map(() => 50));
  const [active, setActive] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const latest = useRef(levels);
  const transport = useRef<Transport | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const drawing = useRef(false);
  const tasks = useTasks(config.tasks.length, onDone);
  const task = config.tasks[tasks.index];
  useEffect(() => () => transport.current?.stop(), []);

  const play = () => {
    transport.current = new Transport({
      bpm: config.bpm,
      cue: (i) => (i < notes.length ? { beat: i, notes: [{ midi: notes[i], beats: 0.96, velocity: 0.12 + (latest.current[i] / 100) * 0.88 }] } : i === notes.length ? { beat: i } : null),
      onCue: (_, i) => setActive(i < notes.length ? i : -1),
      onStop: () => {
        setPlaying(false);
        setActive(-1);
      },
    });
    setPlaying(true);
  };
  const put = (index: number, value: number) => {
    const next = latest.current.map((old, i) => (i === index ? Math.round(Math.min(100, Math.max(5, value))) : old));
    latest.current = next;
    setLevels(next);
  };
  const paint = (event: React.PointerEvent) => {
    const box = svg.current!.getBoundingClientRect();
    const index = Math.min(notes.length - 1, Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * notes.length)));
    put(index, (1 - (event.clientY - box.top) / box.height) * 100);
  };
  const judge = () => {
    if (!task || tasks.passed) return;
    const list = latest.current;
    // Cho lệch nhẹ vì vẽ bằng tay
    const rising = (from: number, to: number) => list.slice(from, to).every((value, i) => list[from + i + 1] >= value - 4) && list[to] - list[from] >= 30;
    const falling = (from: number, to: number) => list.slice(from, to).every((value, i) => list[from + i + 1] <= value + 4) && list[from] - list[to] >= 30;
    const last = list.length - 1;
    const peak = list.indexOf(Math.max(...list));
    const ok = task.shape === 'up' ? rising(0, last) : task.shape === 'down' ? falling(0, last) : peak >= 2 && peak <= last - 2 && rising(0, peak) && falling(peak, last);
    if (!ok) return;
    play();
    tasks.pass();
  };

  return (
    <div className="space-y-5">
      <TaskBar asks={config.tasks.map(({ ask }) => ask)} tasks={tasks} />
      <svg
        ref={svg}
        viewBox={`0 0 ${notes.length * 60} 200`}
        preserveAspectRatio="none"
        role="group"
        aria-label="Kéo để vẽ độ to của từng nốt"
        className="mx-auto block h-56 w-full max-w-3xl cursor-pointer touch-none rounded-xl bg-slate-100 dark:bg-slate-800/70"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          drawing.current = true;
          paint(event);
        }}
        onPointerMove={(event) => drawing.current && paint(event)}
        onPointerUp={() => {
          drawing.current = false;
          judge();
        }}
      >
        {levels.map((level, i) => (
          <rect
            key={i}
            x={i * 60 + 6}
            width={48}
            y={200 - level * 2}
            height={level * 2}
            rx={6}
            tabIndex={0}
            role="slider"
            aria-label={`Nốt ${i + 1}`}
            aria-valuenow={level}
            aria-valuemin={5}
            aria-valuemax={100}
            onKeyDown={(event) => {
              const by = event.key === 'ArrowUp' ? 8 : event.key === 'ArrowDown' ? -8 : 0;
              if (!by) return;
              event.preventDefault();
              put(i, latest.current[i] + by);
              judge();
            }}
            className={active === i ? 'fill-amber-500' : 'fill-indigo-600'}
          />
        ))}
      </svg>
      <div className="mx-auto flex max-w-3xl">
        {levels.map((level, i) => (
          <span key={i} className="flex-1 text-center font-serif text-lg font-bold italic">
            {MARK[Math.min(5, Math.floor(level / 17))]}
          </span>
        ))}
      </div>
      <div className="flex justify-center">
        <PlayButton playing={playing} onPlay={play} onStop={() => transport.current?.stop()} />
      </div>
    </div>
  );
}

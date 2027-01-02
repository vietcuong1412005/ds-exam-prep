import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Check, X } from 'lucide-react';
import { BUTTON, Segmented } from '../../../src/components/layout/ui';
import { click, playNote, ride, slap, strum, thump } from '../../lib/audio';
import { midisOf, parseNote, voicing } from '../../lib/theory.js';
import { Transport, type Player } from '../../lib/transport';
import { BpmControl } from '../practice/Bpm';
import { PlayButton, TaskBar, useTasks, type SimProps } from './parts';

type Kind = 'strum' | 'mute' | 'bass' | 'chord' | 'slap' | 'thump' | 'mel';
interface Row {
  id: string;
  label: string;
  kind: Kind;
  /** Giai điệu: các nốt lần lượt gán cho những ô đang bật */
  notes?: string[];
}
type Cells = Record<string, number[]>;
interface GridConfig {
  beats: number;
  split: 2 | 3 | 4;
  bpm: number;
  chords: string[];
  rows: Row[];
  start: Cells;
  /** Vị trí nốt móc đơn thứ hai trong phách, 0.5 là đều, 0.67 là swing */
  swing?: number;
  tasks: { ask: string; on: Cells; hint: string }[];
}
const COUNT = { 2: ['', '&'], 3: ['', 'la', 'li'], 4: ['', 'e', '&', 'a'] };
const same = (a: number[] = [], b: number[] = []) => a.length === b.length && a.every((cell) => b.includes(cell));

const FILL: Record<Kind, string> = {
  strum: 'bg-indigo-600 text-white',
  mute: 'bg-slate-600 text-white dark:bg-slate-500',
  bass: 'bg-indigo-600 text-white',
  chord: 'bg-amber-400 text-slate-950',
  slap: 'bg-rose-600 text-white',
  thump: 'bg-sky-700 text-white',
  mel: 'bg-emerald-700 text-white',
};

/** Lưới tiết tấu nhiều lớp: bật tắt từng ô, nghe vòng lặp, xếp đúng mẫu được giao */
export function GridSim({ config, onDone }: SimProps<GridConfig>) {
  const { beats, split, chords, rows, swing = 0.5, tasks } = config;
  const run = useTasks(tasks.length, onDone);
  const task = tasks[run.index];
  const [cells, setCells] = useState<Cells>(config.start);
  const [bpm, setBpm] = useState(config.bpm);
  const [at, setAt] = useState<number | null>(null);
  const transport = useRef<Player | null>(null);
  const live = useRef(cells);
  live.current = cells;
  useEffect(() => () => transport.current?.stop(), []);

  const total = beats * split;
  const play = () => {
    transport.current = new Transport({
      bpm,
      cue: (i) => {
        const cell = i % total;
        const inBeat = cell % split;
        const shift = split === 2 && inBeat === 1 ? swing : inBeat / split;
        return {
          beat: Math.floor(i / split) + shift,
          play: (when, beat) => {
            const shape = voicing(chords[Math.floor((cell / total) * chords.length)]);
            const midis = midisOf(shape);
            if (cell % split === 0) click(cell % (4 * split) === 0 ? 'sub' : 'ghost', when);
            for (const row of rows) {
              const order = [...(live.current[row.id] ?? [])].sort((a, b) => a - b).indexOf(cell);
              if (order < 0) continue;
              if (row.kind === 'strum') strum(shape, when, { up: cell % 2 === 1, duration: beat * 0.9, velocity: inBeat === 0 ? 0.62 : 0.5 });
              else if (row.kind === 'mute') strum(shape, when, { up: cell % 2 === 1, muted: true, velocity: 0.5 });
              else if (row.kind === 'bass') playNote(order % 2 ? midis[1] : midis[0], when, beat * 1.3, 0.85);
              else if (row.kind === 'chord') for (const midi of midis.slice(-3)) playNote(midi, when, beat * 0.7, 0.55);
              else if (row.kind === 'slap') slap(when);
              else if (row.kind === 'thump') thump(when);
              else if (row.notes) playNote(parseNote(row.notes[order % row.notes.length]).midi!, when, beat * 1.2, 0.75);
            }
          },
        };
      },
      onCue: (_, i) => setAt(i % total),
      onStop: () => setAt(null),
    });
    setAt(-1);
  };
  const toggle = (row: string, cell: number) => {
    if (run.passed) return;
    const now = cells[row] ?? [];
    const next = { ...cells, [row]: now.includes(cell) ? now.filter((item) => item !== cell) : [...now, cell] };
    setCells(next);
    if (task && rows.every(({ id }) => same(next[id], task.on[id]))) {
      run.pass(2600);
      if (at === null) play();
    }
  };

  // Màn hình hẹp vẫn bấm được: chia thành các đoạn, mỗi đoạn tối đa 8 ô
  const perBlock = split === 2 ? 4 : 2;
  const blocks = Array.from({ length: Math.ceil(beats / perBlock) }, (_, i) => Array.from({ length: perBlock * split }, (_, k) => i * perBlock * split + k));
  const extra = task ? rows.flatMap(({ id }) => (cells[id] ?? []).filter((cell) => !task.on[id]?.includes(cell))).length : 0;
  const missing = task ? rows.flatMap(({ id }) => (task.on[id] ?? []).filter((cell) => !cells[id]?.includes(cell))).length : 0;
  return (
    <div className="space-y-5">
      <TaskBar asks={tasks.map(({ ask }) => ask)} tasks={run} info={task && `${task.hint} ${missing ? `Còn thiếu ${missing} ô` : 'Đủ ô'}${extra ? `, thừa ${extra} ô` : ''}.`} />
      <div className={`grid gap-5 ${blocks.length > 1 ? 'lg:grid-cols-2' : 'mx-auto max-w-xl'}`}>
        {blocks.map((block) => (
          <div key={block[0]} className="grid items-center gap-1" style={{ gridTemplateColumns: `4.2rem repeat(${block.length}, minmax(0, 1fr))` }}>
            {rows.map((row) => [
              <span key={row.id} className="pr-1 text-sm leading-tight font-medium">
                {row.label}
              </span>,
              ...block.map((cell) => {
                const on = cells[row.id]?.includes(cell) ?? false;
                const Arrow = cell % 2 ? ArrowUp : ArrowDown;
                return (
                  <button
                    key={`${row.id}${cell}`}
                    type="button"
                    aria-pressed={on}
                    aria-label={`${row.label}, phách ${(Math.floor(cell / split) % 4) + 1}${COUNT[split][cell % split]}`}
                    data-grid={`${row.id}-${cell}`}
                    onClick={() => toggle(row.id, cell)}
                    className={`flex h-11 items-center justify-center rounded-lg transition-colors ${on ? FILL[row.kind] : cell % split === 0 ? 'bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600' : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700'} ${
                      at === cell ? 'ring-2 ring-indigo-500 dark:ring-indigo-300' : ''
                    }`}
                  >
                    {on && row.kind === 'strum' && <Arrow className="h-4 w-4" aria-hidden />}
                    {on && row.kind === 'mute' && <X className="h-4 w-4" aria-hidden />}
                  </button>
                );
              }),
            ])}
            <span />
            {block.map((cell) => (
              <span key={cell} className={`text-center text-sm ${cell % split === 0 ? 'font-bold' : 'text-slate-600 dark:text-slate-400'}`}>
                {cell % split === 0 ? (Math.floor(cell / split) % 4) + 1 : COUNT[split][cell % split]}
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <PlayButton playing={at !== null} onPlay={play} onStop={() => transport.current?.stop()} label="Nghe vòng lặp" />
        <BpmControl
          bpm={bpm}
          onChange={(next) => {
            setBpm(next);
            transport.current?.setBpm(next);
          }}
        />
      </div>
    </div>
  );
}

const MELODY = ['A3', 'C4', 'D4', 'E4', 'G4', 'E4', 'D4', 'C4'].map((name) => parseNote(name).midi!);

/** Kéo tỉ lệ hai nốt móc đơn từ thẳng sang swing, rồi nghe đoán */
export function SwingSim({ config: { need }, onDone }: SimProps<{ need: number }>) {
  const [ratio, setRatio] = useState(50);
  const [at, setAt] = useState<number | null>(null);
  const [mode, setMode] = useState<'try' | 'guess'>('try');
  const [secret, setSecret] = useState<'straight' | 'swing'>('swing');
  const [picked, setPicked] = useState<'straight' | 'swing' | null>(null);
  const [right, setRight] = useState(0);
  const live = useRef(50);
  const transport = useRef<Player | null>(null);
  useEffect(() => () => transport.current?.stop(), []);
  useEffect(() => {
    if (right >= need) onDone();
  }, [right, need, onDone]);

  const play = (value: number, times = Infinity) => {
    live.current = value;
    transport.current = new Transport({
      bpm: 112,
      cue: (i) => {
        if (i >= 16 * times) return null;
        const beat = Math.floor(i / 2);
        return {
          beat: beat + (i % 2 ? live.current / 100 : 0),
          play: (when, length) => {
            playNote(MELODY[i % 8], when, length * 0.55, i % 2 ? 0.55 : 0.7);
            ride(when, i % 2 ? 0.05 : 0.1);
            if (i % 4 === 2) slap(when, 0.18);
          },
        };
      },
      onCue: (_, i) => setAt(i % 2),
      onStop: () => setAt(null),
    });
    setAt(-1);
  };
  const ask = () => {
    const next = Math.random() < 0.5 ? 'straight' : 'swing';
    setSecret(next);
    setPicked(null);
    play(next === 'swing' ? 67 : 50, 1);
  };
  const answer = (value: 'straight' | 'swing') => {
    if (picked) return;
    setPicked(value);
    if (value === secret) setRight((prev) => prev + 1);
  };
  const shown = mode === 'try' ? ratio : picked ? (secret === 'swing' ? 67 : 50) : null;

  return (
    <div className="space-y-5">
      <div className="flex justify-center">
        <Segmented
          label="Phần"
          value={mode}
          options={[
            { value: 'try', label: 'Kéo thử' },
            { value: 'guess', label: `Nghe đoán ${Math.min(right, need)}/${need}` },
          ]}
          onChange={(value) => {
            transport.current?.stop();
            setMode(value);
            setPicked(null);
            if (value === 'guess') ask();
          }}
        />
      </div>
      <div className="mx-auto flex h-20 max-w-xl gap-1" role="img" aria-label={shown === null ? 'Tỉ lệ đang giấu' : `Nốt đầu chiếm ${shown} phần trăm phách`}>
        {[shown ?? 50, 100 - (shown ?? 50)].map((size, i) => (
          <div key={i} style={{ width: `${size}%` }} className={`flex flex-col items-center justify-center rounded-xl font-bold transition-[width] ${at === i ? 'bg-indigo-600 text-white' : 'bg-slate-200 dark:bg-slate-700'}`}>
            {shown === null ? '?' : i ? '&' : '1'}
            {shown !== null && <span className="text-sm font-medium tabular-nums">{size}%</span>}
          </div>
        ))}
      </div>
      {mode === 'try' ? (
        <div className="flex flex-wrap items-center justify-center gap-4">
          <PlayButton playing={at !== null} onPlay={() => play(ratio)} onStop={() => transport.current?.stop()} />
          <label className="flex items-center gap-3 text-sm font-medium">
            Thẳng
            <input
              type="range"
              min={50}
              max={75}
              value={ratio}
              aria-label="Độ dài nốt thứ nhất, phần trăm của phách"
              onChange={(event) => {
                const value = Number(event.target.value);
                setRatio(value);
                live.current = value;
              }}
              className="w-44 accent-indigo-600 sm:w-64"
            />
            Swing
          </label>
          <button
            type="button"
            className={BUTTON}
            onClick={() => {
              setRatio(67);
              live.current = 67;
            }}
          >
            Đúng 2:1
          </button>
        </div>
      ) : (
        <div className="space-y-4" aria-live="polite">
          <div className="flex flex-wrap justify-center gap-3">
            {(['straight', 'swing'] as const).map((value) => (
              <button
                key={value}
                type="button"
                disabled={picked !== null}
                onClick={() => answer(value)}
                className={`flex min-h-12 min-w-36 items-center justify-center gap-2 rounded-xl border-2 px-4 font-semibold transition ${
                  picked && value === secret ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-500/15' : picked === value ? 'border-rose-600 bg-rose-50 dark:bg-rose-500/15' : 'border-slate-200 hover:border-indigo-400 dark:border-slate-700'
                }`}
              >
                {value === 'straight' ? 'Thẳng' : 'Swing'}
                {picked && value === secret && <Check className="h-5 w-5" aria-label="Đáp án đúng" />}
              </button>
            ))}
          </div>
          <div className="flex justify-center gap-3">
            <button type="button" className={BUTTON} onClick={() => (picked ? ask() : play(secret === 'swing' ? 67 : 50, 1))}>
              {picked ? 'Câu tiếp' : 'Nghe lại'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

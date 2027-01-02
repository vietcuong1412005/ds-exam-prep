import { useEffect, useRef, useState } from 'react';
import { Segmented } from '../../../src/components/layout/ui';
import { playNote, soundShape } from '../../lib/audio';
import { playProgression } from '../../lib/progression';
import { cellsOf, chordLabel, COMMON, FORM_IDS, FORMS, formOffset, formShape, numeralLabel, numeralToChord, parseChord, pcAt, pcOf, pretty, scaleBox, SCALES, semitones, type Cell, type Degree, type Form, type FormQuality, type ScaleId, type Shape } from '../../lib/theory.js';
import { Transport, type Player } from '../../lib/transport';
import type { Style } from '../../types';
import { BpmControl } from '../practice/Bpm';
import { Fretboard, sameCell, type Dot } from '../neck/Fretboard';
import { toneOf } from '../neck/tones';
import { PlayButton, Readout, TaskBar, useTasks, type SimProps } from './parts';

/** Bậc của một ô so với hợp âm, null nếu không thuộc hợp âm */
export function degreeIn(chord: string, { string, fret }: Cell): Degree | null {
  const { root, degrees } = parseChord(chord);
  const interval = (pcAt(string, fret) - pcOf(root) + 12) % 12;
  return degrees.find((degree) => semitones(degree) % 12 === interval) ?? null;
}
export const shapeDots = (shape: Shape, chord: string): Dot[] =>
  cellsOf(shape).map((cell) => {
    const degree = degreeIn(chord, cell);
    return { ...cell, label: degree ? pretty(degree) : '', tone: degree ? toneOf(degree) : 'plain' };
  });

interface CagedConfig {
  quality?: FormQuality;
  tasks: { ask: string; root: string; form: Form; hint: string }[];
}

/** Kéo năm hình C A G E D dọc cần đàn để ra hợp âm khác */
export function CagedSim({ config: { quality = '', tasks }, onDone }: SimProps<CagedConfig>) {
  const [form, setForm] = useState<Form>('C');
  const [offset, setOffset] = useState(0);
  const [near, setNear] = useState(false);
  const run = useTasks(tasks.length, onDone);
  const task = tasks[run.index];
  const shape = formShape(form, quality, offset);
  const chord = COMMON[(FORMS[form].root + offset) % 12] + quality;

  const settle = (nextForm: Form, nextOffset: number, play = true) => {
    setForm(nextForm);
    setOffset(nextOffset);
    if (play) soundShape(formShape(nextForm, quality, nextOffset));
    if (task && !run.passed && nextForm === task.form && (FORMS[nextForm].root + nextOffset) % 12 === pcOf(task.root)) run.pass(1400);
  };
  // Hai hình kế bên của cùng hợp âm, để thấy các hình nối vào nhau
  const neighbours = near
    ? [1, 4].flatMap((step) => {
        const other = FORM_IDS[(FORM_IDS.indexOf(form) + step) % 5];
        const base = formOffset(other, parseChord(chord).root);
        const shifts = [base, base + 12].filter((value) => value <= 12);
        const best = shifts.sort((a, b) => Math.abs(a - offset) - Math.abs(b - offset))[0];
        return cellsOf(formShape(other, quality, best));
      })
    : [];
  const dots = shapeDots(shape, chord);
  const ghosts: Dot[] = neighbours.filter((cell, i, all) => !dots.some((dot) => sameCell(dot, cell)) && all.findIndex((other) => sameCell(other, cell)) === i).map((cell) => ({ ...cell, tone: 'ghost' as const, label: pretty(degreeIn(chord, cell) ?? '') }));

  return (
    <div className="space-y-4">
      <TaskBar asks={tasks.map(({ ask }) => ask)} tasks={run} info={task?.hint} />
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
        <Segmented label="Hình" value={form} options={FORM_IDS.map((value) => ({ value, label: value }))} onChange={(value) => settle(value, offset)} />
        <label className="flex items-center gap-3 text-sm font-medium">
          Kéo hình
          <input type="range" min={0} max={12} value={offset} aria-label="Dời hình lên số ngăn" aria-valuetext={`Dời ${offset} ngăn, hợp âm ${chordLabel(chord)}`} onChange={(event) => settle(form, Number(event.target.value))} className="w-40 accent-indigo-600 sm:w-56" />
        </label>
        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={near} onChange={(event) => setNear(event.target.checked)} className="h-4 w-4 accent-indigo-600" />
          Hiện hai hình kế bên
        </label>
      </div>
      <Readout>{`Hình ${form}${offset ? `, dời ${offset} ngăn` : ', ở đầu cần'}: hợp âm ${chordLabel(chord)}`}</Readout>
      <Fretboard dots={[...ghosts, ...dots]} from={0} to={15} reveal={offset} label={`Hình ${form} của hợp âm ${chordLabel(chord)}`} />
    </div>
  );
}

interface BoxConfig {
  root: string;
  scale: ScaleId;
  tasks: { ask: string; form: Form; hint: string }[];
  bpm?: number;
}

/** Đi hết một quãng tám của âm giai trong một khung ngón, lần lượt từ gốc lên gốc */
export function BoxRun({ config: { root, scale, tasks, bpm: start = 80 }, onDone }: SimProps<BoxConfig>) {
  const run = useTasks(tasks.length, onDone);
  const task = tasks[Math.min(run.index, tasks.length - 1)];
  const [step, setStep] = useState(0);
  const [wrong, setWrong] = useState<Cell | null>(null);
  const [playing, setPlaying] = useState<Cell | null>(null);
  const [bpm, setBpm] = useState(start);
  const transport = useRef<Player | null>(null);
  useEffect(() => () => transport.current?.stop(), []);

  const box = scaleBox(task.form, scale, root);
  const first = box.findIndex(({ degree }) => degree === '1');
  const path = box.slice(first, first + SCALES[scale].degrees.length + 1);
  const play = () => {
    const order = [...path, ...path.slice(0, -1).reverse()];
    transport.current = new Transport({
      bpm,
      cue: (i) => (i < order.length ? { beat: i / 2, play: (when, beat) => playNote(order[i].midi, when, beat * 0.6, i % 2 ? 0.55 : 0.75) } : i === order.length ? { beat: i / 2 + 1 } : null),
      onCue: (_, i) => i < order.length && setPlaying(order[i]),
      onStop: () => setPlaying(null),
    });
  };
  const pick = (cell: Cell) => {
    if (run.passed || run.done) return;
    if (!sameCell(path[step], cell)) return setWrong(cell);
    setWrong(null);
    if (step + 1 < path.length) return setStep(step + 1);
    setStep(path.length);
    run.pass();
    window.setTimeout(() => setStep(0), 1100);
  };
  const dots: Dot[] = box.map((cell) => {
    const order = path.findIndex((item) => sameCell(item, cell));
    const done = order >= 0 && (order < step || run.done);
    return { ...cell, label: pretty(cell.degree), tone: done || cell.degree === '1' ? toneOf(cell.degree) : 'ghost' };
  });
  if (wrong && !dots.some((dot) => sameCell(dot, wrong))) dots.push({ ...wrong, tone: 'bad', label: '×' });
  const frets = box.map(({ fret }) => fret);
  const from = Math.max(0, Math.min(...frets) - 1);
  const goal = path[Math.min(step, path.length - 1)];

  return (
    <div className="space-y-4">
      <TaskBar
        asks={tasks.map(({ ask }) => ask)}
        tasks={run}
        hint={wrong ? `Nốt tiếp theo là bậc ${pretty(goal.degree)} (${pretty(goal.note)}), ở dây ${goal.string}. ${task.hint}` : null}
        info={step === 0 ? `Bắt đầu từ nốt gốc ${pretty(root)} thấp nhất rồi đi lên.` : `Được ${step}/${path.length} nốt.`}
      />
      <Fretboard key={task.form} dots={dots} active={playing ? [playing] : []} from={from} to={Math.max(from + 6, Math.max(...frets) + 1)} onPick={pick} label={`${SCALES[scale].name} ${pretty(root)}, hình ${task.form}`} />
      <div className="flex flex-wrap items-center justify-center gap-4">
        <PlayButton playing={playing !== null} onPlay={play} onStop={() => transport.current?.stop()} label="Nghe lên xuống" />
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

interface JamConfig {
  key: string;
  numerals: string[];
  style: Style;
  bpm: number;
  scale: ScaleId;
  form: Form;
  /** Số lần chạm đúng nốt hợp âm cần đạt */
  need: number;
}

/** Chơi trên nền đệm: mỗi lần sang ô nhịp mới, chạm vào một nốt của hợp âm đang vang */
export function Jam({ config: { key, numerals, style, bpm: start, scale, form, need }, onDone }: SimProps<JamConfig>) {
  const [bpm, setBpm] = useState(start);
  const [bar, setBar] = useState<number | null>(null);
  const [hits, setHits] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);
  const transport = useRef<Player | null>(null);
  /** Lúc ô nhịp bắt đầu; null khi đã tính điểm ô này */
  const chance = useRef<number | null>(null);
  useEffect(() => () => transport.current?.stop(), []);
  useEffect(() => {
    if (hits >= need) onDone();
  }, [hits, need, onDone]);

  const chords = numerals.map((numeral) => numeralToChord(numeral, key));
  const at = bar === null || bar < 0 ? 0 : bar;
  const chord = chords[at];
  const next = (at + 1) % chords.length;
  const box = scaleBox(form, scale, key);
  const play = () => {
    transport.current = playProgression({
      chords,
      bpm,
      style,
      onBar: (index) => {
        setBar(index);
        setFlash(null);
        chance.current = performance.now();
      },
      onStop: () => {
        setBar(null);
        chance.current = null;
      },
    });
    setBar(-1);
  };
  const pick = (cell: Cell) => {
    if (bar === null || chance.current === null) return;
    const degree = degreeIn(chord, cell);
    const late = performance.now() - chance.current > (60000 / bpm) * 2.6;
    if (!degree || late) return setFlash(degree ? 'Đúng nốt nhưng hơi muộn.' : 'Nốt này để đi ngang, đừng dừng lại.');
    chance.current = null;
    setHits((prev) => prev + 1);
    setFlash(`Trúng ${degree === '1' ? 'gốc' : `bậc ${pretty(degree)}`} của ${chordLabel(chord)}.`);
  };
  const dots: Dot[] = box.map((cell) => {
    const degree = degreeIn(chord, cell);
    return { ...cell, label: degree ? pretty(degree) : '', tone: degree ? toneOf(degree) : 'ghost' };
  });
  const frets = box.map(({ fret }) => fret);
  const from = Math.max(0, Math.min(...frets) - 1);

  return (
    <div className="space-y-4">
      <div className={`rounded-xl px-4 py-3 ${hits >= need ? 'bg-emerald-50 dark:bg-emerald-500/10' : 'bg-slate-100 dark:bg-slate-800/70'}`} aria-live="polite">
        <p className="flex justify-between gap-4 font-medium">
          <span>{hits >= need ? 'Đủ rồi. Cứ chơi tiếp, bỏ đếm đi cũng được.' : 'Sang ô nhịp mới thì chạm ngay một chấm màu.'}</span>
          <span className="shrink-0 tabular-nums">
            {hits}/{need}
          </span>
        </p>
        <p className="mt-1 min-h-5 text-sm text-slate-700 dark:text-slate-300">{flash}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
        <PlayButton playing={bar !== null} onPlay={play} onStop={() => transport.current?.stop()} label="Chạy nhạc nền" />
        <BpmControl
          bpm={bpm}
          onChange={(value) => {
            setBpm(value);
            transport.current?.setBpm(value);
          }}
        />
      </div>
      <p className="text-center text-xl font-bold">
        {numeralLabel(numerals[at])}: {chordLabel(chord)}
        <span className="ml-4 text-base font-medium text-slate-600 dark:text-slate-400">ô {at + 1}/{chords.length}, sắp tới {chordLabel(chords[next])}</span>
      </p>
      <Fretboard dots={dots} from={from} to={Math.max(from + 6, Math.max(...frets) + 1)} onPick={pick} label={`Khung ${SCALES[scale].name} ${pretty(key)}`} />
    </div>
  );
}

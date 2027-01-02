import { useState } from 'react';
import { midiAt, neckCells, parseNote, pcAt, pcOf, pretty, scaleBox, semitones, spell, voicing, cellsOf, type Cell, type Form, type ScaleId } from '../../lib/theory.js';
import { cellName, Fretboard, sameCell, type Dot } from '../neck/Fretboard';
import { Staff } from '../neck/Staff';
import { toneOf } from '../neck/tones';
import { TaskBar, useTasks, type SimProps } from './parts';

interface FindTask {
  ask: string;
  hint: string;
  /** Nốt bất kể quãng tám */
  note?: string;
  /** Đúng một cao độ, viết như trên khuông nhạc guitar (kêu thấp hơn một quãng tám) */
  pitch?: string;
  /** Bậc tính từ root */
  degree?: string;
  strings?: number[];
  /** Phải tìm đủ mọi chỗ trong phạm vi */
  all?: boolean;
  /** Đổi hợp âm nền của riêng nhiệm vụ này */
  chord?: string;
}
interface FindConfig {
  from?: number;
  to: number;
  root?: string;
  /** Nền: một hợp âm, hoặc âm giai quanh một hình CAGED */
  chord?: string;
  box?: { form: Form; scale: ScaleId };
  /** Hiện khuông nhạc thay cho tên nốt */
  staff?: boolean;
  tasks: FindTask[];
}

/** Tìm nốt trên cần đàn theo tên, theo bậc hoặc theo khuông nhạc */
export function FindNotes({ config: { from = 0, to, root, chord, box, staff, tasks }, onDone }: SimProps<FindConfig>) {
  const [found, setFound] = useState<Cell[]>([]);
  const [miss, setMiss] = useState<Cell | null>(null);
  const run = useTasks(tasks.length, onDone);
  const task = tasks[run.index];
  const shape = task?.chord ?? chord;

  const ground: Cell[] | null = shape ? cellsOf(voicing(shape)) : box && root ? scaleBox(box.form, box.scale, root) : null;
  const field = ground ?? neckCells('C', ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'], from, to);
  const base = root ?? (shape ? shape.match(/^[A-G][#b]?/)![0] : 'C');
  const wanted = (item: FindTask) =>
    field.filter((cell) => {
      if (cell.fret < from || cell.fret > to || (item.strings && !item.strings.includes(cell.string))) return false;
      if (item.pitch) return midiAt(cell.string, cell.fret) === parseNote(item.pitch).midi! - 12;
      if (item.note) return pcAt(cell.string, cell.fret) === pcOf(item.note);
      return pcAt(cell.string, cell.fret) === (pcOf(base) + semitones(item.degree!)) % 12;
    });

  const pick = (cell: Cell) => {
    if (!task || run.passed) return;
    const goal = wanted(task);
    if (!goal.some((item) => sameCell(item, cell))) return setMiss(cell);
    setMiss(null);
    const now = found.some((item) => sameCell(item, cell)) ? found : [...found, cell];
    setFound(now);
    if (!task.all || now.length === goal.length) {
      run.pass();
      window.setTimeout(() => setFound([]), 1100);
    }
  };

  const name = (cell: Cell) => (task?.degree ? pretty(spell(base, task.degree)) : task?.note ? pretty(task.note) : cellName(cell));
  const dots: Dot[] = [
    ...(ground ?? []).map((cell) => ({ ...cell, tone: 'ghost' as const })).filter((cell) => !found.some((item) => sameCell(item, cell)) && !(miss && sameCell(miss, cell))),
    ...found.map((cell) => ({ ...cell, label: name(cell), tone: task?.degree ? toneOf(task.degree) : ('ok' as const) })),
    ...(miss ? [{ ...miss, label: cellName(miss), tone: 'bad' as const }] : []),
  ];
  const left = task?.all ? wanted(task).length - found.length : 0;
  return (
    <div className="space-y-4">
      <TaskBar
        asks={tasks.map(({ ask }) => ask)}
        tasks={run}
        hint={miss && task ? `Ô đó là ${cellName(miss)}. ${task.hint}` : null}
        info={task?.all ? `Còn ${left} chỗ nữa.` : ground ? 'Chỉ tính các chấm xám.' : 'Bấm thẳng vào ô trên cần đàn.'}
      />
      {staff && task?.pitch && <Staff notes={[task.pitch]} className="mx-auto h-32" />}
      <Fretboard dots={dots} from={from} to={to} onPick={pick} label="Cần đàn để tìm nốt" />
    </div>
  );
}

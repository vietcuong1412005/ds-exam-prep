import { useCallback, useState } from 'react';
import { useNotePress } from '../../lib/input';
import { midiOf, nameOf, noteLabel } from '../../lib/music';
import { parsePitch } from '../../lib/notation.js';
import { settingsStore, useStore } from '../../lib/storage';
import type { KeyMark } from '../keyboard/Keyboard';
import { Score } from '../staff/Score';
import { Arcs, Readout, SimKeys, TaskBar, useTasks, type SimProps } from './parts';

export interface ScaleBuilderConfig {
  tasks: { ask: string; root: string }[];
}

const FORMULA = [2, 2, 1, 2, 2, 2, 1];
const LETTERS = 'CDEFGAB';

/** Mỗi bậc một chữ cái, nên Sol trưởng có Fa thăng chứ không phải Sol giáng */
function spell(root: string, index: number) {
  const { step, midi } = parsePitch(root);
  const at = step + index;
  const wanted = midi + FORMULA.slice(0, index).reduce((sum, size) => sum + size, 0);
  const natural = `${LETTERS[at % 7]}${Math.floor(at / 7)}`;
  const acc = wanted - midiOf(natural);
  return acc === 0 ? natural : `${natural[0]}${acc > 0 ? '#' : 'b'}${natural.slice(1)}`;
}

/** Dựng thang âm trưởng theo công thức cung và nửa cung, từ nốt gốc nào cũng được */
export function ScaleBuilder({ config, onDone }: SimProps<ScaleBuilderConfig>) {
  const tasks = useTasks(config.tasks.length, onDone);
  const task = config.tasks[Math.min(tasks.index, config.tasks.length - 1)];
  const [state, setState] = useState({ task: 0, count: 1 });
  const [wrong, setWrong] = useState<number | null>(null);
  const { noteNames } = useStore(settingsStore);
  const count = tasks.done ? 8 : state.task === tasks.index ? state.count : 1;
  const names = Array.from({ length: count }, (_, i) => spell(task.root, i));
  const midis = names.map(midiOf);

  useNotePress(
    useCallback(
      (midi: number) => {
        if (tasks.done || tasks.passed) return;
        const from = midiOf(spell(task.root, count - 1));
        if (midi === from) return;
        if (midi !== from + FORMULA[count - 1]) return setWrong(midi);
        setWrong(null);
        setState({ task: tasks.index, count: count + 1 });
        if (count + 1 === 8) tasks.pass();
      },
      [tasks, task, count]
    )
  );

  const last = midis[count - 1];
  const need = FORMULA[count - 1];
  const signs = names.slice(0, 7).filter((name) => name.length === 3);
  const marks = new Map<number, KeyMark>(midis.map((midi) => [midi, { state: 'ok' }]));
  if (wrong !== null) marks.set(wrong, { state: 'bad' });
  const low = Math.floor(midiOf(task.root) / 12) * 12;
  const hint = wrong !== null && need ? `Từ ${noteLabel(names[count - 1], noteNames, false)} tới ${noteLabel(nameOf(wrong), noteNames, false)} là ${Math.abs(wrong - last)} phím. Lần này cần đi lên ${need === 2 ? 'hai phím liền nhau (một cung)' : 'đúng một phím (nửa cung)'}, đếm cả phím đen.` : null;

  return (
    <div className="space-y-4">
      <TaskBar asks={config.tasks.map(({ ask }) => ask)} tasks={tasks} hint={hint} />
      <ol className="flex justify-center gap-1 sm:gap-2" aria-label="Công thức thang âm trưởng">
        {FORMULA.map((size, i) => (
          <li
            key={i}
            aria-current={i === count - 1 ? 'step' : undefined}
            className={`flex h-10 flex-1 items-center justify-center rounded-lg text-sm font-bold sm:max-w-20 ${
              i < count - 1 ? 'bg-brand text-on-brand' : i === count - 1 ? 'bg-ink text-white dark:text-black' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {size === 2 ? 'cung' : 'nửa'}
          </li>
        ))}
      </ol>
      <SimKeys
        low={low}
        high={low + 23}
        height={150}
        marks={marks}
        above={(geometry) => <Arcs width={geometry.width} height={44} arcs={midis.slice(1).map((midi, i) => ({ from: geometry.x(midis[i]), to: geometry.x(midi), label: FORMULA[i] === 2 ? '1' : '½', tone: FORMULA[i] === 2 ? 'main' : 'soft' }))} />}
      />
      <Readout>
        {count === 8 ? (signs.length ? `Dấu hóa: ${signs.map((name) => noteLabel(name, noteNames, false)).join(', ')}` : 'Toàn phím trắng, không có dấu hóa') : names.map((name) => noteLabel(name, noteNames, false)).join(' ')}
      </Readout>
      <div className="min-h-28">
        <Score kind="bare" size={9} score={{ rh: [...names.map((name) => `${name}q`), ...Array.from({ length: 8 - count }, () => 'Xq')].join(' '), time: '8/4', keySig: count === 8 ? signs.reduce((sum, name) => sum + (name[1] === '#' ? 1 : -1), 0) : 0 }} label="Thang âm trên khuông nhạc" />
      </div>
    </div>
  );
}

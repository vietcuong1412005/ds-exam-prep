import { useCallback, useMemo, useState } from 'react';
import { BUTTON } from '../../../src/components/layout/ui';
import { useNotePress, usePressed } from '../../lib/input';
import { midiOf, nameOf, noteLabel } from '../../lib/music';
import { settingsStore, useStore } from '../../lib/storage';
import type { KeyMark } from '../keyboard/Keyboard';
import { Score } from '../staff/Score';
import { HandKeys } from './Hand';
import { Arcs, Readout, SimKeys, sound, TaskBar, useTasks, type SimProps } from './parts';

type Quality = 'major' | 'minor';
const QUALITY: Record<Quality, string> = { major: 'trưởng', minor: 'thứ' };
export interface ChordBuilderConfig {
  tasks: { ask: string; root: string; quality: Quality }[];
}

/** Bật tắt từng phím để dựng hợp âm ba; khoảng cách giữa các phím quyết định trưởng hay thứ */
export function ChordBuilder({ config, onDone }: SimProps<ChordBuilderConfig>) {
  const [keys, setKeys] = useState<number[]>([]);
  const tasks = useTasks(config.tasks.length, onDone);
  const task = config.tasks[tasks.index];
  const { noteNames } = useStore(settingsStore);
  const sorted = [...keys].sort((a, b) => a - b);
  const gaps = sorted.slice(1).map((midi, i) => midi - sorted[i]);
  const quality: Quality | null = gaps.join() === '4,3' ? 'major' : gaps.join() === '3,4' ? 'minor' : null;
  const rootName = sorted.length ? noteLabel(nameOf(sorted[0]), noteNames, false) : '';

  useNotePress(
    useCallback(
      (midi: number) => {
        if (tasks.passed) return;
        // Đang đủ ba phím mà bấm phím khác thì bắt đầu dựng lại
        const next = keys.includes(midi) ? keys.filter((key) => key !== midi) : keys.length === 3 ? [midi] : [...keys, midi];
        setKeys(next);
        if (next.length !== 3) return;
        sound(next, 1.6);
        const [a, b, c] = [...next].sort((x, y) => x - y);
        const shape = `${b - a},${c - b}`;
        if (task && a % 12 === midiOf(`${task.root}4`) % 12 && shape === (task.quality === 'major' ? '4,3' : '3,4')) tasks.pass();
      },
      [keys, task, tasks]
    )
  );

  const hint = task && sorted.length === 3 && !tasks.passed ? (quality ? `Đây là ${rootName} ${QUALITY[quality]}. Bắt đầu từ ${noteLabel(`${task.root}4`, noteNames, false)}.` : `Khoảng cách đang là ${gaps.join(' rồi ')}. Hợp âm ${QUALITY[task.quality]} cần ${task.quality === 'major' ? '4 rồi 3' : '3 rồi 4'} nửa cung.`) : null;

  return (
    <div className="space-y-4">
      <TaskBar asks={config.tasks.map(({ ask }) => ask)} tasks={tasks} hint={hint} />
      <div className="flex min-h-32 items-center">
        <Score kind="bare" size={10} score={{ rh: sorted.length ? `${sorted.map(nameOf).join('+')}w` : 'Xw', time: '4/4' }} label="Hợp âm đang dựng" />
      </div>
      <Readout>{sorted.length < 3 ? `Đã chọn ${sorted.length}/3 phím` : quality ? `${rootName} ${QUALITY[quality]}` : 'Chưa phải hợp âm trưởng hay thứ'}</Readout>
      <SimKeys
        low={60}
        high={83}
        height={140}
        marks={new Map(sorted.map((midi) => [midi, { state: tasks.passed ? 'ok' : undefined }]))}
        above={(geometry) => <Arcs width={geometry.width} arcs={gaps.map((gap, i) => ({ from: geometry.x(sorted[i]), to: geometry.x(sorted[i + 1]), label: String(gap), tone: gap === 4 ? 'main' : 'soft' }))} />}
      />
      <div className="flex justify-center gap-2">
        <button type="button" className={BUTTON} disabled={!keys.length} onClick={() => setKeys([])}>
          Xóa hết
        </button>
        <button type="button" className={BUTTON} disabled={!keys.length} onClick={() => sound(keys, 1.6)}>
          Nghe lại
        </button>
      </div>
    </div>
  );
}

export interface ChordMovesConfig {
  /** Theo thứ tự trong vòng hợp âm; nốt và ngón từ thấp lên cao */
  chords: { name: string; notes: string[]; fingers: number[] }[];
  /** Thứ tự người học phải bấm */
  path: number[];
}

/** Đổi hợp âm: ngón nào ở lại, ngón nào dời */
export function ChordMoves({ config, onDone }: SimProps<ChordMovesConfig>) {
  const { chords, path } = config;
  const asks = path.map((i) => `Bấm ${chords[i].name}: ${chords[i].notes.length} phím tô sáng`);
  const tasks = useTasks(path.length, onDone);
  const [hit, setHit] = useState<{ task: number; keys: number[] }>({ task: 0, keys: [] });
  const [free, setFree] = useState(0);
  const pressed = usePressed();
  const { noteNames } = useStore(settingsStore);
  const index = tasks.done ? free : path[tasks.index];
  const previous = tasks.done ? null : tasks.index > 0 ? path[tasks.index - 1] : null;
  const chord = chords[index];
  const notes = useMemo(() => chord.notes.map(midiOf), [chord]);
  const before = previous === null ? [] : chords[previous].notes.map(midiOf);
  const keys = hit.task === tasks.index ? hit.keys : [];

  useNotePress(
    useCallback(
      (midi: number) => {
        if (tasks.done || tasks.passed || !notes.includes(midi)) return;
        const next = [...new Set([...keys, midi])];
        setHit({ task: tasks.index, keys: next });
        if (next.length === notes.length) {
          sound(notes, 1.5);
          tasks.pass();
        }
      },
      [tasks, notes, keys]
    )
  );

  const stay = notes.filter((midi) => before.includes(midi));
  const names = (list: number[]) => list.map((midi) => noteLabel(nameOf(midi), noteNames, false)).join(', ');
  const marks = new Map<number, KeyMark>(notes.map((midi) => [midi, { hand: 'lh', state: keys.includes(midi) ? 'ok' : undefined }]));

  // Ngón không bấm thì nằm chờ trên phím trắng cạnh ngón gần nhất
  const placed = new Map(chord.fingers.map((finger, i) => [finger, notes[i]]));
  const spread = [1, 2, 3, 4, 5].map((finger) => {
    const own = placed.get(finger);
    if (own !== undefined) return own;
    const lower = [...placed].filter(([other]) => other > finger).sort((a, b) => a[0] - b[0])[0];
    const upper = [...placed].filter(([other]) => other < finger).sort((a, b) => b[0] - a[0])[0];
    if (!lower) return upper[1];
    if (!upper) return lower[1];
    const share = (lower[0] - finger) / (lower[0] - upper[0]);
    const at = Math.floor(lower[1] + (upper[1] - lower[1]) * share);
    return [1, 3, 6, 8, 10].includes(at % 12) ? at + 1 : at;
  });
  const down = new Set(tasks.done ? [] : chord.fingers.filter((_, i) => keys.includes(notes[i]) || pressed.has(notes[i])));

  return (
    <div className="space-y-4">
      <TaskBar asks={asks} tasks={tasks} />
      <ol className="flex flex-wrap items-center justify-center gap-2">
        {path.map((i, k) => (
          <li key={k}>
            <button
              type="button"
              disabled={!tasks.done}
              onClick={() => {
                setFree(i);
                sound(chords[i].notes.map(midiOf), 1.5);
              }}
              className={`min-h-10 min-w-14 rounded-xl px-3 font-bold transition ${(tasks.done ? i === free : k === tasks.index) ? 'bg-brand text-on-brand' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'}`}
            >
              {chords[i].name}
            </button>
          </li>
        ))}
      </ol>
      <Readout>{before.length ? `Ở lại: ${names(stay) || 'không có'}. Dời tới: ${names(notes.filter((midi) => !before.includes(midi))) || 'không có'}` : names(notes)}</Readout>
      <HandKeys low={45} high={64} height={160} marks={marks} hands={[{ side: 'lh', keys: spread, down, anchor: [1, 5] }]} />
    </div>
  );
}

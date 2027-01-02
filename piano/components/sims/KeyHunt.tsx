import { useCallback, useMemo, useState } from 'react';
import { useNotePress } from '../../lib/input';
import { isBlack, keyLabel, midiOf, nameOf, noteLabel } from '../../lib/music';
import { settingsStore, useStore } from '../../lib/storage';
import type { KeyGeometry, KeyMark } from '../keyboard/Keyboard';
import { SimKeys, TaskBar, useTasks, type SimProps } from './parts';

export interface KeyHuntConfig {
  low: string;
  high: string;
  /** Ngoặc gom nhóm hai và nhóm ba phím đen */
  groups?: boolean;
  tasks: { ask: string; find: string[]; hint: string }[];
}

/** Tìm phím theo tên: phím chỉ hiện tên sau khi bấm đúng */
export function KeyHunt({ config, onDone }: SimProps<KeyHuntConfig>) {
  const tasks = useTasks(config.tasks.length, onDone);
  const task = config.tasks[tasks.index];
  const [found, setFound] = useState<{ task: number; keys: number[] }>({ task: 0, keys: [] });
  const [wrong, setWrong] = useState<number | null>(null);
  const { noteNames } = useStore(settingsStore);
  const low = midiOf(config.low);
  const high = midiOf(config.high);
  const keys = found.task === tasks.index ? found.keys : [];

  const onPress = useCallback(
    (midi: number) => {
      if (!task || tasks.passed) return;
      const wanted = task.find.map(midiOf);
      if (!wanted.includes(midi)) return setWrong(midi);
      setWrong(null);
      const next = [...new Set([...keys, midi])];
      setFound({ task: tasks.index, keys: next });
      if (next.length === wanted.length) tasks.pass();
    },
    [task, tasks, keys]
  );
  useNotePress(onPress);

  const marks = useMemo(() => {
    const map = new Map<number, KeyMark>(keys.map((midi) => [midi, { state: 'ok' }]));
    if (wrong !== null) map.set(wrong, { state: 'bad' });
    return map;
  }, [keys, wrong]);

  return (
    <div className="space-y-5">
      <TaskBar asks={config.tasks.map(({ ask }) => ask)} tasks={tasks} hint={wrong !== null && task ? `Đó là ${noteLabel(nameOf(wrong), noteNames, false)}. ${task.hint}` : null} />
      <SimKeys
        low={low}
        high={high}
        height={170}
        marks={marks}
        labelOf={(midi) => (tasks.done || keys.includes(midi) ? keyLabel(midi, noteNames) : null)}
        above={config.groups ? (geometry) => <Groups geometry={geometry} low={low} high={high} /> : undefined}
      />
      {task && task.find.length > 1 && (
        <p className="text-center text-sm tabular-nums text-slate-600 dark:text-slate-400">
          Đã tìm {keys.length}/{task.find.length} phím
        </p>
      )}
    </div>
  );
}

function Groups({ geometry, low, high }: { geometry: KeyGeometry; low: number; high: number }) {
  const list: { from: number; to: number; size: 2 | 3 }[] = [];
  for (let c = Math.ceil(low / 12) * 12; c < high; c += 12) {
    list.push({ from: c + 1, to: c + 3, size: 2 });
    if (c + 10 <= high) list.push({ from: c + 6, to: c + 10, size: 3 });
  }
  return (
    <div className="relative mb-1 h-9">
      {list.map(({ from, to, size }) => {
        const a = geometry.x(from);
        const b = geometry.x(to);
        if (a === null || b === null || !isBlack(from)) return null;
        const pad = geometry.unit * 0.34;
        return (
          <div
            key={from}
            className={`absolute bottom-0 border-t-3 pt-0.5 text-center text-sm font-bold ${size === 2 ? 'border-indigo-500 text-indigo-700 dark:text-indigo-300' : 'border-amber-500 text-amber-700 dark:text-amber-300'}`}
            style={{ left: a - pad, width: b - a + pad * 2 }}
          >
            {size}
          </div>
        );
      })}
    </div>
  );
}

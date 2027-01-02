import { useCallback, useState } from 'react';
import { Segmented } from '../../../src/components/layout/ui';
import { useNotePress, usePressed } from '../../lib/input';
import { midiOf, nameOf, noteLabel } from '../../lib/music';
import type { Hand as Side } from '../../lib/notation.js';
import { settingsStore, useStore } from '../../lib/storage';
import { HandKeys } from './Hand';
import { Readout, sound, TaskBar, useTasks, type SimProps } from './parts';

export interface HandSimConfig {
  hand: Side;
  /** Phím dưới ngón 1 tới 5 */
  keys: string[];
  tasks: { ask: string; fingers: number[] }[];
}

/** Chơi theo số ngón: bàn tay đặt sẵn trên năm phím */
export function HandSim({ config, onDone }: SimProps<HandSimConfig>) {
  const keys = config.keys.map(midiOf);
  const tasks = useTasks(config.tasks.length, onDone);
  const task = config.tasks[tasks.index];
  const [state, setState] = useState({ task: 0, at: 0 });
  const [hint, setHint] = useState<string | null>(null);
  const pressed = usePressed();
  const at = state.task === tasks.index ? state.at : 0;

  useNotePress(
    useCallback(
      (midi: number) => {
        if (!task || tasks.passed) return;
        const finger = task.fingers[at];
        if (midi !== keys[finger - 1]) {
          const used = keys.indexOf(midi) + 1;
          return setHint(used ? `Đó là ngón ${used}. Cần ngón ${finger}.` : `Phím này nằm ngoài thế tay. Cần ngón ${finger}.`);
        }
        setHint(null);
        setState({ task: tasks.index, at: at + 1 });
        if (at + 1 === task.fingers.length) tasks.pass();
      },
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [task, tasks, at]
    )
  );

  const low = Math.floor(Math.min(...keys) / 12) * 12;
  const finger = task?.fingers[at];
  const down = new Set(keys.flatMap((midi, i) => (pressed.has(midi) ? [i + 1] : [])));

  return (
    <div className="space-y-5">
      <TaskBar asks={config.tasks.map(({ ask }) => ask)} tasks={tasks} hint={hint} />
      {task && (
        <ol className="flex flex-wrap justify-center gap-1.5" aria-label="Thứ tự ngón">
          {task.fingers.map((number, i) => (
            <li
              key={i}
              aria-current={i === at ? 'step' : undefined}
              className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition-colors ${
                i < at ? 'bg-emerald-600 text-white' : i === at ? (config.hand === 'rh' ? 'bg-indigo-600 text-white' : 'bg-teal-600 text-white') : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {number}
            </li>
          ))}
        </ol>
      )}
      <HandKeys low={low} high={low + 16} height={170} marks={finger && !tasks.passed ? new Map([[keys[finger - 1], { hand: config.hand }]]) : undefined} hands={[{ side: config.hand, keys, down }]} />
    </div>
  );
}

const RH = [60, 62, 64, 65, 67];
const LH = [55, 53, 52, 50, 48];
type Mode = 'mirror' | 'parallel';
export interface MirrorSimConfig {
  tasks: { ask: string; mode: Mode }[];
}

/** Bấm một tay, tay kia tự đánh theo: soi gương thì cùng số ngón, song song thì cùng tên nốt */
export function MirrorSim({ config, onDone }: SimProps<MirrorSimConfig>) {
  const [mode, setMode] = useState<Mode>('mirror');
  const [used, setUsed] = useState<number[]>([]);
  const [pair, setPair] = useState<{ rh: number; lh: number } | null>(null);
  const tasks = useTasks(config.tasks.length, onDone);
  const task = config.tasks[tasks.index];
  const { noteNames } = useStore(settingsStore);
  const pressed = usePressed();

  useNotePress(
    useCallback(
      (midi: number) => {
        const right = RH.includes(midi);
        const finger = (right ? RH : LH).indexOf(midi) + 1;
        if (!finger) return;
        const other = mode === 'mirror' ? finger : 6 - finger;
        const next = right ? { rh: finger, lh: other } : { rh: other, lh: finger };
        sound(right ? LH[other - 1] : RH[other - 1], 0.6);
        setPair(next);
        if (!task || tasks.passed || task.mode !== mode) return;
        const list = [...new Set([...used, next.rh])];
        setUsed(list);
        if (list.length === 5) {
          tasks.pass();
          setUsed([]);
        }
      },
      [mode, task, tasks, used]
    )
  );
  const down = (side: 'rh' | 'lh') => (pair && (pressed.has(RH[pair.rh - 1]) || pressed.has(LH[pair.lh - 1])) ? new Set([pair[side]]) : undefined);

  return (
    <div className="space-y-5">
      <TaskBar asks={config.tasks.map(({ ask }) => ask)} tasks={tasks} info={task && task.mode !== mode ? `Chọn kiểu ${task.mode === 'mirror' ? 'Soi gương' : 'Song song'} trước.` : null} />
      <div className="text-center">
        <Segmented
          label="Kiểu phối hợp"
          value={mode}
          options={[
            { value: 'mirror', label: 'Soi gương' },
            { value: 'parallel', label: 'Song song' },
          ]}
          onChange={(value) => {
            setMode(value);
            setPair(null);
            setUsed([]);
          }}
        />
      </div>
      <Readout>
        {pair
          ? `Trái ngón ${pair.lh} (${noteLabel(nameOf(LH[pair.lh - 1]), noteNames, false)}), phải ngón ${pair.rh} (${noteLabel(nameOf(RH[pair.rh - 1]), noteNames, false)})`
          : 'Bấm một phím bất kỳ dưới các ngón'}
      </Readout>
      <HandKeys
        low={48}
        high={71}
        height={160}
        hands={[
          { side: 'lh', keys: LH, down: down('lh') },
          { side: 'rh', keys: RH, down: down('rh') },
        ]}
      />
    </div>
  );
}

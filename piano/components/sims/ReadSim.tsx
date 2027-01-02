import { useCallback, useState } from 'react';
import { useNotePress } from '../../lib/input';
import { midiOf, nameOf, noteLabel } from '../../lib/music';
import { settingsStore, useStore } from '../../lib/storage';
import type { Clef } from '../../types';
import { Score } from '../staff/Score';
import { SimKeys, TaskBar, useTasks, type SimProps } from './parts';

export interface ReadSimConfig {
  /** grand: nốt từ Đô 4 trở lên nằm ở khuông trên, thấp hơn nằm ở khuông dưới */
  clef: Clef | 'grand';
  /** Các nốt được hỏi, theo thứ tự */
  notes: string[];
  keySig?: number;
  hint: string;
}

/** Nhìn nốt, bấm phím. Đàn không ghi tên để mắt phải đọc từ khuông nhạc. */
export function ReadSim({ config, onDone }: SimProps<ReadSimConfig>) {
  const { clef, notes, keySig, hint } = config;
  const tasks = useTasks(notes.length, onDone);
  const [wrong, setWrong] = useState<number | null>(null);
  const { noteNames } = useStore(settingsStore);
  const name = notes[Math.min(tasks.index, notes.length - 1)];

  useNotePress(
    useCallback(
      (midi: number) => {
        if (tasks.done || tasks.passed) return;
        if (midi !== midiOf(name)) return setWrong(midi);
        setWrong(null);
        tasks.pass();
      },
      [name, tasks]
    )
  );

  const midis = notes.map(midiOf);
  const low = Math.floor(Math.min(...midis) / 12) * 12;
  const high = Math.max(low + 23, Math.ceil((Math.max(...midis) + 1) / 12) * 12 - 1);
  const shown = tasks.passed || tasks.done;
  const part = clef === 'treble' || (clef === 'grand' && midiOf(name) >= 60) ? 'rh' : 'lh';
  const other = part === 'rh' ? 'lh' : 'rh';
  const score = { [part]: `${name}w`, ...(clef === 'grand' ? { [other]: 'Xw' } : {}), time: '4/4', keySig };

  return (
    <div className="space-y-5">
      <TaskBar asks={notes.map((_, i) => `Nốt ${i + 1}: bấm đúng phím này`)} tasks={tasks} hint={wrong !== null ? `Bạn bấm ${noteLabel(nameOf(wrong), noteNames)}. ${hint}` : null} />
      <div className="mx-auto flex min-h-36 max-w-xs items-center">
        <Score kind="bare" size={13} score={score} states={shown ? new Map([[`${part}-0-0`, 'ok']]) : undefined} label="Nốt cần đọc" />
      </div>
      <p className="min-h-7 text-center text-lg font-semibold">{shown ? noteLabel(name, noteNames) : ''}</p>
      <SimKeys
        low={low}
        high={high}
        height={140}
        labelOf={() => null}
        marks={new Map([...(shown ? [[midiOf(name), { state: 'ok' as const }] as const] : []), ...(wrong !== null && !shown ? [[wrong, { state: 'bad' as const }] as const] : [])])}
      />
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { FIELD } from '../../../src/components/layout/ui';
import { findSchema } from '../../lib/course';
import { playProgression } from '../../lib/progression';
import { chordLabel, COMMON, numeralLabel, numeralToChord, pretty, voicing } from '../../lib/theory.js';
import { soundShape } from '../../lib/audio';
import type { Player } from '../../lib/transport';
import type { Schema, Style } from '../../types';
import { BpmControl } from '../practice/Bpm';
import { LoopGuess } from '../practice/LoopGuess';
import { ChordCard } from '../neck/ChordDiagram';
import { PlayButton, TaskBar, useTasks, type SimProps } from './parts';

/** Ô nhịp của bài dài, xếp bốn ô một hàng như bản nhạc */
export function BarGrid({ chords, numerals, active }: { chords: string[]; numerals: string[]; active: number | null }) {
  return (
    <ol className="grid grid-cols-4 gap-1.5">
      {chords.map((chord, i) => (
        <li key={i}>
          <button
            type="button"
            onClick={() => soundShape(voicing(chord))}
            className={`flex min-h-14 w-full flex-col items-center justify-center rounded-lg border-2 transition ${
              active === i ? 'border-indigo-600 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-500/15' : 'border-slate-200 hover:border-indigo-400 dark:border-slate-700 dark:hover:border-indigo-400'
            }`}
          >
            <span className="text-xs text-slate-600 dark:text-slate-400">{numeralLabel(numerals[i])}</span>
            <span className="font-bold">{chordLabel(chord)}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

/** Một vòng hợp âm: đổi giọng, nghe, và nhìn hợp âm nào đang vang */
export function LoopCard({ schema, onHeard }: { schema: Schema; onHeard?: () => void }) {
  const [key, setKey] = useState(schema.key);
  const [bpm, setBpm] = useState(schema.style === 'swing' ? 120 : 96);
  const [at, setAt] = useState<number | null>(null);
  const transport = useRef<Player | null>(null);
  useEffect(() => () => transport.current?.stop(), []);
  const chords = schema.numerals.map((numeral) => numeralToChord(numeral, key));
  const play = (nextKey = key) => {
    transport.current = playProgression({
      chords: schema.numerals.map((numeral) => numeralToChord(numeral, nextKey)),
      bpm,
      style: schema.style,
      onBar: (i, round) => {
        setAt(i);
        if (round > 0 || i === schema.numerals.length - 1) onHeard?.();
      },
      onStop: () => setAt(null),
    });
    setAt(-1);
  };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <PlayButton playing={at !== null} onPlay={() => play()} onStop={() => transport.current?.stop()} />
        <label className="inline-flex items-center gap-2 text-sm font-medium">
          Giọng
          <select
            value={key}
            onChange={(event) => {
              setKey(event.target.value);
              if (at !== null) play(event.target.value);
            }}
            className={FIELD}
          >
            {COMMON.map((name) => (
              <option key={name} value={name}>
                {pretty(name)}
              </option>
            ))}
          </select>
        </label>
        <BpmControl
          bpm={bpm}
          onChange={(next) => {
            setBpm(next);
            transport.current?.setBpm(next);
          }}
        />
      </div>
      <div className="mt-4">
        {schema.numerals.length > 6 ? (
          <BarGrid chords={chords} numerals={schema.numerals} active={at} />
        ) : (
          <ol className={`grid gap-2 sm:flex sm:flex-wrap sm:justify-center ${chords.length % 3 === 1 || chords.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
            {chords.map((chord, i) => (
              <li key={i} className="sm:w-28">
                <ChordCard chord={chord} numeral={numeralLabel(schema.numerals[i])} active={at === i} />
              </li>
            ))}
          </ol>
        )}
      </div>
      <p className="mt-3 text-slate-700 dark:text-slate-300">{schema.note}</p>
      {schema.songs && <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Nghe trong: {schema.songs}</p>}
    </div>
  );
}

/** Nghe lần lượt vài vòng hợp âm rồi so với nhau */
export function LoopListen({ config: { schemas: ids }, onDone }: SimProps<{ schemas: string[] }>) {
  const [at, setAt] = useState(0);
  const [heard, setHeard] = useState<string[]>([]);
  const list = ids.map(findSchema);
  const schema = list[at];
  useEffect(() => {
    if (heard.length === ids.length) onDone();
  }, [heard, ids, onDone]);
  return (
    <div className="space-y-5">
      {list.length > 1 && (
        <div role="tablist" aria-label="Các vòng hợp âm" className="flex flex-wrap gap-2">
          {list.map((item, i) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={i === at}
              onClick={() => setAt(i)}
              className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition ${i === at ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700'}`}
            >
              {heard.includes(item.id) && <Check className="h-4 w-4" aria-label="Đã nghe" />}
              {item.name}
            </button>
          ))}
        </div>
      )}
      <LoopCard key={schema.id} schema={schema} onHeard={() => setHeard((prev) => (prev.includes(schema.id) ? prev : [...prev, schema.id]))} />
    </div>
  );
}

export function LoopEar({ config: { schemas: ids, need }, onDone }: SimProps<{ schemas: string[]; need: number }>) {
  const right = useRef(0);
  return (
    <LoopGuess
      options={ids.map(findSchema)}
      onRight={() => {
        right.current += 1;
        if (right.current >= need) onDone();
      }}
    />
  );
}

interface OrderConfig {
  key: string;
  palette: string[];
  style?: Style;
  bpm?: number;
  tasks: { ask: string; target: string[]; /** Ô đã điền sẵn */ given?: number[]; hint: string }[];
}

/** Xếp hợp âm vào từng ô nhịp; đủ ô thì tự phát và chấm */
export function OrderChords({ config: { key, palette, style, bpm = 104, tasks }, onDone }: SimProps<OrderConfig>) {
  const run = useTasks(tasks.length, onDone);
  const task = tasks[Math.min(run.index, tasks.length - 1)];
  const blank = (item = task) => item.target.map((numeral, i) => (item.given?.includes(i) ? numeral : null));
  const [slots, setSlots] = useState<(string | null)[]>(() => blank());
  const [at, setAt] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const transport = useRef<Player | null>(null);
  useEffect(() => () => transport.current?.stop(), []);
  useEffect(() => {
    if (run.done) return;
    setSlots(blank());
    setChecked(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run.index]);

  const play = (numerals: string[], onEnd?: () => void) => {
    transport.current = playProgression({ chords: numerals.map((numeral) => numeralToChord(numeral, key)), bpm, style, times: 1, onBar: setAt, onEnd, onStop: () => setAt(null) });
  };
  const put = (numeral: string) => {
    const hole = slots.indexOf(null);
    if (hole < 0 || run.passed || run.done) return;
    const next = slots.map((slot, i) => (i === hole ? numeral : slot));
    setSlots(next);
    if (next.includes(null)) {
      transport.current?.stop();
      soundShape(voicing(numeralToChord(numeral, key)));
      return;
    }
    setChecked(true);
    const ok = next.every((slot, i) => slot === task.target[i]);
    play(next as string[], ok ? () => run.pass(700) : undefined);
  };
  const clear = (i: number) => {
    if (task.given?.includes(i) || run.passed || run.done || slots[i] === null) return;
    setChecked(false);
    setSlots(slots.map((slot, k) => (k === i ? null : slot)));
  };
  const long = task.target.length > 6;
  const ok = checked && slots.every((slot, i) => slot === task.target[i]);

  return (
    <div className="space-y-5">
      <TaskBar asks={tasks.map(({ ask }) => ask)} tasks={run} hint={checked && !ok ? `${task.hint} Bấm vào ô đỏ để bỏ ra.` : null} info={ok ? 'Đúng thứ tự, nghe hết vòng nhé.' : `Giọng ${pretty(key)}. Bấm hợp âm bên dưới để điền vào ô trống.`} />
      <ol className={`grid gap-2 ${long ? 'grid-cols-4' : ''}`} style={long ? undefined : { gridTemplateColumns: `repeat(${task.target.length}, minmax(0, 7rem))`, justifyContent: 'center' }}>
        {slots.map((slot, i) => {
          const wrong = checked && slot !== task.target[i];
          const fixed = task.given?.includes(i);
          return (
            <li key={i}>
              <button
                type="button"
                onClick={() => clear(i)}
                aria-label={`Ô ${i + 1}: ${slot ? chordLabel(numeralToChord(slot, key)) : 'trống'}${wrong ? ', chưa đúng' : ''}`}
                className={`flex w-full flex-col items-center justify-center rounded-xl border-2 transition ${long ? 'min-h-14' : 'min-h-20'} ${
                  at === i
                    ? 'border-indigo-600 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-500/15'
                    : wrong
                      ? 'border-rose-600 bg-rose-50 dark:bg-rose-500/15'
                      : slot
                        ? `border-slate-300 dark:border-slate-600 ${fixed ? 'bg-slate-100 dark:bg-slate-800' : ''}`
                        : 'border-dashed border-slate-400 dark:border-slate-500'
                }`}
              >
                {slot && (
                  <>
                    <span className="text-xs text-slate-600 sm:text-sm dark:text-slate-400">{numeralLabel(slot)}</span>
                    <span className="font-bold sm:text-lg">{chordLabel(numeralToChord(slot, key))}</span>
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap justify-center gap-2.5">
        {palette.map((numeral) => (
          <button
            key={numeral}
            type="button"
            onClick={() => put(numeral)}
            className="flex min-h-14 min-w-18 flex-col items-center justify-center rounded-xl bg-indigo-600 px-3 text-white transition hover:bg-indigo-700"
          >
            <span className="text-sm">{numeralLabel(numeral)}</span>
            <span className="text-lg leading-tight font-bold">{chordLabel(numeralToChord(numeral, key))}</span>
          </button>
        ))}
      </div>
      <div className="flex justify-center">
        <PlayButton playing={at !== null} label="Nghe các ô đã điền" onPlay={() => slots.some(Boolean) && play(slots.filter((slot): slot is string => slot !== null))} onStop={() => transport.current?.stop()} />
      </div>
    </div>
  );
}

import { useState } from 'react';
import { soundShape } from '../../lib/audio';
import { chordLabel, DIATONIC, DIATONIC7, numeralLabel, numeralToChord, parseChord, pretty, SCALES, spell, voicing } from '../../lib/theory.js';
import { CHIP, toneOf } from '../neck/tones';
import { Readout, TaskBar, useTasks, type SimProps } from './parts';

interface KeyChordsConfig {
  key: string;
  seventh?: boolean;
  /** pick: các bậc được chấp nhận, đếm từ 0 */
  tasks: { ask: string; pick: number[]; hint: string }[];
}

/** Bấm một bậc của gam, lấy cách một nốt thành hợp âm của bậc đó */
export function KeyChords({ config: { key, seventh, tasks }, onDone }: SimProps<KeyChordsConfig>) {
  const [at, setAt] = useState<number | null>(null);
  const [seen, setSeen] = useState<number[]>([]);
  const [wrong, setWrong] = useState(false);
  const run = useTasks(tasks.length, onDone);
  const task = tasks[run.index];
  const numerals = seventh ? DIATONIC7 : DIATONIC;
  const chords = numerals.map((numeral) => numeralToChord(numeral, key));
  const scale = SCALES.major.degrees.map((degree) => spell(key, degree));
  const size = seventh ? 4 : 3;

  const pick = (index: number) => {
    setAt(index);
    setSeen((prev) => (prev.includes(index) ? prev : [...prev, index]));
    soundShape(voicing(chords[index]));
    if (!task || run.passed) return;
    const ok = task.pick.includes(index);
    setWrong(!ok);
    if (ok) run.pass();
  };
  const chord = at === null ? null : parseChord(chords[at]);

  return (
    <div className="space-y-5">
      <TaskBar asks={tasks.map(({ ask }) => ask)} tasks={run} hint={wrong ? task?.hint : null} info="Bấm vào nốt gốc ở nửa trái." />
      <div className="overflow-x-auto pb-1">
        <div className="mx-auto flex w-max gap-1.5">
          {Array.from({ length: 14 }, (_, i) => {
            const offset = at === null ? -1 : i - at;
            const inChord = offset >= 0 && offset % 2 === 0 && offset / 2 < size;
            const tone = inChord ? CHIP[toneOf(chord!.degrees[offset / 2])] : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
            return (
              <button
                key={i}
                type="button"
                disabled={i > 6}
                aria-label={i > 6 ? undefined : `Dựng hợp âm từ bậc ${i + 1}, nốt ${pretty(scale[i])}`}
                onClick={() => pick(i)}
                className={`flex h-20 w-11 flex-col items-center justify-center rounded-xl transition ${tone} ${i > 6 ? 'opacity-90' : 'hover:ring-2 hover:ring-indigo-400'} ${i === 7 ? 'ml-2' : ''}`}
              >
                <span className="text-xs">{(i % 7) + 1}</span>
                <span className="text-lg font-bold">{pretty(scale[i % 7])}</span>
                {inChord && <span className="text-xs font-semibold">{pretty(chord!.degrees[offset / 2])}</span>}
              </button>
            );
          })}
        </div>
      </div>
      <Readout>{at === null ? '' : `${numeralLabel(numerals[at])} là ${chordLabel(chords[at])}: ${chord!.notes.map(pretty).join(' – ')}`}</Readout>
      <ul className="flex flex-wrap justify-center gap-2" aria-label="Các hợp âm đã dựng">
        {numerals.map((numeral, i) => (
          <li key={numeral} className={`min-w-16 rounded-xl border px-3 py-1.5 text-center ${i === at ? 'border-indigo-600 dark:border-indigo-400' : 'border-slate-200 dark:border-slate-700'}`}>
            <span className="block text-sm text-slate-600 dark:text-slate-400">{numeralLabel(numeral)}</span>
            <span className="block font-bold">{seen.includes(i) ? chordLabel(chords[i]) : '?'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

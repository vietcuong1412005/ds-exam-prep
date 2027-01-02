import { useEffect, useRef, useState } from 'react';
import { Segmented } from '../../../src/components/layout/ui';
import { soundShape } from '../../lib/audio';
import { chordLabel, parseChord, pretty, QUALITIES, spell, voicing, type Degree } from '../../lib/theory.js';
import { ChordDiagram } from '../neck/ChordDiagram';
import { DegreeChip, TaskBar, useTasks, type SimProps } from './parts';

interface ChordLabConfig {
  root: string;
  /** Các tầng được chỉnh */
  parts: ('3' | '5' | '7' | '9')[];
  /** Có bậc 2 và 4 để dựng hợp âm sus */
  sus?: boolean;
  tasks: { ask: string; target: string; hint: string }[];
}
interface Stack {
  third: Degree;
  fifth: Degree;
  seventh: Degree | '';
  upper: Degree[];
}

const label = (degree: Degree) => pretty(degree);

/** Có bậc 7 thì 13 kéo theo 9 và 11, đúng như quy ước ghi hợp âm */
function degreesOf({ third, fifth, seventh, upper }: Stack): Degree[] {
  const full = new Set(upper);
  if (seventh === 'b7' || seventh === '7') {
    if (full.has('13')) full.add('11');
    if (full.has('11')) full.add('9');
  }
  return ['1', third, fifth, ...(seventh ? [seventh] : []), ...['9', '11', '13'].filter((degree) => full.has(degree))];
}
const qualityOf = (degrees: Degree[]) => Object.keys(QUALITIES).find((id) => QUALITIES[id].degrees.join() === degrees.join()) ?? null;

/** Xếp từng tầng bậc để ra hợp âm, ký hiệu đổi theo ngay */
export function ChordLab({ config: { root, parts, sus, tasks }, onDone }: SimProps<ChordLabConfig>) {
  const [stack, setStack] = useState<Stack>({ third: '3', fifth: '5', seventh: '', upper: [] });
  const [touched, setTouched] = useState(false);
  const run = useTasks(tasks.length, onDone);
  const task = tasks[run.index];
  const degrees = degreesOf(stack);
  const quality = qualityOf(degrees);
  const symbol = quality === null ? null : root + quality;
  const target = task && parseChord(task.target).quality;
  const passRef = useRef(run.pass);
  passRef.current = run.pass;

  useEffect(() => {
    if (!touched) return;
    if (symbol) soundShape(voicing(symbol));
    if (target !== undefined && quality === target) passRef.current(1500);
    // Chỉ chấm khi người học vừa đổi một tầng
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stack]);

  const change = (patch: Partial<Stack>) => {
    if (run.passed) return;
    setTouched(true);
    setStack((prev) => ({ ...prev, ...patch }));
  };
  const thirds = sus ? ['2', 'b3', '3', '4'] : ['b3', '3'];

  return (
    <div className="space-y-5">
      <TaskBar asks={tasks.map(({ ask }) => ask)} tasks={run} info={touched ? task?.hint : 'Đổi từng tầng bên dưới, nghe và nhìn tên hợp âm đổi theo.'} />
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
        <div className="w-44 text-center">
          <p className="text-4xl font-bold" aria-live="polite">
            {symbol ? chordLabel(symbol) : '?'}
          </p>
          <p className="mt-1 text-slate-600 dark:text-slate-400">{quality === null ? 'Chưa có tên thông dụng' : `hợp âm ${QUALITIES[quality].name}`}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {degrees.map((degree) => (
            <DegreeChip key={degree} degree={degree} note={spell(root, degree)} />
          ))}
        </div>
        <div className="h-28 w-24">{symbol && <ChordDiagram chord={symbol} className="h-28 w-24" />}</div>
      </div>
      <div className="mx-auto max-w-xl space-y-3">
        {parts.includes('3') && (
          <Layer name="Bậc 3">
            <Segmented label="Bậc 3" value={stack.third} options={thirds.map((value) => ({ value, label: value === '2' || value === '4' ? `sus${value}` : label(value) }))} onChange={(third) => change({ third })} className="w-full" />
          </Layer>
        )}
        {parts.includes('5') && (
          <Layer name="Bậc 5">
            <Segmented label="Bậc 5" value={stack.fifth} options={['b5', '5', '#5'].map((value) => ({ value, label: label(value) }))} onChange={(fifth) => change({ fifth })} className="w-full" />
          </Layer>
        )}
        {parts.includes('7') && (
          <Layer name="Tầng 7">
            <Segmented label="Tầng 7" value={stack.seventh} options={['', '6', 'bb7', 'b7', '7'].map((value) => ({ value, label: value ? label(value) : 'không' }))} onChange={(seventh) => change({ seventh })} className="w-full" />
          </Layer>
        )}
        {parts.includes('9') && (
          <Layer name="Tầng trên">
            <div className="flex gap-2">
              {['9', '11', '13'].map((degree) => {
                const on = degrees.includes(degree);
                return (
                  <button
                    key={degree}
                    type="button"
                    aria-pressed={on}
                    onClick={() => change({ upper: on ? stack.upper.filter((item) => item !== degree) : [...stack.upper, degree] })}
                    className={`min-h-10 flex-1 rounded-xl border text-sm font-semibold transition ${on ? 'border-transparent bg-brand-tint text-brand-tint-ink' : 'border-slate-200 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800'}`}
                  >
                    {degree}
                  </button>
                );
              })}
            </div>
          </Layer>
        )}
      </div>
    </div>
  );
}

function Layer({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="grid items-center gap-x-3 gap-y-1 sm:grid-cols-[5.5rem_1fr]">
      <span className="text-sm font-medium">{name}</span>
      {children}
    </div>
  );
}

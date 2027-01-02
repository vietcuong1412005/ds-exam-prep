import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Volume2, X } from 'lucide-react';
import { BUTTON, BUTTON_PRIMARY } from '../../../src/components/layout/ui';
import { silence } from '../../lib/audio';
import { chordOf, makeTask, playTask, type Direction, type EarItem, type EarTask } from '../../lib/ear';
import { countEar, earStore } from '../../lib/storage';
import { chordLabel, COMMON, midiAt, pretty } from '../../lib/theory.js';
import { stopAll } from '../../lib/transport';
import { ChordDiagram } from '../neck/ChordDiagram';
import { Fretboard, type Dot } from '../neck/Fretboard';

interface EarQuizProps {
  items: EarItem[];
  direction?: Direction;
  onRight?: () => void;
}

/** Nghe rồi đoán quãng hoặc hợp âm. Đổi danh sách âm thì đặt key mới để bắt đầu lại. */
export function EarQuiz({ items, direction = 'up', onRight }: EarQuizProps) {
  const [task, setTask] = useState<EarTask>(() => makeTask(items, earStore.get()));
  const [started, setStarted] = useState(false);
  const [picked, setPicked] = useState<EarItem | null>(null);
  const [score, setScore] = useState({ ok: 0, total: 0 });
  const nextButton = useRef<HTMLButtonElement>(null);

  useEffect(() => silence, []);
  useEffect(() => {
    if (picked) nextButton.current?.focus({ preventScroll: true });
  }, [picked]);

  const play = (target = task) => {
    stopAll();
    silence();
    playTask(target, direction);
    setStarted(true);
  };
  const pick = (item: EarItem) => {
    if (picked || !started) return;
    const ok = item === task.item;
    setPicked(item);
    setScore(({ ok: right, total }) => ({ ok: right + (ok ? 1 : 0), total: total + 1 }));
    countEar(task.item.id, ok);
    if (ok) onRight?.();
  };
  const next = () => {
    const fresh = makeTask(items, earStore.get(), task);
    setTask(fresh);
    setPicked(null);
    play(fresh);
  };

  const right = picked === task.item;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button type="button" className={`${started ? BUTTON : BUTTON_PRIMARY} min-h-12 min-w-36 text-base`} onClick={() => play()}>
          <Volume2 className="h-5 w-5" aria-hidden />
          {started ? 'Nghe lại' : 'Nghe'}
        </button>
        {score.total > 0 && (
          <span className="font-semibold tabular-nums">
            Đúng {score.ok}/{score.total}
          </span>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {items.map((item) => {
          const answer = picked && item === task.item;
          const wrong = picked === item && !right;
          return (
            <button
              key={item.id}
              type="button"
              disabled={!started || picked !== null}
              onClick={() => pick(item)}
              className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 py-2 font-medium transition ${
                answer
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-500/15'
                  : wrong
                    ? 'border-rose-600 bg-rose-50 dark:bg-rose-500/15'
                    : `border-slate-200 dark:border-slate-700 ${picked || !started ? 'text-slate-500 dark:text-slate-400' : 'hover:border-indigo-400 hover:bg-indigo-50/60 dark:hover:bg-indigo-500/10'}`
              }`}
            >
              {item.label}
              {answer && <Check className="h-5 w-5 text-emerald-700 dark:text-emerald-400" aria-label="Đáp án đúng" />}
              {wrong && <X className="h-5 w-5 text-rose-700 dark:text-rose-400" aria-label="Bạn chọn sai" />}
            </button>
          );
        })}
      </div>

      <div className="mt-4 min-h-44" aria-live="polite">
        {picked ? (
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            <div className="min-w-0 flex-1 basis-80">{task.item.semis ? <IntervalOnNeck task={task} /> : <ChordDiagram chord={chordOf(task)} className="mx-auto h-36" />}</div>
            <div className="flex flex-col items-start gap-3">
              <p className="text-lg font-semibold">
                {right ? 'Đúng rồi.' : 'Chưa đúng.'} {task.item.label}
                {task.item.quality !== undefined && `: ${chordLabel(chordOf(task))}`}
              </p>
              <div className="flex flex-wrap gap-2.5">
                {!right && (
                  <button
                    type="button"
                    className={BUTTON}
                    onClick={() => {
                      silence();
                      playTask({ ...task, item: picked }, direction);
                      playTask(task, direction, 4.2);
                    }}
                  >
                    So hai âm
                  </button>
                )}
                <button ref={nextButton} type="button" className={BUTTON_PRIMARY} onClick={next}>
                  Câu tiếp
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <p className="pt-2 text-center text-slate-600 dark:text-slate-400">{started ? 'Chọn tên âm bạn vừa nghe.' : 'Bấm Nghe để bắt đầu.'}</p>
        )}
      </div>
    </div>
  );
}

/** Quãng vừa nghe nằm ở đâu trên đàn */
function IntervalOnNeck({ task: { item, root } }: { task: EarTask }) {
  const place = (midi: number, around: number) =>
    [1, 2, 3, 4, 5, 6]
      .map((string) => ({ string, fret: midi - midiAt(string, 0) }))
      .filter(({ fret }) => fret >= 0 && fret <= 12)
      .sort((a, b) => Math.abs(a.fret - around) - Math.abs(b.fret - around))[0];
  const low = place(root, 4);
  const high = place(root + item.semis!, low.fret);
  const name = (midi: number) => pretty(COMMON[midi % 12]);
  const dots: Dot[] = [
    { ...low, label: name(root), tone: 'root' },
    { ...high, label: name(root + item.semis!), tone: 'third' },
  ];
  const from = Math.max(0, Math.min(low.fret, high.fret) - 2);
  return <Fretboard dots={dots} from={from} to={from + 7} label={`${item.label} trên cần đàn`} />;
}

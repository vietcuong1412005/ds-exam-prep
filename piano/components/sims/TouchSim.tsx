import { useCallback, useEffect, useRef, useState } from 'react';
import { useNotePress, usePressed } from '../../lib/input';
import { midiOf } from '../../lib/music';
import { SimKeys, TaskBar, useTasks, type SimProps } from './parts';

type Touch = 'legato' | 'staccato';
export interface TouchSimConfig {
  /** Các phím bấm lần lượt */
  notes: string[];
  tasks: { ask: string; touch: Touch }[];
}
interface Stroke {
  midi: number;
  on: number;
  off: number | null;
}

/** Hở quá mức này thì tai nghe ra khoảng đứt */
const GAP = 70;
const OVERLAP = 350;
const SHORT = 230;

/** Mỗi lần bấm là một vệt màu: vệt chạm nhau là liền tiếng, vệt ngắn và hở là nảy */
export function TouchSim({ config, onDone }: SimProps<TouchSimConfig>) {
  const notes = config.notes.map(midiOf);
  const tasks = useTasks(config.tasks.length, onDone);
  const task = config.tasks[Math.min(tasks.index, config.tasks.length - 1)];
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [hint, setHint] = useState<string | null>(null);
  const pressed = usePressed();
  const latest = useRef<Stroke[]>([]);
  const update = (next: Stroke[]) => {
    latest.current = next;
    setStrokes(next);
  };

  useEffect(() => update([]), [tasks.index]);

  // Nhả phím: chốt độ dài của vệt
  useEffect(() => {
    const now = performance.now();
    if (latest.current.some((stroke) => stroke.off === null && !pressed.has(stroke.midi))) update(latest.current.map((stroke) => (stroke.off === null && !pressed.has(stroke.midi) ? { ...stroke, off: now } : stroke)));
  }, [pressed]);

  useNotePress(
    useCallback(
      (midi: number, timeStamp: number) => {
        if (tasks.done || tasks.passed) return;
        const list = latest.current;
        const fresh = list.length === notes.length || midi === notes[0];
        if (fresh ? midi !== notes[0] : midi !== notes[list.length]) return;
        update([...(fresh ? [] : list), { midi, on: timeStamp, off: null }]);
        setHint(null);
      },
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [tasks, config]
    )
  );

  // Đủ năm nốt và đã nhả hết thì chấm
  const complete = strokes.length === notes.length && strokes.every((stroke) => stroke.off !== null);
  useEffect(() => {
    if (!complete || tasks.passed || tasks.done) return;
    const gaps = strokes.slice(1).map((stroke, i) => stroke.on - strokes[i].off!);
    if (task.touch === 'legato') {
      const broken = gaps.findIndex((gap) => gap > GAP);
      const muddy = gaps.findIndex((gap) => gap < -OVERLAP);
      if (broken >= 0) return setHint(`Bị hở giữa nốt ${broken + 1} và ${broken + 2}. Bấm nốt sau rồi mới nhấc nốt trước.`);
      if (muddy >= 0) return setHint(`Nốt ${muddy + 1} giữ quá lâu, hai tiếng chồng lên nhau.`);
    } else {
      const long = strokes.findIndex((stroke) => stroke.off! - stroke.on > SHORT);
      if (long >= 0) return setHint(`Nốt ${long + 1} còn dài. Chạm rồi nhấc ngay như chạm vật nóng.`);
      if (gaps.some((gap) => gap < GAP)) return setHint('Các nốt còn dính nhau, chừa khoảng hở sau mỗi nốt.');
    }
    tasks.pass();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complete]);

  const low = Math.floor(Math.min(...notes) / 12) * 12;
  return (
    <div className="space-y-5">
      <TaskBar asks={config.tasks.map(({ ask }) => ask)} tasks={tasks} hint={hint} />
      <Roll strokes={strokes} notes={notes} touch={task.touch} />
      <SimKeys low={low} high={low + 16} height={150} marks={tasks.done || tasks.passed ? undefined : new Map([[notes[strokes.length % notes.length], {}]])} />
      <p className="text-center text-sm text-slate-600 dark:text-slate-400">Dùng chuột: muốn liền tiếng thì giữ chuột rồi kéo qua các phím. Chạm màn hình thì dùng hai ngón nối nhau.</p>
    </div>
  );
}

/** Vệt dài theo thời gian giữ phím; chưa bấm thì hiện mẫu cần đạt */
function Roll({ strokes, notes, touch }: { strokes: Stroke[]; notes: number[]; touch: Touch }) {
  const box = useRef<SVGSVGElement>(null);
  const [now, setNow] = useState(() => performance.now());
  const holding = strokes.some((stroke) => stroke.off === null);
  useEffect(() => {
    if (!holding) return;
    let frame = requestAnimationFrame(function draw() {
      setNow(performance.now());
      frame = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(frame);
  }, [holding]);

  const start = strokes[0]?.on ?? 0;
  const end = strokes.length ? Math.max(...strokes.map((stroke) => stroke.off ?? now)) : 0;
  const span = Math.max(2600, end - start);
  const row = (midi: number) => 112 - notes.indexOf(midi) * 24;
  const shapes = strokes.length
    ? strokes.map((stroke) => ({ x: ((stroke.on - start) / span) * 560, width: Math.max(4, (((stroke.off ?? now) - stroke.on) / span) * 560), y: row(stroke.midi), ghost: false }))
    : notes.map((midi, i) => ({ x: i * 112, width: touch === 'legato' ? 116 : 34, y: row(midi), ghost: true }));

  return (
    <svg ref={box} viewBox="-10 0 580 140" role="img" aria-label="Vệt giữ phím theo thời gian" className="mx-auto block w-full max-w-3xl rounded-xl bg-slate-100 dark:bg-slate-800/70">
      {shapes.map(({ x, width, y, ghost }, i) => (
        <rect key={i} x={x} y={y} width={width} height={18} rx={5} className={ghost ? 'fill-none stroke-slate-400 dark:stroke-slate-500' : i % 2 ? 'fill-amber-500' : 'fill-indigo-600'} strokeWidth={1.5} strokeDasharray={ghost ? '5 4' : undefined} />
      ))}
    </svg>
  );
}

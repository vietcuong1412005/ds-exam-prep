import { useCallback, useRef, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { BUTTON, Segmented } from '../../../src/components/layout/ui';
import { GLYPHS } from '../../lib/glyphs';
import { useNotePress } from '../../lib/input';
import { isBlack, midiOf, nameOf, noteLabel } from '../../lib/music';
import { parsePitch } from '../../lib/notation.js';
import { settingsStore, useStore } from '../../lib/storage';
import type { Clef } from '../../types';
import { Readout, SimKeys, sound, TaskBar, useTasks, type SimProps } from './parts';

export interface StaffSimConfig {
  clef: Clef | 'grand';
  low: string;
  high: string;
  start: string;
  /** Nốt đứng yên ở trước, để đo khoảng cách tới nốt đang kéo */
  from?: string;
  /** Các nốt mốc được ghi tên sẵn trên khuông */
  anchors?: string[];
  /** Giấu tên nốt cho tới khi thả tay */
  hideName?: boolean;
  accidentals?: boolean;
  /** note: kéo tới nốt này. interval: tạo quãng này so với nốt đứng yên */
  tasks: { ask: string; note?: string; interval?: number }[];
}

const LETTERS = 'CDEFGAB';
const stepOf = (name: string) => parsePitch(name).step;
const nameOfStep = (step: number) => `${LETTERS[step % 7]}${Math.floor(step / 7)}`;
/** Bậc của dòng kẻ dưới cùng */
const BOTTOM: Record<Clef, number> = { treble: stepOf('E4'), bass: stepOf('G2') };
const SPACE = 15;
const WIDTH = 420;
const MOVE = ['', 'Lặp lại, cùng một phím', 'Bước liền, ngón kế tiếp', 'Nhảy cách một bậc', 'Nhảy cách hai bậc', 'Nhảy cách ba bậc', 'Nhảy cách bốn bậc', 'Nhảy cách năm bậc', 'Một quãng tám'];

/** Kéo nốt trên khuông, phím tương ứng sáng lên. Khuông kép vẽ sát nhau để thấy Đô giữa nằm đúng ở giữa. */
export function StaffSim({ config, onDone }: SimProps<StaffSimConfig>) {
  const { clef, from, anchors = [], hideName = false, accidentals = false } = config;
  const [low, high] = [stepOf(config.low), stepOf(config.high)];
  const [step, setStep] = useState(stepOf(config.start));
  const [acc, setAcc] = useState<-1 | 0 | 1>(0);
  const [hint, setHint] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const tasks = useTasks(config.tasks.length, onDone);
  const task = config.tasks[tasks.index];
  const svg = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const latest = useRef(step);
  const { noteNames } = useStore(settingsStore);

  const midiAt = (at: number, sign = acc) => midiOf(nameOfStep(at)) + (accidentals ? sign : 0);
  const midi = midiAt(step);
  const label = `${noteLabel(nameOfStep(step), noteNames, false)}${accidentals && acc ? (noteNames === 'letter' ? (acc > 0 ? '♯' : '♭') : acc > 0 ? ' thăng' : ' giáng') : ''}${noteNames === 'letter' ? '' : ' '}${Math.floor(step / 7)}`;
  const shown = !hideName || revealed || tasks.done;

  const top = clef === 'bass' ? BOTTOM.bass + 8 : BOTTOM.treble + 8;
  const y = (at: number) => ((top - at) * SPACE) / 2;
  const highest = Math.min(y(high) - SPACE * 1.4, -SPACE * 1.9);
  const lowest = Math.max(y(low) + SPACE * 1.4, y(clef === 'treble' ? BOTTOM.treble : BOTTOM.bass) + SPACE * 1.9);
  const staves: Clef[] = clef === 'grand' ? ['treble', 'bass'] : [clef];
  const noteX = from ? WIDTH * 0.62 : WIDTH * 0.52;

  const move = (next: number, play = true) => {
    const at = Math.min(high, Math.max(low, next));
    if (at === latest.current) return;
    latest.current = at;
    setStep(at);
    setRevealed(false);
    setHint(null);
    if (play) sound(midiAt(at));
  };

  /** Chỉ chấm khi thả tay, để kéo ngang qua nốt đúng chưa tính */
  const judge = useCallback(
    (at: number, sign: number) => {
      setRevealed(true);
      if (!task || tasks.passed) return;
      const interval = from ? Math.abs(at - stepOf(from)) + 1 : 0;
      const ok = task.interval ? interval === task.interval : task.note ? midiOf(nameOfStep(at)) + sign === midiOf(task.note) && (sign === 0 || stepOf(task.note) === at) : false;
      if (ok) return tasks.pass();
      if (task.interval) return setHint(`Đây là quãng ${interval}. Đếm cả nốt đầu lẫn nốt cuối.`);
      const gap = stepOf(task.note!) - at;
      setHint(gap === 0 ? 'Đúng chỗ trên khuông, còn dấu hóa thì chưa.' : `Đây là ${noteLabel(nameOfStep(at), noteNames)}. ${gap > 0 ? 'Lên' : 'Xuống'} ${Math.abs(gap)} bậc nữa.`);
    },
    [task, tasks, from, noteNames]
  );

  const at = (clientY: number) => {
    const box = svg.current!.getBoundingClientRect();
    const scale = (lowest - highest) / box.height;
    return Math.round(top - (((clientY - box.top) * scale + highest) * 2) / SPACE);
  };

  useNotePress(
    useCallback(
      (pressed: number) => {
        const black = isBlack(pressed);
        if (black && !accidentals) return;
        const sign = black ? (acc === -1 ? -1 : 1) : 0;
        const next = stepOf(nameOf(black ? pressed - sign : pressed));
        if (next < low || next > high) return;
        latest.current = next;
        setStep(next);
        setAcc(sign);
        judge(next, sign);
      },
      [accidentals, acc, low, high, judge]
    )
  );

  const change = (sign: '-1' | '0' | '1') => {
    const value = Number(sign) as -1 | 0 | 1;
    setAcc(value);
    sound(midiAt(step, value));
    judge(step, value);
  };
  const interval = from ? Math.abs(step - stepOf(from)) + 1 : 0;
  const lowKey = Math.floor(midiOf(config.low) / 12) * 12;
  const highKey = Math.max(lowKey + 23, Math.ceil((midiOf(config.high) + 1) / 12) * 12 - 1);

  return (
    <div className="space-y-4">
      <TaskBar asks={config.tasks.map(({ ask }) => ask)} tasks={tasks} hint={hint} />
      <div className="mx-auto flex max-w-lg items-center gap-3">
        <svg
          ref={svg}
          viewBox={`0 ${highest} ${WIDTH} ${lowest - highest}`}
          role="img"
          aria-label={`Khuông nhạc, nốt ${shown ? label : 'chưa đặt tên'}`}
          className="min-w-0 flex-1 cursor-ns-resize touch-none text-slate-900 select-none dark:text-slate-100"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            dragging.current = true;
            const next = at(event.clientY);
            if (next === latest.current) sound(midi);
            move(next);
          }}
          onPointerMove={(event) => dragging.current && move(at(event.clientY))}
          onPointerUp={() => {
            if (dragging.current) judge(latest.current, accidentals ? acc : 0);
            dragging.current = false;
          }}
          onPointerCancel={() => (dragging.current = false)}
        >
          {staves.map((staff) => (
            <g key={staff} stroke="currentColor" strokeWidth={1.3}>
              {[0, 2, 4, 6, 8].map((line) => (
                <line key={line} x1={8} x2={WIDTH - 8} y1={y(BOTTOM[staff] + line)} y2={y(BOTTOM[staff] + line)} />
              ))}
              <path stroke="none" fill="currentColor" d={GLYPHS[staff === 'treble' ? 'gClef' : 'fClef'].d} transform={`translate(18 ${y(staff === 'treble' ? stepOf('G4') : stepOf('F3'))}) scale(${SPACE})`} />
            </g>
          ))}
          {anchors.map((name) => (
            <g key={name} className="text-amber-700 dark:text-amber-400">
              <Ledger step={stepOf(name)} clef={clef} x={WIDTH - 62} y={y} />
              <ellipse cx={WIDTH - 62} cy={y(stepOf(name))} rx={SPACE * 0.56} ry={SPACE * 0.42} fill="currentColor" />
              <text x={WIDTH - 46} y={y(stepOf(name)) + 5} fontSize={14} fontWeight={700} fill="currentColor" className="[paint-order:stroke] stroke-white stroke-[5px] dark:stroke-slate-900">
                {noteLabel(name, noteNames)}
              </text>
            </g>
          ))}
          {from && (
            <g>
              <Ledger step={stepOf(from)} clef={clef} x={WIDTH * 0.4} y={y} />
              <Whole x={WIDTH * 0.4} y={y(stepOf(from))} />
            </g>
          )}
          <g className={tasks.passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-indigo-600 dark:text-indigo-400'}>
            <Ledger step={step} clef={clef} x={noteX} y={y} />
            <g style={{ transform: `translateY(${y(step)}px)`, transition: 'transform 90ms ease-out' }}>
              <circle cx={noteX} cy={0} r={SPACE * 1.25} fill="currentColor" opacity={0.14} />
              <Whole x={noteX} y={0} />
              {accidentals && acc !== 0 && <path fill="currentColor" d={GLYPHS[acc > 0 ? 'sharp' : 'flat'].d} transform={`translate(${noteX - SPACE * 2.2} 0) scale(${SPACE})`} />}
            </g>
          </g>
        </svg>
        <div className="flex shrink-0 flex-col gap-2">
          {[
            { label: 'Lên một bậc', icon: ArrowUp, by: 1 },
            { label: 'Xuống một bậc', icon: ArrowDown, by: -1 },
          ].map(({ label: text, icon: Icon, by }) => (
            <button
              key={text}
              type="button"
              aria-label={text}
              className={`${BUTTON} h-11 w-11 px-0`}
              onClick={() => {
                move(latest.current + by);
                judge(latest.current, accidentals ? acc : 0);
              }}
            >
              <Icon className="h-5 w-5" aria-hidden />
            </button>
          ))}
        </div>
      </div>

      {accidentals && (
        <div className="text-center">
          <Segmented
            label="Dấu hóa"
            value={String(acc) as '-1' | '0' | '1'}
            options={[
              { value: '-1', label: '♭ Giáng' },
              { value: '0', label: '♮ Bình' },
              { value: '1', label: '♯ Thăng' },
            ]}
            onChange={change}
          />
        </div>
      )}
      <Readout>{from ? `Quãng ${interval}. ${MOVE[interval] ?? ''}` : shown ? label : 'Nốt gì đây?'}</Readout>
      <SimKeys low={lowKey} high={highKey} height={110} marks={new Map([...(from ? [[midiOf(from), { hand: 'lh' as const }] as const] : []), ...(shown ? [[midi, {}] as const] : [])])} labelOf={hideName && !tasks.done ? () => null : undefined} />
    </div>
  );
}

function Whole({ x, y }: { x: number; y: number }) {
  return <path fill="currentColor" d={GLYPHS.noteWhole.d} transform={`translate(${x - (GLYPHS.noteWhole.width * SPACE) / 2} ${y}) scale(${SPACE})`} />;
}

/** Dòng kẻ phụ cho nốt nằm ngoài khuông */
function Ledger({ step, clef, x, y }: { step: number; clef: Clef | 'grand'; x: number; y: (step: number) => number }) {
  const lines: number[] = [];
  const floor = BOTTOM[clef === 'treble' ? 'treble' : 'bass'];
  const ceiling = BOTTOM[clef === 'bass' ? 'bass' : 'treble'] + 8;
  for (let line = floor - 2; line >= step; line -= 2) lines.push(line);
  for (let line = ceiling + 2; line <= step; line += 2) lines.push(line);
  if (clef === 'grand' && step === BOTTOM.treble - 2) lines.push(step);
  return lines.map((line) => <line key={line} x1={x - SPACE * 1.25} x2={x + SPACE * 1.25} y1={y(line)} y2={y(line)} stroke="currentColor" strokeWidth={1.6} />);
}

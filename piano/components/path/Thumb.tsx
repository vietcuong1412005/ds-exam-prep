import type { ReactNode } from 'react';
import { GLYPHS } from '../../lib/glyphs';
import { buildTimeline, parsePart, parsePitch } from '../../lib/notation.js';
import { findDrill } from '../../lib/course';
import type { PathLesson } from '../../types';
import type { SimKind } from '../sims';
import type { ChordMovesConfig } from '../sims/Chords';
import type { HandSimConfig } from '../sims/HandSim';
import type { KeyHuntConfig } from '../sims/KeyHunt';
import type { FormMapConfig, PatternSimConfig } from '../sims/Listen';
import type { BeatGridConfig, MeasureFillConfig, NoteMakerConfig, PulseSimConfig } from '../sims/Rhythm';
import type { ScaleBuilderConfig } from '../sims/ScaleBuilder';
import type { ScaleWalkConfig } from '../sims/ScaleWalk';
import type { StaffSimConfig } from '../sims/StaffSim';
import type { TouchSimConfig } from '../sims/TouchSim';

const LINE = 'stroke-slate-400 dark:stroke-slate-500';
const INK = 'fill-slate-800 dark:fill-slate-200';
const MAIN = 'fill-indigo-600 dark:fill-indigo-400';
const WARM = 'fill-amber-500';
const TEAL = 'fill-teal-600 dark:fill-teal-400';
const SOFT = 'fill-slate-300 dark:fill-slate-700';
const ON_MAIN = 'fill-white dark:fill-slate-950';

const stepOf = (name: string) => parsePitch(name).step;

function Staff({ clef, notes, tone = [MAIN, WARM, TEAL] }: { clef: 'treble' | 'bass' | 'grand'; notes: string[]; tone?: string[] }) {
  const grand = clef === 'grand';
  const gap = grand ? 5.2 : 9;
  const top = grand ? 9 : 18;
  // Bậc của dòng trên cùng; khuông kép liền một mạch qua Đô giữa
  const first = clef === 'bass' ? stepOf('A3') : stepOf('F5');
  const y = (step: number) => top + ((first - step) * gap) / 2;
  const clefs = [
    ...(clef === 'bass' ? [] : [{ name: 'gClef' as const, at: stepOf('G4') }]),
    ...(clef === 'treble' ? [] : [{ name: 'fClef' as const, at: stepOf('F3') }]),
  ];
  return (
    <>
      {(grand ? [0, 1, 2, 3, 4, 6, 7, 8, 9, 10] : [0, 1, 2, 3, 4]).map((i) => (
        <line key={i} x1={8} x2={112} y1={top + i * gap} y2={top + i * gap} className={LINE} />
      ))}
      {clefs.map(({ name, at }) => (
        <path key={name} d={GLYPHS[name].d} transform={`translate(12 ${y(at)}) scale(${gap})`} className={INK} />
      ))}
      {notes.map((note, i) => {
        const x = 52 + (i * 52) / Math.max(1, notes.length - 1);
        const at = y(stepOf(note));
        const ledger = note === 'C4' || (clef === 'treble' && stepOf(note) <= stepOf('C4'));
        return (
          <g key={i}>
            {ledger && <line x1={x - 9} x2={x + 9} y1={y(stepOf('C4'))} y2={y(stepOf('C4'))} className={LINE} />}
            <ellipse cx={x} cy={at} rx={gap * 0.68} ry={gap * 0.48} transform={`rotate(-18 ${x} ${at})`} className={tone[i % tone.length]} />
          </g>
        );
      })}
    </>
  );
}
type Bar = [x: number, y: number, width: number, tone?: string];
const Bars = ({ list, height = 9 }: { list: Bar[]; height?: number }) => list.map(([x, y, width, tone = MAIN], i) => <rect key={i} x={x} y={y} width={width} height={height} rx={3} className={tone} />);
const Label = ({ x, y, children, tone = ON_MAIN, size = 11 }: { x: number; y: number; children: ReactNode; tone?: string; size?: number }) => (
  <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight={700} className={tone}>
    {children}
  </text>
);
const PATTERN: Record<PatternSimConfig['patterns'][number], Bar[]> = {
  block: [[10, 16, 98, TEAL], [10, 32, 98, TEAL], [10, 48, 98, TEAL]],
  waltz: [[10, 48, 29, TEAL], [43, 16, 29, TEAL], [43, 32, 29, TEAL], [77, 16, 29, TEAL], [77, 32, 29, TEAL]],
  broken: [[10, 48, 22, TEAL], [35, 32, 22, TEAL], [60, 16, 22, TEAL], [85, 32, 22, TEAL]],
  alberti: [[10, 48, 22, TEAL], [35, 16, 22, TEAL], [60, 32, 22, TEAL], [85, 16, 22, TEAL]],
};
const LETTER: Record<string, string> = { A: MAIN, B: WARM, C: TEAL, D: 'fill-rose-500' };
/** Chiều cao mỗi lần bóng nảy, theo nhịp của lượt đoán đầu */
const bounce = (beats: number) => Array.from({ length: beats }, (_, i) => `${i ? '' : `M${60 - beats * 15} 52`}q15 ${i === beats - 1 ? -76 : -42} 30 0`).join('');

/** Hình nhỏ lấy từ chính nội dung mô phỏng của bài, nên mỗi bài một hình */
const ART: Record<SimKind, (config: never) => ReactNode> = {
  keys: ({ tasks }: KeyHuntConfig) => {
    const lit = new Set(tasks.flatMap((task) => task.find).map((name) => parsePitch(name).midi % 12));
    return (
      <>
        {[0, 2, 4, 5, 7, 9, 11].map((pitch, i) => (
          <rect key={pitch} x={10 + i * 14.5} y={12} width={13.5} height={48} rx={2} className={lit.has(pitch) ? MAIN : 'fill-white stroke-slate-400 dark:fill-slate-200'} strokeWidth={1} />
        ))}
        {[1, 3, 6, 8, 10].map((pitch, i) => (
          <rect key={pitch} x={5.5 + [1, 2, 4, 5, 6][i] * 14.5} y={12} width={8.5} height={29} rx={1.5} className={lit.has(pitch) ? (pitch < 5 ? MAIN : WARM) : 'fill-slate-900 dark:stroke-slate-500'} />
        ))}
      </>
    );
  },
  staff: ({ clef, tasks, from, accidentals }: StaffSimConfig) => {
    if (accidentals)
      return (
        <>
          {(['flat', 'natural', 'sharp'] as const).map((name, i) => (
            <path key={name} d={GLYPHS[name].d} transform={`translate(${18 + i * 34} 38) scale(15)`} className={[WARM, INK, MAIN][i]} />
          ))}
        </>
      );
    return <Staff clef={clef} notes={from ? [from, 'E4', 'G4'] : tasks.slice(0, 3).map((task) => task.note!)} />;
  },
  read: () => <Staff clef="treble" notes={['G4', 'E4', 'C4']} />,
  hand: ({ hand, tasks }: HandSimConfig) => {
    // Ngón được luyện nhiều nhất trong bài thì nổi lên
    const often = [1, 2, 3, 4, 5].map((finger) => tasks.flatMap((task) => task.fingers).filter((used) => used === finger).length);
    const busy = often.map((count) => count >= 4);
    return (
      <>
        {[[22, 42], [40, 24], [59, 16], [78, 22], [97, 36]].map(([x, y], i) => {
          const finger = hand === 'rh' ? i + 1 : 5 - i;
          const at = hand === 'rh' ? [x, y] : [x + 1, [36, 22, 16, 24, 42][i]];
          return (
            <g key={i}>
              <circle cx={at[0]} cy={at[1]} r={busy[finger - 1] ? 11 : 8.5} className={busy[finger - 1] ? WARM : hand === 'rh' ? MAIN : TEAL} />
              <Label x={at[0]} y={at[1] + 4} tone={busy[finger - 1] ? 'fill-slate-950' : ON_MAIN}>{finger}</Label>
            </g>
          );
        })}
        <path d={hand === 'rh' ? 'M24 57Q60 74 96 50' : 'M24 50Q60 74 96 57'} fill="none" strokeWidth={3} strokeLinecap="round" className={LINE} />
      </>
    );
  },
  mirror: () => (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <circle cx={50 - i * 16} cy={22 + i * 13} r={7} className={TEAL} />
          <circle cx={70 + i * 16} cy={22 + i * 13} r={7} className={MAIN} />
        </g>
      ))}
      <line x1={60} x2={60} y1={10} y2={62} strokeDasharray="3 4" className={LINE} />
    </>
  ),
  walk: ({ notes, fingers, shifts = [] }: ScaleWalkConfig) => {
    const steps = notes.map(stepOf);
    const low = Math.min(...steps);
    const wide = 100 / notes.length;
    return notes.map((_, i) => {
      const jump = shifts.includes(i) || (i > 0 && fingers[i] < fingers[i - 1]);
      const y = 48 - (steps[i] - low) * 4.6;
      return (
        <g key={i}>
          <rect x={10 + i * wide} y={y} width={wide - 2} height={64 - y} rx={2} className={jump ? 'fill-rose-500' : MAIN} />
          <Label x={9 + (i + 0.5) * wide} y={y + 11} size={9} tone={jump ? 'fill-white' : ON_MAIN}>{fingers[i]}</Label>
        </g>
      );
    });
  },
  chord: () => (
    <>
      {[[16, MAIN], [32, WARM], [48, MAIN]].map(([y, tone], i) => <rect key={i} x={34} y={Number(y)} width={52} height={12} rx={4} className={String(tone)} />)}
      <Label x={100} y={34} tone={INK}>3</Label>
      <Label x={100} y={51} tone={INK}>4</Label>
    </>
  ),
  moves: ({ chords }: ChordMovesConfig) =>
    chords.map(({ name }, i) => (
      <g key={name}>
        {i > 0 && <line x1={i * 36} x2={i * 36 + 12} y1={36} y2={36} strokeWidth={2.5} className={LINE} />}
        <circle cx={24 + i * 36} cy={36} r={14} className={[MAIN, WARM, TEAL][i % 3]} />
        <Label x={24 + i * 36} y={40} tone={i === 1 ? 'fill-slate-950' : ON_MAIN}>{name}</Label>
      </g>
    )),
  fill: ({ tasks }: MeasureFillConfig) =>
    tasks.map(({ use }, row) => {
      let x = 10;
      return use.map((text, i) => {
        const [token] = parsePart(text, 'x')[0];
        const width = token.beats * 25;
        const at = x;
        x += width;
        const y = 36 + (row - (tasks.length - 1) / 2) * 17 - 6;
        return <rect key={`${row}${i}`} x={at} y={y} width={width - 3} height={12} rx={3} className={token.kind === 'rest' ? `fill-none ${LINE}` : MAIN} strokeDasharray="3 3" strokeWidth={1.5} />;
      });
    }),
  pulse: ({ guess }: PulseSimConfig) => {
    const beats = Number(guess[0][0]);
    return (
      <>
        <path d={bounce(beats)} fill="none" strokeWidth={2} strokeDasharray="4 4" className={LINE} />
        <circle cx={60 + beats * 15 - 15} cy={14} r={7} className="fill-rose-500" />
        {Array.from({ length: beats + 1 }, (_, i) => <rect key={i} x={60 - beats * 15 + i * 30 - (i % beats ? 7 : 12)} y={56} width={i % beats ? 14 : 24} height={6} rx={3} className={i % beats ? SOFT : MAIN} />)}
      </>
    );
  },
  grid: ({ beats, split, tasks }: BeatGridConfig) => {
    const on = tasks.at(-1)!.on;
    const wide = 100 / (beats * split);
    return Array.from({ length: beats * split }, (_, i) => <rect key={i} x={10 + i * wide + (i % split ? 0 : 1)} y={on.includes(i) ? 16 : 30} width={wide - 2.5} height={on.includes(i) ? 40 : 26} rx={2.5} className={on.includes(i) ? (i % split ? WARM : MAIN) : SOFT} />);
  },
  length: ({ tie }: NoteMakerConfig) =>
    tie ? (
      <>
        <Bars list={[[12, 40, 58], [72, 40, 30, WARM]]} height={14} />
        <path d="M34 34Q62 12 90 34" fill="none" strokeWidth={3} strokeLinecap="round" className={LINE} />
      </>
    ) : (
      <>
        <Bars list={[[12, 29, 58], [72, 29, 28, WARM]]} height={14} />
        <Label x={86} y={22} tone={INK}>+½</Label>
      </>
    ),
  scale: ({ tasks }: ScaleBuilderConfig) => (
    <>
      <path d="M17 58q7 -18 14 0q7 -18 14 0q4 -11 8 0q7 -18 14 0q7 -18 14 0q7 -18 14 0q4 -11 8 0" fill="none" strokeWidth={2} className="stroke-indigo-600 dark:stroke-indigo-400" />
      <Label x={60} y={36} size={26} tone={MAIN}>{tasks[0].root[0]}</Label>
      {[17, 31, 45, 53, 67, 81, 95, 103].map((x) => <circle key={x} cx={x} cy={59} r={3.5} className={MAIN} />)}
    </>
  ),
  touch: ({ tasks }: TouchSimConfig) => <Bars list={[0, 1, 2, 3].map((i) => [10 + i * 25, 52 - i * 12, tasks[0].touch === 'legato' ? 27 : 11, i % 2 ? WARM : MAIN])} />,
  pattern: ({ guess }: PatternSimConfig) => <Bars list={PATTERN[guess[0]]} height={11} />,
  form: ({ drill, phrases }: FormMapConfig) => {
    const score = findDrill(drill)!;
    const events = buildTimeline(score).events.flatMap(({ beat, notes }) => notes.filter((note) => note.hand === (score.rh ? 'rh' : 'lh')).map((note) => ({ beat, midi: note.midi, beats: note.beats })));
    const midis = events.map((event) => event.midi);
    const [low, high] = [Math.min(...midis), Math.max(...midis)];
    const wide = 104 / phrases.at(-1)!.to;
    // Cả bài thu nhỏ: mỗi câu một màu
    return events.map(({ beat, midi, beats }, i) => (
      <rect key={i} x={8 + beat * wide} y={12 + ((high - midi) / Math.max(1, high - low)) * 42} width={Math.max(1.5, beats * wide - 0.8)} height={6} rx={1.5} className={LETTER[phrases.find((phrase) => beat < phrase.to)!.letter]} />
    ));
  },
  balance: () => (
    <>
      <rect x={10} y={16} width={96} height={16} rx={8} className={MAIN} />
      <rect x={10} y={46} width={46} height={8} rx={4} className={TEAL} />
    </>
  ),
  shape: () => [14, 22, 32, 44, 50, 40, 28, 18].map((h, i) => <rect key={i} x={12 + i * 12.4} y={62 - h} width={9} height={h} rx={2} className={MAIN} />),
  route: () => (
    <>
      {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={10} x2={110} y1={26 + i * 8} y2={26 + i * 8} className={LINE} />)}
      <line x1={92} x2={92} y1={26} y2={58} strokeWidth={2} className="stroke-slate-900 dark:stroke-slate-100" />
      <line x1={98} x2={98} y1={26} y2={58} strokeWidth={5} className="stroke-slate-900 dark:stroke-slate-100" />
      <circle cx={84} cy={38} r={3} className={INK} />
      <circle cx={84} cy={46} r={3} className={INK} />
      <path d="M94 20Q56 0 20 18m0 0l9 -7m-9 7l11 2" fill="none" strokeWidth={2.5} strokeLinecap="round" className="stroke-indigo-600 dark:stroke-indigo-400" />
    </>
  ),
};

export function Thumb({ lesson }: { lesson: PathLesson }) {
  const step = lesson.steps.find(({ sim }) => sim)!;
  return (
    <svg aria-hidden viewBox="0 0 120 72" className="block h-full w-full">
      {ART[step.sim as SimKind](step.config as never)}
    </svg>
  );
}

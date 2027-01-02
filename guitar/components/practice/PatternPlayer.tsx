import { useEffect, useRef, useState } from 'react';
import { Check, Play, Square } from 'lucide-react';
import { BUTTON, BUTTON_PRIMARY, CARD, Segmented } from '../../../src/components/layout/ui';
import { click, playNote } from '../../lib/audio';
import { beatsOf, clash, clicksFor, TIMES, type Accent, type Time } from '../../lib/metronome';
import { MAX_BPM, patternStore, useStore } from '../../lib/storage';
import { midiAt, voicing, type Shape } from '../../lib/theory.js';
import { Transport, type Cue } from '../../lib/transport';
import type { Pattern, PatternStep } from '../../types';
import { ChordDiagram } from '../neck/ChordDiagram';
import { BpmControl } from './Bpm';
import { AccentSelect, BeatDots } from './Metronome';

type Hand = 'C' | 'G7';
const HANDS: Hand[] = ['C', 'G7'];
/** Giuliani bấm G7 với B ở dây 5 và D ở dây 2, nên dây trầm nào cũng có nốt để p đổi */
const SHAPE: Record<Hand, Shape> = { C: voicing('C'), G7: [3, 2, 0, 0, 3, 1] };
export const fretOf = (hand: Hand, string: number) => SHAPE[hand][6 - string] ?? 0;
export const parseToken = (token: string) => ({ finger: token[0], string: Number(token[1]) });

export const FINGER_FILL: Record<string, string> = { p: 'fill-indigo-600 dark:fill-indigo-500', i: 'fill-emerald-700', m: 'fill-amber-400', a: 'fill-rose-600' };
const FINGER_TEXT: Record<string, string> = { p: 'text-indigo-700 dark:text-indigo-300', i: 'text-emerald-700 dark:text-emerald-400', m: 'text-amber-700 dark:text-amber-300', a: 'text-rose-700 dark:text-rose-400' };
export const fingerText = (finger: string) => (finger === 'm' ? 'fill-slate-950' : 'fill-white');

/** Một ô nhịp của mẫu rải: mẫu được lặp, và cắt ở vạch nhịp nếu nhịp ngắn hơn mẫu */
const barSteps = (pattern: Pattern, hand: Hand, beats: number): PatternStep[] => Array.from({ length: beats * pattern.split }, (_, i) => pattern[hand][i % pattern[hand].length]);

const COUNT = { 1: [''], 2: ['', '&'], 3: ['', 'la', 'li'], 4: ['', 'e', '&', 'a'] };

interface PatternCue extends Cue {
  bar: number;
  /** Bước trong ô nhịp, null nếu đây chỉ là tiếng gõ */
  step: number | null;
}

interface PatternPlayerProps {
  pattern: Pattern;
  bpm?: number;
  /** Gọi mỗi khi chạy xong một ô nhịp */
  onBar?: (bars: number) => void;
}

/** Trình luyện mẫu rải: TAB hai ô nhịp C và G7, chữ p i m a, và máy đếm nhịp */
export function PatternPlayer({ pattern, bpm: initial, onBar }: PatternPlayerProps) {
  const best = useStore(patternStore)[pattern.id];
  const [bpm, setBpmState] = useState(initial ?? Math.min(MAX_BPM, best ?? 60));
  const [time, setTime] = useState<Time>('4/4');
  const [accent, setAccent] = useState<Accent>('phach');
  const [withGuitar, setWithGuitar] = useState(true);
  const [withClick, setWithClick] = useState(true);
  const [climb, setClimb] = useState(false);
  const [at, setAt] = useState<{ bar: number; step: number } | null>(null);
  const transport = useRef<Transport<PatternCue> | null>(null);
  /** Đọc lúc phát, để đổi giữa chừng có tác dụng ngay */
  const live = useRef({ withGuitar, withClick, climb, bpm });
  live.current = { withGuitar, withClick, climb, bpm };
  const reportBar = useRef(onBar);
  reportBar.current = onBar;
  const running = at !== null;
  const beats = beatsOf(time);

  const setBpm = (next: number) => {
    setBpmState(next);
    transport.current?.setBpm(next);
  };

  const start = (nextTime: Time, nextAccent: Accent) => {
    const perBar = beatsOf(nextTime);
    const bars = HANDS.map((hand) => barSteps(pattern, hand, perBar));
    // Ghép tiếng gõ và nốt rải thành một danh sách chung cho hai ô nhịp
    const events = new Map<number, { click?: ReturnType<typeof clicksFor>[number]; bar: number; step: number | null }>();
    const key = (beat: number) => Math.round(beat * 48);
    bars.forEach((steps, bar) => steps.forEach((_, step) => events.set(key(bar * perBar + step / pattern.split), { bar, step })));
    for (const item of clicksFor(nextTime, nextAccent, pattern.split)) events.set(key(item.beat), { ...(events.get(key(item.beat)) ?? { bar: Math.floor(item.beat / perBar), step: null }), click: item });
    const list = [...events].sort((a, b) => a[0] - b[0]);
    const count = perBar;

    transport.current = new Transport<PatternCue>({
      bpm: live.current.bpm,
      cue: (i) => {
        // Đếm trước một ô nhịp
        if (i < count) return { beat: i - count, bar: -1, step: null, play: (when) => click(i === 0 ? 'strong' : 'beat', when) };
        const n = i - count;
        const round = Math.floor(n / list.length);
        const [position, event] = list[n % list.length];
        return {
          beat: round * perBar * 2 + position / 48,
          bar: round * 2 + event.bar,
          step: event.step,
          play: (when, beatSeconds) => {
            if (event.click && live.current.withClick) click(event.click.kind, when);
            if (event.step === null || !live.current.withGuitar) return;
            for (const token of bars[event.bar][event.step]) {
              const { finger, string } = parseToken(token);
              playNote(midiAt(string, fretOf(HANDS[event.bar], string)), when, Math.max(0.5, beatSeconds * (finger === 'p' ? 2 : 1.2)), finger === 'p' ? 0.8 : 0.62);
            }
          },
        };
      },
      onCue: ({ bar, step }) => {
        if (step === null) return;
        setAt({ bar: bar % 2, step });
        if (step === 0 && bar > 0) {
          reportBar.current?.(bar);
          if (live.current.climb && bar % 8 === 0) setBpm(Math.min(MAX_BPM, live.current.bpm + 5));
        }
      },
      onStop: () => setAt(null),
    });
    // Đặt sau cùng, vì bộ đếm cũ vừa bị dừng sẽ báo null
    setAt({ bar: -1, step: -1 });
  };
  useEffect(() => () => transport.current?.stop(), []);

  const change = (nextTime: Time, wanted: Accent) => {
    const nextAccent = clash(wanted, nextTime, pattern.split) ? 'phach' : wanted;
    setTime(nextTime);
    setAccent(nextAccent);
    if (running) start(nextTime, nextAccent);
  };

  const cell = pattern.C.map((step) => step.map((token) => token[0]));
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <p className="flex flex-wrap items-baseline gap-x-1.5 font-mono text-2xl font-bold sm:gap-x-2" aria-label={`Ngón tay phải: ${cell.map((step) => step.join(' cùng ')).join(', ') }`}>
          {cell.map((step, i) => (
            <span key={i} className={`${i && i % pattern.split === 0 ? 'ml-3' : ''} ${at && at.step % cell.length === i ? 'underline decoration-4 underline-offset-8' : ''}`}>
              {step.length ? step.map((finger) => <span key={finger} className={FINGER_TEXT[finger]}>{finger}</span>) : <span className="text-slate-400">–</span>}
            </span>
          ))}
        </p>
        <p className="min-w-0 flex-1 basis-64 text-slate-700 dark:text-slate-300">{pattern.tip}</p>
      </div>

      <div className="mx-auto mt-4 max-w-2xl space-y-3">
        {HANDS.map((hand, bar) => (
          <TabBar key={hand} pattern={pattern} hand={hand} beats={beats} active={at?.bar === bar ? at.step : null} />
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
        <BeatDots beats={beats} beat={at ? (at.step < 0 ? -1 : Math.floor(at.step / pattern.split)) : null} />
        <button type="button" className={`${BUTTON_PRIMARY} min-w-28`} onClick={() => (running ? transport.current?.stop() : start(time, accent))}>
          {running ? <Square className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
          {running ? 'Dừng' : 'Bắt đầu'}
        </button>
        <BpmControl bpm={bpm} onChange={setBpm} />
        <Segmented label="Số chỉ nhịp" value={time} options={TIMES.map((value) => ({ value, label: value }))} onChange={(value) => change(value, accent)} />
        <AccentSelect accent={accent} time={time} split={pattern.split} onChange={(value) => change(time, value)} />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-sm">
        <Tick label="Nghe đàn mẫu" checked={withGuitar} onChange={setWithGuitar} />
        <Tick label="Tiếng gõ nhịp" checked={withClick} onChange={setWithClick} />
        <Tick label="Tự tăng 5 BPM sau mỗi 8 ô nhịp" checked={climb} onChange={setClimb} />
      </div>

      <div className={`${CARD} mt-5 flex flex-wrap items-center justify-between gap-3 p-4`}>
        <p>
          {best ? (
            <>
              Tập sạch ở <strong className="tabular-nums">{best} BPM</strong>
            </>
          ) : (
            'Đánh theo bằng đàn thật, đều và không rè 4 vòng thì ghi lại tốc độ.'
          )}
        </p>
        <button type="button" className={BUTTON} disabled={best !== undefined && bpm <= best} onClick={() => patternStore.set((all) => ({ ...all, [pattern.id]: bpm }))}>
          <Check className="h-4 w-4" aria-hidden />
          Ghi {bpm} BPM
        </button>
      </div>
    </div>
  );
}

function Tick({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="inline-flex min-h-10 cursor-pointer items-center gap-2">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 accent-indigo-600" />
      {label}
    </label>
  );
}

/** Một ô nhịp TAB, mỗi nốt tô màu theo ngón tay phải */
function TabBar({ pattern, hand, beats, active }: { pattern: Pattern; hand: Hand; beats: number; active: number | null }) {
  const steps = barSteps(pattern, hand, beats);
  const gap = [84, 42, 31, 26][pattern.split - 1];
  const left = 8;
  const width = left * 2 + steps.length * gap;
  const line = (string: number) => 14 + (string - 1) * 20;
  return (
    <div className="flex items-center gap-3">
      <div className="w-9 shrink-0 sm:w-20">
        <ChordDiagram chord={hand} shape={SHAPE[hand]} className="hidden w-full sm:block" />
        <p className="text-center text-lg font-bold">{hand}</p>
      </div>
      <svg viewBox={`0 0 ${width} 164`} className="min-w-0 flex-1" role="img" aria-label={`TAB hợp âm ${hand}: ${steps.map((step) => step.map((token) => `${token[0]} dây ${token[1]}`).join(' và ') || 'nghỉ').join(', ')}`}>
        {active !== null && active >= 0 && <rect x={left + active * gap} y={1} width={gap} height={142} rx={6} className="fill-indigo-100 dark:fill-indigo-500/25" />}
        {[1, 2, 3, 4, 5, 6].map((string) => (
          <line key={string} x1={left} x2={width - left} y1={line(string)} y2={line(string)} className="stroke-slate-400 dark:stroke-slate-600" />
        ))}
        {[left, width - left].map((x) => (
          <line key={x} x1={x} x2={x} y1={line(1)} y2={line(6)} className="stroke-slate-500" strokeWidth={1.5} />
        ))}
        {steps.map((step, i) => {
          const x = left + (i + 0.5) * gap;
          const beat = i % pattern.split;
          return (
            <g key={i}>
              {step.map((token) => {
                const { finger, string } = parseToken(token);
                return (
                  <g key={token}>
                    <circle cx={x} cy={line(string)} r={10.5} className={FINGER_FILL[finger]} />
                    <text x={x} y={line(string) + 5} textAnchor="middle" fontSize={14.5} fontWeight={700} className={fingerText(finger)}>
                      {fretOf(hand, string)}
                    </text>
                  </g>
                );
              })}
              <text x={x} y={138} textAnchor="middle" fontSize={step.length > 3 ? 13 : 16} fontWeight={700} className="fill-slate-800 dark:fill-slate-200">
                {step.map((token) => token[0]).join('')}
              </text>
              <text x={x} y={159} textAnchor="middle" fontSize={14} fontWeight={beat ? 400 : 700} className="fill-slate-600 dark:fill-slate-400">
                {beat === 0 ? i / pattern.split + 1 : COUNT[pattern.split][beat]}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

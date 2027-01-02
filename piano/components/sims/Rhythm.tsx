import { useEffect, useMemo, useRef, useState } from 'react';
import { BUTTON, Segmented } from '../../../src/components/layout/ui';
import { playClick, audio } from '../../lib/audio';
import { BEATS, beatsPerMeasure, parsePart, type Duration } from '../../lib/notation.js';
import { Transport, type Cue } from '../../lib/transport';
import { Score } from '../staff/Score';
import { PlayButton, Readout, TaskBar, useTasks, type SimProps } from './parts';

const PITCH = 67;
const KIND: Record<Duration, string> = { w: 'tròn', h: 'trắng', q: 'đen', e: 'móc đơn', s: 'móc đôi' };
/** 'B4h.' → { beats: 3, rest: false, name: 'trắng chấm dôi' } */
function readBlock(text: string) {
  const [token] = parsePart(text, 'x')[0];
  const rest = token.kind === 'rest';
  return { beats: token.beats, rest, name: rest ? `lặng ${token.dur === 'e' ? 'đơn' : KIND[token.dur]}` : `${KIND[token.dur]}${token.dotted ? ' chấm dôi' : ''}` };
}
const plain = (value: number) => String(Math.round(value * 100) / 100).replace('.', ',');

/** Vạch chạy theo đúng lúc nghe thấy, vẽ thẳng lên trang để không vẽ lại cả mô phỏng */
function usePlayhead(transport: React.RefObject<Transport | null>, playing: boolean, place: (beat: number) => void) {
  const latest = useRef(place);
  latest.current = place;
  useEffect(() => {
    if (!playing) return;
    let frame = requestAnimationFrame(function draw() {
      if (transport.current) latest.current(transport.current.beat);
      frame = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, transport]);
}

// Lấp đầy ô nhịp

export interface MeasureFillConfig {
  time: string;
  bpm: number;
  /** Các khối được dùng, viết như nốt nhạc: B4w, B4h., Rq */
  blocks: string[];
  /** use: đúng những khối này, thứ tự tùy ý; order: phải đúng cả thứ tự */
  tasks: { ask: string; use: string[]; order?: boolean }[];
}

/** Xếp các khối nốt cho vừa một ô nhịp: nốt dài bao nhiêu thì khối dài bấy nhiêu */
export function MeasureFill({ config, onDone }: SimProps<MeasureFillConfig>) {
  const { time, bpm, blocks } = config;
  const full = beatsPerMeasure(time);
  const [placed, setPlaced] = useState<string[]>([]);
  const [playing, setPlaying] = useState(false);
  const transport = useRef<Transport | null>(null);
  const head = useRef<HTMLDivElement>(null);
  const tasks = useTasks(config.tasks.length, onDone);
  const task = config.tasks[tasks.index];
  useEffect(() => () => transport.current?.stop(), []);

  const list = placed.map(readBlock);
  const used = list.reduce((sum, block) => sum + block.beats, 0);
  const left = full - used;
  // Nhiệm vụ mới thì ô nhịp trống trở lại
  useEffect(() => setPlaced([]), [tasks.index]);

  const play = (items = placed) => {
    const cues = new Map<number, Cue>();
    for (let beat = 0; beat < full; beat++) cues.set(beat, { beat, click: beat === 0 ? 'strong' : 'beat' });
    let at = 0;
    for (const block of items.map(readBlock)) {
      if (!block.rest) cues.set(at, { ...cues.get(at), beat: at, notes: [{ midi: PITCH, beats: block.beats * 0.94 }] });
      at += block.beats;
    }
    cues.set(full, { beat: full });
    const sorted = [...cues.values()].sort((a, b) => a.beat - b.beat);
    transport.current = new Transport({ bpm, cue: (i) => sorted[i] ?? null, onStop: () => setPlaying(false) });
    setPlaying(true);
  };
  usePlayhead(transport, playing, (beat) => {
    if (head.current) head.current.style.left = `${Math.min(100, Math.max(0, (beat / full) * 100))}%`;
  });

  const add = (text: string) => {
    if (tasks.passed || readBlock(text).beats > left + 1e-6) return;
    const next = [...placed, text];
    setPlaced(next);
    if (left - readBlock(text).beats > 1e-6) return;
    play(next);
    const same = (a: string[], b: string[]) => a.join() === b.join();
    if (task && (task.order ? same(next, task.use) : same([...next].sort(), [...task.use].sort()))) tasks.pass();
  };
  const filled = left < 1e-6;
  const hint = task && filled && !tasks.passed ? 'Ô nhịp đã đầy nhưng chưa đúng các nốt được yêu cầu. Bấm vào khối để bỏ ra.' : null;

  return (
    <div className="space-y-5">
      <TaskBar asks={config.tasks.map(({ ask }) => ask)} tasks={tasks} hint={hint} />
      <div>
        <div className="mb-1 flex text-sm font-semibold text-slate-600 dark:text-slate-400">
          {Array.from({ length: full }, (_, i) => (
            <span key={i} className="flex-1 pl-1">
              {i + 1}
            </span>
          ))}
        </div>
        <div className="relative flex h-20 overflow-hidden rounded-xl border-2 border-slate-300 bg-slate-50 dark:border-slate-600 dark:bg-slate-950">
          {Array.from({ length: full - 1 }, (_, i) => (
            <span key={i} className="absolute inset-y-0 border-l border-dashed border-slate-300 dark:border-slate-700" style={{ left: `${((i + 1) / full) * 100}%` }} />
          ))}
          {list.map((block, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Bỏ ${block.name}`}
              onClick={() => !tasks.passed && setPlaced(placed.filter((_, k) => k !== i))}
              className="relative p-0.5"
              style={{ width: `${(block.beats / full) * 100}%` }}
            >
              <span
                className={`flex h-full items-center justify-center overflow-hidden rounded-lg px-1 text-center text-sm leading-tight font-semibold ${
                  block.rest ? 'border-2 border-dashed border-slate-400 text-slate-600 dark:border-slate-500 dark:text-slate-300' : 'bg-indigo-600 text-white'
                }`}
              >
                {block.beats >= 1 ? block.name : plain(block.beats)}
              </span>
            </button>
          ))}
          {playing && <div ref={head} className="absolute inset-y-0 w-0.5 bg-rose-600" />}
        </div>
      </div>
      <Readout>{filled ? 'Vừa đủ ô nhịp' : `Còn trống ${plain(left)} phách`}</Readout>
      <div className="min-h-20">{placed.length > 0 && <Score kind="rhythm" size={11} score={{ rh: [...placed, ...spaces(left)].join(' '), time }} label="Ô nhịp viết bằng nốt nhạc" />}</div>
      <div className="flex flex-wrap justify-center gap-2">
        {blocks.map((text) => {
          const block = readBlock(text);
          return (
            <button key={text} type="button" disabled={block.beats > left + 1e-6} onClick={() => add(text)} className={`${BUTTON} flex-col gap-0 px-4`}>
              <span className="font-semibold first-letter:uppercase">{block.name}</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">{plain(block.beats)} phách</span>
            </button>
          );
        })}
      </div>
      <div className="flex justify-center gap-2">
        <PlayButton playing={playing} onPlay={() => play()} onStop={() => transport.current?.stop()} />
        <button type="button" className={BUTTON} disabled={!placed.length || tasks.passed} onClick={() => setPlaced([])}>
          Xếp lại
        </button>
      </div>
    </div>
  );
}

/** Lấp phần còn trống bằng khoảng không vẽ, để ô nhịp luôn đủ phách */
function spaces(beats: number) {
  const list: string[] = [];
  let left = beats;
  for (const dur of ['w', 'h', 'q', 'e', 's'] as const)
    while (left >= BEATS[dur] - 1e-6) {
      list.push(`X${dur}`);
      left -= BEATS[dur];
    }
  return list;
}

// Phách mạnh, phách nhẹ

type Meter = '2/4' | '3/4' | '4/4';
export interface PulseSimConfig {
  bpm: number;
  meters: Meter[];
  /** Nghe rồi đoán nhịp */
  guess: Meter[];
}
/** Độ mạnh của từng phách, 3 là mạnh nhất */
const ACCENT: Record<Meter, number[]> = { '2/4': [3, 1], '3/4': [3, 1, 1], '4/4': [3, 1, 2, 1] };
const WORD = ['', 'nhẹ', 'vừa', 'mạnh'];

/** Quả bóng nảy theo phách, phách mạnh nảy cao và to hơn */
export function PulseSim({ config, onDone }: SimProps<PulseSimConfig>) {
  const { meters, guess, bpm } = config;
  const [meter, setMeter] = useState<Meter>(meters[0]);
  const [playing, setPlaying] = useState<'show' | 'ear' | null>(null);
  const [beat, setBeat] = useState(-1);
  const [wrong, setWrong] = useState<Meter | null>(null);
  const transport = useRef<Transport | null>(null);
  const ball = useRef<SVGCircleElement>(null);
  const tasks = useTasks(guess.length, onDone);
  useEffect(() => () => transport.current?.stop(), []);

  const play = (mode: 'show' | 'ear', which: Meter) => {
    const accents = ACCENT[which];
    transport.current = new Transport({
      bpm,
      cue: (i) => {
        if (mode === 'ear' && i >= accents.length * 4) return i === accents.length * 4 ? { beat: i } : null;
        const level = accents[i % accents.length];
        // Nghe bằng tai thì dùng nốt trầm và hợp âm, giống tay trái đệm
        return { beat: i, click: mode === 'show' ? (level === 3 ? 'strong' : level === 2 ? 'beat' : 'sub') : undefined, notes: mode === 'ear' ? (level === 3 ? [{ midi: 48, beats: 0.8 }] : [{ midi: 64, beats: 0.4 }, { midi: 67, beats: 0.4 }]) : undefined };
      },
      onCue: (_, i) => setBeat(i % accents.length),
      onStop: () => {
        setPlaying(null);
        setBeat(-1);
      },
    });
    setPlaying(mode);
  };
  const accents = ACCENT[meter];
  const gap = 400 / accents.length;
  usePlayhead(transport, playing === 'show', (now) => {
    if (!ball.current || now < -0.5) return;
    const at = Math.max(0, now);
    const t = at % 1;
    const index = Math.floor(at) % accents.length;
    const next = (index + 1) % accents.length;
    const from = gap * (index + 0.5);
    const to = gap * (next + 0.5);
    const lift = 30 + accents[next] * 20;
    ball.current.setAttribute('cx', String(from + (to - from) * t));
    ball.current.setAttribute('cy', String(118 - 4 * lift * t * (1 - t)));
  });
  const answer = guess[tasks.index];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Segmented
          label="Số chỉ nhịp"
          value={meter}
          options={meters.map((value) => ({ value, label: value }))}
          onChange={(value) => {
            setMeter(value);
            if (playing === 'show') play('show', value);
          }}
        />
        <PlayButton playing={playing === 'show'} onPlay={() => play('show', meter)} onStop={() => transport.current?.stop()} label="Xem nhịp" />
      </div>
      <svg viewBox="0 0 400 190" className="mx-auto block w-full max-w-xl" role="img" aria-label={`Nhịp ${meter}: ${accents.map((level) => WORD[level]).join(', ')}`}>
        {accents.map((level, i) => {
          const x = gap * (i + 0.5);
          const lit = playing === 'show' && beat === i;
          return (
            <g key={i}>
              <rect x={x - 12 - level * 7} y={130} width={24 + level * 14} height={8 + level * 2} rx={4} className={lit ? 'fill-amber-500' : level === 3 ? 'fill-indigo-600' : 'fill-slate-400 dark:fill-slate-500'} />
              <text x={x} y={164} textAnchor="middle" fontSize={16} fontWeight={700} className="fill-slate-900 dark:fill-slate-100">
                {i + 1}
              </text>
              <text x={x} y={182} textAnchor="middle" fontSize={12} className="fill-slate-600 dark:fill-slate-400">
                {WORD[level]}
              </text>
            </g>
          );
        })}
        <circle ref={ball} cx={gap / 2} cy={118} r={11} className="fill-rose-600" />
      </svg>
      {guess.length > 0 && (
        <>
          <TaskBar asks={guess.map((_, i) => `Đoạn ${i + 1}: nghe rồi chọn nhịp`)} tasks={tasks} hint={wrong ? `Không phải ${wrong}. Nghe nốt trầm, đếm xem mấy phách thì nó quay lại.` : null} />
          {!tasks.done && (
            <div className="flex flex-wrap justify-center gap-2">
              <PlayButton playing={playing === 'ear'} onPlay={() => play('ear', answer)} onStop={() => transport.current?.stop()} label="Nghe đoạn này" />
              {meters.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={BUTTON}
                  disabled={tasks.passed}
                  onClick={() => {
                    if (value !== answer) return setWrong(value);
                    setWrong(null);
                    transport.current?.stop();
                    tasks.pass();
                  }}
                >
                  {value}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// Lưới tiết tấu

export interface BeatGridConfig {
  beats: number;
  /** Số ô trong một phách: 2 là móc đơn, 3 là chùm ba, 4 là móc đôi */
  split: 2 | 3 | 4;
  bpm: number;
  start: number[];
  /** on: vị trí các ô phải bật */
  tasks: { ask: string; on: number[] }[];
}
const SAY: Record<2 | 3 | 4, string[]> = { 2: ['', 'và'], 3: ['', 'ta', 'ti'], 4: ['', 'e', 'và', 'a'] };

/** Các cách viết một khoảng dài bằng nốt thường hoặc nốt chấm dôi, tính theo phần tư phách */
const PIECES: [number, string][] = [
  [16, 'w'], [12, 'h.'], [8, 'h'], [6, 'q.'], [4, 'q'], [3, 'e.'], [2, 'e'], [1, 's'],
];
const isDotted = (value: number) => value === 12 || value === 6 || value === 3;
/** Lưới bật tắt → nốt nhạc; nốt ngân tới lần gõ sau, khoảng đầu chưa gõ là dấu lặng */
export function gridToNotes(on: number[], beats: number, split: 2 | 3 | 4): string {
  const cells = beats * split;
  const starts = [...on].sort((a, b) => a - b);
  const spans = [...(starts[0] === 0 ? [] : [{ from: 0, to: starts[0] ?? cells, rest: true }]), ...starts.map((from, i) => ({ from, to: starts[i + 1] ?? cells, rest: false }))];
  const words: string[] = [];
  for (const { from, to, rest } of spans) {
    let at = from;
    while (at < to) {
      const inBeat = at % split;
      let size: number;
      let text: string;
      if (split === 3) {
        // Chùm ba chỉ viết trọn phách hoặc từng phần ba
        size = inBeat === 0 && to - at >= 3 ? 3 : 1;
        text = size === 3 ? 'q' : 'et';
      } else {
        const unit = 4 / split;
        const room = (to - at) * unit;
        // Nốt bắt đầu giữa phách mà dài quá thì cắt ở đầu phách sau cho dễ đọc
        const limit = inBeat === 0 ? room : Math.min(room, (split - inBeat) * unit);
        const [length, name] = PIECES.find(([value]) => value <= limit && !(rest && isDotted(value)))!;
        size = length / unit;
        text = name;
      }
      at += size;
      words.push(rest ? `R${text}` : `B4${text}${at < to ? '~' : ''}`);
    }
  }
  return words.join(' ');
}

/** Bật ô nào thì gõ ở đó; nghe lặp vòng và thấy ngay cách viết bằng nốt */
export function BeatGrid({ config, onDone }: SimProps<BeatGridConfig>) {
  const { beats, split, bpm } = config;
  const cells = beats * split;
  const [on, setOn] = useState(config.start);
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState(-1);
  const live = useRef(on);
  const transport = useRef<Transport | null>(null);
  const tasks = useTasks(config.tasks.length, onDone);
  const task = config.tasks[tasks.index];
  useEffect(() => () => transport.current?.stop(), []);

  const toggle = (cell: number) => {
    const next = on.includes(cell) ? on.filter((other) => other !== cell) : [...on, cell].sort((a, b) => a - b);
    setOn(next);
    live.current = next;
    if (!playing && next.includes(cell)) playClick('beat', audio().currentTime);
    if (task && !tasks.passed && next.join() === [...task.on].sort((a, b) => a - b).join()) tasks.pass();
  };
  const play = () => {
    transport.current = new Transport({
      bpm,
      cue: (i) => {
        const cell = i % cells;
        return { beat: i / split, click: cell === 0 ? 'strong' : cell % split === 0 ? 'beat' : undefined, notes: live.current.includes(cell) ? [{ midi: 72, beats: 0.8 / split }] : undefined };
      },
      onCue: (_, i) => setActive(i % cells),
      onStop: () => {
        setPlaying(false);
        setActive(-1);
      },
    });
    setPlaying(true);
  };
  const notes = useMemo(() => gridToNotes(on, beats, split), [on, beats, split]);
  const missing = task ? task.on.filter((cell) => !on.includes(cell)).length : 0;
  const extra = task ? on.filter((cell) => !task.on.includes(cell)).length : 0;

  return (
    <div className="space-y-5">
      <TaskBar asks={config.tasks.map(({ ask }) => ask)} tasks={tasks} />
      <div className="flex gap-1.5 sm:gap-3">
        {Array.from({ length: beats }, (_, beat) => (
          <div key={beat} className="flex flex-1 gap-0.5 sm:gap-1">
            {Array.from({ length: split }, (_, part) => {
              const cell = beat * split + part;
              const lit = on.includes(cell);
              return (
                <button
                  key={part}
                  type="button"
                  aria-pressed={lit}
                  aria-label={`Phách ${beat + 1}${part ? ` ${SAY[split][part]}` : ''}`}
                  onClick={() => toggle(cell)}
                  className={`flex h-20 min-w-0 flex-1 flex-col items-center justify-end rounded-lg border-2 pb-1.5 transition-colors ${active === cell ? 'border-amber-500' : 'border-transparent'} ${
                    lit ? 'bg-indigo-600 text-white' : part === 0 ? 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  <span className={part === 0 ? 'text-base font-bold' : 'text-xs sm:text-sm'}>{part === 0 ? beat + 1 : SAY[split][part]}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="min-h-20">
        <Score kind="rhythm" size={11} score={{ rh: notes, time: `${beats}/4` }} label="Tiết tấu đang dựng" />
      </div>
      <p className="min-h-6 text-center text-sm text-slate-600 dark:text-slate-400">{task && !tasks.passed ? [missing && `Còn thiếu ${missing} lần gõ`, extra && `thừa ${extra} lần gõ`].filter(Boolean).join(', ') : ''}</p>
      <div className="flex justify-center">
        <PlayButton playing={playing} onPlay={play} onStop={() => transport.current?.stop()} label="Nghe lặp vòng" />
      </div>
    </div>
  );
}

// Dấu chấm dôi và dấu nối

export interface NoteMakerConfig {
  bpm: number;
  tie?: boolean;
  tasks: { ask: string; beats: number; with?: 'dot' | 'tie' }[];
}
const BASES: Duration[] = ['w', 'h', 'q', 'e'];

/** Kéo dài một nốt: chấm dôi thêm một nửa, dấu nối cộng thêm cả nốt sau */
export function NoteMaker({ config, onDone }: SimProps<NoteMakerConfig>) {
  const { bpm, tie = false } = config;
  const [base, setBase] = useState<Duration>('h');
  const [extra, setExtra] = useState<'none' | 'dot' | Duration>('none');
  const [playing, setPlaying] = useState(false);
  const transport = useRef<Transport | null>(null);
  const head = useRef<HTMLDivElement>(null);
  const tasks = useTasks(config.tasks.length, onDone);
  const task = config.tasks[tasks.index];
  useEffect(() => () => transport.current?.stop(), []);
  usePlayhead(transport, playing, (beat) => {
    if (head.current) head.current.style.left = `${Math.min(100, Math.max(0, (beat / 6) * 100))}%`;
  });

  const more = (of: Duration, how: typeof extra) => (how === 'none' ? 0 : how === 'dot' ? BEATS[of] / 2 : BEATS[how]);
  const added = more(base, extra);
  const total = BEATS[base] + added;
  const play = (of: Duration, how: typeof extra) => {
    const length = BEATS[of] + more(of, how);
    transport.current = new Transport({
      bpm,
      cue: (i) => (i < Math.ceil(length) ? { beat: i, click: i === 0 ? 'strong' : 'beat', notes: i === 0 ? [{ midi: PITCH, beats: length * 0.97 }] : undefined } : i === Math.ceil(length) ? { beat: length } : null),
      onStop: () => setPlaying(false),
    });
    setPlaying(true);
  };
  const choose = (of: Duration, how: typeof extra) => {
    setBase(of);
    setExtra(how);
    play(of, how);
    if (!task || tasks.passed) return;
    const way = how === 'dot' ? 'dot' : how === 'none' ? undefined : 'tie';
    if (Math.abs(BEATS[of] + more(of, how) - task.beats) < 1e-6 && (!task.with || task.with === way)) tasks.pass();
  };
  const notes = extra === 'none' ? `B4${base}` : extra === 'dot' ? `B4${base}.` : `B4${base}~ B4${extra}`;
  const note = (dur: Duration) => `Nốt ${KIND[dur]}`;

  return (
    <div className="space-y-5">
      <TaskBar asks={config.tasks.map(({ ask }) => ask)} tasks={tasks} />
      <div>
        <div className="flex text-sm font-semibold text-slate-600 dark:text-slate-400">
          {[1, 2, 3, 4, 5, 6].map((beat) => (
            <span key={beat} className="flex-1 pl-1">
              {beat}
            </span>
          ))}
        </div>
        <div className="relative mt-1 flex h-16 overflow-hidden rounded-xl border-2 border-slate-300 dark:border-slate-600">
          {[1, 2, 3, 4, 5].map((beat) => (
            <span key={beat} className="absolute inset-y-0 border-l border-dashed border-slate-300 dark:border-slate-700" style={{ left: `${(beat / 6) * 100}%` }} />
          ))}
          <div className={`z-10 my-1 ml-0.5 flex items-center justify-center bg-indigo-600 text-sm font-semibold text-white transition-all ${added ? 'rounded-l-lg' : 'rounded-lg'}`} style={{ width: `${(BEATS[base] / 6) * 100}%` }}>
            {plain(BEATS[base])}
          </div>
          {added > 0 && (
            <div className="z-10 my-1 flex items-center justify-center rounded-r-lg bg-amber-500 text-sm font-semibold text-slate-950 transition-all" style={{ width: `${(added / 6) * 100}%` }}>
              {added >= 0.5 ? `+${plain(added)}` : ''}
            </div>
          )}
          {playing && <div ref={head} className="absolute inset-y-0 z-20 w-0.5 bg-rose-600" />}
        </div>
      </div>
      <Readout>{added ? `${plain(BEATS[base])} + ${plain(added)} = ${plain(total)} phách` : `${plain(total)} phách`}</Readout>
      <div className="min-h-20">
        <Score kind="rhythm" size={12} score={{ rh: notes, time: '4/4' }} label="Nốt đang dựng" />
      </div>
      <div className="flex flex-wrap justify-center gap-x-6 gap-y-3">
        <Segmented label="Nốt gốc" value={base} options={BASES.map((value) => ({ value, label: note(value).replace('Nốt ', '').replace(/^./, (c) => c.toUpperCase()) }))} onChange={(value) => choose(value, extra)} />
        <Segmented
          label="Kéo dài thêm"
          value={extra}
          options={[
            { value: 'none', label: 'Không' },
            { value: 'dot', label: 'Chấm' },
            ...(tie ? [{ value: 'q' as const, label: 'Nối đen' }, { value: 'e' as const, label: 'Nối móc' }] : []),
          ]}
          onChange={(value) => choose(base, value)}
        />
      </div>
    </div>
  );
}

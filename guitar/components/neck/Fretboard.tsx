import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { sound } from '../../lib/audio';
import { COMMON, midiAt, pcAt, pretty, STRING_NAMES, type Cell } from '../../lib/theory.js';
import { DOT_FILL, DOT_TEXT, type Tone } from './tones';

export interface Dot extends Cell {
  label?: string;
  tone?: Tone;
}

interface FretboardProps {
  dots: Dot[];
  from?: number;
  to?: number;
  /** Bấm ô nào cũng phát tiếng trước, rồi mới gọi hàm này */
  onPick?: (cell: Cell) => void;
  /** Các ô đang vang, có vòng sáng */
  active?: Cell[];
  label: string;
  /** Ngăn cần thấy ngay khi cần đàn rộng hơn màn hình */
  reveal?: number;
}

const W = 50;
const H = 32;
const LEFT = 30;
const OPEN = 38;
const TOP = 8;
const INLAYS = [3, 5, 7, 9, 12, 15];

export const sameCell = (a: Cell, b: Cell) => a.string === b.string && a.fret === b.fret;
/** Tên nốt của một ô khi không nằm trong giọng nào */
export const cellName = ({ string, fret }: Cell) => pretty(COMMON[pcAt(string, fret)]);

/** Cần đàn nằm ngang như khi nhìn bản TAB: dây 1 ở trên cùng. Bấm, chạm, hoặc dùng phím mũi tên rồi Enter. */
export function Fretboard({ dots, from = 0, to = 12, onPick, active = [], label, reveal }: FretboardProps) {
  const [cursor, setCursor] = useState<Cell | null>(null);
  const [hit, setHit] = useState<(Cell & { at: number }) | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const open = from === 0;
  const first = open ? 1 : from;
  const edge = LEFT + (open ? OPEN : 0);
  const width = edge + (to - first + 1) * W + 8;
  const height = TOP + 6 * H + 22;
  const x = (fret: number) => (fret === 0 ? LEFT + OPEN / 2 - 2 : edge + (fret - first + 0.5) * W);
  const y = (string: number) => TOP + (string - 0.5) * H;

  useEffect(() => {
    const box = scroller.current;
    if (!box || reveal === undefined) return;
    const scale = box.scrollWidth / width;
    box.scrollTo({ left: Math.max(0, x(Math.max(reveal, first)) * scale - box.clientWidth / 2), behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reveal, width]);

  const pick = (cell: Cell) => {
    sound(midiAt(cell.string, cell.fret));
    setHit({ ...cell, at: performance.now() });
    onPick?.(cell);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const move = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[event.key];
    const now = cursor ?? { string: 1, fret: first };
    if (move) setCursor({ string: Math.min(6, Math.max(1, now.string + move[0])), fret: Math.min(to, Math.max(from, now.fret + move[1])) });
    else if (event.key === 'Enter' || event.key === ' ') pick(now);
    else return;
    event.preventDefault();
  };

  const cells = Array.from({ length: 6 }, (_, i) => Array.from({ length: to - from + 1 }, (_, k) => ({ string: i + 1, fret: from + k }))).flat();
  return (
    <div ref={scroller} className="-mx-1 overflow-x-auto px-1 pb-1">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="mx-auto block w-full touch-manipulation rounded-lg select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
        style={{ minWidth: Math.min(width, width * 0.84), maxWidth: width * 1.35 }}
        role="application"
        aria-label={`${label}. Dùng phím mũi tên để đi trên cần đàn, Enter để gảy.`}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onBlur={() => setCursor(null)}
      >
        <rect x={edge} y={TOP} width={(to - first + 1) * W} height={6 * H} className="fill-amber-50 dark:fill-slate-800" />
        {INLAYS.filter((fret) => fret >= first && fret <= to).map((fret) => (
          <g key={fret}>
            {(fret === 12 ? [1.5, 4.5] : [3]).map((row) => (
              <circle key={row} cx={x(fret)} cy={TOP + row * H} r={6} className="fill-amber-200 dark:fill-slate-700" />
            ))}
            <text x={x(fret)} y={height - 6} textAnchor="middle" fontSize={12} className="fill-slate-600 dark:fill-slate-400">
              {fret}
            </text>
          </g>
        ))}
        {!open && !INLAYS.includes(first) && (
          <text x={x(first)} y={height - 6} textAnchor="middle" fontSize={12} className="fill-slate-600 dark:fill-slate-400">
            {first}
          </text>
        )}
        {Array.from({ length: to - first + 2 }, (_, i) => (
          <line key={i} x1={edge + i * W} x2={edge + i * W} y1={TOP} y2={TOP + 6 * H} strokeWidth={open && i === 0 ? 5 : 1.5} className={open && i === 0 ? 'stroke-slate-700 dark:stroke-slate-300' : 'stroke-slate-400 dark:stroke-slate-600'} />
        ))}
        {STRING_NAMES.map((name, i) => (
          <g key={i}>
            <line x1={LEFT - 4} x2={width - 8} y1={y(i + 1)} y2={y(i + 1)} strokeWidth={1 + i * 0.35} className="stroke-slate-500 dark:stroke-slate-400" />
            <text x={4} y={y(i + 1) + 4} fontSize={12} fontWeight={600} className="fill-slate-700 dark:fill-slate-300">
              {name}
              <tspan fontSize={9} fontWeight={400} dy={3}>
                {i + 1}
              </tspan>
            </text>
          </g>
        ))}
        {dots.map(({ string, fret, label: text, tone = 'plain' }) =>
          fret < from || fret > to ? null : (
            <g key={`${string}-${fret}`}>
              <circle cx={x(fret)} cy={y(string)} r={13} className={DOT_FILL[tone]} />
              {text && (
                <text x={x(fret)} y={y(string) + 4.5} textAnchor="middle" fontSize={text.length > 2 ? 10 : 12.5} fontWeight={700} className={DOT_TEXT(tone)}>
                  {text}
                </text>
              )}
            </g>
          )
        )}
        {active.map((cell) => (
          <circle key={`a${cell.string}-${cell.fret}`} cx={x(cell.fret)} cy={y(cell.string)} r={16} fill="none" strokeWidth={4} className="stroke-indigo-500 dark:stroke-indigo-300" />
        ))}
        {hit && (
          <circle key={hit.at} cx={x(hit.fret)} cy={y(hit.string)} r={15} fill="none" strokeWidth={3} className="guitar-ring stroke-indigo-500 dark:stroke-indigo-300">
          </circle>
        )}
        {cursor && <rect x={x(cursor.fret) - 17} y={y(cursor.string) - 15} width={34} height={30} rx={8} fill="none" strokeWidth={2.5} className="stroke-indigo-600 dark:stroke-indigo-300" />}
        {cells.map((cell) => (
          <rect
            key={`${cell.string}-${cell.fret}`}
            data-cell={`${cell.string}-${cell.fret}`}
            x={cell.fret === 0 ? LEFT - 4 : x(cell.fret) - W / 2}
            y={y(cell.string) - H / 2}
            width={cell.fret === 0 ? OPEN + 4 : W}
            height={H}
            fill="transparent"
            className="cursor-pointer hover:fill-indigo-500/10"
            onClick={() => pick(cell)}
          >
            <title>{`Dây ${cell.string}, ${cell.fret ? `ngăn ${cell.fret}` : 'dây buông'}: ${cellName(cell)}`}</title>
          </rect>
        ))}
      </svg>
      <span className="sr-only" aria-live="polite">
        {cursor && `Dây ${cursor.string}, ${cursor.fret ? `ngăn ${cursor.fret}` : 'dây buông'}, ${cellName(cursor)}`}
      </span>
    </div>
  );
}

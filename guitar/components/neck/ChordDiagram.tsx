import { soundShape } from '../../lib/audio';
import { cellsOf, chordLabel, parseChord, pcAt, pcOf, semitones, voicing, type Shape } from '../../lib/theory.js';
import { DOT_FILL, toneOf, type Tone } from './tones';

const X = 15;
const Y = 17;

/** Sơ đồ bấm dựng đứng như trong sách hợp âm: dây 6 bên trái, lược đàn ở trên */
export function ChordDiagram({ shape, chord, className = '' }: { shape?: Shape; chord: string; className?: string }) {
  const frets = shape ?? voicing(chord);
  const { root, degrees } = parseChord(chord);
  const used = frets.filter((fret): fret is number => fret !== null && fret > 0);
  const high = Math.max(...used, 1);
  const base = high <= 4 ? 1 : Math.min(...used);
  const rows = Math.max(4, high - base + 1);
  const tone = (string: number, fret: number): Tone => {
    const interval = (pcAt(string, fret) - pcOf(root) + 12) % 12;
    const degree = degrees.find((item) => semitones(item) % 12 === interval);
    return degree ? toneOf(degree) : 'plain';
  };
  return (
    <svg viewBox={`0 0 ${5 * X + 34} ${rows * Y + 24}`} className={className} role="img" aria-label={`Thế bấm ${chordLabel(chord)}: ${frets.map((fret) => fret ?? 'x').join(' ')}`}>
      <g transform="translate(20 16)">
        {Array.from({ length: rows + 1 }, (_, i) => (
          <line key={i} x1={0} x2={5 * X} y1={i * Y} y2={i * Y} strokeWidth={i === 0 && base === 1 ? 4 : 1} className={i === 0 && base === 1 ? 'stroke-slate-700 dark:stroke-slate-300' : 'stroke-slate-400 dark:stroke-slate-600'} />
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <line key={i} x1={i * X} x2={i * X} y1={0} y2={rows * Y} className="stroke-slate-400 dark:stroke-slate-600" />
        ))}
        {base > 1 && (
          <text x={-7} y={Y / 2 + 4} textAnchor="end" fontSize={11} fontWeight={600} className="fill-slate-700 dark:fill-slate-300">
            {base}
          </text>
        )}
        {frets.map((fret, i) =>
          fret === null ? (
            <path key={i} d={`M${i * X - 3} -11l6 6m0 -6l-6 6`} strokeWidth={1.5} className="stroke-slate-500 dark:stroke-slate-400" />
          ) : fret === 0 ? (
            <circle key={i} cx={i * X} cy={-8} r={3.5} fill="none" strokeWidth={1.5} className="stroke-slate-600 dark:stroke-slate-300" />
          ) : null
        )}
        {cellsOf(frets)
          .filter(({ fret }) => fret > 0)
          .map(({ string, fret }) => (
            <circle key={string} cx={(6 - string) * X} cy={(fret - base + 0.5) * Y} r={5.8} className={DOT_FILL[tone(string, fret)]} />
          ))}
      </g>
    </svg>
  );
}

interface ChordCardProps {
  chord: string;
  numeral?: string;
  active?: boolean;
  onClick?: () => void;
}
/** Hợp âm bấm nghe được */
export function ChordCard({ chord, numeral, active = false, onClick }: ChordCardProps) {
  return (
    <button
      type="button"
      onClick={() => {
        soundShape(voicing(chord));
        onClick?.();
      }}
      aria-label={`Nghe ${chordLabel(chord)}`}
      className={`flex w-full flex-col items-center rounded-xl border-2 px-1 pt-2 pb-1 transition ${
        active ? 'border-indigo-600 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-500/15' : 'border-slate-200 bg-white hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-indigo-400'
      }`}
    >
      {numeral && <span className="text-sm font-medium text-slate-600 dark:text-slate-400">{numeral}</span>}
      <span className="text-lg leading-tight font-bold">{chordLabel(chord)}</span>
      <ChordDiagram chord={chord} className="mt-1 h-20" />
    </button>
  );
}

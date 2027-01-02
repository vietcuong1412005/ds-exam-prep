import { findPattern, findSchema } from '../../lib/course';
import { chordLabel, formOffset, formShape, cellsOf, neckCells, numeralToChord, parseChord, parseNote, pcAt, pcOf, scaleBox, semitones, voicing, type Cell, type Form, type ScaleId } from '../../lib/theory.js';
import type { PathLesson } from '../../types';
import { DOT_FILL, toneOf, type Tone } from '../neck/tones';
import { FINGER_FILL, fingerText, parseToken } from '../practice/PatternPlayer';
import type { SimKind } from '../sims';

const LINE = 'stroke-slate-400 dark:stroke-slate-500';
const INK = 'fill-slate-700 dark:fill-slate-200';
type Mark = Cell & { tone: Tone };

/** Đoạn cần đàn thu nhỏ với các chấm */
function Neck({ marks }: { marks: Mark[] }) {
  const frets = marks.map(({ fret }) => fret);
  const low = Math.max(0, Math.min(...frets) - 1);
  const size = Math.max(5, Math.max(...frets) - low + 1);
  const open = low === 0;
  const wide = open ? 160 : 176;
  const w = wide / size;
  return (
    <g transform={`translate(${open ? 30 : 12} 18)`}>
      {Array.from({ length: size + 1 }, (_, i) => (
        <line key={i} x1={i * w} x2={i * w} y1={0} y2={84} className={LINE} strokeWidth={open && i === 0 ? 4 : 1} />
      ))}
      {[1, 2, 3, 4, 5, 6].map((string) => (
        <line key={string} x1={open ? -20 : 0} x2={wide} y1={(string - 0.5) * 14} y2={(string - 0.5) * 14} className={LINE} strokeWidth={0.8 + string * 0.15} />
      ))}
      {marks.map(({ string, fret, tone }) => (
        <circle key={`${string}-${fret}`} cx={open && fret === 0 ? -11 : (fret - low + (open ? -0.5 : 0.5)) * w} cy={(string - 0.5) * 14} r={6.5} className={DOT_FILL[tone]} />
      ))}
    </g>
  );
}

/** Vài hợp âm đứng cạnh nhau */
function Chords({ chords }: { chords: string[] }) {
  const all = [...new Set(chords)];
  const shown = all.slice(0, all.slice(0, 4).some((chord) => chordLabel(chord).length > 4) ? 3 : 4);
  const w = Math.min(64, 180 / shown.length);
  const left = (200 - w * shown.length) / 2;
  return shown.map((chord, i) => {
    const text = chordLabel(chord);
    return (
      <g key={chord} transform={`translate(${left + i * w} 36)`}>
        <rect x={2} width={w - 4} height={48} rx={9} className={i === 0 ? 'fill-indigo-600 dark:fill-indigo-500' : 'fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-600'} />
        <text x={w / 2} y={30} textAnchor="middle" fontSize={Math.min(18, (w - 12) / (text.length * 0.6))} fontWeight={700} className={i === 0 ? 'fill-white' : INK}>
          {text}
        </text>
      </g>
    );
  });
}

function toneIn(chord: string, cell: Cell): Tone {
  const { root, degrees } = parseChord(chord);
  const interval = (pcAt(cell.string, cell.fret) - pcOf(root) + 12) % 12;
  const degree = degrees.find((item) => semitones(item) % 12 === interval);
  return degree ? toneOf(degree) : 'ghost';
}

/** Hình nhỏ của bài, lấy từ mô phỏng đầu tiên trong bài đó */
export function Thumb({ lesson }: { lesson: PathLesson }) {
  return (
    <svg viewBox="0 0 200 120" className="h-full w-full" aria-hidden>
      <Picture lesson={lesson} />
    </svg>
  );
}

function Picture({ lesson }: { lesson: PathLesson }) {
  const { sim, config } = lesson.steps.find((step) => step.sim)! as { sim: SimKind; config: any };
  switch (sim) {
    case 'chord':
      return <Chords chords={config.tasks.map(({ target }: { target: string }) => target)} />;
    case 'key':
      return <Chords chords={['I', 'ii', 'iii', 'IV'].map((numeral) => numeralToChord(numeral, config.key))} />;
    case 'loop':
    case 'guess': {
      const schema = findSchema(config.schemas[0]);
      return <Chords chords={schema.numerals.map((numeral) => numeralToChord(numeral, schema.key))} />;
    }
    case 'order':
      return <Chords chords={config.tasks[0].target.map((numeral: string) => numeralToChord(numeral, config.key))} />;
    case 'sub':
      return <Chords chords={[config.tasks[0].before, config.tasks[0].answer, config.tasks[0].to]} />;
    case 'mode':
      return <Steps />;
    case 'caged':
      return (
        <Neck
          marks={['C', 'A'].flatMap((form, i) => cellsOf(formShape(form as Form, '', formOffset(form as Form, 'C'))).map((cell) => ({ ...cell, tone: i ? ('ghost' as const) : toneIn('C', cell) }))).filter((cell, i, all) => all.findIndex((other) => other.string === cell.string && other.fret === cell.fret) === i)}
        />
      );
    case 'box':
    case 'jam': {
      const root = sim === 'box' ? config.root : config.key;
      const form = sim === 'box' ? config.tasks[0].form : config.form;
      return <Neck marks={scaleBox(form as Form, config.scale as ScaleId, root).map((cell) => ({ ...cell, tone: toneOf(cell.degree) }))} />;
    }
    case 'guide': {
      // Hợp âm đầu có màu, chỗ các giọng sẽ đi tới để xám
      const marks: Mark[] = config.steps.flatMap((step: { voices: [number, number, string][] }, i: number) => step.voices.map(([string, fret, degree]) => ({ string, fret, tone: i ? ('ghost' as const) : toneOf(degree) })));
      return <Neck marks={marks.filter((cell, i) => marks.findIndex((other) => other.string === cell.string && other.fret === cell.fret) === i)} />;
    }
    case 'find': {
      const { chord, tasks, to } = config;
      // Bài tìm nốt tự do: chấm vào các chỗ của nhiệm vụ đầu
      if (!chord) {
        const marks = neckCells('C', ['1', '2', '3', '4', '5', '6', '7'], 0, to).filter((cell) => tasks.some(({ note, pitch, strings }: { note?: string; pitch?: string; strings?: number[] }) => (note ? cell.note === note && (!strings || strings.includes(cell.string)) : cell.midi === parseNote(pitch!).midi! - 12)));
        return <Neck marks={marks.map((cell) => ({ ...cell, tone: toneOf(cell.degree) }))} />;
      }
      return <Neck marks={cellsOf(voicing(chord)).map((cell) => ({ ...cell, tone: toneIn(chord, cell) }))} />;
    }
    case 'hand':
      return <Strings steps={config.tasks[0].seq.map((token: string) => [token])} />;
    case 'pattern': {
      const { C, split } = findPattern(config.pattern)!;
      return <Strings steps={split === 4 && C.length === 4 ? [...C, ...C] : C} />;
    }
    case 'grid':
    case 'swing': {
      const on: Record<string, number[]> = sim === 'swing' ? { a: [0, 2, 4, 6], b: [2, 6] } : config.tasks.at(-1).on;
      const size = sim === 'swing' ? 8 : Math.min(8, config.beats * config.split);
      const rows = Object.entries(on);
      const top = 60 - rows.length * 13;
      return rows.map(([id, cells], row) =>
        Array.from({ length: size }, (_, i) => (
          <rect key={`${id}${i}`} x={14 + i * 21.8} y={top + row * 26} width={18} height={20} rx={4} className={cells.includes(i) ? DOT_FILL[(['root', 'seventh', 'third'] as const)[row]] : 'fill-slate-300 dark:fill-slate-700'} />
        ))
      );
    }
    case 'ear':
      return [10, 26, 44, 30, 56, 38, 62, 34, 48, 22, 12].map((height, i) => <rect key={i} x={24 + i * 14.3} y={60 - height / 2} width={8} height={height} rx={4} className={i % 3 === 1 ? DOT_FILL.third : DOT_FILL.root} />);
  }
}

/** Bảy bậc thang, bậc đổi có màu khác */
function Steps() {
  return Array.from({ length: 7 }, (_, i) => <rect key={i} x={22 + i * 23} y={88 - i * 10} width={18} height={14 + i * 10} rx={4} className={i === 6 ? DOT_FILL.seventh : i === 0 ? DOT_FILL.root : 'fill-slate-300 dark:fill-slate-600'} />);
}

/** Sáu dây với chữ ngón tay phải */
function Strings({ steps }: { steps: string[][] }) {
  const gap = 168 / steps.length;
  return (
    <g>
      {[1, 2, 3, 4, 5, 6].map((string) => (
        <line key={string} x1={10} x2={190} y1={12 + string * 14} y2={12 + string * 14} className={LINE} strokeWidth={0.8 + string * 0.2} />
      ))}
      {steps.flatMap((step, i) =>
        step.map((token) => {
          const { finger, string } = parseToken(token);
          return (
            <g key={`${i}${token}`} transform={`translate(${16 + (i + 0.5) * gap} ${12 + string * 14})`}>
              <circle r={8.5} className={FINGER_FILL[finger]} />
              <text y={4} textAnchor="middle" fontSize={12} fontWeight={700} className={fingerText(finger)}>
                {finger}
              </text>
            </g>
          );
        })
      )}
    </g>
  );
}

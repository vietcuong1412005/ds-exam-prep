import { G_CLEF } from '../../lib/glyphs';
import { parseNote } from '../../lib/theory.js';

const S = 10;

/** Khuông nhạc khóa Sol cho guitar, nốt viết cao hơn tiếng thật một quãng tám */
export function Staff({ notes, className = '' }: { notes: string[]; className?: string }) {
  const y = (name: string) => {
    const { letter, octave } = parseNote(name);
    // E4 nằm trên dòng kẻ dưới cùng
    return 70 - ((octave! - 4) * 7 + letter - 2) * (S / 2);
  };
  const width = 70 + notes.length * 46;
  return (
    <svg viewBox={`0 0 ${width} 120`} className={`block ${className}`} role="img" aria-label="Nốt trên khuông nhạc">
      {[30, 40, 50, 60, 70].map((line) => (
        <line key={line} x1={4} x2={width - 4} y1={line} y2={line} className="stroke-slate-500 dark:stroke-slate-400" />
      ))}
      <path d={G_CLEF} transform={`translate(10 60) scale(${S})`} className="fill-slate-900 dark:fill-slate-100" />
      <text x={20} y={100} fontSize={11} fontWeight={700} className="fill-slate-700 dark:fill-slate-300">
        8
      </text>
      {notes.map((name, i) => {
        const cy = y(name);
        const cx = 72 + i * 46;
        const { acc } = parseNote(name);
        const ledger = [];
        for (let line = 80; line <= cy; line += S) ledger.push(line);
        for (let line = 20; line >= cy; line -= S) ledger.push(line);
        const up = cy >= 50;
        return (
          <g key={i} className="fill-slate-900 stroke-slate-900 dark:fill-slate-100 dark:stroke-slate-100">
            {ledger.map((line) => (
              <line key={line} x1={cx - 11} x2={cx + 11} y1={line} y2={line} strokeWidth={1.2} />
            ))}
            {acc !== 0 && (
              <text x={cx - 22} y={cy + 6} fontSize={18} stroke="none">
                {acc > 0 ? '♯' : '♭'}
              </text>
            )}
            <ellipse cx={cx} cy={cy} rx={6.2} ry={4.5} transform={`rotate(-20 ${cx} ${cy})`} stroke="none" />
            <line x1={up ? cx + 5.6 : cx - 5.6} x2={up ? cx + 5.6 : cx - 5.6} y1={up ? cy - 2 : cy + 2} y2={up ? cy - 34 : cy + 34} strokeWidth={1.4} />
          </g>
        );
      })}
    </svg>
  );
}

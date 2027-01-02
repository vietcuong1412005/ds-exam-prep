import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { GLYPHS } from '../../lib/glyphs';
import type { Example } from '../../types';
import { layoutScore, type ScoreKind, type Shape } from './layout';

export type NoteState = 'now' | 'ok' | 'bad';

const STATE_COLOR: Record<NoteState, string> = {
  now: 'text-indigo-600 dark:text-indigo-400',
  ok: 'text-emerald-600 dark:text-emerald-400',
  bad: 'text-rose-600 dark:text-rose-400',
};
const TONE = {
  finger: 'fill-slate-500 dark:fill-slate-400 font-semibold',
  count: 'fill-slate-700 dark:fill-slate-200 font-semibold',
  held: 'fill-slate-400 dark:fill-slate-500',
  tuplet: 'fill-slate-600 dark:fill-slate-300 font-semibold italic',
};

interface ScoreProps {
  score: Example;
  /** Chiều cao một khe nhạc, tính bằng px */
  size?: number;
  kind?: ScoreKind;
  /** Màu của từng nốt khi đang luyện */
  states?: ReadonlyMap<string, NoteState>;
  label?: string;
}

/** Vẽ nhạc bằng SVG thuần, tự xuống dòng theo bề ngang khung chứa */
export function Score({ score, size = 9, kind = 'score', states, label }: ScoreProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const element = ref.current!;
    const update = () => setWidth(Math.floor(element.clientWidth));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const layout = useMemo(() => (width ? layoutScore(score, kind, width, size) : null), [score, kind, width, size]);

  // Bài dài nhiều dòng thì cuộn theo nốt đang tới
  useEffect(() => {
    const now = states && [...states].find(([, state]) => state === 'now')?.[0];
    if (!now) return;
    // Chờ trang mới cuộn về đầu xong rồi mới đưa khuông nhạc vào tầm nhìn
    const timer = window.setTimeout(() => ref.current?.querySelector(`[data-note="${now}"]`)?.closest('svg')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
    return () => window.clearTimeout(timer);
  }, [states, layout]);

  return (
    <div ref={ref} role="img" aria-label={label ?? 'Khuông nhạc'} className="w-full space-y-2 text-slate-900 dark:text-slate-100">
      {layout?.systems.map((system, i) => {
        const height = system.bottom - system.top;
        return (
          <svg
            key={i}
            aria-hidden
            viewBox={`0 ${system.top} ${system.width} ${height}`}
            width={system.width * layout.scale}
            height={height * layout.scale}
            className={`block max-w-full overflow-visible scroll-mt-32 scroll-mb-72 lg:scroll-mt-20 ${layout.systems.length === 1 ? 'mx-auto' : ''}`}
            fill="currentColor"
            stroke="none"
          >
            {system.shapes.map((shape, k) => (
              <ShapeView key={k} shape={shape} state={shape.id ? states?.get(shape.id) : undefined} />
            ))}
          </svg>
        );
      })}
    </div>
  );
}

function ShapeView({ shape, state }: { shape: Shape; state?: NoteState }) {
  const color = state && STATE_COLOR[state];
  switch (shape.type) {
    case 'glyph':
      return (
        <path
          d={GLYPHS[shape.name].d}
          transform={`translate(${shape.x} ${shape.y})${shape.scaleY ? ` scale(${Math.min(1.6, shape.scaleY * 0.7)} ${shape.scaleY})` : ''}`}
          className={color}
          data-note={shape.id}
        />
      );
    case 'line':
      return <line x1={shape.x1} y1={shape.y1} x2={shape.x2} y2={shape.y2} stroke="currentColor" strokeWidth={shape.width} className={color} />;
    case 'dot':
      return <circle cx={shape.x} cy={shape.y} r={shape.r} className={color} />;
    case 'path':
      return <path d={shape.d} className={color} />;
    case 'text':
      return (
        <text x={shape.x} y={shape.y} fontSize={shape.size} textAnchor="middle" className={TONE[shape.tone]}>
          {shape.text}
        </text>
      );
  }
}

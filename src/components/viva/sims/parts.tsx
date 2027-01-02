import { useEffect, useRef, type ReactNode } from 'react';

export const INK = 'fill-slate-800 dark:fill-slate-100';
export const LINE = 'stroke-slate-500 dark:stroke-slate-400';
export const METAL = 'fill-slate-200 stroke-slate-500 dark:fill-slate-800 dark:stroke-slate-400';
export const BLUE = 'fill-indigo-500/15 stroke-indigo-600 dark:stroke-indigo-400';
export const ORANGE = 'fill-orange-500/15 stroke-orange-600 dark:stroke-orange-400';

/** Số kiểu Việt: 7.299 và 0,37 */
export const vi = (n: number, digits = 0) => n.toLocaleString('vi-VN', { maximumFractionDigits: digits });

interface StageProps {
  viewBox: string;
  label: string;
  children: ReactNode;
}

/** Khung vẽ chung của các hình tương tác */
export function Stage({ viewBox, label, children }: StageProps) {
  return (
    <svg
      viewBox={viewBox}
      role="img"
      aria-label={label}
      className="mx-auto block w-full max-w-xl rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-950"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

const TONE = {
  blue: 'fill-indigo-600 stroke-indigo-600 dark:fill-indigo-400 dark:stroke-indigo-400',
  orange: 'fill-orange-600 stroke-orange-600 dark:fill-orange-400 dark:stroke-orange-400',
  ink: 'fill-slate-700 stroke-slate-700 dark:fill-slate-200 dark:stroke-slate-200',
};
export type Tone = keyof typeof TONE;

/** Mũi tên lực từ (x, y) tới (x + dx, y + dy) */
export function Arrow({ x, y, dx, dy, tone = 'ink' }: { x: number; y: number; dx: number; dy: number; tone?: Tone }) {
  const length = Math.hypot(dx, dy);
  if (length < 1) return null;
  const head = Math.min(9, length * 0.7);
  return (
    <g transform={`translate(${x} ${y}) rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})`} className={TONE[tone]}>
      {length > head && <path d={`M0 0H${length - head + 1}`} strokeWidth={3} />}
      <path d={`M${length} 0l${-head} ${-head * 0.55}v${head * 1.1}Z`} stroke="none" />
    </g>
  );
}

interface SliderProps {
  label: string;
  value: number;
  text: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}

export function Slider({ label, value, text, min, max, step, onChange }: SliderProps) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-3">
        <span>{label}</span>
        <span className="font-semibold tabular-nums">{text}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={text}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 h-9 w-full cursor-pointer touch-pan-y accent-indigo-600 dark:accent-indigo-400"
      />
    </label>
  );
}

export interface Reading {
  label: string;
  value: string;
  warn?: boolean;
}

/** Vài con số lớn thay đổi theo hình */
export function Readings({ items }: { items: Reading[] }) {
  return (
    <dl className={`grid gap-2 ${items.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
      {items.map((item) => (
        <div key={item.label} className="flex flex-col justify-between gap-1 rounded-xl bg-slate-100 p-2.5 dark:bg-slate-800/70">
          <dt className="text-sm leading-snug text-slate-600 dark:text-slate-400">{item.label}</dt>
          <dd className={`font-bold tabular-nums leading-tight sm:text-lg ${item.warn ? 'text-orange-700 dark:text-orange-400' : ''}`}>
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Một câu nói ngay điều hình đang cho thấy */
export function Verdict({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <p
      aria-live="polite"
      className={`rounded-xl p-3 leading-relaxed ${
        ok
          ? 'bg-emerald-50 text-emerald-950 dark:bg-emerald-500/10 dark:text-emerald-100'
          : 'bg-orange-50 text-orange-950 dark:bg-orange-500/10 dark:text-orange-100'
      }`}
    >
      {children}
    </p>
  );
}

/** Gọi `onTick` với số giây trôi qua ở mỗi khung hình khi đang chạy */
export function useTicker(running: boolean, onTick: (seconds: number) => void) {
  const callback = useRef(onTick);
  useEffect(() => {
    callback.current = onTick;
  });
  useEffect(() => {
    if (!running) return;
    let last = 0;
    let frame = requestAnimationFrame(function loop(now) {
      if (last) callback.current(Math.min(now - last, 60) / 1000);
      last = now;
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [running]);
}

/** Đường bao bánh răng `z` răng, mô đun `m`, răng đầu tiên chỉ sang phải */
export function gearPath(z: number, m: number) {
  const r = (z * m) / 2;
  const tip = r + m;
  const root = r - 1.25 * m;
  const quarter = Math.PI / (2 * z);
  const slope = Math.tan(Math.PI / 9);
  const atTip = quarter - (m * slope) / r;
  const atRoot = quarter + (1.25 * m * slope) / r;
  const points: string[] = [];
  for (let i = 0; i < z; i++) {
    const a = (2 * Math.PI * i) / z;
    for (const [radius, angle] of [[root, -atRoot], [tip, -atTip], [tip, atTip], [root, atRoot]]) {
      points.push(`${(radius * Math.cos(a + angle)).toFixed(2)} ${(radius * Math.sin(a + angle)).toFixed(2)}`);
    }
  }
  return `M${points.join('L')}Z`;
}

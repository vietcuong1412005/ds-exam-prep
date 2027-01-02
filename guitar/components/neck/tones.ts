import type { Degree } from '../../lib/theory.js';

/**
 * Kiểu chấm theo bậc, giống nhau trên mọi hình. Bảng màu của web chỉ có màu chủ đạo, đen, trắng và xám,
 * nên các bậc khác nhau ở độ đậm và viền: gốc đen đặc, bậc 3 màu chủ đạo, bậc 5 xám, bậc 7 viền đậm, bậc mở rộng viền đứt.
 */
export type Tone = 'root' | 'third' | 'fifth' | 'seventh' | 'extra' | 'plain' | 'ghost' | 'ok' | 'bad';

export const toneOf = (degree: Degree): Tone => {
  const number = degree.replace(/[^\d]/g, '');
  return number === '1' ? 'root' : number === '3' ? 'third' : number === '5' ? 'fifth' : number === '7' ? 'seventh' : 'extra';
};

const OPEN = 'fill-white dark:fill-black';
const ON_INK = 'fill-white dark:fill-black';
const INK = 'fill-ink';
export const DOT_FILL: Record<Tone, string> = {
  root: 'fill-ink',
  third: 'fill-brand stroke-brand-line',
  fifth: 'fill-slate-500',
  seventh: `${OPEN} stroke-ink [stroke-width:2.5]`,
  extra: `${OPEN} stroke-slate-500 dark:stroke-slate-400 [stroke-width:1.5] [stroke-dasharray:3_2.5]`,
  plain: 'fill-slate-400',
  ghost: 'fill-slate-200 stroke-slate-300 dark:fill-slate-700 dark:stroke-slate-600',
  ok: 'fill-brand-mid',
  bad: 'fill-rose-600',
};
export const DOT_TEXT: Record<Tone, string> = {
  root: ON_INK,
  third: 'fill-on-brand',
  fifth: 'fill-white',
  seventh: INK,
  extra: INK,
  plain: 'fill-black',
  ghost: 'fill-slate-700 dark:fill-slate-200',
  ok: 'fill-black',
  bad: 'fill-white',
};

/** Ô chữ nhật ghi bậc và tên nốt, cùng kiểu với chấm */
export const CHIP: Record<Tone, string> = {
  root: 'bg-ink text-white dark:text-black',
  third: 'bg-brand text-on-brand',
  fifth: 'bg-slate-500 text-white',
  seventh: 'bg-white text-ink ring-2 ring-ink ring-inset dark:bg-black',
  extra: 'bg-white text-ink outline-2 -outline-offset-2 outline-slate-400 outline-dashed dark:bg-black dark:outline-slate-500',
  plain: 'bg-slate-400 text-black',
  ghost: 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100',
  ok: 'bg-brand-mid text-black',
  bad: 'bg-rose-600 text-white',
};

import type { Degree } from '../../lib/theory.js';

/** Màu theo bậc, giống nhau trên mọi hình: gốc xanh chàm, bậc 3 vàng, bậc 5 xanh lá, bậc 7 hồng */
export type Tone = 'root' | 'third' | 'fifth' | 'seventh' | 'extra' | 'plain' | 'ghost' | 'ok' | 'bad';

export const toneOf = (degree: Degree): Tone => {
  const number = degree.replace(/[^\d]/g, '');
  return number === '1' ? 'root' : number === '3' ? 'third' : number === '5' ? 'fifth' : number === '7' ? 'seventh' : 'extra';
};

export const DOT_FILL: Record<Tone, string> = {
  root: 'fill-indigo-600 dark:fill-indigo-500',
  third: 'fill-amber-400',
  fifth: 'fill-emerald-700',
  seventh: 'fill-rose-600',
  extra: 'fill-sky-700',
  plain: 'fill-slate-500',
  ghost: 'fill-slate-300 dark:fill-slate-600',
  ok: 'fill-emerald-600',
  bad: 'fill-rose-600',
};
export const DOT_TEXT = (tone: Tone) => (tone === 'third' ? 'fill-slate-950' : tone === 'ghost' ? 'fill-slate-800 dark:fill-slate-100' : 'fill-white');

export const CHIP: Record<Tone, string> = {
  root: 'bg-indigo-600 text-white dark:bg-indigo-500',
  third: 'bg-amber-400 text-slate-950',
  fifth: 'bg-emerald-700 text-white',
  seventh: 'bg-rose-600 text-white',
  extra: 'bg-sky-700 text-white',
  plain: 'bg-slate-500 text-white',
  ghost: 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100',
  ok: 'bg-emerald-600 text-white',
  bad: 'bg-rose-600 text-white',
};

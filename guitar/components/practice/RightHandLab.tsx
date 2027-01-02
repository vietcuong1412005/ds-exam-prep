import { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';
import { CARD, FIELD } from '../../../src/components/layout/ui';
import { findPattern, patterns } from '../../lib/course';
import { href, navigate } from '../../lib/route';
import { patternStore, useStore } from '../../lib/storage';
import type { Pattern } from '../../types';
import { PatternPlayer } from './PatternPlayer';

/** Mẫu của Giuliani có id là số bài trong sách */
const isGiuliani = (id: string) => /^\d+$/.test(id);
const nameOf = ({ id, title }: Pattern) => (isGiuliani(id) ? `${id}. ${title}` : title);

const GROUPS = [
  { title: 'Giuliani, 20 mẫu đầu', has: ({ id }: Pattern) => Number(id) <= 20 },
  { title: 'Giuliani, chọn thêm', has: ({ id }: Pattern) => Number(id) > 20 },
  { title: 'Bossa', has: ({ id }: Pattern) => !isGiuliani(id) },
];

/** 20 mẫu đầu của Giuliani, vài bài chọn thêm và một mẫu bossa cho tay phải, chọn mẫu bên trái, tập bên phải */
export function RightHandLab({ item }: { item?: string }) {
  const best = useStore(patternStore);
  const pattern = findPattern(item) ?? patterns[0];
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const current = list.current?.querySelector<HTMLElement>('[aria-current]');
    if (current) list.current!.scrollTop = current.offsetTop - list.current!.clientHeight / 2;
  }, [pattern]);

  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <label className="flex items-center gap-3 font-medium lg:hidden">
          Mẫu
          <select value={pattern.id} onChange={(event) => navigate(`tay-phai/${event.target.value}`, { replace: true, keepScroll: true })} className={`${FIELD} min-w-0 flex-1`}>
            {GROUPS.map(({ title, has }) => (
              <optgroup key={title} label={title}>
                {patterns.filter(has).map((item) => (
                  <option key={item.id} value={item.id}>
                    {nameOf(item)}
                    {best[item.id] ? ` (${best[item.id]} BPM)` : ''}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <nav ref={list} aria-label="Các mẫu rải" className={`${CARD} relative hidden max-h-[38rem] overflow-y-auto p-2 lg:block`}>
          {GROUPS.map(({ title, has }) => (
            <div key={title}>
              <p className="px-3 pt-3 pb-1 text-sm font-semibold text-slate-600 dark:text-slate-400">{title}</p>
              {patterns
                .filter(has)
                .map(({ id, title }) => (
                  <a
                    key={id}
                    href={href(`tay-phai/${id}`)}
                    aria-current={id === pattern.id ? 'page' : undefined}
                    className={`flex min-h-10 items-center gap-2 rounded-lg px-3 py-1.5 ${id === pattern.id ? 'bg-brand-tint font-semibold text-brand-tint-ink' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                  >
                    <span className="w-7 shrink-0 text-right tabular-nums">{isGiuliani(id) ? id : ''}</span>
                    <span className="min-w-0 flex-1 leading-tight">{title}</span>
                    {best[id] && (
                      <span className="flex items-center gap-0.5 text-sm tabular-nums">
                        <Check className="h-3.5 w-3.5" aria-hidden />
                        {best[id]}
                      </span>
                    )}
                  </a>
                ))}
            </div>
          ))}
        </nav>
        <section className={`${CARD} min-w-0 p-4 sm:p-5`}>
          <h2 className="mb-2 text-lg font-semibold">
            {isGiuliani(pattern.id) ? `Giuliani số ${pattern.id}: ` : ''}
            {pattern.title}
          </h2>
          <PatternPlayer key={pattern.id} pattern={pattern} />
        </section>
      </div>
      <p className="mt-4 text-center text-sm text-slate-600 dark:text-slate-400">
        Số là số bài trong 120 bài tay phải của Giuliani, Op. 1a. Ngón tay ghi theo quy tắc chung: p các dây trầm, i dây 3, m dây 2, a dây 1.
      </p>
    </div>
  );
}

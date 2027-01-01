import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, EyeOff, Lightbulb } from 'lucide-react';
import type { VivaFactCard, VivaFactNumber } from '../../types/viva';
import { BUTTON, BUTTON_PRIMARY, CARD } from '../layout/ui';
import { MarkBadge, VivaFigure } from './VivaFigure';
import { VivaSketch } from './VivaSketch';

interface VivaFactsProps {
  title: string;
  cards: VivaFactCard[];
  onExit: () => void;
}

const toNumber = (value: string) => Number(value.replace(',', '.'));

function NumberTile({ item, hidden, onReveal }: { item: VivaFactNumber; hidden: boolean; onReveal: () => void }) {
  const label = (
    <span className="flex items-start gap-2 text-slate-600 dark:text-slate-400">
      {item.at !== undefined && <MarkBadge index={item.at} />}
      <span>{item.label}</span>
    </span>
  );
  const box = 'flex min-h-24 w-full flex-col justify-between gap-2 rounded-xl p-3 text-left sm:p-4';

  if (hidden) {
    return (
      <button
        type="button"
        onClick={onReveal}
        className={`${box} border-2 border-dashed border-slate-300 transition hover:border-indigo-500 dark:border-slate-700 dark:hover:border-indigo-400`}
      >
        {label}
        <span className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
          <span aria-hidden>?</span>
          <span className="sr-only">Chạm để xem số</span>
        </span>
      </button>
    );
  }

  const percent = item.limit ? (toNumber(item.value) / item.limit) * 100 : 0;
  return (
    <div className={`${box} border-2 border-transparent bg-slate-100 dark:bg-slate-800/70`}>
      {label}
      <div>
        <p className="flex flex-wrap items-baseline gap-x-1 text-2xl font-bold tabular-nums">
          {item.value}
          {item.unit && <span className="text-base font-medium text-slate-600 dark:text-slate-400">{item.unit}</span>}
        </p>
        {item.limit && (
          <>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-300 dark:bg-slate-700">
              <div
                className={`h-full rounded-full ${percent > 95 ? 'bg-orange-600 dark:bg-orange-400' : 'bg-indigo-600 dark:bg-indigo-400'}`}
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="mt-1 text-slate-600 dark:text-slate-400">tối đa {String(item.limit).replace('.', ',')}</p>
          </>
        )}
      </div>
    </div>
  );
}

/** Học số liệu bằng hình: mỗi lần một hình và vài con số, có thể che số để tự nhớ. */
export function VivaFacts({ title, cards, onExit }: VivaFactsProps) {
  const topRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [covering, setCovering] = useState(false);
  const [revealed, setRevealed] = useState<number[]>([]);
  const card = cards[index];
  const allShown = !covering || revealed.length === card.numbers.length;
  const isLast = index === cards.length - 1;

  const goTo = (next: number, cover = covering) => {
    setIndex(next);
    setCovering(cover);
    setRevealed([]);
    if ((topRef.current?.getBoundingClientRect().top ?? 0) < 0) topRef.current?.scrollIntoView({ block: 'start' });
  };

  return (
    <div ref={topRef} className={`${CARD} scroll-mt-20 space-y-5 p-5 sm:p-8`}>
      <div className="flex items-center justify-between gap-3">
        <p className="tabular-nums">
          {title}, hình {index + 1}/{cards.length}
        </p>
        <button type="button" onClick={onExit} className={BUTTON}>
          Dừng
        </button>
      </div>

      <h1 className="text-xl font-bold leading-snug sm:text-2xl">{card.title}</h1>

      {'sketch' in card.figure ? (
        <VivaSketch sketch={card.figure.sketch} blank={!allShown} />
      ) : (
        <VivaFigure key={`${title}-${index}`} crop={card.figure} badges covered={!allShown} />
      )}

      <div>
        <button
          type="button"
          onClick={() => {
            setCovering(allShown);
            setRevealed([]);
          }}
          className={BUTTON}
        >
          {allShown ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
          {allShown ? 'Che số để tự nhớ' : 'Hiện hết số'}
        </button>
      </div>

      <ul className={`grid grid-cols-2 gap-3 ${card.numbers.length % 4 ? 'sm:grid-cols-3' : 'sm:grid-cols-4'}`}>
        {card.numbers.map((item, i) => (
          <li key={item.label} className={`flex ${item.value.length > 6 ? 'col-span-2 sm:col-span-1' : ''}`}>
            <NumberTile
              item={item}
              hidden={covering && !revealed.includes(i)}
              onReveal={() => setRevealed((prev) => [...prev, i])}
            />
          </li>
        ))}
      </ul>

      {allShown && (
        <p className="flex gap-3 rounded-xl bg-amber-50 p-4 leading-relaxed text-amber-950 dark:bg-amber-500/10 dark:text-amber-100">
          <Lightbulb className="mt-1 h-5 w-5 shrink-0" aria-hidden />
          <span>{card.tip}</span>
        </p>
      )}

      <div className="flex flex-wrap justify-between gap-3">
        <button type="button" disabled={index === 0} onClick={() => goTo(index - 1)} className={BUTTON}>
          <ChevronLeft className="h-4 w-4" aria-hidden /> Hình trước
        </button>
        {!isLast ? (
          <button type="button" onClick={() => goTo(index + 1)} className={BUTTON_PRIMARY}>
            Hình tiếp <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        ) : covering ? (
          <button type="button" onClick={onExit} className={BUTTON_PRIMARY}>
            Xong
          </button>
        ) : (
          <button type="button" onClick={() => goTo(0, true)} className={BUTTON_PRIMARY}>
            Ôn lại, che số
          </button>
        )}
      </div>
    </div>
  );
}

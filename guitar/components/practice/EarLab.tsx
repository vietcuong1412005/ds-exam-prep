import { useState } from 'react';
import { CARD, FIELD, Segmented } from '../../../src/components/layout/ui';
import { schemas } from '../../lib/course';
import { chordKinds, findEar, intervals, type Direction } from '../../lib/ear';
import { navigate } from '../../lib/route';
import { earStore, useStore } from '../../lib/storage';
import { EarQuiz } from './EarQuiz';
import { LoopGuess } from './LoopGuess';

const KINDS = { quang: 'Quãng', 'hop-am': 'Hợp âm', vong: 'Vòng hợp âm' };
type Kind = keyof typeof KINDS;

/** Các nhóm âm từ dễ đến khó */
const LEVELS: Record<Kind, { label: string; items: string[] }[]> = {
  quang: [
    { label: 'Quãng 4, 5 và 8', items: ['i5', 'i7', 'i12'] },
    { label: 'Quãng 3 trưởng, thứ', items: ['i3', 'i4'] },
    { label: 'Quãng 2 đến quãng 5', items: ['i1', 'i2', 'i3', 'i4', 'i5', 'i7'] },
    { label: 'Quãng 6 và quãng 7', items: ['i8', 'i9', 'i10', 'i11'] },
    { label: 'Đủ 12 quãng', items: intervals.map(({ id }) => id) },
  ],
  'hop-am': [
    { label: 'Trưởng, thứ', items: ['cmaj', 'cm'] },
    { label: 'Bốn hợp âm ba nốt', items: ['cmaj', 'cm', 'cdim', 'caug'] },
    { label: 'Ba hợp âm bảy', items: ['cmaj7', 'c7', 'cm7'] },
    { label: 'Năm hợp âm bảy', items: ['cmaj7', 'c7', 'cm7', 'cm7b5', 'cdim7'] },
    { label: 'Trộn tất cả', items: chordKinds.map(({ id }) => id) },
  ],
  vong: [
    { label: 'Bốn hợp âm', items: ['singer', 'doo-wop', 'hopscotch'] },
    { label: 'Plagal', items: ['vamp', 'double-plagal', 'plagal-sigh'] },
    { label: 'Giọng thứ', items: ['lament', 'circle', 'aeolian-shuttle', 'dorian-shuttle'] },
    { label: 'Jazz', items: ['two-five-one', 'two-five-minor', 'turnaround', 'tritone-sub'] },
    { label: 'Trộn', items: ['singer', 'doo-wop', 'lament', 'circle', 'double-plagal', 'two-five-one'] },
  ],
};

export function EarLab({ item }: { item?: string }) {
  const kind: Kind = item && item in KINDS ? (item as Kind) : 'quang';
  const [levels, setLevels] = useState<Record<Kind, number>>({ quang: 0, 'hop-am': 0, vong: 0 });
  const [direction, setDirection] = useState<Direction>('up');
  const records = useStore(earStore);
  const level = levels[kind];
  const { items } = LEVELS[kind][level];
  const heard = (kind === 'quang' ? intervals : chordKinds).filter(({ id }) => records[id]);

  return (
    <div className="space-y-4">
      <section className={`${CARD} p-4 sm:p-5`}>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <Segmented label="Luyện nghe" value={kind} options={(Object.keys(KINDS) as Kind[]).map((value) => ({ value, label: KINDS[value] }))} onChange={(value) => navigate(`cam-am/${value}`, { replace: true, keepScroll: true })} />
          <label className="inline-flex items-center gap-2 text-sm font-medium">
            Mức
            <select value={level} onChange={(event) => setLevels({ ...levels, [kind]: Number(event.target.value) })} className={FIELD}>
              {LEVELS[kind].map(({ label }, i) => (
                <option key={label} value={i}>
                  {i + 1}. {label}
                </option>
              ))}
            </select>
          </label>
          {kind === 'quang' && (
            <label className="inline-flex items-center gap-2 text-sm font-medium">
              Chiều
              <select value={direction} onChange={(event) => setDirection(event.target.value as Direction)} className={FIELD}>
                <option value="up">Đi lên</option>
                <option value="down">Đi xuống</option>
                <option value="together">Cùng lúc</option>
              </select>
            </label>
          )}
        </div>
        <div className="mt-5">
          {kind === 'vong' ? (
            <LoopGuess key={level} options={schemas.filter(({ id }) => items.includes(id))} />
          ) : (
            <EarQuiz key={`${kind}${level}${direction}`} items={items.map(findEar)} direction={direction} />
          )}
        </div>
      </section>

      {kind !== 'vong' && heard.length > 0 && (
        <section className={`${CARD} p-4 sm:p-5`}>
          <h2 className="font-semibold">Tỉ lệ nghe đúng</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">Âm nào hay sai sẽ được hỏi nhiều hơn.</p>
          <ul className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-2">
            {heard.map(({ id, label }) => {
              const { ok, miss } = records[id];
              const rate = Math.round((ok / (ok + miss || 1)) * 100);
              return (
                <li key={id} className="grid grid-cols-[9.5rem_minmax(0,1fr)_4.5rem] items-center gap-3">
                  <span className="truncate">{label}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <span className={`block h-full rounded-full ${rate >= 80 ? 'bg-emerald-600' : 'bg-amber-500'}`} style={{ width: `${rate}%` }} />
                  </span>
                  <span className="text-right text-sm tabular-nums">
                    {ok}/{ok + miss}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

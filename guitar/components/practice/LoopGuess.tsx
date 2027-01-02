import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Square, Volume2, X } from 'lucide-react';
import { BUTTON, BUTTON_PRIMARY } from '../../../src/components/layout/ui';
import { playProgression } from '../../lib/progression';
import { COMMON, chordLabel, numeralLabel, numeralToChord, pretty } from '../../lib/theory.js';
import type { Player } from '../../lib/transport';
import type { Schema } from '../../types';

/** Phát một vòng hợp âm giấu tên ở giọng ngẫu nhiên, đoán xem là vòng nào */
export function LoopGuess({ options, onRight }: { options: Schema[]; onRight?: () => void }) {
  const draw = (before?: string) => {
    const pool = options.filter((option) => option.id !== before || options.length < 3);
    return { schema: pool[Math.floor(Math.random() * pool.length)], key: COMMON[Math.floor(Math.random() * 12)] };
  };
  const [round, setRound] = useState(() => draw());
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [picked, setPicked] = useState<Schema | null>(null);
  const [score, setScore] = useState({ ok: 0, total: 0 });
  const transport = useRef<Player | null>(null);
  useEffect(() => () => transport.current?.stop(), []);

  const play = ({ schema, key } = round) => {
    transport.current = playProgression({ chords: schema.numerals.map((numeral) => numeralToChord(numeral, key)), bpm: 104, style: schema.style, times: schema.numerals.length > 6 ? 1 : 2, onStop: () => setPlaying(false) });
    setPlaying(true);
    setStarted(true);
  };
  const pick = (option: Schema) => {
    const ok = option === round.schema;
    setPicked(option);
    setScore(({ ok: right, total }) => ({ ok: right + (ok ? 1 : 0), total: total + 1 }));
    if (ok) onRight?.();
  };
  const next = () => {
    const fresh = draw(round.schema.id);
    setRound(fresh);
    setPicked(null);
    play(fresh);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button type="button" className={`${started ? BUTTON : BUTTON_PRIMARY} min-h-12 min-w-36 text-base`} onClick={() => (playing ? transport.current?.stop() : play())}>
          {playing ? <Square className="h-5 w-5" aria-hidden /> : <Volume2 className="h-5 w-5" aria-hidden />}
          {playing ? 'Dừng' : started ? 'Nghe lại' : 'Nghe vòng bí mật'}
        </button>
        {score.total > 0 && (
          <span className="font-semibold tabular-nums">
            Đúng {score.ok}/{score.total}
          </span>
        )}
      </div>
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {options.map((option) => {
          const answer = picked && option === round.schema;
          const wrong = picked === option && !answer;
          return (
            <button
              key={option.id}
              type="button"
              disabled={!started || picked !== null}
              onClick={() => pick(option)}
              className={`flex min-h-14 items-center justify-between gap-3 rounded-xl border px-4 py-2 text-left transition ${
                answer
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-500/15'
                  : wrong
                    ? 'border-rose-600 bg-rose-50 dark:bg-rose-500/15'
                    : `border-slate-200 dark:border-slate-700 ${picked || !started ? 'text-slate-500 dark:text-slate-400' : 'hover:border-indigo-400 hover:bg-indigo-50/60 dark:hover:bg-indigo-500/10'}`
              }`}
            >
              <span>
                <span className="block font-semibold">{option.name}</span>
                {option.numerals.length <= 6 && <span className="block text-sm">{option.numerals.map(numeralLabel).join(' – ')}</span>}
              </span>
              {answer && <Check className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-label="Đáp án đúng" />}
              {wrong && <X className="h-5 w-5 shrink-0 text-rose-700 dark:text-rose-400" aria-label="Bạn chọn sai" />}
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex min-h-12 flex-wrap items-center justify-center gap-x-5 gap-y-3" aria-live="polite">
        {picked && (
          <>
            <p className="font-medium">
              {picked === round.schema ? 'Đúng rồi.' : `Chưa đúng, đây là ${round.schema.name}.`} {round.schema.numerals.length <= 6 && `Giọng ${pretty(round.key)}: ${round.schema.numerals.map((numeral) => chordLabel(numeralToChord(numeral, round.key))).join(' – ')}`}
            </p>
            <button type="button" className={BUTTON_PRIMARY} onClick={next}>
              Vòng tiếp
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { BUTTON_PRIMARY, CARD, FIELD, Segmented } from '../../../src/components/layout/ui';
import { click } from '../../lib/audio';
import { ACCENTS, beatsOf, clash, clicksFor, TIMES, type Accent, type Time } from '../../lib/metronome';
import { Transport, type Player } from '../../lib/transport';
import { BpmControl } from './Bpm';

interface BeatDotsProps {
  beats: number;
  /** Phách đang vang, null là đang dừng */
  beat: number | null;
  strong?: number[];
}
export function BeatDots({ beats, beat, strong = [0] }: BeatDotsProps) {
  return (
    <div className="flex justify-center gap-3" aria-hidden>
      {Array.from({ length: beats }, (_, i) => (
        <span
          key={i}
          className={`flex h-10 w-10 items-center justify-center rounded-full text-lg font-bold transition-colors duration-75 ${
            beat === i ? (strong.includes(i) ? 'bg-ink text-white dark:text-black' : 'bg-brand text-on-brand') : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
          }`}
        >
          {i + 1}
        </span>
      ))}
    </div>
  );
}

export function AccentSelect({ accent, time, split, onChange }: { accent: Accent; time: Time; split: number; onChange: (accent: Accent) => void }) {
  return (
    <label className="inline-flex items-center gap-2 text-sm font-medium">
      Nhấn
      <select value={accent} onChange={(event) => onChange(event.target.value as Accent)} className={FIELD}>
        {ACCENTS.map(({ id, label }) => (
          <option key={id} value={id} disabled={clash(id, time, split) !== null}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Máy đếm nhịp đứng riêng, dùng khi tập theo sách */
export function Metronome({ bpm: initial = 72 }: { bpm?: number }) {
  const [bpm, setBpm] = useState(initial);
  const [time, setTime] = useState<Time>('4/4');
  const [accent, setAccent] = useState<Accent>('phach');
  const [beat, setBeat] = useState<number | null>(null);
  const transport = useRef<Player | null>(null);
  const running = beat !== null;

  const start = (nextTime: Time, nextAccent: Accent) => {
    const clicks = clicksFor(nextTime, nextAccent);
    const beats = beatsOf(nextTime);
    transport.current = new Transport({
      bpm,
      cue: (i) => {
        const { beat: at, kind } = clicks[i % clicks.length];
        return { beat: Math.floor(i / clicks.length) * beats * 2 + at, play: (when) => click(kind, when) };
      },
      onCue: (cue) => setBeat(Math.floor(cue.beat) % beats),
      onStop: () => setBeat(null),
    });
    // Đặt sau cùng, vì bộ đếm cũ vừa bị dừng sẽ báo null
    setBeat(-1);
  };
  useEffect(() => () => transport.current?.stop(), []);

  const change = (nextTime: Time, wanted: Accent) => {
    const nextAccent = clash(wanted, nextTime, 2) ? 'phach' : wanted;
    setTime(nextTime);
    setAccent(nextAccent);
    if (running) start(nextTime, nextAccent);
  };

  return (
    <section aria-label="Máy đếm nhịp" className={`${CARD} p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
        <BeatDots beats={beatsOf(time)} beat={beat} strong={accent === 'backbeat' ? [1, 3] : [0]} />
        <button type="button" className={`${BUTTON_PRIMARY} min-w-28`} onClick={() => (running ? transport.current?.stop() : start(time, accent))}>
          {running ? <Square className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
          {running ? 'Dừng' : 'Đếm nhịp'}
        </button>
        <BpmControl
          bpm={bpm}
          onChange={(next) => {
            setBpm(next);
            transport.current?.setBpm(next);
          }}
        />
        <Segmented label="Số chỉ nhịp" value={time} options={TIMES.map((value) => ({ value, label: value }))} onChange={(value) => change(value, accent)} />
        <AccentSelect accent={accent} time={time} split={2} onChange={(value) => change(time, value)} />
      </div>
    </section>
  );
}

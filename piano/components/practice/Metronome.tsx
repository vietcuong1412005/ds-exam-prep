import { useEffect, useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { BUTTON_PRIMARY, CARD, Segmented } from '../../../src/components/layout/ui';
import { Transport } from '../../lib/transport';
import { BpmControl } from './Bpm';

type Time = '4/4' | '3/4' | '2/4';
const TIMES: Time[] = ['4/4', '3/4', '2/4'];

interface MetronomeProps {
  /** Khoảng BPM gợi ý của bài đang học */
  range?: [number, number];
  time?: string;
}

export function Metronome({ range, time: initialTime = '4/4' }: MetronomeProps) {
  const [bpm, setBpm] = useState(range?.[0] ?? 72);
  const [time, setTime] = useState<Time>(TIMES.find((item) => item === initialTime) ?? '4/4');
  const [half, setHalf] = useState(false);
  const [beat, setBeat] = useState<number | null>(null);
  const transport = useRef<Transport | null>(null);
  const running = beat !== null;
  const beats = Number(time[0]);

  const start = (options: { time: Time; half: boolean }) => {
    const count = Number(options.time[0]);
    const step = options.half ? 0.5 : 1;
    transport.current = new Transport({
      bpm,
      cue: (i) => {
        const at = i * step;
        return { beat: at, click: !Number.isInteger(at) ? 'sub' : at % count === 0 ? 'strong' : 'beat' };
      },
      onCue: (cue) => Number.isInteger(cue.beat) && setBeat(cue.beat % count),
      onStop: () => setBeat(null),
    });
    // Đặt sau cùng, vì bộ đếm cũ vừa bị dừng sẽ báo null
    setBeat(-1);
  };
  useEffect(() => () => transport.current?.stop(), []);

  const change = (next: Partial<{ time: Time; half: boolean }>) => {
    const options = { time, half, ...next };
    setTime(options.time);
    setHalf(options.half);
    if (running) start(options);
  };

  return (
    <section aria-label="Máy đếm nhịp" className={`${CARD} p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Máy đếm nhịp</h2>
        {range && (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Gợi ý cho bài này: {range[0]}–{range[1]} BPM
          </p>
        )}
      </div>
      <div className="mt-4 flex justify-center gap-4" aria-hidden>
        {Array.from({ length: beats }, (_, i) => (
          <span
            key={i}
            className={`flex h-11 w-11 items-center justify-center rounded-full text-lg font-bold transition-colors duration-75 ${
              beat === i ? (i === 0 ? 'bg-ink text-white dark:text-black' : 'bg-brand text-on-brand') : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {i + 1}
          </span>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        <button type="button" className={`${BUTTON_PRIMARY} min-w-28`} onClick={() => (running ? transport.current?.stop() : start({ time, half }))}>
          {running ? <Square className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
          {running ? 'Dừng' : 'Bắt đầu'}
        </button>
        <BpmControl
          bpm={bpm}
          onChange={(next) => {
            setBpm(next);
            transport.current?.setBpm(next);
          }}
        />
        <Segmented label="Số chỉ nhịp" value={time} options={TIMES.map((value) => ({ value, label: value }))} onChange={(value) => change({ time: value })} />
        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={half} onChange={(event) => change({ half: event.target.checked })} className="h-4 w-4 accent-brand-line" />
          Thêm tiếng “và”
        </label>
      </div>
    </section>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { BUTTON } from '../../../src/components/layout/ui';
import { useNotePress } from '../../lib/input';
import { isBlack, midiOf, noteLabel } from '../../lib/music';
import type { Hand as Side } from '../../lib/notation.js';
import { settingsStore, useStore } from '../../lib/storage';
import { Transport } from '../../lib/transport';
import { HandKeys } from './Hand';
import { PlayButton, Readout, sound, type SimProps } from './parts';

export interface ScaleWalkConfig {
  hand: Side;
  notes: string[];
  fingers: number[];
  /** Vị trí các nốt mà cả bàn tay nhấc sang chỗ mới, không luồn ngón */
  shifts?: number[];
}

/** Hai nốt liền nhau thuộc cùng một thế tay nếu ngón và phím đi cùng chiều */
const sameShape = (turn: number, notes: number[], fingers: number[], i: number) => (fingers[i + 1] - fingers[i]) * turn * (notes[i + 1] - notes[i]) > 0;

/** Bàn tay đi dọc thang âm, thấy rõ lúc ngón cái luồn hoặc ngón 3 vắt qua */
export function ScaleWalk({ config, onDone }: SimProps<ScaleWalkConfig>) {
  const { hand, fingers, shifts = [] } = config;
  const notes = config.notes.map(midiOf);
  const turn = hand === 'rh' ? 1 : -1;
  const last = notes.length - 1;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const transport = useRef<Transport | null>(null);
  const { noteNames } = useStore(settingsStore);
  useEffect(() => () => transport.current?.stop(), []);
  useEffect(() => {
    if (index === last) onDone();
  }, [index, last, onDone]);

  const go = (next: number, play = true) => {
    const at = Math.min(last, Math.max(0, next));
    setIndex(at);
    if (play) sound(notes[at]);
  };
  // Bấm đúng phím kế tiếp trên đàn thì bàn tay cũng đi tiếp
  useNotePress(
    useCallback(
      (midi: number) => setIndex((prev) => (midi === notes[prev + 1] ? prev + 1 : prev)),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [config]
    )
  );

  const play = () => {
    transport.current = new Transport({
      bpm: 66,
      cue: (i) => (i <= last ? { beat: i, notes: [{ midi: notes[i], beats: 0.96 }] } : i === last + 1 ? { beat: i } : null),
      onCue: (_, i) => i <= last && setIndex(i),
      onStop: () => setPlaying(false),
    });
    setPlaying(true);
  };

  const joined = (i: number) => !shifts.includes(i + 1) && sameShape(turn, notes, fingers, i);
  // Thế tay hiện tại: các nốt trước sau có ngón đi liền mạch
  let from = index;
  let to = index;
  while (from > 0 && joined(from - 1)) from--;
  while (to < last && joined(to)) to++;
  const placed = new Map<number, number>();
  for (let i = from; i <= to; i++) placed.set(fingers[i], notes[i]);
  const white = (midi: number, steps: number) => {
    let at = midi;
    for (let left = Math.abs(steps); left > 0; ) {
      at += Math.sign(steps);
      if (!isBlack(at)) left--;
    }
    return at;
  };
  const keys = [1, 2, 3, 4, 5].map((finger) => {
    if (placed.has(finger)) return placed.get(finger)!;
    const near = [...placed.keys()].sort((a, b) => Math.abs(a - finger) - Math.abs(b - finger))[0];
    return white(placed.get(near)!, (finger - near) * turn);
  });
  // Nốt cuối của thế tay: ngón kế tiếp đã phải chờ sẵn ở phím mới
  const crosses = index === to && to < last && !shifts.includes(to + 1);
  const crossing = crosses ? fingers[index + 1] : null;
  if (crossing) keys[crossing - 1] = notes[index + 1];
  const anchor = [...placed.keys()].filter((finger) => finger !== 1);

  const low = Math.floor(Math.min(...notes) / 12) * 12;
  const text = crossing
    ? crossing === 1
      ? `Ngón cái luồn dưới lòng bàn tay, chờ sẵn ở ${noteLabel(config.notes[index + 1], noteNames, false)}`
      : `Ngón ${crossing} vắt qua ngón cái, sang ${noteLabel(config.notes[index + 1], noteNames, false)}`
    : shifts.includes(index + 1)
      ? `Nhìn sẵn chỗ đáp: ngón ${fingers[index + 1]} ở ${noteLabel(config.notes[index + 1], noteNames, false)}`
      : `Ngón ${fingers[index]} ở ${noteLabel(config.notes[index], noteNames, false)}`;

  return (
    <div className="space-y-5">
      <ol className="flex justify-center gap-1 sm:gap-2">
        {config.notes.map((name, i) => (
          <li key={i} className="flex items-center">
            <button
              type="button"
              aria-current={i === index ? 'step' : undefined}
              aria-label={`${noteLabel(name, noteNames, false)}, ngón ${fingers[i]}`}
              onClick={() => go(i)}
              className={`flex w-9 flex-col items-center rounded-xl border-2 py-1 transition sm:w-12 ${
                i === index ? 'border-indigo-600 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-500/15' : 'border-transparent bg-slate-100 dark:bg-slate-800'
              }`}
            >
              <span className={`text-lg font-bold ${i > 0 && !joined(i - 1) ? 'text-rose-600 dark:text-rose-400' : ''}`}>{fingers[i]}</span>
              <span className="text-xs text-slate-600 dark:text-slate-400">{noteLabel(name, noteNames, false).replace(' thăng', '♯').replace(' giáng', '♭')}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className={BUTTON} disabled={index === 0} onClick={() => go(index - 1)}>
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Nốt trước
        </button>
        <button type="button" className={BUTTON} disabled={index === last} onClick={() => go(index + 1)}>
          Nốt sau
          <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
        <PlayButton playing={playing} onPlay={play} onStop={() => transport.current?.stop()} label="Xem cả thang" />
      </div>
      <Readout>{text}</Readout>
      <HandKeys low={low} high={low + 23} height={160} marks={new Map([[notes[index], { hand }]])} hands={[{ side: hand, keys, crossing, down: new Set([fingers[index]]), anchor: anchor.length ? anchor : undefined }]} />
    </div>
  );
}

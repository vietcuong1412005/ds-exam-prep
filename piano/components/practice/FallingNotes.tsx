import { useEffect, useRef } from 'react';
import { isBlack } from '../../lib/music';
import type { TimedEvent } from '../../lib/notation.js';
import type { KeyGeometry } from '../keyboard/Keyboard';

interface FallingNotesProps {
  geometry: KeyGeometry;
  events: TimedEvent[];
  /** Nhóm nốt đang chờ bấm */
  index: number;
  missed: number[];
  playing: boolean;
  beatNow: () => number | null;
}

/** Nốt rơi xuống đúng phím của nó; khi tự đánh thì nốt dừng ở mép phím chờ bấm */
export function FallingNotes({ geometry, events, index, missed, playing, beatNow }: FallingNotesProps) {
  const layer = useRef<HTMLDivElement>(null);
  const shown = useRef(events[0]?.beat ?? 0);
  // Nốt ngắn nhất vẫn phải đủ cao để đọc được số ngón
  const shortest = Math.min(...events.flatMap((event) => event.notes.map((note) => note.beats)));
  const perBeat = Math.min(96, Math.max(44, 24 / shortest));
  const waiting = index < events.length ? events[index].beat : (events[0]?.beat ?? 0);

  useEffect(() => {
    const put = (beat: number) => {
      shown.current = beat;
      if (layer.current) layer.current.style.transform = `translateY(${beat * perBeat}px)`;
    };
    let frame = 0;
    if (playing) {
      frame = requestAnimationFrame(function draw() {
        const beat = beatNow();
        if (beat !== null) put(beat);
        frame = requestAnimationFrame(draw);
      });
    } else {
      const from = shown.current;
      const startedAt = performance.now();
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      frame = requestAnimationFrame(function draw(now) {
        const t = still ? 1 : Math.min(1, Math.max(0, (now - startedAt) / 200));
        put(from + (waiting - from) * (1 - (1 - t) ** 3));
        if (t < 1) frame = requestAnimationFrame(draw);
      });
    }
    return () => cancelAnimationFrame(frame);
  }, [playing, waiting, perBeat, beatNow]);

  const { unit, x } = geometry;
  return (
    <div aria-hidden className="relative h-[clamp(150px,100dvh-620px,380px)] overflow-hidden rounded-t-xl bg-slate-900">
      <div ref={layer} className="absolute inset-x-0 bottom-0 h-0">
        {events.map((event, i) =>
          event.notes.map((note) => {
            const center = x(note.midi);
            // Nốt đã qua thì chìm sau bàn phím, không cần vẽ
            if (center === null || (!playing && i < index - 1)) return null;
            const black = isBlack(note.midi);
            const width = unit * (black ? 0.58 : 0.86);
            const tone = !playing && i < index ? (missed.includes(i) ? 'bg-rose-500' : 'bg-emerald-500') : note.hand === 'rh' ? 'bg-indigo-500' : 'bg-teal-600';
            return (
              <div
                key={`${i}-${note.midi}`}
                className={`absolute flex items-end justify-center rounded-md border border-slate-950/40 pb-1 text-sm leading-none font-bold text-white ${tone} ${black ? 'z-10 brightness-75' : ''}`}
                style={{ left: center - width / 2, width, height: Math.max(20, note.beats * perBeat - 3), bottom: event.beat * perBeat }}
              >
                {note.finger}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { beatsPerMeasure, buildTimeline, type Hands, type TimedEvent } from '../../lib/notation.js';
import { midiOf } from '../../lib/music';
import { Transport, type Cue } from '../../lib/transport';
import type { Example } from '../../types';

interface PlayOptions {
  bpm: number;
  hands?: Hands;
  /** Gõ nhịp kèm theo và đếm trước một ô */
  click?: boolean;
}

/** Đánh mẫu một đoạn nhạc; event là nhóm nốt đang vang để tô sáng */
export function useScorePlayer(score: Example) {
  const transport = useRef<Transport | null>(null);
  const [playing, setPlaying] = useState(false);
  const [event, setEvent] = useState<TimedEvent | null>(null);

  const stop = useCallback(() => transport.current?.stop(), []);
  useEffect(() => stop, [stop, score]);

  const play = ({ bpm, hands = 'both', click = false }: PlayOptions) => {
    const { events, length, measureStarts } = buildTimeline(score, hands);
    const full = beatsPerMeasure(score.time);
    const cues = new Map<number, Cue & { event?: TimedEvent }>();
    const at = (beat: number) => {
      const key = Math.round(beat * 960);
      if (!cues.has(key)) cues.set(key, { beat });
      return cues.get(key)!;
    };
    if (click) {
      const shift = score.pickup ? full - score.pickup : 0;
      const once = score.repeat ? length / 2 : length;
      const strong = new Set(measureStarts.slice(score.pickup ? 1 : 0, -1).flatMap((beat) => (score.repeat ? [beat, beat + once] : [beat])));
      for (let beat = -full - shift; beat < length; beat++) at(beat).click = (beat < 0 ? (beat + shift + full) % full === 0 : strong.has(beat)) ? 'strong' : 'beat';
    }
    for (const item of events) {
      const cue = at(item.beat);
      cue.event = item;
      cue.notes = item.notes.map((note) => ({ midi: midiOf(note.name), beats: note.beats * 0.96 }));
    }
    at(length);
    const list = [...cues.values()].sort((a, b) => a.beat - b.beat);
    transport.current = new Transport({
      bpm,
      cue: (i) => list[i] ?? null,
      onCue: (_, i) => list[i].event && setEvent(list[i].event!),
      onStop: () => {
        setPlaying(false);
        setEvent(null);
      },
    });
    // Đặt sau cùng, vì lượt phát cũ vừa bị dừng sẽ báo false
    setPlaying(true);
  };
  const setBpm = useCallback((bpm: number) => transport.current?.setBpm(bpm), []);

  /** Phách đang nghe thấy; null khi không phát */
  const beatNow = useCallback(() => transport.current?.beat ?? null, []);

  return { playing, event, play, stop, setBpm, beatNow };
}

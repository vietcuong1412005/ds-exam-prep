import type { Style } from '../types';
import { playNote, ride, slap, strum } from './audio';
import { midisOf, parseChord, voicing } from './theory.js';
import { Transport, type Cue } from './transport';

/** Mỗi kiểu đệm là danh sách việc trong một ô nhịp 4 phách */
type Hit = { at: number; play: (chord: string, when: number, beat: number, bar: number) => void };

const down = (at: number, velocity: number, length: number): Hit => ({ at, play: (chord, when, beat) => strum(voicing(chord), when, { velocity, duration: length * beat }) });
const up = (at: number, velocity: number, length: number): Hit => ({ at, play: (chord, when, beat) => strum(voicing(chord), when, { velocity, duration: length * beat, up: true }) });
const THIRD = 2 / 3;

/** Nốt trầm của bossa: gốc rồi bậc 5 */
const bass = (at: number, fifth: boolean): Hit => ({
  at,
  play: (chord, when, beat) => {
    const low = midisOf(voicing(chord))[0];
    const interval = parseChord(chord).degrees.includes('b5') ? 6 : 7;
    playNote(fifth ? (low + interval > 52 ? low + interval - 12 : low + interval) : low, when, 1.4 * beat, 0.8);
  },
});
/** Ba dây trên gảy cùng lúc */
const pinch = (at: number, bars: 0 | 1): Hit => ({ at, play: (chord, when, beat, bar) => bar % 2 === bars && midisOf(voicing(chord)).slice(-3).forEach((midi) => playNote(midi, when, 0.6 * beat, 0.55)) });

const STYLES: Record<Style, Hit[]> = {
  hold: [down(0, 0.6, 3.8)],
  pop: [down(0, 0.65, 1), down(1, 0.5, 0.5), up(1.5, 0.4, 1), up(2.5, 0.45, 0.5), down(3, 0.5, 0.5), up(3.5, 0.4, 0.5)],
  swing: [
    ...[0, 1, 2, 3].map((at) => down(at, at % 2 ? 0.55 : 0.42, 0.55)),
    ...[0, 1, 1 + THIRD, 2, 3, 3 + THIRD].map((at): Hit => ({ at, play: (_, when) => ride(when, at % 2 === 1 ? 0.12 : 0.07) })),
  ],
  blues: [
    ...[0, 1, 2, 3].flatMap((at) => [down(at, at % 2 ? 0.58 : 0.5, 0.5), up(at + THIRD, 0.32, 0.25)]),
    ...[1, 3].map((at): Hit => ({ at, play: (_, when) => slap(when, 0.16) })),
  ],
  bossa: [bass(0, false), bass(1.5, false), bass(2, true), bass(3.5, true), pinch(0, 0), pinch(1, 0), pinch(2.5, 0), pinch(0.5, 1), pinch(1.5, 1), pinch(3, 1)],
};
for (const hits of Object.values(STYLES)) hits.sort((a, b) => a.at - b.at);

interface PlayOptions {
  chords: string[];
  bpm: number;
  style?: Style;
  /** Số lần lặp, mặc định lặp mãi */
  times?: number;
  onBar?: (index: number, round: number) => void;
  onEnd?: () => void;
  onStop?: () => void;
}

interface BarCue extends Cue {
  bar: number;
  start: boolean;
}

/** Phát một vòng hợp âm, mỗi hợp âm một ô nhịp */
export function playProgression({ chords, bpm, style = 'pop', times = Infinity, onBar, onEnd, onStop }: PlayOptions) {
  const hits = STYLES[style];
  return new Transport<BarCue>({
    bpm,
    cue: (i) => {
      const bar = Math.floor(i / hits.length);
      const hit = hits[i % hits.length];
      // Ngân thêm một hợp âm đầu vòng để câu nhạc kết được, chỉ khi có số lần lặp
      if (bar >= chords.length * times) return i === hits.length * chords.length * times ? { beat: bar * 4, bar, start: false, play: () => {} } : null;
      const chord = chords[bar % chords.length];
      return { beat: bar * 4 + hit.at, bar, start: i % hits.length === 0, play: (when, beat) => hit.play(chord, when, beat, bar) };
    },
    onCue: ({ bar, start }) => start && onBar?.(bar % chords.length, Math.floor(bar / chords.length)),
    onEnd,
    onStop,
  });
}

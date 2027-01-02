export type Duration = 'w' | 'h' | 'q' | 'e' | 's';
export type Hand = 'rh' | 'lh';
export type Hands = 'both' | Hand;

export interface Pitch {
  name: string;
  letter: string;
  octave: number;
  acc: -1 | 0 | 1;
  step: number;
  midi: number;
}

export interface Token {
  id: string;
  kind: 'note' | 'rest' | 'space';
  pitches: Pitch[];
  dur: Duration;
  dotted: boolean;
  triplet: boolean;
  tie: boolean;
  staccato: boolean;
  slurStart: boolean;
  slurEnd: boolean;
  fingers: number[];
  beats: number;
  /** Phách bắt đầu, tính từ đầu ô nhịp */
  start: number;
}

export interface ScoreText {
  rh?: string;
  lh?: string;
  time: string;
  /** Số phách của ô nhịp lấy đà */
  pickup?: number;
  /** Chơi lại từ đầu một lần */
  repeat?: boolean;
}

export interface TimedNote {
  hand: Hand;
  midi: number;
  name: string;
  finger: number | null;
  beats: number;
  ids: string[];
}

export interface TimedEvent {
  beat: number;
  measure: number;
  notes: TimedNote[];
}

export interface Timeline {
  events: TimedEvent[];
  /** Tổng số phách */
  length: number;
  measureStarts: number[];
}

export const BEATS: Record<Duration, number>;
export function parsePitch(name: string): Pitch;
export function parsePart(text: string, hand: string): Token[][];
export function sumBeats(measure: Token[]): number;
export function beatsPerMeasure(time: string): number;
export function scoreErrors(score: ScoreText): string[];
export function buildTimeline(score: Pick<ScoreText, 'rh' | 'lh' | 'repeat'>, hands?: Hands): Timeline;

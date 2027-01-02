import type { ScoreText } from './lib/notation.js';

export type LessonType = 'theory' | 'technique' | 'rhythm' | 'exercise' | 'song' | 'scale_chord' | 'etude';
export type Clef = 'treble' | 'bass';

/** Một bài trong lessons.json, giữ đúng tên trường của file gốc */
export interface Lesson {
  order: number;
  playlistIndex: number;
  moduleId: string;
  lessonCode: string;
  title: string;
  videoId: string;
  youtubeUrl: string;
  embedUrl: string;
  duration: string;
  durationSec: number;
  lessonType: LessonType;
  skills: string[];
  practiceConfig: {
    clef: Clef | 'grand';
    timeSignature: string;
    bpmRange: [number, number];
    notes: string[];
  };
}

/** Phần biên soạn thêm cho từng bài */
export interface LessonNote {
  title: string;
  goal: string;
  points: string[];
  tips: string[];
  drills: string[];
  rhythms: string[];
  /** Hóa biểu khi luyện đọc nốt: 1 là Sol trưởng, -1 là Fa trưởng */
  keySig?: number;
}

export interface Example extends ScoreText {
  caption?: string;
  keySig?: number;
  /** Mặc định tay phải khóa Sol, tay trái khóa Fa */
  lhClef?: Clef;
  rhClef?: Clef;
  bpm?: number;
  /** Hiện cách đếm dưới nốt */
  counts?: boolean;
}

export interface Section {
  title: string;
  body: string[];
  example?: Example;
  /** Phím tô sáng trên hình bàn phím */
  keys?: { notes: string[]; caption: string };
  table?: { head: string[]; rows: string[][] };
}

export type BookId = 'omt' | 'beyer' | 'czerny';

export interface BookRef {
  book: BookId;
  /** Trang của file PDF */
  page: number;
  label: string;
  note: string;
}

export interface Stage {
  id: string;
  title: string;
  lead: string;
  sections: Section[];
  tips: string[];
  refs: BookRef[];
}

export interface Drill extends Example {
  id: string;
  stage: string;
  title: string;
  focus: string;
  bpm: number;
  /** Nguồn trong sách; không có nghĩa là bài tự soạn */
  source?: string;
}

export interface RhythmPattern {
  id: string;
  stage: string;
  title: string;
  focus: string;
  time: string;
  bpm: number;
  /** Viết như một bè, cao độ luôn là B4 */
  part: string;
  pickup?: number;
}

export interface QuizQuestion {
  id: string;
  stage: string;
  question: string;
  options: string[];
  /** Vị trí đáp án đúng trong options */
  answer: number;
  explain: string;
  source: string;
  example?: Example;
}

/** Một chặng trong resources.json, giữ đúng tên trường của file guitar_resources.json gốc */
export interface SourceModule {
  id: string;
  folder: string;
  title: string;
  localPdfs: string[];
  localMarkdowns?: string[];
  webLinks: { title: string; url: string }[];
  videos: SourceVideo[];
}
export interface SourceVideo {
  order: number;
  title: string;
  videoId: string;
  youtubeUrl: string;
  embedUrl: string;
}

/** Một việc tập với đàn thật; đánh dấu và ghi BPM đạt được */
export interface Task {
  /** Tiến độ lưu theo id, không đổi */
  id: string;
  text: string;
  detail?: string;
  /** Tốc độ nên đạt */
  bpm?: number;
  /** Trang trong web để tập cùng, ví dụ tay-phai/3 */
  tool?: string;
}

export interface Stage {
  id: string;
  title: string;
  lead: string;
  /** Cách dùng từng cuốn sách trong thư mục của chặng, theo thứ tự localPdfs */
  books: string[];
  tasks: Task[];
}

/** Một bước của bài học: mô phỏng hoặc câu hỏi */
export interface Step {
  title: string;
  text?: string;
  /** Tên mô phỏng trong components/sims/index.tsx, config theo kiểu của mô phỏng đó */
  sim?: string;
  config?: unknown;
  quiz?: string[];
}

/** Một bài trong lộ trình; số thứ tự là vị trí trong path.json */
export interface PathLesson {
  /** Tiến độ lưu theo id, không đổi */
  id: string;
  stage: string;
  title: string;
  goal: string;
  steps: Step[];
  recap: string[];
  /** videoId của video đi kèm */
  video?: string;
}

/** Cách đệm khi phát một vòng hợp âm */
export type Style = 'pop' | 'swing' | 'blues' | 'hold' | 'bossa';

/** Một vòng hợp âm có tên, dùng chung cho bài học và sổ tay */
export interface Schema {
  id: string;
  name: string;
  /** Mỗi phần tử là một ô nhịp, bậc so với gam trưởng */
  numerals: string[];
  key: string;
  style?: Style;
  note: string;
  songs?: string;
}

/** Một bước trong mẫu rải: mỗi phần tử là ngón + dây, ví dụ p5; rỗng là nghỉ */
export type PatternStep = string[];
export interface Pattern {
  /** Số bài trong 120 bài Giuliani Op. 1a, hoặc tên với mẫu thêm (bossa) */
  id: string;
  title: string;
  /** Số nốt trong một phách */
  split: 1 | 2 | 3 | 4;
  /** Mẫu cho hợp âm C và G7, lặp lại cho đầy ô nhịp */
  C: PatternStep[];
  G7: PatternStep[];
  tip: string;
}

export interface Topic {
  id: string;
  title: string;
}
export interface QuizQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  /** Vị trí đáp án đúng trong options */
  answer: number;
  explain: string;
  source: string;
  /** Hợp âm phát được sau khi trả lời, mỗi hợp âm một ô nhịp */
  play?: string[];
}

/** Một mục trong sổ tay */
export interface NoteSection {
  id: string;
  title: string;
  body: string[];
  table?: { head: string[]; rows: string[][]; /** Cột chứa hợp âm bấm nghe được */ play?: number };
  /** id các vòng trong schemas.json */
  schemas?: string[];
}
export interface NoteGroup {
  id: string;
  title: string;
  sections: NoteSection[];
}

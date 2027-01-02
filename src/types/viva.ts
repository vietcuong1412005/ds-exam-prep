/** Một ý thầy chờ nghe. `keys`: chỉ cần khớp một cụm; "a&b" là phải có cả hai. */
export interface VivaPoint {
  text: string;
  keys: string[];
}

export type VivaSheet = 'plan' | 'front' | 'iso' | 'shaft1' | 'shaft2' | 'shaft3' | 'load';

/** Một vùng cắt từ bản vẽ hoặc thuyết minh, tọa độ theo `SHEETS` trong VivaFigure.tsx */
export interface VivaCrop {
  sheet: VivaSheet;
  /** [x, y, rộng, cao] */
  view: number[];
  /** Khung chỉ vào chi tiết: [x, y, rộng, cao], thêm số 1 ở cuối là hình tròn */
  marks: number[][];
  /** Khung làm lộ đáp án nên chỉ hiện sau khi trả lời */
  hideMarks?: boolean;
  /** Chỗ bản vẽ in sẵn con số, bị che khi đang tự nhớ */
  covers?: number[][];
}

export type VivaSketch =
  | { kind: 'chain'; values?: boolean }
  | { kind: 'key' }
  | { kind: 'cycle'; title: string; pulsating?: boolean }
  | { kind: 'fit'; title: string; zones: { label: string; low: number; high: number }[] };

/** Hình và số liệu hiện sau khi trả lời */
export interface VivaEvidence {
  figure?: VivaCrop;
  sketch?: VivaSketch;
  bars?: { label: string; value: number; limit: number; unit: string }[];
  rows?: [string, string][];
}

export interface VivaPrompt {
  ask: string;
  points: VivaPoint[];
  answer: string;
  /** Hình hiện cùng câu hỏi */
  figure?: VivaCrop | { sketch: VivaSketch };
  data?: VivaEvidence;
}

export interface VivaQuestion extends VivaPrompt {
  id: string;
  /** Bốn lựa chọn khi luyện trắc nghiệm, câu đầu tiên là đáp án đúng (thứ tự được xáo khi hiện) */
  choices: [string, string, string, string];
  /** Câu thầy hỏi xoáy thêm */
  follow?: VivaPrompt;
}

export interface VivaTopic {
  id: string;
  title: string;
  questions: VivaQuestion[];
}

export interface VivaFactNumber {
  label: string;
  value: string;
  unit?: string;
  /** Thứ tự khung trong `figure.marks` mà con số này nói tới */
  at?: number;
  /** Giới hạn cho phép, hiện thành thanh so sánh */
  limit?: number;
}

/** Một hình và vài con số cần thuộc, `tip` là mẹo nhớ hoặc lý do */
export interface VivaFactCard {
  title: string;
  figure: VivaCrop | { sketch: VivaSketch };
  numbers: VivaFactNumber[];
  tip: string;
}

export interface VivaFactGroup {
  /** Nằm trong địa chỉ web */
  id: string;
  title: string;
  cards: VivaFactCard[];
}

export interface VivaData {
  topics: VivaTopic[];
  facts: VivaFactGroup[];
}

/** Kết quả gần nhất của từng câu, lưu ở `viva-progress` */
export type VivaProgress = Record<string, 'ok' | 'weak'>;

/** Hình tương tác trong `src/components/viva/sims/` */
export type VivaSim =
  | 'rack'
  | 'lever'
  | 'updown'
  | 'power'
  | 'train'
  | 'module'
  | 'force'
  | 'shaft'
  | 'key'
  | 'bearing'
  | 'oil'
  | 'fit';

export interface VivaLesson {
  /** Giữ nguyên, các bài đã học lưu theo id ở `viva-lessons` */
  id: string;
  title: string;
  /** Câu hỏi dẫn vào bài */
  question: string;
  sim?: VivaSim;
  figure?: VivaCrop;
  /** Việc cần làm với hình */
  tryIt: string;
  /** Điều rút ra từ hình */
  takeaways: string[];
  calc: { say: string; math: string; result: string }[];
  /** Mục trong thuyết minh */
  source: string;
  /** Id câu hỏi trong `viva.json` để tự kiểm tra cuối bài */
  checks: string[];
}

export interface VivaChapter {
  title: string;
  lessons: VivaLesson[];
}

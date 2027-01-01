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
  /** Câu thầy hỏi xoáy thêm */
  follow?: VivaPrompt;
}

export interface VivaTopic {
  id: string;
  title: string;
  questions: VivaQuestion[];
}

export interface VivaData {
  topics: VivaTopic[];
  facts: { title: string; rows: [string, string][] }[];
}

/** Kết quả gần nhất của từng câu, lưu ở `viva-progress` */
export type VivaProgress = Record<string, 'ok' | 'weak'>;

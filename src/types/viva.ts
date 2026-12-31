/** Một ý thầy chờ nghe. `keys`: chỉ cần khớp một cụm; "a&b" là phải có cả hai. */
export interface VivaPoint {
  text: string;
  keys: string[];
}

export interface VivaPrompt {
  ask: string;
  points: VivaPoint[];
  answer: string;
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

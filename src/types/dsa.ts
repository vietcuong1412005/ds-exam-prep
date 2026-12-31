export interface DataStructureComplexity {
  access: { average: string; worst: string };
  search: { average: string; worst: string };
  insert: { average: string; worst: string };
  delete: { average: string; worst: string };
  bestOverview: string;
  averageOverview: string;
  worstOverview: string;
  space: string;
}

export interface DataStructureEntry {
  id: string;
  name: string;
  englishTerm: string;
  category: 'data-structure';
  tagline: string;
  complexity: DataStructureComplexity;
  summary: string;
  keyPoints: string[];
  examTips: string[];
  codeTitle: string;
  codeCpp: string;
}

export interface SortingComplexity {
  best: string;
  average: string;
  worst: string;
  space: string;
}

export interface SortingAlgorithmEntry {
  id: string;
  name: string;
  englishTerm: string;
  category: 'sorting';
  tagline: string;
  stable: boolean;
  inPlace: boolean;
  complexity: SortingComplexity;
  summary: string;
  keyPoints: string[];
  examTips: string[];
  codeTitle: string;
  codeCpp: string;
}

export interface QuickFormulaEntry {
  id: string;
  title: string;
  englishTerm: string;
  items: { label: string; detail: string }[];
}

export interface CheatSheetData {
  version: string;
  dataStructures: DataStructureEntry[];
  sortingAlgorithms: SortingAlgorithmEntry[];
  quickFormulas: QuickFormulaEntry[];
}

export interface QuizDeck {
  id: string;
  title: string;
  description?: string;
  sourceFile?: string;
  /** Nhóm trong ô chọn nguồn: quiz gốc, ôn tập từ slide, hoặc bộ khác. */
  group?: 'quiz' | 'slide' | 'other';
  order?: number;
}

export type Chapter = 1 | 2 | 3 | 4 | 5 | 6;
export type Level = 'basic' | 'medium' | 'advanced';

export interface QuizOption {
  key: string;
  text: string;
}

export interface QuizQuestion {
  id: string;
  deckId: string;
  source: string;
  /** Không có: câu nằm ngoài Ch.1 đến Ch.6, không dùng trong thi thử. */
  chapter?: Chapter;
  level?: Level;
  topic: string;
  type: 'theory' | 'code';
  /** Có thể xen khối code: ```cpp, ``` (mã giả) hoặc ```text. */
  question: string;
  code?: string;
  codeLanguage?: 'cpp' | 'pseudocode';
  options: QuizOption[];
  correctKey: string;
  explanation: string;
  /** Lời giải từng bước (trace). */
  steps?: string[];
  /** Vị trí trong slide. */
  reference?: string;
}

export interface QuizData {
  version: string;
  decks: QuizDeck[];
  questions: QuizQuestion[];
}

export interface WrongAnswerRecord {
  questionId: string;
  wrongCount: number;
  lastWrongChoice: string;
  lastAttemptAt: string;
}

export interface QuizStorageState {
  answers: Record<string, string>;
  wrongAnswers: Record<string, WrongAnswerRecord>;
}

export interface CodingSample {
  input: string;
  output: string;
  note?: string;
  /** Ví dụ tự tạo vì đề gốc không có. */
  selfMade?: boolean;
}

export interface CodingProblem {
  id: string;
  order: number;
  title: string;
  group: string;
  level: Level;
  statement: string;
  input: string;
  output: string;
  constraints: string[];
  samples: CodingSample[];
  hint: string;
  complexity: string;
  source: string;
  /** Nội dung src/data/coding/solutions/<id>.cpp */
  solution: string;
}

export interface CodingGroup {
  id: string;
  label: string;
}

/** Câu đã lưu vào tab Cần học, theo id câu hỏi. */
export type StudyListState = Record<string, { addedAt: string; learned: boolean }>;

/** Một bài mẫu trong mục Ôn tập (src/data/review.json). `time` là giây trong video. */
export interface ReviewExercise {
  title: string;
  time: number;
  question: string;
  answer: string;
  steps?: string[];
  note?: string;
}

export type CodingStatus = 'done' | 'review';

export interface MockExamState {
  questionIds: string[];
  answers: Record<string, string>;
  startedAt: number;
  endsAt: number;
  submittedAt: number | null;
}

export type ActiveTab = 'cheatsheet' | 'quiz' | 'visualizer';
export type ActiveCourse = 'dsa' | 'ml' | 'ielts' | 'viva';

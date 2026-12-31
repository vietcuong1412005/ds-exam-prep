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
  description: string;
  sourceFile: string;
}

export interface QuizOption {
  key: string;
  text: string;
}

export interface QuizQuestion {
  id: string;
  deckId: string;
  source: string;
  topic: string;
  type: 'theory' | 'code';
  question: string;
  code?: string;
  codeLanguage?: 'cpp' | 'pseudocode';
  options: QuizOption[];
  correctKey: string;
  explanation: string;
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

export type ActiveTab = 'cheatsheet' | 'quiz' | 'visualizer';
export type ActiveCourse = 'dsa' | 'ml';

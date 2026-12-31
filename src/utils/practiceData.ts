import codingRaw from '../data/coding/problems.json';
import knowledgeRaw from '../data/knowledge.json';
import theoryQuizRaw from '../data/theory-quiz.json';
import type { Chapter, CodingGroup, CodingProblem, Level, QuizData, QuizDeck, QuizQuestion } from '../types/dsa';

// Mỗi file trong src/data/quiz/ là một bộ đề và được nạp tự động.
const deckFiles = import.meta.glob<{ deck: QuizDeck; questions: QuizQuestion[] }>('../data/quiz/*.json', {
  eager: true,
  import: 'default',
});
const deckEntries = Object.values(deckFiles).sort((a, b) => (a.deck.order ?? 999) - (b.deck.order ?? 999));

export const baseQuiz: QuizData = {
  version: '2.0.0',
  decks: deckEntries.map((entry) => entry.deck),
  questions: deckEntries.flatMap((entry) => entry.questions),
};

const solutionFiles = import.meta.glob<string>('../data/coding/solutions/*.cpp', {
  eager: true,
  query: '?raw',
  import: 'default',
});

export const codingGroups: CodingGroup[] = codingRaw.groups;
export const codingProblems: CodingProblem[] = (codingRaw.problems as Omit<CodingProblem, 'solution'>[])
  .map((problem) => ({ ...problem, solution: solutionFiles[`../data/coding/solutions/${problem.id}.cpp`] ?? '' }))
  .sort((a, b) => a.order - b.order);

/** Kiến thức tóm tắt theo chủ đề (topic) của câu trắc nghiệm. */
export const knowledgeByTopic = new Map(knowledgeRaw.map((entry) => [entry.topic, entry.points]));

/** Quiz ngắn theo mục lý thuyết (id trong cheatsheet.json, hoặc `overview` cho bảng Big-O). */
export const theoryQuizByTopic = new Map(
  theoryQuizRaw.map((entry) => [
    entry.topicId,
    entry.questions.map(
      (question, index): QuizQuestion => ({
        ...question,
        deckId: 'theory',
        source: `Quiz lý thuyết, câu ${index + 1}`,
        chapter: entry.chapter as Chapter | undefined,
        type: question.question.includes('```') ? 'code' : 'theory',
      })
    ),
  ])
);
export const theoryQuestions = Array.from(theoryQuizByTopic.values()).flat();

export const CHAPTERS: { id: Chapter; label: string }[] = [
  { id: 1, label: 'Độ phức tạp' },
  { id: 2, label: 'Đệ quy và quay lui' },
  { id: 3, label: 'Cấu trúc dữ liệu cơ bản' },
  { id: 4, label: 'Cây' },
  { id: 5, label: 'Sắp xếp' },
  { id: 6, label: 'Tìm kiếm' },
];

export const LEVEL_LABELS: Record<Level, string> = {
  basic: 'Cơ bản',
  medium: 'Trung bình',
  advanced: 'Nâng cao',
};

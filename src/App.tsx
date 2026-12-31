import { useMemo, useState } from 'react';
import cheatsheetRaw from './data/cheatsheet.json';
import quizRaw from './data/quiz.json';
import type {
  ActiveCourse,
  ActiveTab,
  CheatSheetData,
  QuizData,
  QuizQuestion,
  QuizStorageState,
} from './types/dsa';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useTheme } from './hooks/useTheme';
import { Header } from './components/layout/Header';
import { ExamCountdown } from './components/layout/ExamCountdown';
import { CheatSheetTab } from './components/cheatsheet/CheatSheetTab';
import { QuizTab } from './components/quiz/QuizTab';
import { VisualizerTab } from './components/visualizer/VisualizerTab';
import { MlStudyView } from './components/ml/MlStudyView';

const baseCheatSheet = cheatsheetRaw as CheatSheetData;
const baseQuiz = quizRaw as QuizData;

const INITIAL_QUIZ_STORAGE: QuizStorageState = {
  answers: {},
  wrongAnswers: {},
};

export function App() {
  const { theme, setTheme, toggleTheme } = useTheme();
  const [activeCourse, setActiveCourse] = useLocalStorage<ActiveCourse>(
    'study-hub-active-course',
    'dsa'
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('cheatsheet');

  const [masteredIds, setMasteredIds] = useLocalStorage<string[]>('dsa-prep-mastered-topics', []);
  const [quizStorage, setQuizStorage] = useLocalStorage<QuizStorageState>(
    'dsa-prep-quiz-progress',
    INITIAL_QUIZ_STORAGE
  );
  const [customQuiz, setCustomQuiz] = useLocalStorage<QuizData | null>('dsa-prep-custom-quiz', null);

  // Merge base src/data/quiz.json with any optional user-imported JSON deck
  const mergedQuizData: QuizData = useMemo(() => {
    if (!customQuiz) return baseQuiz;
    const existingDeckIds = new Set(baseQuiz.decks.map((d) => d.id));
    const existingQIds = new Set(baseQuiz.questions.map((q) => q.id));
    return {
      version: baseQuiz.version,
      decks: [...baseQuiz.decks, ...customQuiz.decks.filter((d) => !existingDeckIds.has(d.id))],
      questions: [
        ...baseQuiz.questions,
        ...customQuiz.questions.filter((q) => !existingQIds.has(q.id)),
      ],
    };
  }, [customQuiz]);

  const handleToggleMastered = (id: string) => {
    setMasteredIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAnswer = (question: QuizQuestion, chosenKey: string) => {
    const isCorrect = chosenKey === question.correctKey;
    setQuizStorage((prev) => {
      const nextWrong = { ...prev.wrongAnswers };
      if (!isCorrect) {
        const existing = nextWrong[question.id];
        nextWrong[question.id] = {
          questionId: question.id,
          wrongCount: (existing?.wrongCount ?? 0) + 1,
          lastWrongChoice: chosenKey,
          lastAttemptAt: new Date().toISOString(),
        };
      }
      return {
        answers: { ...prev.answers, [question.id]: chosenKey },
        wrongAnswers: nextWrong,
      };
    });
  };

  const handleClearAnswer = (questionId: string) => {
    setQuizStorage((prev) => {
      const nextAnswers = { ...prev.answers };
      delete nextAnswers[questionId];
      return { ...prev, answers: nextAnswers };
    });
  };

  const handleResetAnswers = (questionIds: string[]) => {
    setQuizStorage((prev) => {
      const nextAnswers = { ...prev.answers };
      for (const id of questionIds) delete nextAnswers[id];
      return { ...prev, answers: nextAnswers };
    });
  };

  const handleRemoveWrong = (questionId: string) => {
    setQuizStorage((prev) => {
      const nextWrong = { ...prev.wrongAnswers };
      delete nextWrong[questionId];
      return { ...prev, wrongAnswers: nextWrong };
    });
  };

  const handleClearAllWrong = () => {
    setQuizStorage((prev) => ({ ...prev, wrongAnswers: {} }));
  };

  const handleImportCustomQuiz = (incoming: QuizData): string | null => {
    if (!Array.isArray(incoming.decks) || !Array.isArray(incoming.questions)) {
      return 'File JSON phải chứa hai mảng "decks" và "questions" (xem src/data/SCHEMA.md).';
    }
    if (incoming.questions.length === 0) {
      return 'Mảng "questions" đang rỗng.';
    }
    for (const q of incoming.questions) {
      if (!q.id || !q.deckId || !q.question || !Array.isArray(q.options) || !q.correctKey) {
        return `Câu hỏi "${q.id || 'chưa có id'}" thiếu trường bắt buộc.`;
      }
    }
    setCustomQuiz((prev) => {
      if (!prev) return incoming;
      const deckMap = new Map(prev.decks.map((d) => [d.id, d]));
      for (const d of incoming.decks) deckMap.set(d.id, d);
      const qMap = new Map(prev.questions.map((q) => [q.id, q]));
      for (const q of incoming.questions) qMap.set(q.id, q);
      return {
        version: incoming.version || '1.0.0',
        decks: Array.from(deckMap.values()),
        questions: Array.from(qMap.values()),
      };
    });
    return null;
  };

  const wrongCount = Object.keys(quizStorage.wrongAnswers).length;
  const answeredCount = Object.keys(quizStorage.answers).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Header
        activeCourse={activeCourse}
        onCourseChange={setActiveCourse}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        theme={theme}
        onToggleTheme={toggleTheme}
        wrongCount={wrongCount}
        answeredCount={answeredCount}
        totalQuestions={mergedQuizData.questions.length}
      />

      {activeCourse === 'ml' ? (
        <MlStudyView theme={theme} onThemeSyncFromChild={setTheme} />
      ) : (
        <>
          <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
            <ExamCountdown />

            {activeTab === 'cheatsheet' && (
              <CheatSheetTab
                data={baseCheatSheet}
                masteredIds={masteredIds}
                onToggleMastered={handleToggleMastered}
              />
            )}

            {activeTab === 'quiz' && (
              <QuizTab
                quizData={mergedQuizData}
                storage={quizStorage}
                onAnswer={handleAnswer}
                onClearAnswer={handleClearAnswer}
                onResetAnswers={handleResetAnswers}
                onRemoveWrong={handleRemoveWrong}
                onClearAllWrong={handleClearAllWrong}
                onImportCustomQuiz={handleImportCustomQuiz}
              />
            )}

            {activeTab === 'visualizer' && <VisualizerTab />}
          </main>

          <footer className="mt-12 border-t border-slate-200/80 py-6 text-center text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
            <div className="mx-auto max-w-6xl px-4">
              Study Hub · DSA Exam Prep (<code className="font-mono">src/data/*.json</code>) &amp; ML Milk Research (
              <code className="font-mono">public/ml-study/</code>) · Tiến độ lưu cục bộ trên{' '}
              <code className="font-mono">localStorage</code>
            </div>
          </footer>
        </>
      )}
    </div>
  );
}

export default App;

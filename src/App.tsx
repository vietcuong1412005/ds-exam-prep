import { useMemo, useState } from 'react';
import cheatsheetRaw from './data/cheatsheet.json';
import type {
  ActiveCourse,
  ActiveTab,
  CheatSheetData,
  QuizData,
  QuizQuestion,
  QuizStorageState,
} from './types/dsa';
import { useLocalStorage } from './hooks/useLocalStorage';
import type { IeltsSkill } from './types/ielts';
import { baseQuiz } from './utils/practiceData';
import { useHubPage } from './hooks/useHubPage';
import { useStudyTimer } from './hooks/useStudyTimer';
import { useTheme } from './hooks/useTheme';
import { Header } from './components/layout/Header';
import { SettingsPage } from './components/layout/SettingsPage';
import { StudyTimePage } from './components/layout/StudyTimePage';
import { ExamCountdown } from './components/layout/ExamCountdown';
import { CheatSheetTab } from './components/cheatsheet/CheatSheetTab';
import { PracticeTab } from './components/practice/PracticeTab';
import { StudyListProvider } from './components/study/StudyListContext';
import { VisualizerTab } from './components/visualizer/VisualizerTab';
import { IeltsView } from './components/ielts/IeltsView';
import { MlStudyView } from './components/ml/MlStudyView';
import { VivaView } from './components/viva/VivaView';

const baseCheatSheet = cheatsheetRaw as CheatSheetData;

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
  const { page, openPage, closePage } = useHubPage();
  // Xem giờ học hay cài đặt thì không tính là đang học
  useStudyTimer(page ? null : activeCourse);
  const [activeTab, setActiveTab] = useState<ActiveTab>('cheatsheet');
  const [ieltsSkill, setIeltsSkill] = useState<IeltsSkill>('listening');

  const [masteredIds, setMasteredIds] = useLocalStorage<string[]>('dsa-prep-mastered-topics', []);
  const [quizStorage, setQuizStorage] = useLocalStorage<QuizStorageState>(
    'dsa-prep-quiz-progress',
    INITIAL_QUIZ_STORAGE
  );
  const [customQuiz, setCustomQuiz] = useLocalStorage<QuizData | null>('dsa-prep-custom-quiz', null);

  // Merge base decks in src/data/quiz/ with any optional user-imported JSON deck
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

  // Thi thử: ghi các câu sai vào danh sách ôn lại, không đổi đáp án ở phần luyện từng câu
  const handleRecordWrong = (entries: { questionId: string; chosenKey: string }[]) => {
    setQuizStorage((prev) => {
      const nextWrong = { ...prev.wrongAnswers };
      for (const { questionId, chosenKey } of entries) {
        nextWrong[questionId] = {
          questionId,
          wrongCount: (nextWrong[questionId]?.wrongCount ?? 0) + 1,
          lastWrongChoice: chosenKey,
          lastAttemptAt: new Date().toISOString(),
        };
      }
      return { ...prev, wrongAnswers: nextWrong };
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

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Header
        activeCourse={activeCourse}
        onCourseChange={(course) => {
          setActiveCourse(course);
          closePage();
        }}
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }}
        ieltsSkill={ieltsSkill}
        onIeltsSkillChange={(skill) => {
          setIeltsSkill(skill);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }}
        page={page}
        onOpenPage={openPage}
        wrongCount={wrongCount}
      />

      {page === 'time' && <StudyTimePage onBack={closePage} />}
      {page === 'settings' && (
        <SettingsPage theme={theme} onToggleTheme={toggleTheme} onBack={closePage} />
      )}

      {/* Chỉ ẩn môn học chứ không gỡ ra, để bài đang làm dở còn nguyên khi quay lại */}
      <div hidden={page !== null}>
        {activeCourse === 'ml' ? (
          <MlStudyView theme={theme} onThemeSyncFromChild={setTheme} />
        ) : activeCourse === 'ielts' ? (
          <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
            <IeltsView key={ieltsSkill} skill={ieltsSkill} />
          </main>
        ) : activeCourse === 'viva' ? (
          <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
            <VivaView />
          </main>
        ) : (
          <StudyListProvider>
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
                <PracticeTab
                  quizData={mergedQuizData}
                  storage={quizStorage}
                  onAnswer={handleAnswer}
                  onRecordWrong={handleRecordWrong}
                  onClearAnswer={handleClearAnswer}
                  onResetAnswers={handleResetAnswers}
                  onRemoveWrong={handleRemoveWrong}
                  onClearAllWrong={handleClearAllWrong}
                  onImportCustomQuiz={handleImportCustomQuiz}
                />
              )}

              {activeTab === 'visualizer' && <VisualizerTab />}
            </main>

            <footer className="px-4 pb-8 text-center text-sm text-slate-600 dark:text-slate-400">
              Tiến độ được lưu trên trình duyệt này.
            </footer>
          </StudyListProvider>
        )}
      </div>
    </div>
  );
}

export default App;

import { useEffect, useLayoutEffect, useMemo } from 'react';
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
import { goUp, navigate, useRoute } from './hooks/useRoute';
import { routeLesson, routeTitle } from './utils/routeTitle';
import { useStudyTimer } from './hooks/useStudyTimer';
import { useTheme } from './hooks/useTheme';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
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

const COURSE_PATH: Record<ActiveCourse, string> = { dsa: 'dsa', ml: 'ml', ielts: 'ielts', viva: 'q-a' };
const TAB_PATH: Record<ActiveTab, string> = { cheatsheet: 'ly-thuyet', quiz: 'luyen-de', visualizer: 'mo-phong' };
const SKILLS: IeltsSkill[] = ['listening', 'reading', 'writing', 'speaking'];

/** Địa chỉ gõ sai thì về phần đầu tiên */
const keyOf = <K extends string>(paths: Record<K, string>, segment: string | undefined, fallback: NoInfer<K>): K =>
  (Object.keys(paths) as K[]).find((key) => paths[key] === segment) ?? fallback;

export function App() {
  const { theme, setTheme, toggleTheme } = useTheme();
  const route = useRoute();
  const [courseSegment, section] = route.coursePath.split('/');
  const activeCourse = keyOf(COURSE_PATH, courseSegment, 'dsa');
  const activeTab = keyOf(TAB_PATH, section, 'cheatsheet');
  const ieltsSkill = SKILLS.find((skill) => skill === section) ?? 'listening';
  const page = route.path === 'thoi-gian-hoc' ? 'time' : route.path === 'cai-dat' ? 'settings' : null;
  const closePage = () => goUp(route.coursePath);

  // Lần sau mở web thì vào lại môn này
  const [, setLastCourse] = useLocalStorage<ActiveCourse>('study-hub-active-course', 'dsa');
  useEffect(() => setLastCourse(activeCourse), [activeCourse, setLastCourse]);

  useLayoutEffect(() => {
    document.title = routeTitle(route.path);
    if (route.scrollTo !== null) window.scrollTo({ top: route.scrollTo, behavior: 'instant' });
  }, [route]);

  // Xem giờ học hay cài đặt thì không tính là đang học
  useStudyTimer(page ? null : activeCourse);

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

  const lesson = routeLesson(route.coursePath);

  return (
    <div className="flex min-h-screen bg-white text-black transition-colors dark:bg-black dark:text-white">
      <Sidebar
        root="./"
        activeCourse={page ? null : activeCourse}
        place={lesson && { href: `#/${lesson.path}`, title: lesson.title }}
        onCourseChange={(course) => {
          if (course === 'piano' || course === 'guitar') window.location.assign(`./${course}/`);
          // Đang ở Cài đặt mà chọn lại môn cũ thì về đúng bài đang học
          else if (page && course === activeCourse) closePage();
          else navigate(COURSE_PATH[course]);
        }}
      />
      <div className="min-w-0 flex-1">
        <Header
          activeCourse={activeCourse}
          activeTab={activeTab}
          onTabChange={(tab) => navigate(`dsa/${TAB_PATH[tab]}`)}
          ieltsSkill={ieltsSkill}
          onIeltsSkillChange={(skill) => navigate(`ielts/${skill}`)}
          page={page}
          onOpenPage={(next) => navigate(next === 'time' ? 'thoi-gian-hoc' : 'cai-dat')}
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
    </div>
  );
}

export default App;

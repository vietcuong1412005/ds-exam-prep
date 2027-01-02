import { navigate, useCourseSegments } from '../../hooks/useRoute';
import type { QuizData, QuizQuestion, QuizStorageState } from '../../types/dsa';
import { CodingTab } from '../coding/CodingTab';
import { Segmented } from '../layout/ui';
import { MockExamTab } from '../mock/MockExamTab';
import { QuizTab } from '../quiz/QuizTab';
import { useStudyList } from '../study/StudyListContext';
import { StudyListTab } from '../study/StudyListTab';
import { theoryQuestions } from '../../utils/practiceData';

interface PracticeTabProps {
  quizData: QuizData;
  storage: QuizStorageState;
  onAnswer: (question: QuizQuestion, chosenKey: string) => void;
  onRecordWrong: (entries: { questionId: string; chosenKey: string }[]) => void;
  onClearAnswer: (questionId: string) => void;
  onResetAnswers: (questionIds: string[]) => void;
  onRemoveWrong: (questionId: string) => void;
  onClearAllWrong: () => void;
  onImportCustomQuiz: (data: QuizData) => string | null;
}

type PracticeMode = 'quiz' | 'coding' | 'mock' | 'study';

const MODE_PATH: Record<PracticeMode, string> = {
  quiz: 'dsa/luyen-de',
  coding: 'dsa/luyen-de/lap-trinh',
  mock: 'dsa/luyen-de/thi-thu',
  study: 'dsa/luyen-de/can-hoc',
};

export function PracticeTab({ onRecordWrong, ...quizProps }: PracticeTabProps) {
  const { entries } = useStudyList();
  const base = useCourseSegments().slice(0, 3).join('/');
  const mode = (Object.keys(MODE_PATH) as PracticeMode[]).find((key) => MODE_PATH[key] === base) ?? 'quiz';

  return (
    <div className="space-y-6">
      <Segmented
        label="Kiểu luyện tập"
        value={mode}
        onChange={(value) => navigate(MODE_PATH[value])}
        className="w-full max-sm:grid max-sm:grid-cols-2 sm:w-auto"
        options={[
          { value: 'quiz', label: 'Trắc nghiệm' },
          { value: 'coding', label: 'Lập trình' },
          { value: 'mock', label: 'Thi thử' },
          { value: 'study', label: 'Cần học', count: Object.values(entries).filter((entry) => !entry.learned).length },
        ]}
      />
      {mode === 'quiz' && <QuizTab {...quizProps} />}
      {mode === 'coding' && <CodingTab />}
      {mode === 'mock' && <MockExamTab questions={quizProps.quizData.questions} onRecordWrong={onRecordWrong} />}
      {mode === 'study' && <StudyListTab questions={[...quizProps.quizData.questions, ...theoryQuestions]} />}
    </div>
  );
}

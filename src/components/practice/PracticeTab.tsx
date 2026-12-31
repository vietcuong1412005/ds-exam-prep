import { useState } from 'react';
import type { QuizData, QuizQuestion, QuizStorageState } from '../../types/dsa';
import { CodingTab } from '../coding/CodingTab';
import { Segmented } from '../layout/ui';
import { MockExamTab } from '../mock/MockExamTab';
import { QuizTab } from '../quiz/QuizTab';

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

type PracticeMode = 'quiz' | 'coding' | 'mock';

export function PracticeTab({ onRecordWrong, ...quizProps }: PracticeTabProps) {
  const [mode, setMode] = useState<PracticeMode>('quiz');

  return (
    <div className="space-y-6">
      <Segmented
        label="Kiểu luyện tập"
        value={mode}
        onChange={(value) => {
          setMode(value);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }}
        className="w-full sm:w-auto"
        options={[
          { value: 'quiz', label: 'Trắc nghiệm' },
          { value: 'coding', label: 'Lập trình' },
          { value: 'mock', label: 'Thi thử' },
        ]}
      />
      {mode === 'quiz' && <QuizTab {...quizProps} />}
      {mode === 'coding' && <CodingTab />}
      {mode === 'mock' && <MockExamTab questions={quizProps.quizData.questions} onRecordWrong={onRecordWrong} />}
    </div>
  );
}

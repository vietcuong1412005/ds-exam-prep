import { useMemo } from 'react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import type { Chapter, MockExamState, QuizQuestion } from '../../types/dsa';
import { pickMockQuestions } from '../../utils/mockExam';
import { MockExamResult } from './MockExamResult';
import { MockExamRunner } from './MockExamRunner';
import { MockExamSetup } from './MockExamSetup';

interface MockExamTabProps {
  questions: QuizQuestion[];
  onRecordWrong: (entries: { questionId: string; chosenKey: string }[]) => void;
}

export function MockExamTab({ questions, onRecordWrong }: MockExamTabProps) {
  const [exam, setExam] = useLocalStorage<MockExamState | null>('dsa-prep-mock-exam', null);

  const examQuestions = useMemo(() => {
    const byId = new Map(questions.map((q) => [q.id, q]));
    return (exam?.questionIds ?? []).flatMap((id) => byId.get(id) ?? []);
  }, [questions, exam?.questionIds]);

  const start = (chapters: Chapter[], count: number, minutes: number) => {
    const now = Date.now();
    setExam({
      questionIds: pickMockQuestions(questions, chapters, count).map((q) => q.id),
      answers: {},
      startedAt: now,
      endsAt: now + minutes * 60_000,
      submittedAt: null,
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  if (!exam || examQuestions.length === 0) return <MockExamSetup questions={questions} onStart={start} />;

  if (exam.submittedAt === null) {
    return (
      <MockExamRunner
        key={exam.startedAt}
        exam={exam}
        questions={examQuestions}
        onAnswer={(id, key) => setExam((prev) => prev && { ...prev, answers: { ...prev.answers, [id]: key } })}
        onSubmit={() => {
          setExam((prev) => prev && { ...prev, submittedAt: Math.min(Date.now(), prev.endsAt) });
          onRecordWrong(
            examQuestions
              .filter((q) => exam.answers[q.id] && exam.answers[q.id] !== q.correctKey)
              .map((q) => ({ questionId: q.id, chosenKey: exam.answers[q.id] }))
          );
          window.scrollTo({ top: 0, behavior: 'instant' });
        }}
      />
    );
  }

  return <MockExamResult exam={exam} questions={examQuestions} onRestart={() => setExam(null)} />;
}

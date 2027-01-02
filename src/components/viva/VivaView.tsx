import { useEffect, useState } from 'react';
import { CheckCircle2, ChevronRight } from 'lucide-react';
import vivaRaw from '../../data/viva.json';
import lessonsRaw from '../../data/viva-lessons.json';
import { goUp, navigate, useCourseSegments } from '../../hooks/useRoute';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import type { VivaChapter, VivaData, VivaProgress, VivaQuestion } from '../../types/viva';
import { byNeed, MOCK_SIZE, pickMock } from '../../utils/vivaPick';
import { BUTTON, BUTTON_PRIMARY, CARD } from '../layout/ui';
import { ProgressRing } from '../cheatsheet/ProgressRing';
import { VivaFacts } from './VivaFacts';
import { VivaLesson } from './VivaLesson';
import { VivaSession, type VivaMode } from './VivaSession';

const { topics, facts } = vivaRaw as unknown as VivaData;
const allQuestions = topics.flatMap((topic) => topic.questions);
const { chapters } = lessonsRaw as unknown as { chapters: VivaChapter[] };
const lessons = chapters.flatMap((chapter) => chapter.lessons);
const questionById = new Map(allQuestions.map((q) => [q.id, q]));

const HOME = 'q-a';

interface VivaPracticeProps {
  mode: VivaMode;
  pick: () => VivaQuestion[];
  onRate: (id: string, result: 'ok' | 'weak') => void;
}

/** Một lượt hỏi: chọn câu lúc mở, làm lại thì sang lượt mới */
function VivaPractice({ mode, pick, onRate }: VivaPracticeProps) {
  const [round, setRound] = useState(() => ({ key: 0, questions: pick() }));
  const empty = round.questions.length === 0;
  useEffect(() => {
    if (empty) navigate(HOME, { replace: true });
  }, [empty]);
  if (empty) return null;

  return (
    <VivaSession
      key={round.key}
      mode={mode}
      questions={round.questions}
      onRate={onRate}
      onExit={() => goUp(HOME)}
      onRetry={(questions) => {
        setRound({ key: round.key + 1, questions });
        window.scrollTo({ top: 0, behavior: 'instant' });
      }}
    />
  );
}

/** Viva: luyện trả lời câu hỏi bảo vệ đồ án. */
export function VivaView() {
  const [progress, setProgress] = useLocalStorage<VivaProgress>('viva-progress', {});
  const [learned, setLearned] = useLocalStorage<string[]>('viva-lessons', []);
  // Địa chỉ: q-a[/bai/<id>[/phần] | /so-lieu/<id> | /trac-nghiem/<id> | /bao-ve-thu | /cau-yeu]
  const segments = useCourseSegments();
  const [, kind, id] = segments;
  const [openChapter, setOpenChapter] = useState<string | null>(null);

  // Học sang chương sau thì lúc quay lại mở đúng chương đó
  const lessonIndex = kind === 'bai' ? lessons.findIndex((l) => l.id === id) : -1;
  const lessonChapter = chapters.find((c) => c.lessons.includes(lessons[lessonIndex]))?.title;
  useEffect(() => {
    if (lessonChapter) setOpenChapter(lessonChapter);
  }, [lessonChapter]);

  const rate = (questionId: string, result: 'ok' | 'weak') => setProgress((prev) => ({ ...prev, [questionId]: result }));

  const factGroup = kind === 'so-lieu' ? facts.find((group) => group.id === id) : undefined;
  if (factGroup) {
    return <VivaFacts key={factGroup.id} title={factGroup.title} cards={factGroup.cards} onExit={() => goUp(HOME)} />;
  }

  if (lessonIndex >= 0) {
    const lesson = lessons[lessonIndex];
    const next = lessons[lessonIndex + 1];
    return (
      <VivaLesson
        key={lesson.id}
        lesson={lesson}
        part={segments[3]}
        questions={lesson.checks.flatMap((checkId) => questionById.get(checkId) ?? [])}
        nextTitle={next?.title}
        onRate={rate}
        onDone={() => setLearned((prev) => (prev.includes(lesson.id) ? prev : [...prev, lesson.id]))}
        onNext={() => navigate(`${HOME}/bai/${next.id}`)}
        onExit={() => goUp(HOME)}
      />
    );
  }

  const topic = kind === 'trac-nghiem' ? topics.find((t) => t.id === id) : undefined;
  if (topic || kind === 'bao-ve-thu' || kind === 'cau-yeu') {
    return (
      <VivaPractice
        key={segments.join('/')}
        mode={kind === 'bao-ve-thu' ? 'talk' : 'choice'}
        pick={() =>
          topic
            ? byNeed(topic.questions, progress)
            : kind === 'bao-ve-thu'
              ? pickMock(topics, progress)
              : allQuestions.filter((q) => progress[q.id] === 'weak')
        }
        onRate={rate}
      />
    );
  }

  const weak = allQuestions.filter((q) => progress[q.id] === 'weak');

  return (
    <div className="space-y-8">
      <section className={`${CARD} space-y-4 p-5 sm:p-8`}>
        <h1 className="text-2xl font-bold">Bảo vệ đồ án thử</h1>
        <p className="max-w-prose leading-relaxed">
          Thầy hỏi, em trả lời như lúc bảo vệ thật. Sau mỗi câu, thầy chỉ ra ý còn thiếu.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => navigate(`${HOME}/bao-ve-thu`)} className={BUTTON_PRIMARY}>
            Bắt đầu {MOCK_SIZE} câu
          </button>
          {weak.length > 0 && (
            <button type="button" onClick={() => navigate(`${HOME}/cau-yeu`)} className={BUTTON}>
              Luyện lại {weak.length} câu còn yếu
            </button>
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">Hiểu đồ án bằng hình</h2>
        <ul className={`${CARD} divide-y divide-slate-200 overflow-hidden dark:divide-slate-800`}>
          {chapters.map((chapter) => {
            const done = chapter.lessons.filter((l) => learned.includes(l.id)).length;
            const open = openChapter === chapter.title;
            return (
              <li key={chapter.title}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenChapter(open ? null : chapter.title)}
                  className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 sm:px-5"
                >
                  <ProgressRing
                    done={done}
                    total={chapter.lessons.length}
                    mastered={done === chapter.lessons.length}
                    label={`Đã học ${done}/${chapter.lessons.length} bài`}
                  />
                  <span className="flex-1 font-medium">{chapter.title}</span>
                  <ChevronRight className={`h-4 w-4 shrink-0 text-slate-400 transition ${open ? 'rotate-90' : ''}`} aria-hidden />
                </button>
                {open && (
                  <ul className="pb-2">
                    {chapter.lessons.map((lesson) => (
                      <li key={lesson.id}>
                        <button
                          type="button"
                          onClick={() => navigate(`${HOME}/bai/${lesson.id}`)}
                          className="flex min-h-12 w-full items-center gap-3 py-2 pl-12.5 pr-4 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 sm:pl-13.5 sm:pr-5"
                        >
                          <span className="flex-1">{lesson.title}</span>
                          {learned.includes(lesson.id) && (
                            <CheckCircle2 aria-label="Đã học" className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">Luyện trắc nghiệm từng phần</h2>
        <ul className={`${CARD} divide-y divide-slate-200 overflow-hidden dark:divide-slate-800`}>
          {topics.map((topic) => {
            const done = topic.questions.filter((q) => progress[q.id] === 'ok').length;
            return (
              <li key={topic.id}>
                <button
                  type="button"
                  onClick={() => navigate(`${HOME}/trac-nghiem/${topic.id}`)}
                  className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 sm:px-5"
                >
                  <span className="flex-1 font-medium">{topic.title}</span>
                  <span className="text-sm tabular-nums text-slate-600 dark:text-slate-400">
                    <span className="sr-only">Đã trả lời đúng </span>
                    {done}/{topic.questions.length}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">Số liệu cần thuộc</h2>
        <ul className={`${CARD} divide-y divide-slate-200 overflow-hidden dark:divide-slate-800`}>
          {facts.map((group) => (
            <li key={group.title}>
              <button
                type="button"
                onClick={() => navigate(`${HOME}/so-lieu/${group.id}`)}
                className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 sm:px-5"
              >
                <span className="flex-1 font-medium">{group.title}</span>
                <span className="text-sm tabular-nums text-slate-600 dark:text-slate-400">{group.cards.length} hình</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

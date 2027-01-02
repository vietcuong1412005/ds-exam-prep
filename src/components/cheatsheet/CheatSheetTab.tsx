import { useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import type { CheatSheetData } from '../../types/dsa';
import { goUp, navigate, useCourseSegments } from '../../hooks/useRoute';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { theoryQuizByTopic } from '../../utils/practiceData';
import { QuickSortLesson } from '../lesson/QuickSortLesson';
import { BUTTON, CARD, FIELD } from '../layout/ui';
import { BigOTables } from './BigOTables';
import { ProgressRing } from './ProgressRing';
import { TheoryQuiz, type TheoryAnswers } from './TheoryQuiz';
import { TopicDetail } from './TopicDetail';

interface CheatSheetTabProps {
  data: CheatSheetData;
  masteredIds: string[];
  onToggleMastered: (id: string) => void;
}

const HOME = 'dsa/ly-thuyet';
const OVERVIEW_ID = 'overview';
const OVERVIEW_NAME = 'Bảng so sánh Big-O';

// Các mục đã có bài học tương tác, theo id trong cheatsheet.json
const LESSONS: Partial<Record<string, typeof QuickSortLesson>> = { 'quick-sort': QuickSortLesson };

export function CheatSheetTab({ data, masteredIds, onToggleMastered }: CheatSheetTabProps) {
  const [search, setSearch] = useState('');
  const [answers, setAnswers] = useLocalStorage<TheoryAnswers>('dsa-prep-theory-quiz', {});
  // null: chưa chọn gì. Màn hình rộng hiện mục đầu tiên, điện thoại hiện danh mục.
  const requestedId = useCourseSegments()[2];

  const topics = [...data.dataStructures, ...data.sortingAlgorithms];
  const masteredCount = topics.filter((topic) => masteredIds.includes(topic.id)).length;

  const query = search.trim().toLowerCase();
  const matches = (...texts: string[]) => !query || texts.some((text) => text.toLowerCase().includes(query));

  const groups = [
    {
      title: 'Cấu trúc dữ liệu',
      items: data.dataStructures.filter((t) => matches(t.name, t.englishTerm, t.summary, t.tagline)),
    },
    {
      title: 'Sắp xếp',
      items: data.sortingAlgorithms.filter((t) => matches(t.name, t.englishTerm, t.summary, t.tagline)),
    },
    {
      title: 'Công thức',
      items: data.quickFormulas
        .filter((f) => matches(f.title, f.englishTerm, ...f.items.flatMap((i) => [i.label, i.detail])))
        .map((f) => ({ id: f.id, name: f.title })),
    },
    {
      title: 'Tra cứu',
      items: matches(OVERVIEW_NAME) ? [{ id: OVERVIEW_ID, name: OVERVIEW_NAME }] : [],
    },
  ].filter((group) => group.items.length > 0);

  const order = [
    ...topics.map((t) => ({ id: t.id, name: t.name })),
    ...data.quickFormulas.map((f) => ({ id: f.id, name: f.title })),
    { id: OVERVIEW_ID, name: OVERVIEW_NAME },
  ];
  const selectedId = order.some((entry) => entry.id === requestedId) ? requestedId : null;
  const currentId = selectedId ?? order[0].id;
  const position = order.findIndex((entry) => entry.id === currentId);
  const previous = position > 0 ? order[position - 1] : undefined;
  const next = position >= 0 ? order[position + 1] : undefined;
  const topic = topics.find((t) => t.id === currentId);
  const Lesson = LESSONS[currentId];
  const formula = data.quickFormulas.find((f) => f.id === currentId);

  const open = (id: string) => navigate(`${HOME}/${id}`);

  const renderLink = (id: string, name: string) => {
    const questions = theoryQuizByTopic.get(id) ?? [];
    return (
      <button
        type="button"
        onClick={() => open(id)}
        aria-current={currentId === id ? 'true' : undefined}
        className={`flex min-h-12 w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition ${
          currentId === id
            ? 'lg:bg-indigo-50 lg:font-semibold lg:text-indigo-700 dark:lg:bg-indigo-500/15 dark:lg:text-indigo-300'
            : 'hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
      >
        <span className="min-w-0 flex-1">{name}</span>
        {questions.length > 0 && (
          <ProgressRing
            done={questions.filter((q) => answers[q.id] === q.correctKey).length}
            total={questions.length}
            mastered={masteredIds.includes(id)}
          />
        )}
      </button>
    );
  };

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)]">
      {/* Danh mục */}
      <nav
        aria-label="Danh mục lý thuyết"
        className={`${selectedId ? 'hidden lg:block' : ''} lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:p-1`}
      >
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm chủ đề"
            aria-label="Tìm chủ đề"
            className={`${FIELD} w-full pl-9`}
          />
        </div>

        <div className="my-4 px-3">
          <div className="mb-1.5 flex justify-between text-sm">
            <span>Đã thuộc</span>
            <span className="tabular-nums">{masteredCount}/{topics.length}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div className="h-full rounded-full bg-emerald-600" style={{ width: `${(masteredCount / topics.length) * 100}%` }} />
          </div>
        </div>

        {groups.map((group) => (
          <section key={group.title} className="mt-6">
            <h2 className="px-3 pb-1 text-sm font-semibold text-slate-600 dark:text-slate-400">{group.title}</h2>
            <ul>
              {group.items.map((item) => (
                <li key={item.id}>
                  {renderLink(item.id, item.name)}
                </li>
              ))}
            </ul>
          </section>
        ))}
        {groups.length === 0 && <p className="px-3 py-4 text-sm">Không tìm thấy chủ đề nào khớp “{search}”.</p>}
      </nav>

      {/* Nội dung */}
      <div className={`min-w-0 ${selectedId ? '' : 'hidden lg:block'}`}>
        <button type="button" onClick={() => goUp(HOME)} className={`${BUTTON} mb-4 lg:hidden`}>
          <ChevronLeft className="h-4 w-4" /> Danh mục
        </button>

        {currentId === OVERVIEW_ID && <BigOTables data={data} onOpen={open} />}

        {topic && !Lesson && (
          <TopicDetail
            item={topic}
            isMastered={masteredIds.includes(topic.id)}
            onToggleMastered={() => onToggleMastered(topic.id)}
          />
        )}

        {/* Mục đã có bài học tương tác: phần chữ gập lại để tra cứu */}
        {topic && Lesson && (
          <div key={`lesson-${topic.id}`} className="space-y-4">
            <Lesson isMastered={masteredIds.includes(topic.id)} onToggleMastered={() => onToggleMastered(topic.id)} />
            <details className="group/reference">
              <summary className={`${BUTTON} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
                <ChevronRight className="h-4 w-4 transition-transform group-open/reference:rotate-90" />
                Bảng độ phức tạp và code để tra cứu
              </summary>
              <div className="mt-4">
                <TopicDetail
                  item={topic}
                  isMastered={masteredIds.includes(topic.id)}
                  onToggleMastered={() => onToggleMastered(topic.id)}
                />
              </div>
            </details>
          </div>
        )}

        {formula && (
          <article className={`${CARD} p-5 sm:p-7`}>
            <h2 className="text-xl font-bold">{formula.title}</h2>
            <p className="mt-1 text-slate-600 dark:text-slate-400">{formula.englishTerm}</p>
            <dl className="mt-6 max-w-prose space-y-5 leading-relaxed">
              {formula.items.map((row) => (
                <div key={row.label}>
                  <dt className="font-semibold">{row.label}</dt>
                  <dd className="mt-1 text-slate-700 dark:text-slate-300">{row.detail}</dd>
                </div>
              ))}
            </dl>
          </article>
        )}

        {/* key: đổi mục thì quiz tự đóng lại */}
        <TheoryQuiz key={currentId} topicId={currentId} answers={answers} setAnswers={setAnswers} />

        {position >= 0 && (
          <div className="mt-4 flex justify-between gap-3">
            {previous ? (
              <button type="button" onClick={() => open(previous.id)} className={`${BUTTON} min-w-0 text-left`}>
                <ChevronLeft className="h-4 w-4 shrink-0" /> <span>{previous.name}</span>
              </button>
            ) : <span />}
            {next && (
              <button type="button" onClick={() => open(next.id)} className={`${BUTTON} min-w-0 text-right`}>
                <span>{next.name}</span> <ChevronRight className="h-4 w-4 shrink-0" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
